const { AuditLog } = require('../models');

/**
 * Creates an audit log entry. Used inside controllers after mutations.
 */
const logAudit = async ({ userId, action, entityType, entityId, details, req }) => {
  try {
    await AuditLog.create({
      userId: userId || null,
      action,
      entityType,
      entityId: entityId || null,
      details: details || {},
      ipAddress: req?.ip || req?.connection?.remoteAddress || null,
      userAgent: req?.headers?.['user-agent'] || null,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
};

module.exports = { logAudit };
