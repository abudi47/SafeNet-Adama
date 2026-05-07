const mongoose = require('mongoose');

// --- Sub-schemas ---

const acknowledgeEntrySchema = new mongoose.Schema(
  {
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    acknowledgedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// --- Constants ---
const ALERT_TYPES = ['crime', 'missing', 'wanted', 'emergency'];
const ALERT_PRIORITIES = ['low', 'medium', 'high', 'critical'];

// --- Main schema ---

const alertSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: [true, 'Alert type is required'],
      enum: { values: ALERT_TYPES, message: '{VALUE} is not a valid alert type' },
    },
    priority: {
      type: String,
      required: [true, 'Alert priority is required'],
      enum: { values: ALERT_PRIORITIES, message: '{VALUE} is not a valid priority' },
      default: 'medium',
    },
    title: {
      type: String,
      required: [true, 'Alert title is required'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Alert message is required'],
    },
    recipientIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    acknowledgedBy: [acknowledgeEntrySchema],
    caseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Alert creator is required'],
    },
    stationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
      },
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'resolved'],
        message: '{VALUE} is not a valid alert status',
      },
      default: 'active',
    },
    expiresAt: {
      type: Date,
    },
    escalationLevel: {
      type: Number,
      default: 0,
      min: 0,
      max: 3,
    },
    escalatedAt: {
      type: Date,
    },
    escalatedTo: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    requiresAcknowledgment: {
      type: Boolean,
      default: true,
    },
    acknowledgmentDeadline: {
      type: Date,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
// Single-field for ad-hoc queries.
alertSchema.index({ recipientIds: 1 });
alertSchema.index({ createdBy: 1 });
alertSchema.index({ caseId: 1 });

// Compound indexes for the hot paths:
//   - "active alerts for my station" (used by getActive + list with status filter)
//   - "all alerts for my station" sorted newest-first
//   - escalation checker scans active+deadline-passed alerts globally
alertSchema.index({ stationId: 1, status: 1, priority: -1 });
alertSchema.index({ stationId: 1, createdAt: -1 });
alertSchema.index({ status: 1, requiresAcknowledgment: 1, acknowledgmentDeadline: 1 });

// --- Virtuals ---
alertSchema.virtual('acknowledgmentRate').get(function () {
  if (!this.recipientIds?.length) return 0;
  return this.acknowledgedBy.length / this.recipientIds.length;
});

alertSchema.virtual('isExpired').get(function () {
  if (!this.expiresAt) return false;
  return new Date() > this.expiresAt;
});

alertSchema.virtual('isAcknowledgmentOverdue').get(function () {
  if (!this.requiresAcknowledgment || !this.acknowledgmentDeadline) return false;
  if (this.acknowledgedBy.length >= this.recipientIds.length) return false;
  return new Date() > this.acknowledgmentDeadline;
});

// --- Middleware ---
// Set acknowledgment deadline automatically (15 minutes from creation)
alertSchema.pre('save', function (next) {
  if (this.isNew && this.requiresAcknowledgment && !this.acknowledgmentDeadline) {
    this.acknowledgmentDeadline = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  }
  next();
});

// --- Statics ---
alertSchema.statics.ALERT_TYPES = ALERT_TYPES;
alertSchema.statics.ALERT_PRIORITIES = ALERT_PRIORITIES;

const Alert = mongoose.model('Alert', alertSchema);

module.exports = Alert;
