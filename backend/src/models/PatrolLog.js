const mongoose = require('mongoose');

// --- Sub-schema ---

const routePointSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

// --- Main schema ---

const patrolLogSchema = new mongoose.Schema(
  {
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Officer reference is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'completed'],
        message: '{VALUE} is not a valid patrol status',
      },
      default: 'active',
    },
    route: [routePointSchema],
    startTime: {
      type: Date,
      required: [true, 'Patrol start time is required'],
      default: Date.now,
    },
    endTime: {
      type: Date,
    },
    vehicleId: {
      type: String,
      trim: true,
    },
    stationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
// Hot paths:
//   - "active patrols at my station" (commander/admin maps)
//   - "officer's own patrols, newest first"
//   - "station's patrols, newest first" (admin reports)
patrolLogSchema.index({ officerId: 1, status: 1 });
patrolLogSchema.index({ stationId: 1, status: 1, startTime: -1 });
patrolLogSchema.index({ officerId: 1, startTime: -1 });
patrolLogSchema.index({ startTime: -1 });

// --- Virtuals ---
patrolLogSchema.virtual('durationMinutes').get(function () {
  if (!this.endTime) {
    return Math.round((Date.now() - this.startTime.getTime()) / 60000);
  }
  return Math.round((this.endTime.getTime() - this.startTime.getTime()) / 60000);
});

// Auto-set endTime when status changes to completed
patrolLogSchema.pre('save', function (next) {
  if (this.isModified('status') && this.status === 'completed' && !this.endTime) {
    this.endTime = new Date();
  }
  next();
});

const PatrolLog = mongoose.model('PatrolLog', patrolLogSchema, 'patrol_logs');

module.exports = PatrolLog;
