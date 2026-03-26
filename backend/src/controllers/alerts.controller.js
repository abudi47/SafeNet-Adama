const { Alert, User } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { emitAlert } = require('../config/socket');

exports.list = async (req, res, next) => {
  try {
    const { type, priority, status, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (type) filter.type = type;
    if (priority) filter.priority = priority;
    if (status) filter.status = status;

    // Officers only see alerts they are recipients of
    if (['officer', 'investigator'].includes(req.user.role)) {
      filter.recipientIds = req.user._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [alerts, total] = await Promise.all([
      Alert.find(filter)
        .populate('createdBy', 'fullName badgeNumber')
        .populate('caseId', 'caseNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Alert.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: alerts,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getActive = async (req, res, next) => {
  try {
    const filter = { status: 'active' };
    if (['officer', 'investigator'].includes(req.user.role)) {
      filter.recipientIds = req.user._id;
    }

    const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };
    const alerts = await Alert.find(filter)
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

    if (!['admin', 'commander'].includes(req.user.role)) {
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
    const { type, priority, title, message, recipientIds, caseId, location, expiresAt } = req.body;

    let resolvedRecipients = recipientIds;

    // Handle special recipient tokens
    if (recipientIds?.length === 1 && recipientIds[0] === 'all') {
      const users = await User.find({ status: 'active', role: { $in: ['officer', 'investigator'] } }).select('_id');
      resolvedRecipients = users.map((u) => u._id);
    } else if (recipientIds?.length === 1 && recipientIds[0].startsWith('station:')) {
      const stationId = recipientIds[0].replace('station:', '');
      const users = await User.find({ stationId, status: 'active' }).select('_id');
      resolvedRecipients = users.map((u) => u._id);
    }

    const alert = await Alert.create({
      type,
      priority,
      title,
      message,
      recipientIds: resolvedRecipients,
      caseId,
      location,
      expiresAt,
      createdBy: req.user._id,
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
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { status: 'resolved' },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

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
