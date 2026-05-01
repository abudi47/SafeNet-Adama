const { Hotspot, Alert, User } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { getIO } = require('../config/socket');
const { sendHotspotWarning } = require('./notification.service');

/**
 * Geofencing Service
 * Monitors patrol locations and triggers alerts when officers enter high-risk hotspots
 */

// Cache of recently triggered alerts to prevent spam (officer + hotspot combination)
const recentAlerts = new Map();
const ALERT_COOLDOWN = 30 * 60 * 1000; // 30 minutes cooldown per officer per hotspot

// Hotspots are loaded on every GPS ping (every few seconds per active patrol).
// They almost never change at runtime, so cache them in-process for 60s to keep
// patrol updates O(1) on Mongo round trips.
const HOTSPOT_TTL_MS = 60 * 1000;
let hotspotsCache = { value: null, expiresAt: 0 };

async function getCachedHotspots() {
  const now = Date.now();
  if (hotspotsCache.value && hotspotsCache.expiresAt > now) {
    return hotspotsCache.value;
  }
  const hotspots = await Hotspot.find({}).select('_id zoneName riskLevel geometry').lean();
  hotspotsCache = { value: hotspots, expiresAt: now + HOTSPOT_TTL_MS };
  return hotspots;
}

function invalidateHotspotsCache() {
  hotspotsCache = { value: null, expiresAt: 0 };
}

/**
 * Check if a point is inside a polygon using ray-casting algorithm
 * @param {Object} point - {lat, lng}
 * @param {Array} polygon - Array of [lng, lat] coordinate pairs (GeoJSON format)
 * @returns {Boolean}
 */
function isPointInPolygon(point, polygon) {
  const { lat, lng } = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0]; // longitude
    const yi = polygon[i][1]; // latitude
    const xj = polygon[j][0];
    const yj = polygon[j][1];

    const intersect = ((yi > lat) !== (yj > lat)) &&
      (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi);
    
    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Calculate distance between two points using Haversine formula
 * @param {Object} point1 - {lat, lng}
 * @param {Object} point2 - {lat, lng}
 * @returns {Number} Distance in meters
 */
