const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { getCorsAllowedOrigins } = require('./corsOrigins');
const { getJwtSecret } = require('./jwt');

const JWT_SECRET = getJwtSecret();

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: getCorsAllowedOrigins(),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        socket.data.role = 'public';
        return next();
      }

      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id).select('fullName badgeNumber role stationId status');

      if (!user || user.status !== 'active') {
        return next(new Error('Authentication failed'));
      }

      socket.data.userId = user._id.toString();
      socket.data.role = user.role;
      socket.data.badgeNumber = user.badgeNumber;
      socket.data.stationId = user.stationId?.toString();

      next();
    } catch (err) {
      if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
        socket.data.role = 'public';
        return next();
      }
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, role, stationId } = socket.data;

    socket.join('public');

    if (userId) {
      socket.join(`user:${userId}`);
      socket.join(`role:${role}`);
      if (stationId) socket.join(`station:${stationId}`);

      console.log(`[Socket] ${role} ${socket.data.badgeNumber || 'user'} connected (${socket.id})`);
    } else {
      console.log(`[Socket] Public client connected (${socket.id})`);
    }

    socket.on('disconnect', () => {
      if (userId) {
        console.log(`[Socket] ${role} ${socket.data.badgeNumber || 'user'} disconnected`);
      }
    });
  });

  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.io not initialized — call initSocket(server) first');
  return io;
}

/**
 * Emit a new alert to all recipients.
 * @param {Object} alert - The populated alert document
 * @param {string[]} recipientIds - Array of user ObjectId strings
 */
function emitAlert(alert, recipientIds) {
  const payload = {
    _id: alert._id,
    type: alert.type,
    priority: alert.priority,
    title: alert.title,
    message: alert.message,
    status: alert.status ?? 'active',
    caseId: alert.caseId,
    createdAt: alert.createdAt,
    acknowledgedBy: Array.isArray(alert.acknowledgedBy) ? alert.acknowledgedBy : [],
  };

  for (const uid of recipientIds) {
    getIO().to(`user:${uid.toString()}`).emit('alert:new', payload);
  }

  if (alert.priority === 'high') {
    getIO().emit('alert:critical', payload);
  }
}

/**
 * Emit a case status change to assigned officers + station room.
 */
function emitCaseUpdate(caseDoc, updateType = 'status_changed') {
  const payload = {
    _id: caseDoc._id,
    caseNumber: caseDoc.caseNumber,
    status: caseDoc.status,
    crimeType: caseDoc.crimeType,
    updateType,
    updatedAt: caseDoc.updatedAt || new Date(),
  };

  if (caseDoc.assignedOfficerIds?.length) {
    for (const oid of caseDoc.assignedOfficerIds) {
      getIO().to(`user:${oid.toString()}`).emit('case:updated', payload);
    }
  }

  if (caseDoc.stationId) {
    getIO().to(`station:${caseDoc.stationId.toString()}`).emit('case:updated', payload);
  }

  getIO().to('role:admin').to('role:commander').emit('case:updated', payload);
}

/**
 * Emit patrol GPS update to command + station rooms.
 */
function emitPatrolLocation(patrol, point) {
  const payload = {
    patrolId: patrol._id,
    officerId: patrol.officerId,
    lat: point.lat,
    lng: point.lng,
    timestamp: point.timestamp,
  };

  if (patrol.stationId) {
    getIO().to(`station:${patrol.stationId.toString()}`).emit('patrol:location', payload);
  }

  getIO().to('role:commander').to('role:admin').emit('patrol:location', payload);
}

/**
 * Emit patrol lifecycle events (started / ended).
 */
function emitPatrolEvent(patrol, event) {
  const payload = {
    patrolId: patrol._id,
    officerId: patrol.officerId,
    status: patrol.status,
    event,
  };

  if (patrol.stationId) {
    getIO().to(`station:${patrol.stationId.toString()}`).emit('patrol:event', payload);
  }

  getIO().to('role:commander').to('role:admin').emit('patrol:event', payload);
}

/**
 * Notify the case's station (CSO/officers/investigators/commander) and global admins
 * about a new public crime report. Routing is strictly per-station — admins always
 * see everything; other stations never see this case.
 */
function emitPublicReport(caseDoc) {
  const payload = {
    _id: caseDoc._id,
    caseNumber: caseDoc.caseNumber,
    crimeType: caseDoc.crimeType,
    status: caseDoc.status,
    stationId: caseDoc.stationId,
    createdAt: caseDoc.createdAt,
  };

  const io = getIO();

  if (caseDoc.stationId) {
    io.to(`station:${caseDoc.stationId.toString()}`).emit('public:new_report', payload);
  }

  io.to('role:admin').emit('public:new_report', payload);
}

module.exports = {
  initSocket,
  getIO,
  emitAlert,
  emitCaseUpdate,
  emitPatrolLocation,
  emitPatrolEvent,
  emitPublicReport,
};
