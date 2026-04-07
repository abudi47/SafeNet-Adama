const { PatrolLog } = require('../models');
const { emitPatrolLocation, emitPatrolEvent } = require('../config/socket');
const { logAudit } = require('../middleware/auditLogger');

exports.list = async (req, res, next) => {
  try {
    const { status, station, officer, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (station) filter.stationId = station;
    if (officer) filter.officerId = officer;

    if (['officer', 'investigator'].includes(req.user.role)) {
      filter.officerId = req.user._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [patrols, total] = await Promise.all([
      PatrolLog.find(filter)
        .populate('officerId', 'fullName badgeNumber')
        .populate('stationId', 'name stationCode')
        .sort({ startTime: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      PatrolLog.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: patrols,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getActive = async (req, res, next) => {
  try {
    const filter = { status: 'active' };
    if (req.user.role === 'officer') {
      filter.officerId = req.user._id;
    }

    const patrols = await PatrolLog.find(filter)
      .populate('officerId', 'fullName badgeNumber rank')
      .populate('stationId', 'name stationCode')
      .lean();

    res.json({ success: true, data: patrols });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const patrol = await PatrolLog.findById(req.params.id)
      .populate('officerId', 'fullName badgeNumber rank')
      .populate('stationId', 'name stationCode');

    if (!patrol) return res.status(404).json({ success: false, message: 'Patrol log not found' });

    if (['officer', 'investigator'].includes(req.user.role)) {
      const patrolOfficerId = (patrol.officerId?._id || patrol.officerId).toString();
      if (patrolOfficerId !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'You can only view your own patrols' });
      }
    }

    res.json({ success: true, data: patrol });
  } catch (err) {
    next(err);
  }
};

exports.start = async (req, res, next) => {
  try {
    const { location, vehicleId } = req.body;

    const patrol = await PatrolLog.create({
      officerId: req.user._id,
      stationId: req.user.stationId,
      vehicleId,
      route: location ? [{ lat: location.lat, lng: location.lng, timestamp: new Date() }] : [],
      startTime: new Date(),
    });

    emitPatrolEvent(patrol, 'started');

    await logAudit({
      userId: req.user._id,
      action: 'PATROL_STARTED',
      entityType: 'patrol_log',
      entityId: patrol._id,
      req,
    });

    res.status(201).json({ success: true, data: patrol });
  } catch (err) {
    next(err);
  }
};

exports.updateLocation = async (req, res, next) => {
  try {
    const patrol = await PatrolLog.findById(req.params.id);
    if (!patrol) return res.status(404).json({ success: false, message: 'Patrol log not found' });

    if (patrol.officerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only update your own patrol' });
    }

    const { lat, lng } = req.body;
    const point = { lat, lng, timestamp: new Date() };
    patrol.route.push(point);
    await patrol.save();

    emitPatrolLocation(patrol, point);

    res.json({ success: true, data: point });
  } catch (err) {
    next(err);
  }
};

exports.end = async (req, res, next) => {
  try {
    const patrol = await PatrolLog.findById(req.params.id);
    if (!patrol) return res.status(404).json({ success: false, message: 'Patrol log not found' });

    if (patrol.officerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only end your own patrol' });
    }

    patrol.status = 'completed';
    patrol.endTime = new Date();
    await patrol.save();

    emitPatrolEvent(patrol, 'ended');

    await logAudit({
      userId: req.user._id,
      action: 'PATROL_ENDED',
      entityType: 'patrol_log',
      entityId: patrol._id,
      req,
    });

    res.json({ success: true, data: patrol });
  } catch (err) {
    next(err);
  }
};
