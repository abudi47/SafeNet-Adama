const { Case, CasePersonLink, CriminalRecordDraft } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { getCitizenByFaydaId, getCitizenByFnNumber } = require('../services/fayda.service');
const { uploadFile } = require('../services/cloudinary.service');

// ---------------------------------------------------------------------------
// Access helpers — reuse the same station-scope logic as cases.controller
// ---------------------------------------------------------------------------

function getCaseStationId(caseDoc) {
  if (!caseDoc?.stationId) return null;
  return (caseDoc.stationId._id || caseDoc.stationId).toString();
}

function getUserStationId(user) {
  if (!user?.stationId) return null;
  return (user.stationId._id || user.stationId).toString();
}

/**
 * Verify the requesting user may interact with this case.
 * Returns an error object { status, message } or null if allowed.
 */
function checkCaseAccess(req, caseDoc) {
  if (req.user.role === 'admin') return null;

  const caseStation = getCaseStationId(caseDoc);
  const userStation = getUserStationId(req.user);

  if (caseStation && userStation && caseStation !== userStation) {
    return { status: 403, message: 'This case belongs to another station.' };
  }

  if (['officer', 'investigator'].includes(req.user.role)) {
    const isAssigned = (caseDoc.assignedOfficerIds || []).some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (!isAssigned) {
      return { status: 403, message: 'You are not assigned to this case.' };
    }
  }

  return null;
}

/**
 * Fetch citizen data from the National ID Service using either faydaId or fnNumber.
 * Returns null (with no throw) if the citizen is not found.
 */
async function fetchCitizenFromNid(faydaId, fnNumber) {
  if (faydaId) return getCitizenByFaydaId(faydaId);
  if (fnNumber) return getCitizenByFnNumber(fnNumber);
  return null;
}

/**
 * Build the citizenSnapshot object from a NID service citizen record.
 */
function buildSnapshot(citizen) {
  if (!citizen) return {};
  return {
    fullName: citizen.fullName,
    dateOfBirth: citizen.dateOfBirth,
    gender: citizen.gender,
    phone: citizen.phone,
    email: citizen.email,
    photo: citizen.photo,
    nationality: citizen.nationality,
    address: citizen.address || {},
  };
}

// ---------------------------------------------------------------------------
// POST /api/cases/:caseId/persons
// Link a citizen (from NID service) to a case
// ---------------------------------------------------------------------------
exports.linkPerson = async (req, res, next) => {
  try {
    const { caseId } = req.params;
    const {
      citizenFaydaId,
      citizenFnNumber,
      relationshipType,
      customRole,
      notes,
      evidenceReferences,
      suspectPriority,
    } = req.body;

    if (!citizenFaydaId && !citizenFnNumber) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one of: citizenFaydaId or citizenFnNumber.',
      });
    }

    const caseDoc = await Case.findById(caseId).select('stationId assignedOfficerIds status isDeleted').lean();
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found.' });
    }

    const accessError = checkCaseAccess(req, caseDoc);
    if (accessError) {
      return res.status(accessError.status).json({ success: false, message: accessError.message });
    }

    // Fetch citizen data from NID service to build the snapshot
    const citizen = await fetchCitizenFromNid(citizenFaydaId, citizenFnNumber);
    if (!citizen) {
      return res.status(404).json({
        success: false,
        message: 'Citizen not found in the National ID Service. Verify the Fayda ID or FN Number.',
      });
    }

    const link = await CasePersonLink.create({
      caseId,
      citizenFaydaId: citizen.faydaId || citizenFaydaId,
      citizenFnNumber: citizen.fnNumber || citizenFnNumber,
      citizenSnapshot: buildSnapshot(citizen),
      relationshipType,
      customRole: relationshipType === 'other' ? customRole : undefined,
      notes,
      evidenceReferences,
      suspectPriority: relationshipType === 'suspect' ? (suspectPriority || 'low') : undefined,
      suspectStatus: relationshipType === 'suspect' ? 'under_investigation' : undefined,
      linkedByOfficerId: req.user._id,
    });

    await logAudit({
      userId: req.user._id,
      action: relationshipType === 'suspect' ? 'SUSPECT_LINKED' : 'PERSON_LINKED',
      entityType: 'case_person_link',
      entityId: link._id,
      details: {
        caseId,
        citizenFaydaId: link.citizenFaydaId,
        citizenFnNumber: link.citizenFnNumber,
        fullName: citizen.fullName,
        relationshipType,
        suspectPriority: link.suspectPriority,
      },
      req,
    });

    res.status(201).json({ success: true, data: link });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /api/cases/:caseId/persons
