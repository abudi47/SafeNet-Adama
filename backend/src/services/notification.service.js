const twilio = require('twilio');
const admin = require('firebase-admin');

/**
 * Notification Service
 * Handles SMS (via Twilio) and Push Notifications (via Firebase Cloud Messaging)
 */

// Twilio Configuration
let twilioClient = null;
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER;

if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN) {
  try {
    twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    console.log('[Notification Service] Twilio SMS initialized');
  } catch (error) {
    console.error('[Notification Service] Failed to initialize Twilio:', error.message);
  }
} else {
  console.log('[Notification Service] Twilio not configured (SMS disabled)');
}

// Firebase Configuration
let firebaseApp = null;
const FIREBASE_SERVICE_ACCOUNT = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

if (FIREBASE_SERVICE_ACCOUNT) {
  try {
    const serviceAccount = require(FIREBASE_SERVICE_ACCOUNT);
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    console.log('[Notification Service] Firebase Cloud Messaging initialized');
  } catch (error) {
    console.error('[Notification Service] Failed to initialize Firebase:', error.message);
  }
} else {
  console.log('[Notification Service] Firebase not configured (Push notifications disabled)');
}

/**
 * Send SMS notification
 * @param {String} phoneNumber - Recipient phone number (E.164 format: +251...)
 * @param {String} message - SMS message content
 * @returns {Promise<Object>} Twilio response or error
 */
