const { CriminalRecord } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { uploadFile } = require('../services/cloudinary.service');

exports.list = async (req, res, next) => {
  try {
    const { wantedStatus, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (wantedStatus) filter.wantedStatus = wantedStatus;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { fullName: { $regex: escaped, $options: 'i' } },
        { nationalId: { $regex: escaped, $options: 'i' } },
        { 'aliases': { $regex: escaped, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [records, total] = await Promise.all([
      CriminalRecord.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      CriminalRecord.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: records,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const record = await CriminalRecord.findById(req.params.id)
      .populate('criminalHistory.caseId', 'caseNumber crimeType status')
      .populate('associatedCases', 'caseNumber crimeType status')
      .populate('createdBy', 'fullName badgeNumber');

    if (!record) {
      return res.status(404).json({ success: false, message: 'Criminal record not found' });
    }

    await logAudit({
      userId: req.user._id,
      action: 'CRIMINAL_RECORD_VIEWED',
      entityType: 'criminal_record',
      entityId: record._id,
      details: { nationalId: record.nationalId },
      req,
    });

    res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};

exports.lookupByNationalId = async (req, res, next) => {
  try {
    const { nationalId } = req.params;
    const record = await CriminalRecord.findOne({ nationalId: nationalId.toUpperCase() })
      .populate('associatedCases', 'caseNumber crimeType status');

    await logAudit({
      userId: req.user._id,
      action: 'ID_VERIFICATION',
      entityType: 'criminal_record',
      entityId: record?._id,
      details: { nationalId, result: record?.wantedStatus || 'NOT_FOUND' },
      req,
    });

    if (!record) {
      return res.json({ success: true, data: null, message: 'No criminal record found for this ID' });
    }

    res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const allowed = ['nationalId', 'fullName', 'dateOfBirth', 'gender', 'address', 'phone', 'physicalDescription', 'photo', 'aliases', 'wantedStatus'];
    const data = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) data[f] = req.body[f]; });

    if (typeof data.physicalDescription === 'string') {
      try { data.physicalDescription = JSON.parse(data.physicalDescription); } catch { /* leave as-is */ }
    }

    if (req.file) {
      const result = await uploadFile(req.file, { folder: 'safenet/mugshots' });
      data.photo = result.url || `/uploads/photos/${req.file.filename}`;
    }

    const record = await CriminalRecord.create({
      ...data,
      createdBy: req.user._id,
    });

    await logAudit({
      userId: req.user._id,
      action: 'CRIMINAL_RECORD_CREATED',
      entityType: 'criminal_record',
      entityId: record._id,
      details: { nationalId: record.nationalId },
      req,
    });

    res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { wantedStatus, ...rest } = req.body;

    if (typeof rest.physicalDescription === 'string') {
      try { rest.physicalDescription = JSON.parse(rest.physicalDescription); } catch { /* leave as-is */ }
    }

    if (req.file) {
      const result = await uploadFile(req.file, { folder: 'safenet/mugshots' });
      rest.photo = result.url || `/uploads/photos/${req.file.filename}`;
    }

    const record = await CriminalRecord.findByIdAndUpdate(req.params.id, rest, {
      new: true,
      runValidators: true,
    });

    if (!record) {
      return res.status(404).json({ success: false, message: 'Criminal record not found' });
    }

    await logAudit({
      userId: req.user._id,
      action: 'CRIMINAL_RECORD_UPDATED',
      entityType: 'criminal_record',
      entityId: record._id,
      req,
    });

    res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};

exports.updateWantedStatus = async (req, res, next) => {
  try {
    const { wantedStatus, reason, caseId } = req.body;

    const record = await CriminalRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Criminal record not found' });
    }

    const prevStatus = record.wantedStatus;
    record.wantedStatus = wantedStatus;
    if (caseId) record.associatedCases.addToSet(caseId);
    await record.save();

    await logAudit({
      userId: req.user._id,
      action: 'WANTED_STATUS_CHANGED',
      entityType: 'criminal_record',
      entityId: record._id,
      details: { nationalId: record.nationalId, from: prevStatus, to: wantedStatus, reason },
      req,
    });

    res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};
