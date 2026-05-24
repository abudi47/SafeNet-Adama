const { Case, CriminalRecord, AuditLog, Station } = require('../models');
const { resolveCaseLocation } = require('../utils/caseLocation');
const { logAudit } = require('../middleware/auditLogger');
const { emitCaseUpdate } = require('../config/socket');
const { sendCaseStatusUpdate } = require('../services/email.service');
const { notifyStaffAssignment, notifyStaffStatusChange } = require('../services/caseStaffEmail.service');
const { deferPostResponse } = require('../utils/deferPostResponse');

// Roles whose access is bounded to their own station. Admin is intentionally absent
// (full cross-station access); officer/investigator have an additional assignment check.
const STATION_BOUND_ROLES = ['cso', 'commander', 'officer', 'investigator'];

function getCaseStationId(caseDoc) {
  if (!caseDoc?.stationId) return null;
  return (caseDoc.stationId._id || caseDoc.stationId).toString();
}

function getUserStationId(user) {
  if (!user?.stationId) return null;
  return (user.stationId._id || user.stationId).toString();
}

function enforceStationScope(req, caseDoc) {
  if (req.user.role === 'admin') return null;
  if (!STATION_BOUND_ROLES.includes(req.user.role)) return null;

  const caseStationId = getCaseStationId(caseDoc);
  const userStationId = getUserStationId(req.user);

  if (!caseStationId) {
    return { status: 403, message: 'This case is not assigned to a station.' };
  }
  if (!userStationId || caseStationId !== userStationId) {
    return { status: 403, message: 'This case belongs to another station.' };
  }
  return null;
}

