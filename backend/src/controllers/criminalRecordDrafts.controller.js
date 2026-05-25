const { CriminalRecordDraft, CriminalRecord, CasePersonLink, Case } = require('../models');
const { logAudit } = require('../middleware/auditLogger');

// ---------------------------------------------------------------------------
// GET /api/criminal-record-drafts
// List drafts — commanders see their station's drafts, admin sees all
// ---------------------------------------------------------------------------
exports.list = async (req, res, next) => {
  try {
    const { status, caseId, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (caseId) filter.caseId = caseId;

    // Non-admin commanders are scoped to their station's cases
    if (req.user.role === 'commander') {
      const stationId = req.user.stationId?._id || req.user.stationId;
      if (stationId) {
        const stationCaseIds = await Case.find({ stationId, isDeleted: { $ne: true } })
          .select('_id')
          .lean()
          .then((cases) => cases.map((c) => c._id));
        filter.caseId = { $in: stationCaseIds };
        if (caseId) filter.caseId = caseId; // allow narrowing to one case
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [drafts, total] = await Promise.all([
      CriminalRecordDraft.find(filter)
        .populate('caseId', 'caseNumber crimeType status')
        .populate('recommendedByOfficerId', 'fullName badgeNumber role')
        .populate('approvedByCommanderId', 'fullName badgeNumber')
        .populate('rejectedByCommanderId', 'fullName badgeNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CriminalRecordDraft.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: drafts,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /api/criminal-record-drafts/:id
// Get single draft with full populated data
// ---------------------------------------------------------------------------
exports.getById = async (req, res, next) => {
  try {
    const draft = await CriminalRecordDraft.findById(req.params.id)
      .populate('caseId', 'caseNumber crimeType status stationId')
      .populate('casePersonLinkId')
      .populate('recommendedByOfficerId', 'fullName badgeNumber role rank')
      .populate('approvedByCommanderId', 'fullName badgeNumber')
      .populate('rejectedByCommanderId', 'fullName badgeNumber')
      .populate('criminalRecordId')
      .lean();

    if (!draft) {
      return res.status(404).json({ success: false, message: 'Draft not found.' });
    }

    // Commanders are scoped to their own station
    if (req.user.role === 'commander') {
      const caseStationId = (draft.caseId?.stationId?._id || draft.caseId?.stationId || '').toString();
      const userStationId = (req.user.stationId?._id || req.user.stationId || '').toString();
      if (caseStationId && userStationId && caseStationId !== userStationId) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
    }

    res.json({ success: true, data: draft });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// PUT /api/criminal-record-drafts/:id/approve
// Commander approves draft → official CriminalRecord is created
// ---------------------------------------------------------------------------
exports.approve = async (req, res, next) => {
  try {
    if (!['admin', 'commander'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only commanders and admins can approve criminal record drafts.',
      });
    }

    const { notes } = req.body;

    const draft = await CriminalRecordDraft.findById(req.params.id)
      .populate('caseId', 'caseNumber crimeType status stationId')
      .lean();

    if (!draft) {
      return res.status(404).json({ success: false, message: 'Draft not found.' });
    }

    if (draft.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Draft is already ${draft.status} and cannot be approved.`,
      });
    }

    // Commanders can only approve drafts in their station
    if (req.user.role === 'commander') {
      const caseStationId = (draft.caseId?.stationId?._id || draft.caseId?.stationId || '').toString();
      const userStationId = (req.user.stationId?._id || req.user.stationId || '').toString();
      if (caseStationId && userStationId && caseStationId !== userStationId) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
    }

    // Prevent creating a duplicate official record for the same Fayda ID
    const existing = await CriminalRecord.findOne({ nationalId: draft.citizenFaydaId }).lean();
    if (existing) {
      // Just approve the draft and link to the existing record — don't duplicate
      await CriminalRecordDraft.findByIdAndUpdate(draft._id, {
        $set: {
          status: 'approved',
          approvedByCommanderId: req.user._id,
          approvedAt: new Date(),
          criminalRecordId: existing._id,
          notes: notes || draft.notes,
        },
      });

      // Ensure the case is in the criminal record's associatedCases
      await CriminalRecord.findByIdAndUpdate(existing._id, {
        $addToSet: { associatedCases: draft.caseId._id },
      });

      await logAudit({
        userId: req.user._id,
        action: 'CRIMINAL_RECORD_DRAFT_APPROVED',
        entityType: 'criminal_record_draft',
        entityId: draft._id,
        details: {
          citizenFaydaId: draft.citizenFaydaId,
          fullName: draft.citizenSnapshot?.fullName,
          existingRecordId: existing._id,
          note: 'Linked to existing criminal record.',
        },
        req,
      });

      const updatedDraft = await CriminalRecordDraft.findById(draft._id)
        .populate('criminalRecordId')
        .lean();

      return res.json({
        success: true,
        data: updatedDraft,
        message: 'Draft approved. Linked to existing criminal record.',
      });
    }

    // Build the official CriminalRecord from the draft
    const snap = draft.citizenSnapshot || {};
    const suspectLink = await CasePersonLink.findById(draft.casePersonLinkId)
      .select('mugshotUrl')
      .lean();

    const addressString = [snap.address?.woreda, snap.address?.zone, snap.address?.region]
      .filter(Boolean)
      .join(', ');

    const officialRecord = await CriminalRecord.create({
      nationalId: draft.citizenFaydaId,
      fnNumber: draft.citizenFnNumber,
      fullName: snap.fullName || 'Unknown',
      dateOfBirth: snap.dateOfBirth,
      gender: snap.gender,
      address: addressString || undefined,
      photo: suspectLink?.mugshotUrl || snap.photo,
      wantedStatus: 'wanted',
      primaryCaseId: draft.caseId._id,
      associatedCases: [draft.caseId._id],
      charges: draft.charges || [],
      convictionStatus: 'pending',
      sentenceStatus: 'pending',
      criminalHistory: draft.crimeTypes?.length
        ? draft.crimeTypes.map((crimeType) => ({
            crimeType,
            caseId: draft.caseId._id,
            date: new Date(),
            disposition: 'pending',
          }))
        : [],
      createdBy: draft.recommendedByOfficerId,
      approvedBy: req.user._id,
      draftId: draft._id,
    });

    // Mark draft approved and link to the created record
    await CriminalRecordDraft.findByIdAndUpdate(draft._id, {
      $set: {
        status: 'approved',
        approvedByCommanderId: req.user._id,
        approvedAt: new Date(),
        criminalRecordId: officialRecord._id,
        notes: notes || draft.notes,
      },
    });

    // Update the suspect link status
    await CasePersonLink.findByIdAndUpdate(draft.casePersonLinkId, {
      $set: { suspectStatus: 'confirmed_criminal_candidate' },
    });

    // Backfill suspectIds on the Case for backwards compat
    await Case.findByIdAndUpdate(draft.caseId._id, {
      $addToSet: { suspectIds: officialRecord._id },
    });

    await logAudit({
      userId: req.user._id,
      action: 'CRIMINAL_RECORD_DRAFT_APPROVED',
      entityType: 'criminal_record_draft',
      entityId: draft._id,
      details: {
        citizenFaydaId: draft.citizenFaydaId,
        fullName: draft.citizenSnapshot?.fullName,
        officialRecordId: officialRecord._id,
        charges: draft.charges,
      },
      req,
    });

    await logAudit({
      userId: req.user._id,
      action: 'CRIMINAL_RECORD_OFFICIAL_CREATED',
      entityType: 'criminal_record',
      entityId: officialRecord._id,
      details: {
        caseId: draft.caseId._id || draft.caseId,
        nationalId: officialRecord.nationalId,
        fullName: officialRecord.fullName,
        approvedBy: req.user._id,
        draftId: draft._id,
      },
      req,
    });

    const populated = await CriminalRecordDraft.findById(draft._id)
      .populate('criminalRecordId')
      .populate('approvedByCommanderId', 'fullName badgeNumber')
      .lean();

    res.json({
      success: true,
      data: populated,
      message: 'Draft approved. Official criminal record created.',
    });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// PUT /api/criminal-record-drafts/:id/reject
// Commander rejects draft with a reason
// ---------------------------------------------------------------------------
exports.reject = async (req, res, next) => {
  try {
    if (!['admin', 'commander'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only commanders and admins can reject criminal record drafts.',
      });
    }

    const { rejectionReason } = req.body;

    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'rejectionReason is required when rejecting a draft.',
      });
    }

    const draft = await CriminalRecordDraft.findById(req.params.id)
      .populate('caseId', 'caseNumber stationId')
      .lean();

    if (!draft) {
      return res.status(404).json({ success: false, message: 'Draft not found.' });
    }

    if (draft.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Draft is already ${draft.status} and cannot be rejected.`,
      });
    }

    // Station scope check
    if (req.user.role === 'commander') {
      const caseStationId = (draft.caseId?.stationId?._id || draft.caseId?.stationId || '').toString();
      const userStationId = (req.user.stationId?._id || req.user.stationId || '').toString();
      if (caseStationId && userStationId && caseStationId !== userStationId) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
    }

    const updated = await CriminalRecordDraft.findByIdAndUpdate(
      draft._id,
      {
        $set: {
          status: 'rejected',
          rejectedByCommanderId: req.user._id,
          rejectedAt: new Date(),
          rejectionReason: rejectionReason.trim(),
        },
      },
      { new: true }
    )
      .populate('caseId', 'caseNumber crimeType')
      .populate('rejectedByCommanderId', 'fullName badgeNumber')
      .lean();

    await logAudit({
      userId: req.user._id,
      action: 'CRIMINAL_RECORD_DRAFT_REJECTED',
      entityType: 'criminal_record_draft',
      entityId: draft._id,
      details: {
        citizenFaydaId: draft.citizenFaydaId,
        fullName: draft.citizenSnapshot?.fullName,
        rejectionReason,
      },
      req,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};