// List all linked persons for a case
// ---------------------------------------------------------------------------
exports.listLinks = async (req, res, next) => {
  try {
    const { caseId } = req.params;
    const { relationshipType, suspectPriority, suspectStatus } = req.query;

    const caseDoc = await Case.findById(caseId).select('stationId assignedOfficerIds isDeleted').lean();
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found.' });
    }

    const accessError = checkCaseAccess(req, caseDoc);
    if (accessError) {
      return res.status(accessError.status).json({ success: false, message: accessError.message });
    }

    const filter = { caseId };
    if (relationshipType) filter.relationshipType = relationshipType;
    if (suspectPriority) filter.suspectPriority = suspectPriority;
    if (suspectStatus) filter.suspectStatus = suspectStatus;

    const links = await CasePersonLink.find(filter)
      .populate('linkedByOfficerId', 'fullName badgeNumber')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: links, total: links.length });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /api/cases/:caseId/persons/:linkId
// Get a single link
// ---------------------------------------------------------------------------
exports.getLinkById = async (req, res, next) => {
  try {
    const { caseId, linkId } = req.params;

    const link = await CasePersonLink.findOne({ _id: linkId, caseId })
      .populate('linkedByOfficerId', 'fullName badgeNumber')
      .lean();

    if (!link) {
      return res.status(404).json({ success: false, message: 'Case person link not found.' });
    }

    res.json({ success: true, data: link });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// PUT /api/cases/:caseId/persons/:linkId
// Update notes, customRole, evidenceReferences
// ---------------------------------------------------------------------------
exports.updateLink = async (req, res, next) => {
  try {
    const { caseId, linkId } = req.params;
    const { notes, customRole, evidenceReferences } = req.body;

    const caseDoc = await Case.findById(caseId).select('stationId assignedOfficerIds isDeleted').lean();
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found.' });
    }

    const accessError = checkCaseAccess(req, caseDoc);
    if (accessError) {
      return res.status(accessError.status).json({ success: false, message: accessError.message });
    }

    const update = {};
    if (notes !== undefined) update.notes = notes;
    if (customRole !== undefined) update.customRole = customRole;
    if (evidenceReferences !== undefined) update.evidenceReferences = evidenceReferences;

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ success: false, message: 'No updatable fields provided.' });
    }

    const link = await CasePersonLink.findOneAndUpdate(
      { _id: linkId, caseId },
      { $set: update },
      { new: true, runValidators: true }
    )
      .populate('linkedByOfficerId', 'fullName badgeNumber')
      .lean();

    if (!link) {
      return res.status(404).json({ success: false, message: 'Case person link not found.' });
    }

    res.json({ success: true, data: link });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// PUT /api/cases/:caseId/persons/:linkId/suspect
