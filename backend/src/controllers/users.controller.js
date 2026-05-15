const { User } = require('../models');
const { logAudit } = require('../middleware/auditLogger');

exports.list = async (req, res, next) => {
  try {
    const { role, status, search, page = 1, limit = 20 } = req.query;
    const requestedStation = req.query.stationId ?? req.query.station;
    const filter = {};

    if (role) filter.role = role;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { badgeNumber: { $regex: search, $options: 'i' } },
      ];
    }

    // Station scoping: admin can use the filter; commander is pinned to their station;
    // other roles already get blocked by the route-level role guard but are pinned defensively.
    if (req.user.role === 'admin') {
      if (requestedStation && requestedStation !== 'all') filter.stationId = requestedStation;
    } else {
      const userStationId = req.user.stationId
        ? (req.user.stationId._id || req.user.stationId).toString()
        : null;
      if (userStationId) filter.stationId = userStationId;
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

    // Non-admins (commanders) cannot move a user to a different station, and cannot
    // edit users that aren't in their own station.
    if (req.user.role !== 'admin') {
      const userStationId = req.user.stationId
        ? (req.user.stationId._id || req.user.stationId).toString()
        : null;
      const target = await User.findById(req.params.id).select('stationId').lean();
      if (!target) return res.status(404).json({ success: false, message: 'User not found' });
      const targetStationId = target.stationId ? target.stationId.toString() : null;
      if (!userStationId || targetStationId !== userStationId) {
        return res.status(403).json({
          success: false,
          message: 'You can only edit users in your station.',
        });
      }
      if (updates.stationId && updates.stationId.toString() !== userStationId) {
        return res.status(403).json({
          success: false,
          message: 'You cannot reassign a user to another station.',
        });
      }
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

exports.getWorkload = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const { Case } = require('../models');
    
    // Get active cases assigned to this officer
    const activeCases = await Case.countDocuments({
      assignedOfficerIds: userId,
      status: { $nin: ['closed', 'rejected'] }
    });

    // Get closed cases for performance metrics
    const closedCases = await Case.find({
      assignedOfficerIds: userId,
      status: 'closed'
    }).select('createdAt updatedAt').lean();

    let avgDaysToClose = 0;
    let closureRate = 0;
    
    if (closedCases.length > 0) {
      const totalDays = closedCases.reduce((sum, c) => {
        const days = (new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60 * 24);
        return sum + days;
      }, 0);
      avgDaysToClose = totalDays / closedCases.length;
    }

    // Calculate closure rate
    const totalAssigned = await Case.countDocuments({
      assignedOfficerIds: userId
    });
    
    if (totalAssigned > 0) {
      closureRate = (closedCases.length / totalAssigned) * 100;
    }

    // Determine workload status
    let workloadStatus = 'available';
    let workloadColor = 'green';
    
    if (activeCases >= 10) {
      workloadStatus = 'overloaded';
      workloadColor = 'red';
    } else if (activeCases >= 5) {
      workloadStatus = 'busy';
      workloadColor = 'orange';
    } else if (activeCases >= 3) {
      workloadStatus = 'moderate';
      workloadColor = 'yellow';
    }

    res.json({
      success: true,
      data: {
        userId,
        activeCases,
        closedCases: closedCases.length,
        totalAssigned,
        avgDaysToClose: avgDaysToClose.toFixed(1),
        closureRate: closureRate.toFixed(1),
        workloadStatus,
        workloadColor,
        recommendation: activeCases >= 10 ? 'Do not assign more cases' : 
                       activeCases >= 5 ? 'Can handle 1-2 more cases' : 
                       'Available for new assignments'
      }
    });
  } catch (err) {
    next(err);
  }
};