function calculateDistance(point1, point2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = point1.lat * Math.PI / 180;
  const φ2 = point2.lat * Math.PI / 180;
  const Δφ = (point2.lat - point1.lat) * Math.PI / 180;
  const Δλ = (point2.lng - point1.lng) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Get the center point of a polygon
 * @param {Array} polygon - Array of [lng, lat] coordinate pairs
 * @returns {Object} {lat, lng}
 */
function getPolygonCenter(polygon) {
  let sumLat = 0;
  let sumLng = 0;
  
  for (const [lng, lat] of polygon) {
    sumLat += lat;
    sumLng += lng;
  }
  
  return {
    lat: sumLat / polygon.length,
    lng: sumLng / polygon.length,
  };
}

/**
 * Check if officer has recently been alerted about this hotspot
 * @param {String} officerId
 * @param {String} hotspotId
 * @returns {Boolean}
 */
function hasRecentAlert(officerId, hotspotId) {
  const key = `${officerId}-${hotspotId}`;
  const lastAlert = recentAlerts.get(key);
  
  if (!lastAlert) return false;
  
  const timeSinceAlert = Date.now() - lastAlert;
  if (timeSinceAlert > ALERT_COOLDOWN) {
    recentAlerts.delete(key);
    return false;
  }
  
  return true;
}

/**
 * Mark that an officer has been alerted about a hotspot
 * @param {String} officerId
 * @param {String} hotspotId
 */
function markAlertSent(officerId, hotspotId) {
  const key = `${officerId}-${hotspotId}`;
  recentAlerts.set(key, Date.now());
}

/**
 * Check if patrol location is entering a hotspot and trigger alert if needed
 * @param {Object} patrol - Patrol document
 * @param {Object} location - {lat, lng}
 * @param {String} officerId - Officer's user ID
 */
async function checkHotspotEntry(patrol, location, officerId) {
  try {
    const hotspots = await getCachedHotspots();

    if (hotspots.length === 0) {
      return;
    }

    // Check each hotspot
    for (const hotspot of hotspots) {
      // Skip if officer was recently alerted about this hotspot
      if (hasRecentAlert(officerId, hotspot._id.toString())) {
        continue;
      }

      // Check if location is inside hotspot polygon
      const polygon = hotspot.geometry.coordinates[0]; // First ring of polygon
      const isInside = isPointInPolygon(location, polygon);

      if (isInside) {
        await triggerHotspotAlert(patrol, hotspot, location, officerId);
        markAlertSent(officerId, hotspot._id.toString());
      }
    }
  } catch (error) {
    console.error('[Geofencing] Error checking hotspot entry:', error);
  }
}

/**
 * Trigger an alert when officer enters a hotspot
 * @param {Object} patrol - Patrol document
 * @param {Object} hotspot - Hotspot document
 * @param {Object} location - {lat, lng}
 * @param {String} officerId - Officer's user ID
 */
async function triggerHotspotAlert(patrol, hotspot, location, officerId) {
  try {
    // Get officer details. Both `phone` (canonical) and `phoneNumber` (legacy)
    // are selected so notification.service can fall back if needed.
    const officer = await User.findById(officerId).select('fullName badgeNumber stationId phone phoneNumber fcmToken');
    
    if (!officer) {
      console.error('[Geofencing] Officer not found:', officerId);
      return;
    }

    // Send SMS/Push notification for high-risk zones
    if (hotspot.riskLevel === 'high' || hotspot.riskLevel === 'critical') {
      await sendHotspotWarning(officer, hotspot);
    }

    // Determine alert priority based on risk level
    const priorityMap = {
      low: 'low',
      medium: 'medium',
      high: 'high',
      critical: 'high',
    };
    const priority = priorityMap[hotspot.riskLevel] || 'medium';

    // Get center of hotspot for location reference
    const hotspotCenter = getPolygonCenter(hotspot.geometry.coordinates[0]);

    // Create alert
    const alert = await Alert.create({
      type: 'crime',
      priority,
      title: `Officer Entering ${hotspot.riskLevel.toUpperCase()} Risk Zone`,
      message: `Officer ${officer.fullName} (Badge: ${officer.badgeNumber}) has entered hotspot "${hotspot.zoneName}" (${hotspot.riskLevel} risk${hotspot.crimeType ? `, ${hotspot.crimeType}` : ''}). Exercise caution and maintain situational awareness.`,
      recipientIds: [officerId],
      location: {
        type: 'Point',
        coordinates: [location.lng, location.lat],
      },
      createdBy: officerId, // Self-generated alert
      requiresAcknowledgment: hotspot.riskLevel === 'high' || hotspot.riskLevel === 'critical',
    });

    // Also notify station commander and supervisors
    const supervisors = await User.find({
      role: { $in: ['commander', 'admin'] },
      stationId: officer.stationId,
      status: 'active',
    }).select('_id');

    if (supervisors.length > 0) {
      const supervisorIds = supervisors.map(s => s._id);
      
      // Create notification alert for supervisors
      await Alert.create({
        type: 'crime',
        priority,
        title: `Officer in ${hotspot.riskLevel.toUpperCase()} Risk Zone`,
        message: `Officer ${officer.fullName} (Badge: ${officer.badgeNumber}) has entered hotspot "${hotspot.zoneName}" (${hotspot.riskLevel} risk). Monitor patrol status.`,
        recipientIds: supervisorIds,
        location: {
          type: 'Point',
          coordinates: [location.lng, location.lat],
        },
        createdBy: officerId,
        requiresAcknowledgment: false,
      });
    }

    // Emit real-time notification
    const io = getIO();
    
    const payload = {
      _id: alert._id,
      type: 'hotspot_entry',
      priority,
      hotspot: {
        id: hotspot._id,
        name: hotspot.zoneName,
        riskLevel: hotspot.riskLevel,
        crimeType: hotspot.crimeType,
      },
      officer: {
        id: officer._id,
        fullName: officer.fullName,
        badgeNumber: officer.badgeNumber,
      },
      location,
      timestamp: new Date(),
    };

    // Notify the officer
    io.to(`user:${officerId}`).emit('patrol:hotspot_entry', payload);

    // Notify supervisors
    if (officer.stationId) {
      io.to(`station:${officer.stationId.toString()}`).emit('patrol:hotspot_entry', payload);
    }
    io.to('role:commander').to('role:admin').emit('patrol:hotspot_entry', payload);

    // Log the event
    await logAudit({
      userId: officerId,
      action: 'PATROL_HOTSPOT_ENTRY',
      entityType: 'patrol_log',
      entityId: patrol._id,
      details: {
        hotspotId: hotspot._id,
        hotspotName: hotspot.zoneName,
        riskLevel: hotspot.riskLevel,
        location,
      },
    });

    console.log(`[Geofencing] Alert triggered: Officer ${officer.badgeNumber} entered ${hotspot.zoneName} (${hotspot.riskLevel} risk)`);
  } catch (error) {
    console.error('[Geofencing] Error triggering hotspot alert:', error);
  }
}

/**
 * Check if officer is exiting a hotspot (optional feature)
 * @param {Object} patrol - Patrol document
 * @param {Object} previousLocation - {lat, lng}
 * @param {Object} currentLocation - {lat, lng}
 * @param {String} officerId - Officer's user ID
 */
async function checkHotspotExit(patrol, previousLocation, currentLocation, officerId) {
  try {
    const hotspots = await getCachedHotspots();

    for (const hotspot of hotspots) {
      const polygon = hotspot.geometry.coordinates[0];
      const wasInside = isPointInPolygon(previousLocation, polygon);
      const isInside = isPointInPolygon(currentLocation, polygon);

      // Officer exited the hotspot
      if (wasInside && !isInside) {
        const io = getIO();
        const officer = await User.findById(officerId).select('fullName badgeNumber stationId');

        const payload = {
          type: 'hotspot_exit',
          hotspot: {
            id: hotspot._id,
            name: hotspot.zoneName,
            riskLevel: hotspot.riskLevel,
          },
          officer: {
            id: officer._id,
            fullName: officer.fullName,
            badgeNumber: officer.badgeNumber,
          },
          location: currentLocation,
          timestamp: new Date(),
        };

        // Notify officer and supervisors
        io.to(`user:${officerId}`).emit('patrol:hotspot_exit', payload);
        
        if (officer.stationId) {
          io.to(`station:${officer.stationId.toString()}`).emit('patrol:hotspot_exit', payload);
        }

        console.log(`[Geofencing] Officer ${officer.badgeNumber} exited ${hotspot.zoneName}`);
      }
    }
  } catch (error) {
    console.error('[Geofencing] Error checking hotspot exit:', error);
  }
}

/**
 * Clean up old alert cooldown entries (run periodically)
 */
function cleanupAlertCache() {
  const now = Date.now();
  for (const [key, timestamp] of recentAlerts.entries()) {
    if (now - timestamp > ALERT_COOLDOWN) {
      recentAlerts.delete(key);
    }
  }
}

// Clean up cache every hour (skip in tests — setInterval keeps Jest open)
if (process.env.NODE_ENV !== 'test') {
  setInterval(cleanupAlertCache, 60 * 60 * 1000);
}

module.exports = {
  checkHotspotEntry,
  checkHotspotExit,
  isPointInPolygon,
  calculateDistance,
  getPolygonCenter,
  invalidateHotspotsCache,
};
