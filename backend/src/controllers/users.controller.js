const { User } = require('../models');
const { logAudit } = require('../middleware/auditLogger');

exports.list = async (req, res, next) => {
  try {
    const { role, station, status, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (station) filter.stationId = station;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { badgeNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [users, total] = await Promise.all([
      User.find(filter)
        .populate('stationId', 'name stationCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: users,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('stationId', 'name stationCode district');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const allowed = ['fullName', 'role', 'stationId', 'status', 'rank', 'phone', 'email'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate('stationId', 'name stationCode');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await logAudit({
      userId: req.user._id,
      action: 'USER_UPDATED',
      entityType: 'user',
      entityId: user._id,
      details: { updatedFields: Object.keys(updates) },
      req,
    });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.deactivate = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { status: 'inactive' }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await logAudit({
      userId: req.user._id,
      action: 'USER_DEACTIVATED',
      entityType: 'user',
      entityId: user._id,
      req,
    });

    res.json({ success: true, message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
};
