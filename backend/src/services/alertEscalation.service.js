const { Alert, User } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { getIO } = require('../config/socket');
const { sendBulkAlertNotifications } = require('./notification.service');

/**
 * Alert Escalation Service
 * Automatically escalates unacknowledged alerts after 15 minutes
 * 
 * Escalation Levels:
 * 0 - Initial alert to assigned officers
 * 1 - Escalate to station commander (after 15 min)
 * 2 - Escalate to all commanders (after 30 min)
 * 3 - Escalate to admin (after 45 min)
 */

const ESCALATION_INTERVAL = 15 * 60 * 1000; // 15 minutes in milliseconds

/**
 * Check for alerts that need escalation and escalate them
 */
async function checkAndEscalateAlerts() {
  try {
    const now = new Date();
    
    // Find active alerts that:
    // 1. Require acknowledgment
    // 2. Have passed their acknowledgment deadline
    // 3. Are not fully acknowledged
    // 4. Haven't reached max escalation level
    const alertsToEscalate = await Alert.find({
      status: 'active',
      requiresAcknowledgment: true,
      acknowledgmentDeadline: { $lt: now },
      escalationLevel: { $lt: 3 },
    }).populate('recipientIds', 'fullName badgeNumber stationId')
      .populate('createdBy', 'fullName badgeNumber');

    console.log(`[Alert Escalation] Found ${alertsToEscalate.length} alerts to check`);

    for (const alert of alertsToEscalate) {
      // Check if alert is fully acknowledged
      const acknowledgedCount = alert.acknowledgedBy.length;
      const totalRecipients = alert.recipientIds.length;
      
      if (acknowledgedCount >= totalRecipients) {
        console.log(`[Alert Escalation] Alert ${alert._id} is fully acknowledged, skipping`);
        continue;
      }

      // Calculate time since last escalation or creation
      const lastEscalationTime = alert.escalatedAt || alert.createdAt;
      const timeSinceLastEscalation = now - lastEscalationTime;

      // Only escalate if enough time has passed since last escalation
      if (timeSinceLastEscalation < ESCALATION_INTERVAL) {
        continue;
      }

      await escalateAlert(alert);
    }
  } catch (error) {
    console.error('[Alert Escalation] Error checking alerts:', error);
  }
}

/**
 * Escalate a specific alert to the next level
 */
async function escalateAlert(alert) {
  try {
    const newLevel = alert.escalationLevel + 1;
    console.log(`[Alert Escalation] Escalating alert ${alert._id} to level ${newLevel}`);

    let escalationTargets = [];
    let escalationDescription = '';

    switch (newLevel) {
      case 1:
        // Escalate to station commanders of the original recipients
        const stationIds = [...new Set(
          alert.recipientIds
            .filter(r => r.stationId)
            .map(r => r.stationId.toString())
        )];
        
        if (stationIds.length > 0) {
          const commanders = await User.find({
            role: 'commander',
            stationId: { $in: stationIds },
            status: 'active',
          }).select('_id fullName badgeNumber phone phoneNumber fcmToken');
          
          escalationTargets = commanders.map(c => c._id);
          escalationDescription = `Escalated to station commander(s)`;
          
          // Send SMS/Push notifications to commanders
          if (commanders.length > 0) {
            await sendBulkAlertNotifications(commanders, alert);
          }
        }
        break;

      case 2:
        // Escalate to commanders of the alert's station; if the alert isn't
        // station-scoped (legacy data), fall back to commanders of all the
        // recipient stations so the message still has a destination.
        {
          let scopeStationIds = [];
          if (alert.stationId) {
            scopeStationIds = [alert.stationId.toString()];
          } else {
            scopeStationIds = [...new Set(
              alert.recipientIds
                .filter(r => r.stationId)
                .map(r => r.stationId.toString())
            )];
          }

          const stationQuery = scopeStationIds.length > 0
            ? { role: 'commander', status: 'active', stationId: { $in: scopeStationIds } }
            : { role: 'commander', status: 'active' };

          const stationCommanders = await User.find(stationQuery)
            .select('_id fullName badgeNumber');

          escalationTargets = stationCommanders.map(c => c._id);
          escalationDescription = scopeStationIds.length > 0
            ? `Escalated to commanders of station(s) ${scopeStationIds.join(', ')}`
            : 'Escalated to all commanders';
        }
        break;

      case 3:
        // Escalate to admins
        const admins = await User.find({
          role: 'admin',
          status: 'active',
        }).select('_id fullName badgeNumber');
        
        escalationTargets = admins.map(a => a._id);
        escalationDescription = 'Escalated to system administrators';
        break;

      default:
        console.log(`[Alert Escalation] Max escalation level reached for alert ${alert._id}`);
        return;
    }

    if (escalationTargets.length === 0) {
      console.log(`[Alert Escalation] No escalation targets found for level ${newLevel}`);
      return;
    }

    // Update alert with escalation info
    alert.escalationLevel = newLevel;
    alert.escalatedAt = new Date();
    alert.escalatedTo = [...new Set([...alert.escalatedTo, ...escalationTargets])];
    alert.recipientIds = [...new Set([...alert.recipientIds, ...escalationTargets])];
    alert.acknowledgmentDeadline = new Date(Date.now() + ESCALATION_INTERVAL);
    
    await alert.save();

    // Log escalation
    await logAudit({
      userId: null, // System action
      action: 'ALERT_ESCALATED',
      entityType: 'alert',
      entityId: alert._id,
      details: {
        escalationLevel: newLevel,
        targetCount: escalationTargets.length,
        description: escalationDescription,
        originalRecipientCount: alert.recipientIds.length - escalationTargets.length,
        acknowledgedCount: alert.acknowledgedBy.length,
      },
    });

    // Emit escalation notification via Socket.io
    emitEscalationNotification(alert, escalationTargets, newLevel);

    console.log(`[Alert Escalation] Successfully escalated alert ${alert._id} to level ${newLevel}`);
  } catch (error) {
    console.error(`[Alert Escalation] Error escalating alert ${alert._id}:`, error);
  }
}

