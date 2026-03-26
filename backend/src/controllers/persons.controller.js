const { Person, Case } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { uploadFile } = require('../services/cloudinary.service');

exports.list = async (req, res, next) => {
  try {
    const { type, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (search) filter.fullName = { $regex: search, $options: 'i' };
    if (req.query.caseId) filter.caseIds = req.query.caseId;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [persons, total] = await Promise.all([
      Person.find(filter)
        .populate('caseIds', 'caseNumber crimeType status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Person.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: persons,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const person = await Person.findById(req.params.id)
      .populate('caseIds', 'caseNumber crimeType status');

    if (!person) return res.status(404).json({ success: false, message: 'Person not found' });
    res.json({ success: true, data: person });
  } catch (err) {
    next(err);
  }
};

exports.lookupByNationalId = async (req, res, next) => {
  try {
    const persons = await Person.find({ nationalId: req.params.nationalId.toUpperCase() })
      .populate('caseIds', 'caseNumber crimeType status');

    res.json({ success: true, data: persons });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const allowed = ['fullName', 'nationalId', 'type', 'phone', 'address', 'photo', 'statement', 'caseIds'];
    const body = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) body[key] = req.body[key];
    }

    if (req.file) {
      const result = await uploadFile(req.file, { folder: 'safenet/persons' });
      body.photo = result.url || `/uploads/photos/${req.file.filename}`;
    }

    const person = await Person.create(body);

    if (person.caseIds?.length) {
      await Case.updateMany(
        { _id: { $in: person.caseIds } },
        { $addToSet: { personIds: person._id } }
      );
    }

    await logAudit({
      userId: req.user._id,
      action: 'PERSON_CREATED',
      entityType: 'person',
      entityId: person._id,
      details: { fullName: person.fullName, type: person.type },
      req,
    });

    res.status(201).json({ success: true, data: person });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const allowed = ['fullName', 'phone', 'address', 'photo', 'statement', 'type', 'caseIds'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (req.file) {
      const result = await uploadFile(req.file, { folder: 'safenet/persons' });
      updates.photo = result.url || `/uploads/photos/${req.file.filename}`;
    }

    const person = await Person.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!person) return res.status(404).json({ success: false, message: 'Person not found' });

    await logAudit({
      userId: req.user._id,
      action: 'PERSON_UPDATED',
      entityType: 'person',
      entityId: person._id,
      details: { updatedFields: Object.keys(updates) },
      req,
    });

    res.json({ success: true, data: person });
  } catch (err) {
    next(err);
  }
};
