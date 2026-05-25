const { Alert, User, Station, Case } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { emitAlert } = require('../config/socket');
const { manuallyEscalateAlert } = require('../services/alertEscalation.service');

const STATION_BOUND_ROLES = ['cso', 'commander', 'officer', 'investigator'];

function getUserStationId(user) {
  if (!user?.stationId) return null;
  return (user.stationId._id || user.stationId).toString();
}

/** Normalize client location + optional linked case into GeoJSON Point. */
function resolveAlertLocation(locationInput, caseDoc) {
  if (locationInput?.type === 'Point' && Array.isArray(locationInput.coordinates)) {
    const [lng, lat] = locationInput.coordinates.map(Number);
    if (Number.isFinite(lng) && Number.isFinite(lat)) {
      return { type: 'Point', coordinates: [lng, lat] };
    }
  }
  const lat = locationInput?.lat ?? locationInput?.latitude;
  const lng = locationInput?.lng ?? locationInput?.longitude;
  if (lat != null && lng != null) {
    const latN = parseFloat(lat);
    const lngN = parseFloat(lng);
    if (Number.isFinite(latN) && Number.isFinite(lngN)) {
      return { type: 'Point', coordinates: [lngN, latN] };
    }
  }
  const caseCoords = caseDoc?.location?.coordinates?.coordinates;
  if (Array.isArray(caseCoords) && caseCoords.length >= 2) {
    const [lngC, latC] = caseCoords.map(Number);
    if (Number.isFinite(lngC) && Number.isFinite(latC)) {
      return { type: 'Point', coordinates: [lngC, latC] };
    }
  }
  return undefined;
}

function mapCasePriorityToAlert(priority) {
  if (priority === 'critical') return 'high';
  if (['low', 'medium', 'high'].includes(priority)) return priority;
  return 'high';
}