/**
 * Emit escalation notification to new recipients
 */
function emitEscalationNotification(alert, targetUserIds, escalationLevel) {
  try {
    const io = getIO();
    
    const payload = {
      _id: alert._id,
      type: alert.type,
      priority: alert.priority,
      title: alert.title,
      message: alert.message,
      caseId: alert.caseId,
      createdAt: alert.createdAt,
      escalationLevel,
      isEscalated: true,
      escalatedAt: alert.escalatedAt,
    };

    // Send to each new recipient
    for (const userId of targetUserIds) {
      io.to(`user:${userId.toString()}`).emit('alert:escalated', payload);
    }

    // Broadcast visibility: scope to the alert's station for commanders so other
    // stations don't see another station's escalations. Admin always sees all.
    const summaryPayload = {
      alertId: alert._id,
      stationId: alert.stationId,
      escalationLevel,
      title: alert.title,
      priority: alert.priority,
    };

    if (alert.stationId) {
      io.to(`station:${alert.stationId.toString()}`).emit('alert:escalation_occurred', summaryPayload);
    }
    io.to('role:admin').emit('alert:escalation_occurred', summaryPayload);

    console.log(`[Alert Escalation] Emitted escalation notification to ${targetUserIds.length} users`);
  } catch (error) {
    console.error('[Alert Escalation] Error emitting notification:', error);
  }
}

/**
 * Start the escalation checker (runs every 5 minutes)
 */
function startEscalationChecker() {
  const CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes
  
  console.log('[Alert Escalation] Starting escalation checker...');
  
  // Run immediately on startup
  checkAndEscalateAlerts();
  
  // Then run every 5 minutes
  setInterval(() => {
    checkAndEscalateAlerts();
  }, CHECK_INTERVAL);
}

/**
 * Manually trigger escalation for a specific alert (for testing or manual intervention)
 */
async function manuallyEscalateAlert(alertId, userId) {
  try {
    const alert = await Alert.findById(alertId)
      .populate('recipientIds', 'fullName badgeNumber stationId')
      .populate('createdBy', 'fullName badgeNumber');

    if (!alert) {
      throw new Error('Alert not found');
    }

    if (alert.status !== 'active') {
      throw new Error('Cannot escalate inactive alert');
    }

    if (alert.escalationLevel >= 3) {
      throw new Error('Alert is already at maximum escalation level');
    }

    await escalateAlert(alert);

    // Log manual escalation
    await logAudit({
      userId,
      action: 'ALERT_MANUALLY_ESCALATED',
      entityType: 'alert',
      entityId: alert._id,
      details: {
        previousLevel: alert.escalationLevel - 1,
        newLevel: alert.escalationLevel,
      },
    });

    return alert;
  } catch (error) {
    console.error('[Alert Escalation] Error in manual escalation:', error);
    throw error;
  }
}

module.exports = {
  startEscalationChecker,
  checkAndEscalateAlerts,
  manuallyEscalateAlert,
  escalateAlert,
};
