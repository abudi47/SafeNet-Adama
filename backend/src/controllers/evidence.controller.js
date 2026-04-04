const { Evidence, Case } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { uploadFile } = require('../services/cloudinary.service');

exports.list = async (req, res, next) => {
  try {
    const { caseId, status, type, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (caseId) filter.caseId = caseId;
    if (status) filter.status = status;
    if (type) filter.type = type;

    if (['officer', 'investigator'].includes(req.user.role) && !caseId) {
      const assignedCases = await Case.find({ assignedOfficerIds: req.user._id }).select('_id').lean();
      filter.caseId = { $in: assignedCases.map(c => c._id) };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [items, total] = await Promise.all([
      Evidence.find(filter)
        .populate('caseId', 'caseNumber')
        .populate('collectedBy', 'fullName badgeNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Evidence.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const evidence = await Evidence.findById(req.params.id)
      .populate('caseId', 'caseNumber crimeType assignedOfficerIds stationId')
      .populate('collectedBy', 'fullName badgeNumber')
      .populate('chainOfCustody.officerId', 'fullName badgeNumber');

    if (!evidence) {
      return res.status(404).json({ success: false, message: 'Evidence not found' });
    }

    if (evidence.caseId && ['officer', 'investigator'].includes(req.user.role)) {
      const assignedIds = (evidence.caseId.assignedOfficerIds || []).map(id => id.toString());
      if (!assignedIds.includes(req.user._id.toString())) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }
    if (evidence.caseId && req.user.role === 'cso') {
      const caseStation = evidence.caseId.stationId?.toString();
      if (caseStation && caseStation !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    await logAudit({
      userId: req.user._id,
      action: 'EVIDENCE_VIEWED',
      entityType: 'evidence',
      entityId: evidence._id,
      details: { qrCode: evidence.qrCode },
      req,
    });

    res.json({ success: true, data: evidence });
  } catch (err) {
    next(err);
  }
};

exports.scanQR = async (req, res, next) => {
  try {
    const evidence = await Evidence.findOne({ qrCode: req.params.qrCode })
      .populate('caseId', 'caseNumber crimeType status assignedOfficerIds stationId')
      .populate('collectedBy', 'fullName badgeNumber')
      .populate('chainOfCustody.officerId', 'fullName badgeNumber');

    if (!evidence) {
      return res.status(404).json({ success: false, message: 'No evidence found for this QR code' });
    }

    if (evidence.caseId && ['officer', 'investigator'].includes(req.user.role)) {
      const assignedIds = (evidence.caseId.assignedOfficerIds || []).map(id => id.toString());
      if (!assignedIds.includes(req.user._id.toString())) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }
    if (evidence.caseId && req.user.role === 'cso') {
      const caseStation = evidence.caseId.stationId?.toString();
      if (caseStation && caseStation !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    await logAudit({
      userId: req.user._id,
      action: 'EVIDENCE_QR_SCANNED',
      entityType: 'evidence',
      entityId: evidence._id,
      details: { qrCode: evidence.qrCode },
      req,
    });

    res.json({ success: true, data: evidence });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { caseId, type, description, location } = req.body;

    let mediaUrls = [];
    if (req.files?.length) {
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const uploadResults = await Promise.all(
        req.files.map((f) => uploadFile(f, { folder: 'safenet/evidence' }))
      );
      mediaUrls = uploadResults.map((r) =>
        r.source === 'cloudinary' ? r.url : `${baseUrl}/uploads/evidence/${r.publicId}`
      );
    } else if (req.body.mediaUrls) {
      mediaUrls = Array.isArray(req.body.mediaUrls) ? req.body.mediaUrls : [req.body.mediaUrls];
    }

    const evidence = await Evidence.create({
      caseId,
      type,
      description,
      location: location ? JSON.parse(typeof location === 'string' ? location : JSON.stringify(location)) : undefined,
      mediaUrls,
      collectedBy: req.user._id,
    });

    await Case.findByIdAndUpdate(caseId, {
      $addToSet: { evidenceIds: evidence._id },
      $push: {
        notes: {
          text: `Evidence uploaded: ${type}${description ? ' — ' + description : ''} (${mediaUrls.length} file${mediaUrls.length !== 1 ? 's' : ''})`,
          type: 'evidence_note',
          addedBy: req.user._id,
        },
      },
    });

    await logAudit({
      userId: req.user._id,
      action: 'EVIDENCE_COLLECTED',
      entityType: 'evidence',
      entityId: evidence._id,
      details: { qrCode: evidence.qrCode, type, caseId },
      req,
    });

    res.status(201).json({ success: true, data: evidence });
  } catch (err) {
    next(err);
  }
};

exports.transfer = async (req, res, next) => {
  try {
    const { toOfficerId, reason, action } = req.body;

    const evidence = await Evidence.findById(req.params.id).populate('caseId', 'assignedOfficerIds stationId');
    if (!evidence) {
      return res.status(404).json({ success: false, message: 'Evidence not found' });
    }

    if (evidence.caseId && ['officer', 'investigator'].includes(req.user.role)) {
      const assignedIds = (evidence.caseId.assignedOfficerIds || []).map(id => id.toString());
      if (!assignedIds.includes(req.user._id.toString())) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }
    if (evidence.caseId && req.user.role === 'cso') {
      const caseStation = evidence.caseId.stationId?.toString();
      if (caseStation && caseStation !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    evidence.chainOfCustody.push({
      officerId: toOfficerId,
      action: action || 'transferred',
      timestamp: new Date(),
      notes: reason,
    });

    if (action === 'transferred_to_lab') evidence.status = 'in_analysis';
    else if (action === 'returned_from_lab') evidence.status = 'in_storage';
    else if (action === 'sent_to_court') evidence.status = 'in_court';

    await evidence.save();

    await logAudit({
      userId: req.user._id,
      action: 'EVIDENCE_TRANSFERRED',
      entityType: 'evidence',
      entityId: evidence._id,
      details: { qrCode: evidence.qrCode, toOfficerId, action },
      req,
    });

    res.json({ success: true, data: evidence });
  } catch (err) {
    next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const evidence = await Evidence.findById(req.params.id).populate('caseId', 'assignedOfficerIds stationId');
    if (!evidence) {
      return res.status(404).json({ success: false, message: 'Evidence not found' });
    }

    if (evidence.caseId && ['officer', 'investigator'].includes(req.user.role)) {
      const assignedIds = (evidence.caseId.assignedOfficerIds || []).map(id => id.toString());
      if (!assignedIds.includes(req.user._id.toString())) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }
    if (evidence.caseId && req.user.role === 'cso') {
      const caseStation = evidence.caseId.stationId?.toString();
      if (caseStation && caseStation !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    evidence.status = status;
    await evidence.save();

    await logAudit({
      userId: req.user._id,
      action: 'EVIDENCE_STATUS_UPDATED',
      entityType: 'evidence',
      entityId: evidence._id,
      details: { qrCode: evidence.qrCode, newStatus: status },
      req,
    });

    res.json({ success: true, data: evidence });
  } catch (err) {
    next(err);
  }
};
