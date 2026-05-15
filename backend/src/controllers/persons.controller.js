const mongoose = require('mongoose');
const { Person, Case } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { uploadFile } = require('../services/cloudinary.service');

/** FormData / JSON may send one id as a string, many as an array, or comma-separated. */
function normalizeCaseIds(raw) {
  if (raw == null || raw === '') return [];
  const parts = [];
  if (Array.isArray(raw)) {
    for (const x of raw) {
      if (x == null || x === '') continue;
      if (Array.isArray(x)) parts.push(...normalizeCaseIds(x));
      else if (typeof x === 'string') parts.push(...x.split(',').map((s) => s.trim()).filter(Boolean));
      else parts.push(String(x));
    }
  } else if (typeof raw === 'string') {
    parts.push(...raw.split(',').map((s) => s.trim()).filter(Boolean));
  } else {
    parts.push(String(raw));
  }
  const unique = [...new Set(parts)].filter((id) => mongoose.Types.ObjectId.isValid(id));
  return unique.map((id) => new mongoose.Types.ObjectId(id));
}

exports.list = async (req, res, next) => {
  try {
    const { type, search, page = 1, limit = 20 } = req.query;
    const andParts = [{ isDeleted: { $ne: true } }];
    if (type) andParts.push({ type });
    if (search) andParts.push({ fullName: { $regex: search, $options: 'i' } });

    if (req.query.caseId) {
      const cid = String(req.query.caseId).trim();
      if (!mongoose.Types.ObjectId.isValid(cid)) {
        return res.status(400).json({ success: false, message: 'Invalid caseId' });
      }
      const oid = new mongoose.Types.ObjectId(cid);
      const linkedViaPersonDoc = { caseIds: { $in: [oid, cid] } };

      const caseDoc = await Case.findById(oid).select('personIds').lean();
      const pidRefs = (caseDoc?.personIds || [])
        .map((id) => (id && id.toString ? id.toString() : String(id)))
        .filter((id) => mongoose.Types.ObjectId.isValid(id));
      const uniquePid = [...new Set(pidRefs)];
      const linkedViaCaseDoc =
        uniquePid.length > 0
          ? { _id: { $in: uniquePid.map((id) => new mongoose.Types.ObjectId(id)) } }
          : null;

      andParts.push(linkedViaCaseDoc ? { $or: [linkedViaPersonDoc, linkedViaCaseDoc] } : linkedViaPersonDoc);
    }

    const filter = andParts.length === 1 ? andParts[0] : { $and: andParts };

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

    if (!person || person.isDeleted) return res.status(404).json({ success: false, message: 'Person not found' });
    res.json({ success: true, data: person });
  } catch (err) {
    next(err);
  }
};

exports.lookupByNationalId = async (req, res, next) => {
  try {
    const persons = await Person.find({
      nationalId: req.params.nationalId.toUpperCase(),
      isDeleted: { $ne: true },
    }).populate('caseIds', 'caseNumber crimeType status');

    res.json({ success: true, data: persons });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    if (!['admin', 'commander'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Only admin or commander can delete person records' });
    }

    const person = await Person.findById(req.params.id);
    if (!person || person.isDeleted) {
      return res.status(404).json({ success: false, message: 'Person not found' });
    }

    person.isDeleted = true;
    person.deletedAt = new Date();
    person.deletedBy = req.user._id;
    await person.save();

    await logAudit({
      userId: req.user._id,
      action: 'PERSON_DELETED',
      entityType: 'person',
      entityId: person._id,
      details: {
        fullName: person.fullName,
        type: person.type,
        affectedCaseIds: (person.caseIds || []).map((id) => id.toString()),
      },
      req,
    });

    res.json({ success: true, data: { _id: person._id, isDeleted: true } });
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
    if (body.caseIds === undefined && req.body.linkedCases !== undefined) {
      body.caseIds = req.body.linkedCases;
    }

    if (req.file) {
      const result = await uploadFile(req.file, { folder: 'safenet/persons' });
      body.photo = result.url || `/uploads/photos/${req.file.filename}`;
    }

    if (body.caseIds !== undefined) {
      body.caseIds = normalizeCaseIds(body.caseIds);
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
      details: {
        fullName: person.fullName,
        type: person.type,
        affectedCaseIds: (person.caseIds || []).map((id) => id.toString()),
      },
      req,
    });

    res.status(201).json({ success: true, data: person });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const existing = await Person.findById(req.params.id);
    if (!existing || existing.isDeleted) {
      return res.status(404).json({ success: false, message: 'Person not found' });
    }

    const allowed = ['fullName', 'phone', 'address', 'photo', 'statement', 'type', 'caseIds'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (req.file) {
      const result = await uploadFile(req.file, { folder: 'safenet/persons' });
      updates.photo = result.url || `/uploads/photos/${req.file.filename}`;
    }

    if (updates.caseIds !== undefined) {
      updates.caseIds = normalizeCaseIds(updates.caseIds);
    }

    const oldCaseIds = new Set((existing.caseIds || []).map((id) => id.toString()));

    const person = await Person.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!person) return res.status(404).json({ success: false, message: 'Person not found' });

    let affectedCaseIdsForAudit;
    if (updates.caseIds !== undefined) {
      const newCaseIds = new Set((person.caseIds || []).map((id) => id.toString()));
      const removed = [...oldCaseIds].filter((id) => !newCaseIds.has(id));
      const added = [...newCaseIds].filter((id) => !oldCaseIds.has(id));
      if (removed.length) {
        await Case.updateMany(
          { _id: { $in: removed.map((id) => new mongoose.Types.ObjectId(id)) } },
          { $pull: { personIds: person._id } }
        );
      }
      if (added.length) {
        await Case.updateMany(
          { _id: { $in: added.map((id) => new mongoose.Types.ObjectId(id)) } },
          { $addToSet: { personIds: person._id } }
        );
      }
      affectedCaseIdsForAudit = [...new Set([...added, ...removed, ...newCaseIds])];
    }

    const auditDetails = { updatedFields: Object.keys(updates) };
    if (affectedCaseIdsForAudit !== undefined) {
      auditDetails.affectedCaseIds = affectedCaseIdsForAudit;
    }

    await logAudit({
      userId: req.user._id,
      action: 'PERSON_UPDATED',
      entityType: 'person',
      entityId: person._id,
      details: auditDetails,
      req,
    });

    res.json({ success: true, data: person });
  } catch (err) {
    next(err);
  }
};
