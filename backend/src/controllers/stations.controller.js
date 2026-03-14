const { Station, User } = require('../models');
const { logAudit } = require('../middleware/auditLogger');

exports.list = async (req, res, next) => {
  try {
    const stations = await Station.find().sort({ stationCode: 1 }).lean();

    // Attach officer counts
    const counts = await User.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$stationId', count: { $sum: 1 } } },
    ]);
    const countMap = {};
    counts.forEach((c) => { countMap[c._id?.toString()] = c.count; });

    const data = stations.map((s) => ({
      ...s,
      officerCount: countMap[s._id.toString()] || 0,
    }));

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const station = await Station.findById(req.params.id);
    if (!station) return res.status(404).json({ success: false, message: 'Station not found' });
    res.json({ success: true, data: station });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { stationCode, name, district, lat, lng, contactPhone } = req.body;
    const station = await Station.create({
      stationCode,
      name,
      district,
      coordinates: Station.fromLatLng(lat, lng),
      contactPhone,
    });

    await logAudit({
      userId: req.user._id,
      action: 'STATION_CREATED',
      entityType: 'station',
      entityId: station._id,
      details: { stationCode },
      req,
    });

    res.status(201).json({ success: true, data: station });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const allowed = ['name', 'district', 'contactPhone', 'lat', 'lng', 'isActive'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.lat && updates.lng) {
      updates.coordinates = Station.fromLatLng(updates.lat, updates.lng);
      delete updates.lat;
      delete updates.lng;
    }

    const station = await Station.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!station) return res.status(404).json({ success: false, message: 'Station not found' });

    await logAudit({
      userId: req.user._id,
      action: 'STATION_UPDATED',
      entityType: 'station',
      entityId: station._id,
      req,
    });

    res.json({ success: true, data: station });
  } catch (err) {
    next(err);
  }
};

exports.getOfficers = async (req, res, next) => {
  try {
    const officers = await User.find({ stationId: req.params.id, status: 'active' })
      .select('fullName badgeNumber role rank status')
      .sort({ role: 1 })
      .lean();

    res.json({ success: true, data: officers });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const stationId = req.params.id;

    const officerCount = await User.countDocuments({ stationId, status: 'active' });
    if (officerCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete station — ${officerCount} active officer(s) still assigned. Reassign them first.`,
      });
    }

    const station = await Station.findByIdAndDelete(stationId);
    if (!station) return res.status(404).json({ success: false, message: 'Station not found' });

    await logAudit({
      userId: req.user._id,
      action: 'STATION_DELETED',
      entityType: 'station',
      entityId: station._id,
      details: { stationCode: station.stationCode, name: station.name },
      req,
    });

    res.json({ success: true, message: 'Station deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.getStationStats = async (req, res, next) => {
  try {
    const { Case } = require('../models');
    const stationId = req.params.id;

    const [officerCount, casesByStatus] = await Promise.all([
      User.countDocuments({ stationId, status: 'active' }),
      Case.aggregate([
        { $match: { stationId: require('mongoose').Types.ObjectId.createFromHexString(stationId) } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const byStatus = {};
    casesByStatus.forEach((s) => { byStatus[s._id] = s.count; });

    res.json({ success: true, data: { officerCount, cases: byStatus } });
  } catch (err) {
    next(err);
  }
};