async function sendSMS(phoneNumber, message) {
  if (!twilioClient) {
    console.log('[SMS] Twilio not configured, skipping SMS');
    return { success: false, reason: 'Twilio not configured' };
  }

  try {
    // Validate phone number format
    if (!phoneNumber.startsWith('+')) {
      phoneNumber = `+251${phoneNumber.replace(/^0+/, '')}`; // Ethiopia country code
    }

    const result = await twilioClient.messages.create({
      body: message,
      from: TWILIO_PHONE_NUMBER,
      to: phoneNumber,
    });

    console.log(`[SMS] Sent to ${phoneNumber}: ${result.sid}`);
    return { success: true, sid: result.sid, status: result.status };
  } catch (error) {
    console.error(`[SMS] Failed to send to ${phoneNumber}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Send push notification via Firebase Cloud Messaging
 * @param {String|Array} fcmTokens - FCM device token(s)
 * @param {Object} notification - Notification payload
 * @param {Object} data - Additional data payload
 * @returns {Promise<Object>} Firebase response
 */
async function sendPushNotification(fcmTokens, notification, data = {}) {
  if (!firebaseApp) {
    console.log('[Push] Firebase not configured, skipping push notification');
    return { success: false, reason: 'Firebase not configured' };
  }

  try {
    const tokens = Array.isArray(fcmTokens) ? fcmTokens : [fcmTokens];
    
    // Filter out invalid tokens
    const validTokens = tokens.filter(token => token && typeof token === 'string');
    
    if (validTokens.length === 0) {
      console.log('[Push] No valid FCM tokens provided');
      return { success: false, reason: 'No valid tokens' };
    }

    const message = {
      notification: {
        title: notification.title,
        body: notification.body,
        ...(notification.imageUrl && { imageUrl: notification.imageUrl }),
      },
      data: {
        ...data,
        timestamp: new Date().toISOString(),
      },
      tokens: validTokens,
    };

    const response = await admin.messaging().sendEachForMultitoken(message);

    console.log(`[Push] Sent to ${validTokens.length} devices: ${response.successCount} successful, ${response.failureCount} failed`);

    // Log failed tokens for cleanup
    if (response.failureCount > 0) {
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          console.error(`[Push] Failed token ${validTokens[idx]}: ${resp.error?.message}`);
        }
      });
    }

    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
      responses: response.responses,
    };
  } catch (error) {
    console.error('[Push] Failed to send push notification:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Send alert notification (SMS + Push)
 * @param {Object} user - User document with phone and fcmToken
 * @param {Object} alert - Alert document
 * @returns {Promise<Object>} Combined results
 */
async function sendAlertNotification(user, alert) {
  const results = { sms: null, push: null };

  // Prepare message
  const message = `[SafeNet Alert] ${alert.title}\n${alert.message}`;

  // Send SMS if user has a phone number. The User schema canonical field is
  // `phone`; `phoneNumber` is kept for legacy data only.
  const userPhone = user.phone || user.phoneNumber;
  if (userPhone) {
    results.sms = await sendSMS(userPhone, message);
  }

  // Send push notification if user has FCM token
  if (user.fcmToken) {
    results.push = await sendPushNotification(user.fcmToken, {
      title: `🚨 ${alert.priority.toUpperCase()} Priority Alert`,
      body: alert.title,
    }, {
      alertId: alert._id.toString(),
      type: alert.type,
      priority: alert.priority,
      message: alert.message,
    });
  }

  return results;
}

/**
 * Send critical alert to multiple users
 * @param {Array} users - Array of user documents
 * @param {Object} alert - Alert document
 * @returns {Promise<Array>} Array of results
 */
async function sendBulkAlertNotifications(users, alert) {
  const results = [];

  for (const user of users) {
    // Only send SMS/Push for high priority alerts
    if (alert.priority === 'high' || alert.priority === 'critical') {
      const result = await sendAlertNotification(user, alert);
      results.push({
        userId: user._id,
        fullName: user.fullName,
        ...result,
      });
    }
  }

  return results;
}

/**
 * Send case assignment notification
 * @param {Object} user - Officer being assigned
 * @param {Object} caseDoc - Case document
 * @returns {Promise<Object>}
 */
async function sendCaseAssignmentNotification(user, caseDoc) {
  const message = `[SafeNet] You have been assigned to case ${caseDoc.caseNumber} (${caseDoc.crimeType}). Priority: ${caseDoc.priority || 'Normal'}`;

  const results = { sms: null, push: null };

  const userPhone = user.phone || user.phoneNumber;
  if (userPhone) {
    results.sms = await sendSMS(userPhone, message);
  }

  if (user.fcmToken) {
    results.push = await sendPushNotification(user.fcmToken, {
      title: '📋 New Case Assignment',
      body: `Case ${caseDoc.caseNumber}: ${caseDoc.crimeType}`,
    }, {
      caseId: caseDoc._id.toString(),
      caseNumber: caseDoc.caseNumber,
      type: 'case_assignment',
    });
  }

  return results;
}

/**
 * Send hotspot entry warning
 * @param {Object} user - Officer entering hotspot
 * @param {Object} hotspot - Hotspot document
 * @returns {Promise<Object>}
 */
async function sendHotspotWarning(user, hotspot) {
  const message = `[SafeNet Warning] You are entering ${hotspot.zoneName} - ${hotspot.riskLevel.toUpperCase()} risk zone. Exercise caution.`;

  const results = { sms: null, push: null };

  // Only send for high/critical risk zones
  if (hotspot.riskLevel === 'high' || hotspot.riskLevel === 'critical') {
    const userPhone = user.phone || user.phoneNumber;
    if (userPhone) {
      results.sms = await sendSMS(userPhone, message);
    }

    if (user.fcmToken) {
      results.push = await sendPushNotification(user.fcmToken, {
        title: `⚠️ ${hotspot.riskLevel.toUpperCase()} Risk Zone`,
        body: `Entering ${hotspot.zoneName}`,
      }, {
        hotspotId: hotspot._id.toString(),
        zoneName: hotspot.zoneName,
        riskLevel: hotspot.riskLevel,
        type: 'hotspot_warning',
      });
    }
  }

  return results;
}

/**
 * Send password reset notification
 * @param {Object} user - User requesting reset
 * @param {String} resetToken - Password reset token
 * @returns {Promise<Object>}
 */
async function sendPasswordResetNotification(user, resetToken) {
  const message = `[SafeNet] Your password reset code is: ${resetToken}. Valid for 1 hour. Do not share this code.`;

  const results = { sms: null };

  const userPhone = user.phone || user.phoneNumber;
  if (userPhone) {
    results.sms = await sendSMS(userPhone, message);
  }

  return results;
}

/**
 * Register/update user's FCM token for push notifications
 * @param {String} userId - User ID
 * @param {String} fcmToken - Firebase Cloud Messaging token
 * @returns {Promise<Boolean>}
 */
async function registerFCMToken(userId, fcmToken) {
  try {
    const { User } = require('../models');
    await User.findByIdAndUpdate(userId, { fcmToken });
    console.log(`[Push] Registered FCM token for user ${userId}`);
    return true;
  } catch (error) {
    console.error('[Push] Failed to register FCM token:', error.message);
    return false;
  }
}

/**
 * Remove user's FCM token (on logout)
 * @param {String} userId - User ID
 * @returns {Promise<Boolean>}
 */
async function removeFCMToken(userId) {
  try {
    const { User } = require('../models');
    await User.findByIdAndUpdate(userId, { $unset: { fcmToken: 1 } });
    console.log(`[Push] Removed FCM token for user ${userId}`);
    return true;
  } catch (error) {
    console.error('[Push] Failed to remove FCM token:', error.message);
    return false;
  }
}

module.exports = {
  sendSMS,
  sendPushNotification,
  sendAlertNotification,
  sendBulkAlertNotifications,
  sendCaseAssignmentNotification,
  sendHotspotWarning,
  sendPasswordResetNotification,
  registerFCMToken,
  removeFCMToken,
};
