const { Case, CriminalRecord } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { emitCaseUpdate } = require('../config/socket');

exports.list = async (req, res, next) => {
  try {
    const { status, priority, crimeType, station, search, page = 1, limit = 20 } = req.query;
    const filter = { isDeleted: { $ne: true } };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (crimeType) filter.crimeType = crimeType;
    if (station) filter.stationId = station;
    if (search) filter.caseNumber = { $regex: search, $options: 'i' };

    // Officers/investigators only see their assigned cases
    if (['officer', 'investigator'].includes(req.user.role)) {
      filter.assignedOfficerIds = req.user._id;
    }
    // CSOs see cases from their station + unassigned public reports
    if (req.user.role === 'cso') {
      filter.$or = [
        { stationId: req.user.stationId },
        { stationId: { $exists: false } },
        { stationId: null },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [cases, total] = await Promise.all([
      Case.find(filter)
        .populate('assignedOfficerIds', 'fullName badgeNumber')
        .populate('stationId', 'name stationCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Case.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: cases,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const caseDoc = await Case.findById(req.params.id)
      .populate('assignedOfficerIds', 'fullName badgeNumber role rank')
      .populate('suspectIds', 'fullName nationalId wantedStatus photo')
      .populate('evidenceIds', 'qrCode type description status')
      .populate('personIds', 'fullName type phone')
      .populate('stationId', 'name stationCode district')
      .populate('notes.addedBy', 'fullName badgeNumber')
      .populate('createdBy', 'fullName badgeNumber');

    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = caseDoc.assignedOfficerIds.some(
        (o) => (o._id || o).toString() === req.user._id.toString()
      );
      if (!isAssigned) {
        return res.status(403).json({ success: false, message: 'You are not assigned to this case' });
      }
    }
    if (req.user.role === 'cso' && caseDoc.stationId) {
      const caseStationId = (caseDoc.stationId._id || caseDoc.stationId).toString();
      const userStationId = (req.user.stationId?._id || req.user.stationId)?.toString();
      if (userStationId && caseStationId !== userStationId) {
        return res.status(403).json({ success: false, message: 'This case belongs to another station' });
      }
    }

    res.json({ success: true, data: caseDoc });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { crimeType, description, priority, location, reporterInfo, stationId, suspectIds } = req.body;

    // Sanitize location: strip empty/invalid coordinates so the 2dsphere index doesn't reject the doc
    let sanitizedLocation = location;
    if (location) {
      const coords = location.coordinates?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2 || coords.some((c) => c == null || c === '')) {
        sanitizedLocation = { address: location.address };
      }
    }

    const caseDoc = await Case.create({
      crimeType,
      description,
      priority,
      location: sanitizedLocation,
      reporterInfo,
      suspectIds,
      status: 'registered',
      stationId: stationId || req.user.stationId,
      createdBy: req.user._id,
    });

    await logAudit({
      userId: req.user._id,
      action: 'CASE_CREATED',
      entityType: 'case',
      entityId: caseDoc._id,
      details: { caseNumber: caseDoc.caseNumber, crimeType },
      req,
    });

    res.status(201).json({ success: true, data: caseDoc });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const theCase = await Case.findById(req.params.id);
    if (!theCase) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = theCase.assignedOfficerIds.some(id => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (req.user.role === 'cso' && theCase.stationId) {
      if (theCase.stationId.toString() !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    const allowed = ['crimeType', 'description', 'priority', 'location'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const caseDoc = await Case.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, data: caseDoc });
  } catch (err) {
    next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    const caseDoc = await Case.findById(req.params.id);

    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = caseDoc.assignedOfficerIds.some(id => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (req.user.role === 'cso' && caseDoc.stationId) {
      if (caseDoc.stationId.toString() !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    const validTransitions = Case.VALID_TRANSITIONS[caseDoc.status] || [];
    if (!validTransitions.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: ${caseDoc.status} → ${status}. Allowed: ${validTransitions.join(', ')}`,
      });
    }

    // Role-based transition restrictions
    const ROLE_ALLOWED_TRANSITIONS = {
      cso: {
        pending: ['registered', 'rejected'],
      },
      investigator: {
        assigned: ['investigating'],
        investigating: ['under_review'],
      },
      commander: {
        under_review: ['pending_closure', 'investigating'],
        pending_closure: ['closed'],
      },
      admin: null, // admin can do all transitions
    };

    const allowed = ROLE_ALLOWED_TRANSITIONS[req.user.role];
    if (allowed !== null && allowed !== undefined) {
      const roleTransitions = allowed[caseDoc.status] || [];
      if (!roleTransitions.includes(status)) {
        return res.status(403).json({
          success: false,
          message: `Your role (${req.user.role}) cannot transition from ${caseDoc.status} to ${status}.`,
        });
      }
    }

    const prevStatus = caseDoc.status;
    caseDoc.status = status;
    caseDoc.notes.push({
      text: reason
        ? `Status changed: ${prevStatus} → ${status}. Reason: ${reason}`
        : `Status changed: ${prevStatus} → ${status}`,
      addedBy: req.user._id,
      type: 'status_change',
    });
    await caseDoc.save();

    await logAudit({
      userId: req.user._id,
      action: 'CASE_STATUS_CHANGED',
      entityType: 'case',
      entityId: caseDoc._id,
      details: { caseNumber: caseDoc.caseNumber, from: prevStatus, to: status, reason },
      req,
    });

    emitCaseUpdate(caseDoc, 'status_changed');

    res.json({ success: true, data: caseDoc });
  } catch (err) {
    next(err);
  }
};

exports.assign = async (req, res, next) => {
  try {
    if (!['admin', 'commander'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied. Only admin or commander can assign officers.' });
    }

    const { officerIds, notes } = req.body;

    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (req.user.role === 'cso' && caseDoc.stationId) {
      if (caseDoc.stationId.toString() !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    caseDoc.assignedOfficerIds = officerIds;
    const prevStatus = caseDoc.status;
    if (caseDoc.status === 'registered') {
      caseDoc.status = 'assigned';
    }

    const officers = await require('../models').User.find({ _id: { $in: officerIds } }).select('fullName badgeNumber').lean();
    const officerNames = officers.map(o => `${o.fullName} (${o.badgeNumber})`).join(', ');
    const noteText = notes
      ? `Officers assigned: ${officerNames}. Note: ${notes}`
      : `Officers assigned: ${officerNames}`;
    caseDoc.notes.push({ text: noteText, addedBy: req.user._id, type: 'status_change' });

    if (prevStatus !== caseDoc.status) {
      caseDoc.notes.push({
        text: `Status changed: ${prevStatus} → ${caseDoc.status}`,
        addedBy: req.user._id,
        type: 'status_change',
      });
    }
    await caseDoc.save();

    await logAudit({
      userId: req.user._id,
      action: 'CASE_ASSIGNED',
      entityType: 'case',
      entityId: caseDoc._id,
      details: { caseNumber: caseDoc.caseNumber, assignedTo: officerIds },
      req,
    });

    emitCaseUpdate(caseDoc, 'assigned');

    res.json({ success: true, data: caseDoc });
  } catch (err) {
    next(err);
  }
};

exports.addNote = async (req, res, next) => {
  try {
    const theCase = await Case.findById(req.params.id);
    if (!theCase) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = theCase.assignedOfficerIds.some(id => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (req.user.role === 'cso' && theCase.stationId) {
      if (theCase.stationId.toString() !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    const { text, type } = req.body;
    theCase.notes.push({ text, addedBy: req.user._id, type: type || 'general' });
    await theCase.save();

    res.json({ success: true, data: theCase.notes[theCase.notes.length - 1] });
  } catch (err) {
    next(err);
  }
};

exports.linkSuspects = async (req, res, next) => {
  try {
    if (!['admin', 'commander', 'investigator'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied. Only admin, commander, or investigator can link suspects.' });
    }

    const theCase = await Case.findById(req.params.id);
    if (!theCase) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (req.user.role === 'investigator') {
      const isAssigned = theCase.assignedOfficerIds.some(id => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { suspectIds } = req.body;
    const caseDoc = await Case.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { suspectIds: { $each: suspectIds } } },
      { new: true }
    ).populate('suspectIds', 'fullName nationalId wantedStatus');

    await CriminalRecord.updateMany(
      { _id: { $in: suspectIds } },
      { $addToSet: { associatedCases: req.params.id } }
    );

    res.json({ success: true, data: caseDoc.suspectIds });
  } catch (err) {
    next(err);
  }
};

exports.getTimeline = async (req, res, next) => {
  try {
    const caseDoc = await Case.findById(req.params.id)
      .select('caseNumber notes createdAt updatedAt status assignedOfficerIds stationId createdBy')
      .populate('notes.addedBy', 'fullName badgeNumber');

    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = caseDoc.assignedOfficerIds.some(id => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (req.user.role === 'cso' && caseDoc.stationId) {
      if (caseDoc.stationId.toString() !== req.user.stationId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    const timeline = caseDoc.notes
      .map((n) => ({
        _id: n._id,
        text: n.text,
        type: n.type,
        user: n.addedBy,
        createdAt: n.createdAt,
      }))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    timeline.unshift({
      _id: `created-${caseDoc._id}`,
      text: `Case ${caseDoc.caseNumber} was created`,
      type: 'status_change',
      user: caseDoc.createdBy ? await require('../models').User.findById(caseDoc.createdBy).select('fullName badgeNumber').lean() : null,
      createdAt: caseDoc.createdAt,
    });

    res.json({ success: true, data: { caseNumber: caseDoc.caseNumber, timeline } });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    if (!['admin', 'commander'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Only admin or commander can delete cases' });
    }

    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    const reason = (req.body && req.body.reason) ? String(req.body.reason).slice(0, 500) : '';

    caseDoc.isDeleted = true;
    caseDoc.deletedAt = new Date();
    caseDoc.deletedBy = req.user._id;
    caseDoc.notes.push({
      text: reason ? `Case deleted (soft). Reason: ${reason}` : 'Case deleted (soft).',
      addedBy: req.user._id,
      type: 'status_change',
    });
    await caseDoc.save();

    await logAudit({
      userId: req.user._id,
      action: 'CASE_DELETED',
      entityType: 'case',
      entityId: caseDoc._id,
      details: { caseNumber: caseDoc.caseNumber, reason },
      req,
    });

    res.json({ success: true, data: { _id: caseDoc._id, isDeleted: true } });
  } catch (err) {
    next(err);
  }
};

exports.getStats = async (req, res, next) => {
  try {
    const stats = await Case.aggregate([
      { $match: { isDeleted: { $ne: true } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const byType = await Case.aggregate([
      { $match: { isDeleted: { $ne: true } } },
      { $group: { _id: '$crimeType', count: { $sum: 1 } } },
    ]);

    const total = stats.reduce((sum, s) => sum + s.count, 0);
    const byStatus = {};
    stats.forEach((s) => { byStatus[s._id] = s.count; });
    const byCrimeType = {};
    byType.forEach((t) => { byCrimeType[t._id] = t.count; });

    res.json({ success: true, data: { total, byStatus, byCrimeType } });
  } catch (err) {
    next(err);
  }
};
