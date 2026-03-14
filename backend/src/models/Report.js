const mongoose = require('mongoose');

const REPORT_TYPES = ['daily', 'weekly', 'monthly'];

const periodSchema = new mongoose.Schema(
  {
    start: { type: Date, required: true },
    end: { type: Date, required: true },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Report title is required'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Report type is required'],
      enum: { values: REPORT_TYPES, message: '{VALUE} is not a valid report type' },
    },
    period: {
      type: periodSchema,
      required: [true, 'Report period is required'],
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Report generator is required'],
    },
    stationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
reportSchema.index({ type: 1 });
reportSchema.index({ generatedBy: 1 });
reportSchema.index({ stationId: 1 });
reportSchema.index({ createdAt: -1 });

// --- Virtuals ---
reportSchema.virtual('isCityWide').get(function () {
  return !this.stationId;
});

// --- Statics ---
reportSchema.statics.REPORT_TYPES = REPORT_TYPES;

const Report = mongoose.model('Report', reportSchema);

module.exports = Report;
