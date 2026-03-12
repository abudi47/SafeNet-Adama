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
const ALERT_PRIORITIES = ['low', 'medium', 'high'];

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
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
alertSchema.index({ status: 1, priority: 1 });
alertSchema.index({ recipientIds: 1 });
alertSchema.index({ createdBy: 1 });
alertSchema.index({ caseId: 1 });
alertSchema.index({ createdAt: -1 });

// --- Virtuals ---
alertSchema.virtual('acknowledgmentRate').get(function () {
  if (!this.recipientIds?.length) return 0;
  return this.acknowledgedBy.length / this.recipientIds.length;
});

alertSchema.virtual('isExpired').get(function () {
  if (!this.expiresAt) return false;
  return new Date() > this.expiresAt;
});

// --- Statics ---
alertSchema.statics.ALERT_TYPES = ALERT_TYPES;
alertSchema.statics.ALERT_PRIORITIES = ALERT_PRIORITIES;

const Alert = mongoose.model('Alert', alertSchema);

module.exports = Alert;