exports.list = async (req, res, next) => {
  try {
    const { type, priority, status, station, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (type) filter.type = type;
    if (priority) filter.priority = priority;
    if (status) filter.status = status;

    // Station scoping: admin can use ?station=, others are pinned to their own.
    if (req.user.role === 'admin') {
      if (station) filter.stationId = station;
    } else if (STATION_BOUND_ROLES.includes(req.user.role)) {
      const userStationId = getUserStationId(req.user);
      if (userStationId) filter.stationId = userStationId;
    }

    // Officers only see alerts they are recipients of (within their station)
    if (['officer', 'investigator'].includes(req.user.role)) {
      filter.recipientIds = req.user._id;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    // List view: skip the full recipientIds/escalatedTo arrays (they can grow large
    // when "all" recipients are resolved). Detail view via getById returns everything.
    const LIST_FIELDS =
      'type priority title message status stationId caseId createdBy ' +
      'escalationLevel acknowledgedBy acknowledgmentDeadline expiresAt createdAt';

    const [alerts, total] = await Promise.all([
      Alert.find(filter)
        .select(LIST_FIELDS)
        .populate('createdBy', 'fullName badgeNumber')
        .populate('caseId', 'caseNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Alert.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: alerts,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getActive = async (req, res, next) => {
  try {
    const filter = { status: 'active' };
    if (req.user.role === 'admin') {
      if (req.query.station) filter.stationId = req.query.station;
    } else if (STATION_BOUND_ROLES.includes(req.user.role)) {
      const userStationId = getUserStationId(req.user);
      if (userStationId) filter.stationId = userStationId;
    }
    if (['officer', 'investigator'].includes(req.user.role)) {
      filter.recipientIds = req.user._id;
    }

    const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };
    // Active list reuses the same trimmed projection as the main list endpoint.
    const ACTIVE_FIELDS =
      'type priority title message status stationId caseId createdBy ' +
      'escalationLevel acknowledgedBy acknowledgmentDeadline expiresAt createdAt';

    const alerts = await Alert.find(filter)
      .select(ACTIVE_FIELDS)
      .populate('createdBy', 'fullName badgeNumber')
      .sort({ createdAt: -1 })
      .lean();

    alerts.sort((a, b) => (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0));

    res.json({ success: true, data: alerts });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate('createdBy', 'fullName badgeNumber')
      .populate('recipientIds', 'fullName badgeNumber')
      .populate('acknowledgedBy.officerId', 'fullName badgeNumber')
      .populate('caseId', 'caseNumber crimeType');

    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    // Station scope: non-admins can only see alerts belonging to their station.
    if (req.user.role !== 'admin' && STATION_BOUND_ROLES.includes(req.user.role)) {
      const userStationId = getUserStationId(req.user);
      const alertStationId = alert.stationId ? alert.stationId.toString() : null;
      if (alertStationId && userStationId && alertStationId !== userStationId) {
        return res.status(403).json({ success: false, message: 'This alert belongs to another station' });
      }
    }

    if (['officer', 'investigator'].includes(req.user.role)) {
      const isRecipient = alert.recipientIds.some(
        (r) => (r._id || r).toString() === req.user._id.toString()
      );
      if (!isRecipient) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    res.json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const {
      type,
      priority,
      title,
      message,
      recipientIds,
      caseId,
      location,
      locationAddress,
      expiresAt,
    } = req.body;
    let { stationId } = req.body;

    if (req.user.role === 'cso' && !['crime', 'emergency'].includes(type)) {
      return res.status(403).json({
        success: false,
        message: 'CSO can only broadcast crime or emergency alerts for active incidents.',
      });
    }

    let caseDoc = null;
    if (caseId) {
      caseDoc = await Case.findById(caseId)
        .select('stationId status crimeType description location caseNumber priority reporterInfo')
        .lean();
      if (!caseDoc) {
        return res.status(404).json({ success: false, message: 'Linked case not found.' });
      }
      const activeStatuses = ['pending', 'registered', 'assigned', 'investigating', 'under_review'];
      if (!activeStatuses.includes(caseDoc.status)) {
        return res.status(400).json({
          success: false,
          message: 'Alerts can only be linked to active cases (not closed or rejected).',
        });
      }
      if (req.user.role !== 'admin') {
        const userStationId = getUserStationId(req.user);
        const caseStationId = (caseDoc.stationId?._id || caseDoc.stationId)?.toString();
        if (userStationId && caseStationId && userStationId !== caseStationId) {
          return res.status(403).json({
            success: false,
            message: 'This case belongs to another station.',
          });
        }
      }
    }

    let resolvedRecipients = recipientIds;
    let alertStationId = stationId || null;

    // Determine alert station: admin can target any station; other creators are pinned
    // to their own station regardless of what the client sent.
    const userStationId = getUserStationId(req.user);
    if (req.user.role !== 'admin') {
      alertStationId = userStationId;
    } else if (!alertStationId) {
      alertStationId = userStationId;
    }

    // Handle special recipient tokens
    if (recipientIds?.length === 1 && recipientIds[0] === 'all') {
      // Admin "all" = every active officer/investigator across all stations.
      // Non-admin "all" = every active officer/investigator in the creator's station.
      const userQuery = { status: 'active', role: { $in: ['officer', 'investigator'] } };
      if (req.user.role !== 'admin' && userStationId) {
        userQuery.stationId = userStationId;
      }
      const users = await User.find(userQuery).select('_id');
      resolvedRecipients = users.map((u) => u._id);
    } else if (recipientIds?.length === 1 && recipientIds[0].startsWith('station:')) {
      const targetStationId = recipientIds[0].replace('station:', '');
      // Non-admin cannot broadcast to another station.
      if (req.user.role !== 'admin' && userStationId && targetStationId !== userStationId) {
        return res.status(403).json({
          success: false,
          message: 'You can only broadcast alerts within your station.',
        });
      }
      const stationDoc = await Station.findById(targetStationId).select('_id').lean();
      if (!stationDoc) {
        return res.status(400).json({ success: false, message: 'Target station not found.' });
      }
      const users = await User.find({ stationId: targetStationId, status: 'active' }).select('_id');
      resolvedRecipients = users.map((u) => u._id);
      alertStationId = targetStationId;
    }

    const resolvedLocation = resolveAlertLocation(location, caseDoc);
    const addressLine =
      locationAddress?.trim() ||
      caseDoc?.location?.address?.trim() ||
      (typeof caseDoc?.location === 'string' ? caseDoc.location : null);
    let finalMessage = message.trim();
    if (addressLine && !finalMessage.includes(addressLine)) {
      finalMessage = `${finalMessage}\n\nLocation: ${addressLine}`;
    }
    if (caseDoc?.caseNumber && !finalMessage.includes(caseDoc.caseNumber)) {
      finalMessage = `${finalMessage}\n\nCase: ${caseDoc.caseNumber}`;
    }

    const alertPriority =
      priority || (caseDoc ? mapCasePriorityToAlert(caseDoc.priority) : 'medium');

    const alert = await Alert.create({
      type,
      priority: alertPriority,
      title: title.trim(),
      message: finalMessage,
      recipientIds: resolvedRecipients,
      caseId: caseId || undefined,
      location: resolvedLocation,
      expiresAt,
      stationId: alertStationId || undefined,
      createdBy: req.user._id,
      requiresAcknowledgment: true,
    });

    await logAudit({
      userId: req.user._id,
      action: 'ALERT_BROADCAST',
      entityType: 'alert',
      entityId: alert._id,
      details: { type, priority, recipientCount: resolvedRecipients.length },
      req,
    });

    emitAlert(alert, resolvedRecipients);

    res.status(201).json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
};

exports.acknowledge = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    if (!['admin', 'commander'].includes(req.user.role)) {
      const isRecipient = alert.recipientIds.some(
        (id) => id.toString() === req.user._id.toString()
      );
      if (!isRecipient) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    const already = alert.acknowledgedBy.some(
      (a) => a.officerId.toString() === req.user._id.toString()
    );
    if (already) {
      return res.json({ success: true, message: 'Already acknowledged' });
    }

    alert.acknowledgedBy.push({ officerId: req.user._id, acknowledgedAt: new Date() });
    await alert.save();

    await logAudit({
      userId: req.user._id,
      action: 'ALERT_ACKNOWLEDGED',
      entityType: 'alert',
      entityId: alert._id,
      req,
    });

    res.json({ success: true, message: 'Alert acknowledged' });
  } catch (err) {
    next(err);
  }
};

exports.resolve = async (req, res, next) => {
  try {
    const existing = await Alert.findById(req.params.id).select('stationId status').lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }
    if (req.user.role === 'cso') {
      const userStationId = getUserStationId(req.user);
      const alertStationId = existing.stationId ? existing.stationId.toString() : null;
      if (userStationId && alertStationId && userStationId !== alertStationId) {
        return res.status(403).json({
          success: false,
          message: 'You can only resolve alerts for your station.',
        });
      }
    }

    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { status: 'resolved' },
      { new: true }
    );

    await logAudit({
      userId: req.user._id,
      action: 'ALERT_RESOLVED',
      entityType: 'alert',
      entityId: alert._id,
      req,
    });

    res.json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    if (alert.status === 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete an active alert. Resolve it first.',
      });
    }

    await Alert.findByIdAndDelete(req.params.id);

    await logAudit({
      userId: req.user._id,
      action: 'ALERT_DELETED',
      entityType: 'alert',
      entityId: alert._id,
      details: { title: alert.title, type: alert.type },
      req,
    });

    res.json({ success: true, message: 'Alert deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.escalate = async (req, res, next) => {
  try {
    const alert = await manuallyEscalateAlert(req.params.id, req.user._id);
    
    res.json({
      success: true,
      message: 'Alert escalated successfully',
      data: alert,
    });
  } catch (err) {
    if (err.message === 'Alert not found') {
      return res.status(404).json({ success: false, message: err.message });
    }
    if (err.message.includes('Cannot escalate') || err.message.includes('maximum escalation')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
  }
};