exports.list = async (req, res, next) => {
  try {
    const { status, priority, crimeType, station, search, page = 1, limit = 20 } = req.query;
    const filter = { isDeleted: { $ne: true } };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (crimeType) filter.crimeType = crimeType;
    if (search) filter.caseNumber = { $regex: search, $options: 'i' };

    // Station scoping: only admin can use the `station` query param to look across stations.
    if (req.user.role === 'admin') {
      if (station) filter.stationId = station;
    } else if (STATION_BOUND_ROLES.includes(req.user.role)) {
      const userStationId = getUserStationId(req.user);
      if (!userStationId) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to a station.',
        });
      }
      filter.stationId = userStationId;

      // Officers/investigators are further restricted to cases they're assigned to.
      if (['officer', 'investigator'].includes(req.user.role)) {
        filter.assignedOfficerIds = req.user._id;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    // List view only needs summary fields. Skipping notes/mediaUrls/description/reporterInfo
    // dramatically reduces payload size when stations have hundreds of cases.
    const LIST_FIELDS =
      'caseNumber crimeType status priority stationId assignedOfficerIds createdAt updatedAt';

    const [cases, total] = await Promise.all([
      Case.find(filter)
        .select(LIST_FIELDS)
        .populate('assignedOfficerIds', 'fullName badgeNumber')
        .populate('stationId', 'name stationCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Case.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: cases,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    // PERFORMANCE: Use lean() for read-only operation
    const caseDoc = await Case.findById(req.params.id)
      .populate('assignedOfficerIds', 'fullName badgeNumber role rank')
      .populate('suspectIds', 'fullName nationalId wantedStatus photo')
      .populate('evidenceIds', 'qrCode type description status')
      .populate('personIds', 'fullName type phone')
      .populate('stationId', 'name stationCode district')
      .populate('notes.addedBy', 'fullName badgeNumber')
      .populate('createdBy', 'fullName badgeNumber')
      .lean();

    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    const stationDenied = enforceStationScope(req, caseDoc);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = caseDoc.assignedOfficerIds.some(
        (o) => (o._id || o).toString() === req.user._id.toString()
      );
      if (!isAssigned) {
        return res.status(403).json({ success: false, message: 'You are not assigned to this case' });
      }
    }

    res.json({ success: true, data: caseDoc });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { crimeType, description, priority, location, reporterInfo, stationId, suspectIds, coordinates } =
      req.body;

    const resolvedStationId = stationId || req.user.stationId;
    let station = null;
    if (resolvedStationId) {
      station = await Station.findById(resolvedStationId)
        .select('name district coordinates')
        .lean();
    }

    const { location: resolvedLocation } = resolveCaseLocation({
      location,
      coordinates,
      station,
    });

    const caseDoc = await Case.create({
      crimeType,
      description,
      priority,
      location: resolvedLocation,
      reporterInfo,
      suspectIds,
      status: 'registered',
      stationId: resolvedStationId,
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

    const stationDenied = enforceStationScope(req, theCase);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = theCase.assignedOfficerIds.some(id => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const allowed = ['crimeType', 'description', 'priority', 'location'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (updates.location !== undefined) {
      const station = theCase.stationId
        ? await Station.findById(theCase.stationId).select('name district coordinates').lean()
        : null;
      const { location: resolvedLocation } = resolveCaseLocation({
        location: updates.location,
        coordinates: req.body.coordinates,
        station,
      });
      updates.location = resolvedLocation;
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
    const existing = await Case.findById(req.params.id)
      .select('status stationId assignedOfficerIds caseNumber crimeType reporterInfo')
      .lean();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    const stationDenied = enforceStationScope(req, existing);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = existing.assignedOfficerIds.some((id) => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const validTransitions = Case.VALID_TRANSITIONS[existing.status] || [];
    if (!validTransitions.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: ${existing.status} → ${status}. Allowed: ${validTransitions.join(', ')}`,
      });
    }

    const ROLE_ALLOWED_TRANSITIONS = {
      cso: {
        pending: ['registered', 'rejected'],
      },
      officer: {
        assigned: ['investigating'],
        investigating: ['under_review'],
      },
      investigator: {
        assigned: ['investigating'],
        investigating: ['under_review'],
      },
      commander: {
        under_review: ['pending_closure', 'investigating'],
        pending_closure: ['closed'],
      },
      admin: null,
    };

    const allowed = ROLE_ALLOWED_TRANSITIONS[req.user.role];
    if (allowed !== null && allowed !== undefined) {
      const roleTransitions = allowed[existing.status] || [];
      if (!roleTransitions.includes(status)) {
        return res.status(403).json({
          success: false,
          message: `Your role (${req.user.role}) cannot transition from ${existing.status} to ${status}.`,
        });
      }
    }

    const prevStatus = existing.status;
    const noteEntry = {
      text: reason
        ? `Status changed: ${prevStatus} → ${status}. Reason: ${reason}`
        : `Status changed: ${prevStatus} → ${status}`,
      addedBy: req.user._id,
      type: 'status_change',
    };

    const caseDoc = await Case.findByIdAndUpdate(
      req.params.id,
      { $set: { status }, $push: { notes: noteEntry } },
      { new: true, runValidators: true }
    );

    emitCaseUpdate(caseDoc, 'status_changed');

    res.json({ success: true, data: caseDoc });

    deferPostResponse(async () => {
      await Promise.allSettled([
        logAudit({
          userId: req.user._id,
          action: 'CASE_STATUS_CHANGED',
          entityType: 'case',
          entityId: caseDoc._id,
          details: { caseNumber: caseDoc.caseNumber, from: prevStatus, to: status, reason },
          req,
        }),
        notifyStaffStatusChange(caseDoc, {
          previousStatus: prevStatus,
          newStatus: status,
          reason,
          actingUser: req.user,
        }),
        existing.reporterInfo?.email
          ? sendCaseStatusUpdate({
              to: existing.reporterInfo.email,
              reporterName: existing.reporterInfo.name,
              caseNumber: caseDoc.caseNumber,
              previousStatus: prevStatus,
              newStatus: status,
              reason,
            }).then((emailResult) => {
              if (!emailResult.sent) {
                console.warn(
                  `[Email] case status update not sent for ${caseDoc.caseNumber}: ${emailResult.reason || 'unknown-reason'}`
                );
              }
            })
          : Promise.resolve(),
      ]);
    });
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

    const stationDenied = enforceStationScope(req, caseDoc);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
    }

    // Defense-in-depth: every officer being assigned must belong to the case's station
    // (admins may assign any officer; commanders can only stay within their station).
    if (req.user.role !== 'admin' && officerIds?.length) {
      const targets = await require('../models').User.find({ _id: { $in: officerIds } }).select('stationId').lean();
      const caseStationId = getCaseStationId(caseDoc);
      const cross = targets.find((u) => (u.stationId?.toString() || null) !== caseStationId);
      if (cross) {
        return res.status(400).json({
          success: false,
          message: 'All assigned officers must belong to the same station as the case.',
        });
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

    emitCaseUpdate(caseDoc, 'assigned');

    res.json({ success: true, data: caseDoc });

    const reporterEmail = caseDoc.reporterInfo?.email;
    const reporterName = caseDoc.reporterInfo?.name;
    deferPostResponse(async () => {
      await Promise.allSettled([
        logAudit({
          userId: req.user._id,
          action: 'CASE_ASSIGNED',
          entityType: 'case',
          entityId: caseDoc._id,
          details: { caseNumber: caseDoc.caseNumber, assignedTo: officerIds },
          req,
        }),
        notifyStaffAssignment(caseDoc, officerIds, notes, req.user),
        prevStatus !== caseDoc.status && reporterEmail
          ? sendCaseStatusUpdate({
              to: reporterEmail,
              reporterName,
              caseNumber: caseDoc.caseNumber,
              previousStatus: prevStatus,
              newStatus: caseDoc.status,
              reason: notes,
            }).then((emailResult) => {
              if (!emailResult.sent) {
                console.warn(
                  `[Email] case assignment update not sent for ${caseDoc.caseNumber}: ${emailResult.reason || 'unknown-reason'}`
                );
              }
            })
          : Promise.resolve(),
      ]);
    });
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

    const stationDenied = enforceStationScope(req, theCase);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = theCase.assignedOfficerIds.some(id => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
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

    const stationDenied = enforceStationScope(req, theCase);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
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
    const caseId = String(req.params.id);
    const caseDoc = await Case.findById(caseId)
      .select('caseNumber notes createdAt updatedAt status assignedOfficerIds stationId createdBy')
      .populate('notes.addedBy', 'fullName badgeNumber');

    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    const stationDenied = enforceStationScope(req, caseDoc);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isAssigned = caseDoc.assignedOfficerIds.some(id => id.toString() === req.user._id.toString());
      if (!isAssigned) return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const noteEntries = caseDoc.notes.map((n) => ({
      _id: n._id,
      text: n.text,
      type: n.type,
      user: n.addedBy,
      createdAt: n.createdAt,
    }));

    // createdBy is already an ObjectId/ref. Populating a single user is cheap, but only
    // when we actually need it — skip the round trip when the case has no creator.
    let createdByUser = null;
    if (caseDoc.createdBy) {
      createdByUser = await require('../models').User.findById(caseDoc.createdBy)
        .select('fullName badgeNumber')
        .lean();
    }

    const createdEntry = {
      _id: `created-${caseDoc._id}`,
      text: `Case ${caseDoc.caseNumber} was created`,
      type: 'status_change',
      user: createdByUser,
      createdAt: caseDoc.createdAt,
    };

    const personAudits = await AuditLog.find({
      entityType: 'person',
      action: { $in: ['PERSON_CREATED', 'PERSON_UPDATED', 'PERSON_DELETED'] },
      'details.affectedCaseIds': caseId,
    })
      .populate('userId', 'fullName badgeNumber')
      .sort({ timestamp: 1 })
      .lean();

    const personEntries = personAudits.map((log) => {
      const name = log.details?.fullName || 'Person record';
      const role = log.details?.type ? ` (${log.details.type})` : '';
      let text;
      if (log.action === 'PERSON_CREATED') {
        text = `Person registered: ${name}${role}`;
      } else if (log.action === 'PERSON_DELETED') {
        text = `Person record archived: ${name}${role}`;
      } else if (log.action === 'PERSON_UPDATED') {
        const fields = log.details?.updatedFields;
        const linkChange = Array.isArray(fields) && fields.includes('caseIds');
        text = linkChange
          ? `Person case links updated: ${name}${role}`
          : `Person record updated: ${name}${role}`;
      } else {
        text = `Person record: ${name}`;
      }
      return {
        _id: `audit-${log._id}`,
        text,
        type: 'person_record',
        user: log.userId,
        createdAt: log.timestamp,
      };
    });

    const timeline = [...noteEntries, createdEntry, ...personEntries].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    );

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

    const stationDenied = enforceStationScope(req, caseDoc);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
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
    const requestedStation = req.query.stationId ?? req.query.station;
    const stationParam = requestedStation && requestedStation !== 'all' ? requestedStation : null;
    const match = { isDeleted: { $ne: true } };

    // Admin and commander get cross-station stats by default; both may also
    // pass ?station= to scope. Other roles are forced to their own station.
    if (req.user.role === 'admin' || req.user.role === 'commander') {
      if (stationParam) {
        match.stationId = new (require('mongoose').Types.ObjectId)(stationParam);
      }
    } else if (STATION_BOUND_ROLES.includes(req.user.role)) {
      const userStationId = getUserStationId(req.user);
      if (userStationId) {
        match.stationId = new (require('mongoose').Types.ObjectId)(userStationId);
      }
    }

    // Single aggregation with $facet — avoids two separate full collection scans.
    const [result] = await Case.aggregate([
      { $match: match },
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byCrimeType: [{ $group: { _id: '$crimeType', count: { $sum: 1 } } }],
        },
      },
    ]);

    const byStatusObj = {};
    let total = 0;
    for (const s of result.byStatus) {
      byStatusObj[s._id] = s.count;
      total += s.count;
    }
    const byCrimeTypeObj = {};
    for (const t of result.byCrimeType) {
      byCrimeTypeObj[t._id] = t.count;
    }

    res.json({
      success: true,
      data: { total, byStatus: byStatusObj, byCrimeType: byCrimeTypeObj },
    });
  } catch (err) {
    next(err);
  }
};

// Assignment suggestions endpoint
exports.getAssignmentSuggestions = async (req, res, next) => {
  try {
    const { getAssignmentSuggestions } = require('../services/caseAssignment.service');
    
    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    // Only commanders and admins can get suggestions
    if (!['commander', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Commanders can only get suggestions for their station
    if (req.user.role === 'commander') {
      const caseStationId = getCaseStationId(caseDoc);
      const userStationId = getUserStationId(req.user);
      
      if (caseStationId !== userStationId) {
        return res.status(403).json({ 
          success: false, 
          message: 'You can only get suggestions for cases in your station' 
        });
      }
    }

    const suggestions = await getAssignmentSuggestions(caseDoc);

    res.json({
      success: true,
      data: {
        caseId: caseDoc._id,
        caseNumber: caseDoc.caseNumber,
        crimeType: caseDoc.crimeType,
        suggestions
      }
    });
  } catch (err) {
    next(err);
  }
};

// Station workload endpoint
exports.getStationWorkload = async (req, res, next) => {
  try {
    const { getStationWorkload } = require('../services/caseAssignment.service');
    
    const stationId = req.params.stationId || req.user.stationId;
    
    if (!stationId) {
      return res.status(400).json({ success: false, message: 'Station ID required' });
    }

    // Commanders can only view their own station, admins can view any
    if (req.user.role === 'commander') {
      const userStationId = getUserStationId(req.user);
      if (stationId.toString() !== userStationId) {
        return res.status(403).json({ 
          success: false, 
          message: 'You can only view workload for your station' 
        });
      }
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const workload = await getStationWorkload(stationId);

    res.json({
      success: true,
      data: workload
    });
  } catch (err) {
    next(err);
  }
};

// Case closure PDF report
exports.generateClosureReport = async (req, res, next) => {
  try {
    const { generateCaseClosureReport } = require('../services/caseClosureReport.service');
    const { Person } = require('../models');

    const caseDoc = await Case.findById(req.params.id)
      .populate('assignedOfficerIds', 'fullName badgeNumber role rank')
      .populate('suspectIds', 'fullName nationalId wantedStatus photo gender dateOfBirth address physicalDescription criminalHistory')
      .populate('evidenceIds', 'qrCode type description status mediaUrls createdAt collectedBy')
      .populate('personIds', 'fullName type phone address nationalId statement')
      .populate('stationId', 'name stationCode district')
      .populate('notes.addedBy', 'fullName badgeNumber')
      .populate('createdBy', 'fullName badgeNumber')
      .lean();

    if (!caseDoc || caseDoc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (caseDoc.status !== 'closed') {
      return res.status(400).json({ success: false, message: 'Report can only be generated for closed cases.' });
    }

    const stationDenied = enforceStationScope(req, caseDoc);
    if (stationDenied) {
      return res.status(stationDenied.status).json({ success: false, message: stationDenied.message });
    }

    // Fetch persons linked via the persons collection
    const personRecords = await Person.find({
      caseIds: caseDoc._id,
      isDeleted: { $ne: true },
    }).lean();

    // Build a compact timeline from audit logs
    const timelineEntries = await AuditLog.find({
      entityType: 'person',
      action: { $in: ['PERSON_CREATED', 'PERSON_UPDATED', 'PERSON_DELETED'] },
      'details.affectedCaseIds': String(req.params.id),
    })
      .populate('userId', 'fullName badgeNumber')
      .sort({ timestamp: 1 })
      .lean()
      .then((logs) =>
        logs.map((log) => ({
          _id: `audit-${log._id}`,
          text: log.action === 'PERSON_CREATED'
            ? `Person registered: ${log.details?.fullName || 'unknown'}`
            : log.action === 'PERSON_DELETED'
              ? `Person archived: ${log.details?.fullName || 'unknown'}`
              : `Person updated: ${log.details?.fullName || 'unknown'}`,
          type: 'person_record',
          user: log.userId,
          createdAt: log.timestamp,
        }))
      );

    const pdfBuffer = await generateCaseClosureReport(caseDoc, personRecords, timelineEntries);

    const filename = `Case-Closure-Report-${caseDoc.caseNumber.replace(/\//g, '-')}.pdf`;
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdfBuffer.length,
    });
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};