// Promote/update suspect classification (priority + status)
// ---------------------------------------------------------------------------
exports.updateSuspectClassification = async (req, res, next) => {
  try {
    const { caseId, linkId } = req.params;
    const { suspectPriority, suspectStatus, notes } = req.body;

    if (!suspectPriority && !suspectStatus) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one of: suspectPriority or suspectStatus.',
      });
    }

    const caseDoc = await Case.findById(caseId).select('stationId assignedOfficerIds isDeleted').lean();
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found.' });
    }

    const accessError = checkCaseAccess(req, caseDoc);
    if (accessError) {
      return res.status(accessError.status).json({ success: false, message: accessError.message });
    }

    const existing = await CasePersonLink.findOne({ _id: linkId, caseId }).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Case person link not found.' });
    }

    if (existing.relationshipType !== 'suspect') {
      return res.status(400).json({
        success: false,
        message: 'Suspect classification can only be set on links with relationshipType = "suspect".',
      });
    }

    const update = {};
    if (suspectPriority) update.suspectPriority = suspectPriority;
    if (suspectStatus) update.suspectStatus = suspectStatus;
    if (notes !== undefined) update.notes = notes;

    // Only one main / final per case — demote previous holder(s)
    if (suspectPriority === 'main' || suspectPriority === 'final') {
      await CasePersonLink.updateMany(
        {
          caseId,
          relationshipType: 'suspect',
          _id: { $ne: linkId },
          suspectPriority,
          isDeleted: { $ne: true },
        },
        { $set: { suspectPriority: suspectPriority === 'final' ? 'main' : 'high' } }
      );
    }

    const link = await CasePersonLink.findOneAndUpdate(
      { _id: linkId, caseId },
      { $set: update },
      { new: true, runValidators: true }
    )
      .populate('linkedByOfficerId', 'fullName badgeNumber')
      .lean();

    const auditAction =
      suspectPriority && suspectPriority !== existing.suspectPriority
        ? 'SUSPECT_PRIORITY_CHANGED'
        : 'SUSPECT_STATUS_CHANGED';

    await logAudit({
      userId: req.user._id,
      action: auditAction,
      entityType: 'case_person_link',
      entityId: link._id,
      details: {
        caseId,
        citizenFaydaId: link.citizenFaydaId,
        fullName: link.citizenSnapshot?.fullName,
        previousPriority: existing.suspectPriority,
        newPriority: suspectPriority || existing.suspectPriority,
        previousStatus: existing.suspectStatus,
        newStatus: suspectStatus || existing.suspectStatus,
        notes,
      },
      req,
    });

    res.json({ success: true, data: link });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// POST /api/cases/:caseId/persons/:linkId/draft
// Create a criminal record draft for a final/main suspect
// ---------------------------------------------------------------------------
exports.createDraft = async (req, res, next) => {
  try {
    const { caseId, linkId } = req.params;
    const { charges, crimeTypes, evidenceSummary, notes } = req.body;

    if (!['admin', 'commander', 'investigator', 'officer'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only investigators, officers, commanders, and admins can create criminal record drafts.',
      });
    }

    const caseDoc = await Case.findById(caseId).select('stationId assignedOfficerIds isDeleted crimeType status').lean();
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found.' });
    }

    const accessError = checkCaseAccess(req, caseDoc);
    if (accessError) {
      return res.status(accessError.status).json({ success: false, message: accessError.message });
    }

    // Official records are created only after commander approval; drafts may be prepared before closure
    const link = await CasePersonLink.findOne({ _id: linkId, caseId }).lean();
    if (!link) {
      return res.status(404).json({ success: false, message: 'Case person link not found.' });
    }

    if (link.relationshipType !== 'suspect') {
      return res.status(400).json({
        success: false,
        message: 'Criminal record drafts can only be created for suspects.',
      });
    }

    if (!['main', 'final'].includes(link.suspectPriority)) {
      return res.status(400).json({
        success: false,
        message: `Suspect must be promoted to "main" or "final" priority before creating a criminal record draft. Current priority: ${link.suspectPriority}.`,
      });
    }

    // Check for an existing pending draft for this citizen on this case
    const existingDraft = await CriminalRecordDraft.findOne({
      caseId,
      citizenFaydaId: link.citizenFaydaId,
      status: 'pending',
    }).lean();

    if (existingDraft) {
      return res.status(409).json({
        success: false,
        message: 'A pending criminal record draft already exists for this suspect on this case.',
        data: { draftId: existingDraft._id },
      });
    }

    const draft = await CriminalRecordDraft.create({
      caseId,
      casePersonLinkId: linkId,
      citizenFaydaId: link.citizenFaydaId,
      citizenFnNumber: link.citizenFnNumber,
      citizenSnapshot: link.citizenSnapshot,
      recommendedByOfficerId: req.user._id,
      charges: charges || [],
      crimeTypes: crimeTypes || [caseDoc.crimeType],
      evidenceSummary,
      notes,
    });

    await logAudit({
      userId: req.user._id,
      action: 'CRIMINAL_RECORD_DRAFT_CREATED',
      entityType: 'criminal_record_draft',
      entityId: draft._id,
      details: {
        caseId,
        citizenFaydaId: link.citizenFaydaId,
        fullName: link.citizenSnapshot?.fullName,
        suspectPriority: link.suspectPriority,
        charges,
      },
      req,
    });

    res.status(201).json({ success: true, data: draft });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// PUT /api/cases/:caseId/persons/:linkId/mugshot
