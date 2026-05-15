const { PatrolLog } = require('../models');
const { emitPatrolLocation, emitPatrolEvent } = require('../config/socket');
const { logAudit } = require('../middleware/auditLogger');
const { checkHotspotEntry, checkHotspotExit } = require('../services/geofencing.service');

// How many recent GPS points to ship in the list view per patrol — enough to
// draw a polyline on the map without dragging the full multi-hour track for
// every row. Detail view via getById returns the full route.
const LIST_ROUTE_TAIL = 50;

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

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    // Project: only ship the tail of the route. The frontend draws ≤20 polylines
    // anyway, and the full GPS log can be huge for long patrols.
    const [patrols, total] = await Promise.all([
      PatrolLog.find(filter, { route: { $slice: -LIST_ROUTE_TAIL } })
        .populate('officerId', 'fullName badgeNumber')
        .populate('stationId', 'name stationCode')
        .sort({ startTime: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      PatrolLog.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: patrols,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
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

    const patrols = await PatrolLog.find(filter, { route: { $slice: -LIST_ROUTE_TAIL } })
      .populate('officerId', 'fullName badgeNumber rank')
      .populate('stationId', 'name stationCode')
      .sort({ startTime: -1 })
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
    const { vehicleId } = req.body;
    const nested = req.body.location;
    const location =
      nested?.lat != null && nested?.lng != null
        ? { lat: Number(nested.lat), lng: Number(nested.lng) }
        : req.body.lat != null && req.body.lng != null
          ? { lat: Number(req.body.lat), lng: Number(req.body.lng) }
          : null;
    const hasValidLngLat =
      location && Number.isFinite(location.lat) && Number.isFinite(location.lng);

    const patrol = await PatrolLog.create({
      officerId: req.user._id,
      stationId: req.user.stationId,
      vehicleId,
      route: hasValidLngLat ? [{ lat: location.lat, lng: location.lng, timestamp: new Date() }] : [],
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
    
    // Get previous location for exit detection
    const previousLocation = patrol.route.length > 0 ? patrol.route[patrol.route.length - 1] : null;
    
    patrol.route.push(point);
    await patrol.save();

    emitPatrolLocation(patrol, point);

    // Check for hotspot entry
    await checkHotspotEntry(patrol, point, req.user._id.toString());

    // Check for hotspot exit if there was a previous location
    if (previousLocation) {
      await checkHotspotExit(patrol, previousLocation, point, req.user._id.toString());
    }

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
