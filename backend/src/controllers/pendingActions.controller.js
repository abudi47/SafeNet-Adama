const { Case, Alert, User } = require('../models');

/**
 * Get pending actions for the current user based on their role
 */
exports.getPendingActions = async (req, res, next) => {
  try {
    const { user } = req;
    const actions = {
      totalActions: 0,
      items: [],
    };

    // Extract stationId - handle both populated and non-populated cases
    let userStationId = null;
    if (user.stationId) {
      if (typeof user.stationId === 'object' && user.stationId._id) {
        userStationId = user.stationId._id.toString();
      } else {
        userStationId = user.stationId.toString();
      }
    }

    // Role-specific pending actions
    switch (user.role) {
      case 'admin':
        await getAdminActions(actions, userStationId);
        break;
      case 'commander':
        await getCommanderActions(actions, userStationId);
        break;
      case 'cso':
        await getCSOActions(actions, userStationId);
        break;
      case 'investigator':
        await getInvestigatorActions(actions, user._id, userStationId);
        break;
      case 'officer':
        await getOfficerActions(actions, user._id, userStationId);
        break;
      default:
        break;
    }

    // Calculate total
    actions.totalActions = actions.items.reduce((sum, item) => sum + item.count, 0);

    res.json({
      success: true,
      data: actions,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin pending actions
 */
async function getAdminActions(actions) {
  // Unassigned cases across all stations
  const unassignedCount = await Case.countDocuments({
    status: 'registered',
    isDeleted: { $ne: true },
  });

  if (unassignedCount > 0) {
    actions.items.push({
      type: 'unassigned_cases',
      priority: unassignedCount > 10 ? 'critical' : unassignedCount > 5 ? 'urgent' : 'normal',
      title: `${unassignedCount} Unassigned Cases`,
      description: 'Cases awaiting officer assignment',
      count: unassignedCount,
      actionLabel: 'Assign Now',
      actionUrl: '/cases?status=registered',
      icon: 'Users',
    });
  }

  // Cases pending closure
  const pendingClosureCount = await Case.countDocuments({
    status: 'pending_closure',
    isDeleted: { $ne: true },
  });

  if (pendingClosureCount > 0) {
    actions.items.push({
      type: 'pending_closure',
      priority: 'normal',
      title: `${pendingClosureCount} Cases Pending Closure`,
      description: 'Final review needed',
      count: pendingClosureCount,
      actionLabel: 'Review',
      actionUrl: '/cases?status=pending_closure',
      icon: 'CheckCircle',
    });
  }

  // Active critical alerts. The Alert schema uses `priority` (not `severity`),
  // and `'critical'` is the highest level — see backend/src/models/Alert.js.
  const criticalAlerts = await Alert.countDocuments({
    priority: 'critical',
    status: 'active',
  });

  if (criticalAlerts > 0) {
    actions.items.push({
      type: 'critical_alerts',
      priority: 'critical',
      title: `${criticalAlerts} Critical Alerts`,
      description: 'Immediate attention required',
      count: criticalAlerts,
      actionLabel: 'View Alerts',
      actionUrl: '/alerts?priority=critical',
      icon: 'AlertCircle',
    });
  }

  // Check for overwhelmed stations
  const stations = await Case.aggregate([
    { $match: { status: { $in: ['assigned', 'investigating'] }, isDeleted: { $ne: true } } },
    { $group: { _id: '$stationId', count: { $sum: 1 } } },
    { $match: { count: { $gte: 20 } } },
  ]);

  if (stations.length > 0) {
    actions.items.push({
      type: 'overwhelmed_stations',
      priority: 'urgent',
      title: `${stations.length} Stations Overwhelmed`,
      description: 'Consider redistributing resources',
      count: stations.length,
      actionLabel: 'View Stations',
      actionUrl: '/stations',
      icon: 'Building2',
    });
  }
}

/**
 * Commander pending actions
 */
async function getCommanderActions(actions, stationId) {
  if (!stationId) return;

  // Unassigned cases at this station
  const unassignedCount = await Case.countDocuments({
    stationId,
    status: 'registered',
    isDeleted: { $ne: true },
  });

  if (unassignedCount > 0) {
    actions.items.push({
      type: 'unassigned_cases',
      priority: unassignedCount > 5 ? 'critical' : unassignedCount > 2 ? 'urgent' : 'normal',
      title: `${unassignedCount} Unassigned Cases`,
      description: 'Assign officers now',
      count: unassignedCount,
      actionLabel: 'Assign Now',
      actionUrl: '/commander/assignments',
      icon: 'Users',
    });
  }

  // Critical priority cases
  const criticalCases = await Case.countDocuments({
    stationId,
    priority: 'critical',
    status: { $nin: ['closed', 'rejected'] },
    isDeleted: { $ne: true },
  });

  if (criticalCases > 0) {
    actions.items.push({
      type: 'critical_cases',
      priority: 'critical',
      title: `${criticalCases} Critical Priority Cases`,
      description: 'Review immediately',
      count: criticalCases,
      actionLabel: 'Review',
      actionUrl: '/cases?priority=critical',
      icon: 'AlertTriangle',
    });
  }

  // Cases pending review (under_review status)
  const pendingReview = await Case.countDocuments({
    stationId,
    status: 'under_review',
    isDeleted: { $ne: true },
  });

  if (pendingReview > 0) {
    actions.items.push({
      type: 'pending_review',
      priority: pendingReview > 5 ? 'urgent' : 'normal',
      title: `${pendingReview} Cases Pending Review`,
      description: 'Approve or send back',
      count: pendingReview,
      actionLabel: 'Review',
      actionUrl: '/cases?status=under_review',
      icon: 'FileText',
    });
  }

  // Check station workload
  const activeCases = await Case.countDocuments({
    stationId,
    status: { $in: ['assigned', 'investigating', 'under_review'] },
    isDeleted: { $ne: true },
  });

  const officers = await User.countDocuments({
    stationId,
    role: { $in: ['officer', 'investigator'] },
    status: 'active',
  });

  const avgCasesPerOfficer = officers > 0 ? activeCases / officers : 0;

  if (avgCasesPerOfficer > 8) {
    actions.items.push({
      type: 'high_workload',
      priority: avgCasesPerOfficer > 10 ? 'urgent' : 'normal',
      title: `Station at ${Math.round((avgCasesPerOfficer / 10) * 100)}% Capacity`,
      description: 'Consider workload balancing',
      count: 1,
      actionLabel: 'View Workload',
      actionUrl: '/commander/assignments',
      icon: 'TrendingUp',
    });
  }
}

/**
 * CSO pending actions
 */
async function getCSOActions(actions, stationId) {
  if (!stationId) return;

  // Pending FIRs (cases in pending status)
  const pendingFIRs = await Case.countDocuments({
    stationId,
    status: 'pending',
    isDeleted: { $ne: true },
  });

  if (pendingFIRs > 0) {
    actions.items.push({
      type: 'pending_firs',
      priority: pendingFIRs > 5 ? 'urgent' : 'normal',
      title: `${pendingFIRs} Pending FIRs`,
      description: 'Complete registration',
      count: pendingFIRs,
      actionLabel: 'Complete',
      actionUrl: '/cases?status=pending',
      icon: 'FileEdit',
    });
  }

  // Cases needing more information (check notes for "need more info" pattern)
  const needInfoCases = await Case.countDocuments({
    stationId,
    status: 'registered',
    'notes.text': { $regex: /need.*info|more.*detail|contact.*reporter/i },
    isDeleted: { $ne: true },
  });

  if (needInfoCases > 0) {
    actions.items.push({
      type: 'need_info',
      priority: 'normal',
      title: `${needInfoCases} Cases Need More Info`,
      description: 'Contact reporters',
      count: needInfoCases,
      actionLabel: 'Contact',
      actionUrl: '/cases?status=registered',
      icon: 'MessageCircle',
    });
  }
}

/**
 * Investigator pending actions
 */
async function getInvestigatorActions(actions, userId, stationId) {
  if (!stationId) return;

  // Newly assigned cases
  const newAssignedCases = await Case.find({
    stationId,
    assignedOfficerIds: userId,
    status: 'assigned',
    isDeleted: { $ne: true },
  })
    .select('_id')
    .lean();
  const newAssignments = newAssignedCases.length;

  if (newAssignments > 0) {
    actions.items.push({
      type: 'new_assignments',
      priority: newAssignments > 3 ? 'urgent' : 'normal',
      title: `${newAssignments} Cases Assigned to You`,
      description: 'Start investigation',
      count: newAssignments,
      actionLabel: 'View Cases',
      actionUrl:
        newAssignments === 1
          ? `/cases/${newAssignedCases[0]._id}`
          : '/cases?status=assigned',
      icon: 'Briefcase',
    });
  }

  // Cases in investigation that need updates (older than 3 days without notes)
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
  const needUpdateCases = await Case.countDocuments({
    stationId,
    assignedOfficerIds: userId,
    status: 'investigating',
    updatedAt: { $lt: threeDaysAgo },
    isDeleted: { $ne: true },
  });

  if (needUpdateCases > 0) {
    actions.items.push({
      type: 'need_update',
      priority: 'urgent',
      title: `${needUpdateCases} Cases Overdue for Update`,
      description: 'Add progress note',
      count: needUpdateCases,
      actionLabel: 'Update',
      actionUrl: '/cases?status=investigating',
      icon: 'Clock',
    });
  }

  // Cases ready for review (investigating for more than 7 days)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const readyForReview = await Case.countDocuments({
    stationId,
    assignedOfficerIds: userId,
    status: 'investigating',
    createdAt: { $lt: sevenDaysAgo },
    isDeleted: { $ne: true },
  });

  if (readyForReview > 0) {
    actions.items.push({
      type: 'ready_for_review',
      priority: 'normal',
      title: `${readyForReview} Cases Ready for Review`,
      description: 'Submit for commander review',
      count: readyForReview,
      actionLabel: 'Submit',
      actionUrl: '/cases?status=investigating',
      icon: 'Send',
    });
  }
}

/**
 * Officer pending actions
 */
async function getOfficerActions(actions, userId, stationId) {
  if (!stationId) return;

  // New assignments
  const newAssignedCases = await Case.find({
    stationId,
    assignedOfficerIds: userId,
    status: 'assigned',
    isDeleted: { $ne: true },
  })
    .select('_id')
    .lean();
  const newAssignments = newAssignedCases.length;

  if (newAssignments > 0) {
    actions.items.push({
      type: 'new_assignments',
      priority: newAssignments > 2 ? 'urgent' : 'normal',
      title: `${newAssignments} New Assignments`,
      description: 'Acknowledge and start',
      count: newAssignments,
      actionLabel: 'View',
      actionUrl:
        newAssignments === 1
          ? `/cases/${newAssignedCases[0]._id}`
          : '/cases?status=assigned',
      icon: 'Bell',
    });
  }

  // Cases needing status update
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const needUpdate = await Case.countDocuments({
    stationId,
    assignedOfficerIds: userId,
    status: { $in: ['assigned', 'investigating'] },
    updatedAt: { $lt: twoDaysAgo },
    isDeleted: { $ne: true },
  });

  if (needUpdate > 0) {
    actions.items.push({
      type: 'need_status_update',
      priority: 'normal',
      title: `${needUpdate} Cases Need Status Update`,
      description: 'Update progress',
      count: needUpdate,
      actionLabel: 'Update',
      actionUrl: '/cases',
      icon: 'RefreshCw',
    });
  }

  // High priority cases still actively handled by the officer.
  // Exclude statuses where the officer has already handed the case off
  // (under_review -> commander, pending_closure, closed, rejected) so the
  // Action Center doesn't keep nagging after the officer has finished their duty.
  const highPriorityCases = await Case.countDocuments({
    stationId,
    assignedOfficerIds: userId,
    priority: { $in: ['high', 'critical'] },
    status: { $in: ['assigned', 'investigating'] },
    isDeleted: { $ne: true },
  });

  if (highPriorityCases > 0) {
    actions.items.push({
      type: 'high_priority',
      priority: 'urgent',
      title: `${highPriorityCases} High Priority Cases`,
      description: 'Requires immediate attention',
      count: highPriorityCases,
      actionLabel: 'View',
      actionUrl: '/cases?priority=high',
      icon: 'AlertTriangle',
    });
  }
}
