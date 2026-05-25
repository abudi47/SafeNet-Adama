const mongoose = require('mongoose');

const AUDIT_ACTIONS = [
  'USER_LOGIN',
  'USER_LOGIN_FAILED',
  'USER_LOGOUT',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_DEACTIVATED',
  'PASSWORD_CHANGED',
  'PASSWORD_RESET_REQUESTED',
  'PASSWORD_RESET_COMPLETED',
  'CASE_CREATED',
  'CASE_ASSIGNED',
  'CASE_STATUS_CHANGED',
  'CASE_DELETED',
  'EVIDENCE_COLLECTED',
  'EVIDENCE_TRANSFERRED',
  'EVIDENCE_VIEWED',
  'EVIDENCE_STATUS_UPDATED',
  'EVIDENCE_QR_SCANNED',
  'CRIMINAL_RECORD_CREATED',
  'CRIMINAL_RECORD_VIEWED',
  'CRIMINAL_RECORD_UPDATED',
  'WANTED_STATUS_CHANGED',
  'ID_VERIFICATION',
  'FAYDA_VERIFICATION',
  'ALERT_BROADCAST',
  'ALERT_ACKNOWLEDGED',
  'ALERT_RESOLVED',
  'ALERT_DELETED',
  'ALERT_ESCALATED',
  'ALERT_MANUALLY_ESCALATED',
  'REPORT_GENERATED',
  'REPORT_EXPORTED',
  'STATION_CREATED',
  'STATION_UPDATED',
  'STATION_DELETED',
  'PERSON_CREATED',
  'PERSON_UPDATED',
  'PERSON_DELETED',
  'SUSPECT_LINKED',
  'PERSON_LINKED',
  'PERSON_UNLINKED',
  'SUSPECT_PRIORITY_CHANGED',
  'SUSPECT_STATUS_CHANGED',
  'SUSPECT_MUGSHOT_UPLOADED',
  'CRIMINAL_RECORD_DRAFT_CREATED',
  'CRIMINAL_RECORD_DRAFT_APPROVED',
  'CRIMINAL_RECORD_DRAFT_REJECTED',
  'CRIMINAL_RECORD_OFFICIAL_CREATED',
  'PATROL_STARTED',
  'PATROL_ENDED',
  'PATROL_HOTSPOT_ENTRY',
  'FCM_TOKEN_REGISTERED',
  'FCM_TOKEN_REMOVED',
  'TAMPER_ATTEMPT',
];

const ENTITY_TYPES = [
  'user',
  'case',
  'evidence',
  'criminal_record',
  'alert',
  'station',
  'report',
  'patrol_log',
  'person',
  'hotspot',
  'case_person_link',
  'criminal_record_draft',
];

const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    action: {
      type: String,
      required: [true, 'Audit action is required'],
      enum: { values: AUDIT_ACTIONS, message: '{VALUE} is not a recognized audit action' },
    },
    entityType: {
      type: String,
      required: [true, 'Entity type is required'],
      enum: { values: ENTITY_TYPES, message: '{VALUE} is not a valid entity type' },
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// --- Indexes ---
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ userId: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });
auditLogSchema.index({ entityType: 1, action: 1, 'details.affectedCaseIds': 1 });

// --- IMMUTABILITY: Block all update and delete operations ---

function blockMutation(next) {
  const err = new Error('Audit logs are immutable — update and delete operations are forbidden');
  err.name = 'ImmutableRecordError';
  next(err);
}

auditLogSchema.pre('updateOne', blockMutation);
auditLogSchema.pre('updateMany', blockMutation);
auditLogSchema.pre('findOneAndUpdate', blockMutation);
auditLogSchema.pre('findOneAndReplace', blockMutation);
auditLogSchema.pre('findOneAndDelete', blockMutation);
auditLogSchema.pre('deleteOne', blockMutation);
auditLogSchema.pre('deleteMany', blockMutation);

// Also block instance-level remove
auditLogSchema.pre('remove', blockMutation);

// --- Static: convenience creator ---
auditLogSchema.statics.log = async function ({
  userId,
  action,
  entityType,
  entityId,
  details,
  ipAddress,
  userAgent,
}) {
  return this.create({
    userId,
    action,
    entityType,
    entityId,
    details,
    ipAddress,
    userAgent,
    timestamp: new Date(),
  });
};

auditLogSchema.statics.AUDIT_ACTIONS = AUDIT_ACTIONS;
auditLogSchema.statics.ENTITY_TYPES = ENTITY_TYPES;

const AuditLog = mongoose.model('AuditLog', auditLogSchema, 'audit_logs');

module.exports = AuditLog;