// Upload or replace investigation mugshot (suspects)
// ---------------------------------------------------------------------------
exports.uploadMugshot = async (req, res, next) => {
  try {
    const { caseId, linkId } = req.params;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded. Use field name "mugshot".' });
    }

    const caseDoc = await Case.findById(caseId).select('stationId assignedOfficerIds isDeleted').lean();
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found.' });
    }

    const accessError = checkCaseAccess(req, caseDoc);
    if (accessError) {
      return res.status(accessError.status).json({ success: false, message: accessError.message });
    }

    const existing = await CasePersonLink.findOne({ _id: linkId, caseId }).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Case person link not found.' });
    }

    if (existing.relationshipType !== 'suspect') {
      return res.status(400).json({
        success: false,
        message: 'Mugshots can only be added for suspects.',
      });
    }

    const result = await uploadFile(req.file, { folder: 'safenet/mugshots' });
    const mugshotUrl = result.url || `/uploads/photos/${req.file.filename}`;

    const link = await CasePersonLink.findOneAndUpdate(
      { _id: linkId, caseId },
      { $set: { mugshotUrl } },
      { new: true, runValidators: true }
    )
      .populate('linkedByOfficerId', 'fullName badgeNumber')
      .lean();

    await logAudit({
      userId: req.user._id,
      action: 'SUSPECT_MUGSHOT_UPLOADED',
      entityType: 'case_person_link',
      entityId: link._id,
      details: {
        caseId,
        citizenFaydaId: link.citizenFaydaId,
        fullName: link.citizenSnapshot?.fullName,
        mugshotUrl,
      },
      req,
    });

    res.json({ success: true, data: link });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// DELETE /api/cases/:caseId/persons/:linkId/mugshot
// Remove mugshot image URL from link (does not delete Cloudinary asset)
// ---------------------------------------------------------------------------
exports.removeMugshot = async (req, res, next) => {
  try {
    const { caseId, linkId } = req.params;

    const caseDoc = await Case.findById(caseId).select('stationId assignedOfficerIds isDeleted').lean();
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found.' });
    }

    const accessError = checkCaseAccess(req, caseDoc);
    if (accessError) {
      return res.status(accessError.status).json({ success: false, message: accessError.message });
    }

    const link = await CasePersonLink.findOneAndUpdate(
      { _id: linkId, caseId, relationshipType: 'suspect' },
      { $unset: { mugshotUrl: 1 } },
      { new: true }
    ).lean();

    if (!link) {
      return res.status(404).json({ success: false, message: 'Suspect link not found.' });
    }

    res.json({ success: true, data: link });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// DELETE /api/cases/:caseId/persons/:linkId
// Soft-delete a case person link
// ---------------------------------------------------------------------------
exports.removeLink = async (req, res, next) => {
  try {
    const { caseId, linkId } = req.params;

    if (!['admin', 'commander', 'investigator'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only investigators, commanders, and admins can remove person links.',
      });
    }

    const caseDoc = await Case.findById(caseId).select('stationId assignedOfficerIds isDeleted').lean();
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found.' });
    }

    const accessError = checkCaseAccess(req, caseDoc);
    if (accessError) {
      return res.status(accessError.status).json({ success: false, message: accessError.message });
    }

    const link = await CasePersonLink.findOneAndUpdate(
      { _id: linkId, caseId },
      { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id } },
      { new: true }
    ).lean();

    if (!link) {
      return res.status(404).json({ success: false, message: 'Case person link not found.' });
    }

    await logAudit({
      userId: req.user._id,
      action: 'PERSON_UNLINKED',
      entityType: 'case_person_link',
      entityId: link._id,
      details: {
        caseId,
        citizenFaydaId: link.citizenFaydaId,
        fullName: link.citizenSnapshot?.fullName,
        relationshipType: link.relationshipType,
      },
      req,
    });

    res.json({ success: true, message: 'Person link removed from case.' });
  } catch (err) {
    next(err);
  }
};
