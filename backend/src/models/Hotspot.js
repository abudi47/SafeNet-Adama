const mongoose = require('mongoose');

const RISK_LEVELS = ['low', 'medium', 'high', 'critical'];

const hotspotSchema = new mongoose.Schema(
  {
    zoneName: {
      type: String,
      required: [true, 'Zone name is required'],
      trim: true,
    },
    riskLevel: {
      type: String,
      required: [true, 'Risk level is required'],
      enum: { values: RISK_LEVELS, message: '{VALUE} is not a valid risk level' },
    },
    geometry: {
      type: {
        type: String,
        enum: ['Polygon'],
        default: 'Polygon',
      },
      coordinates: {
        type: [[[Number]]], // Array of arrays of [lng, lat] pairs (GeoJSON Polygon)
        required: [true, 'Zone coordinates are required'],
      },
    },
    crimeType: {
      type: String,
      trim: true,
    },
    confidenceScore: {
      type: Number,
      min: [0, 'Confidence score must be between 0 and 1'],
      max: [1, 'Confidence score must be between 0 and 1'],
    },
    predictedCount: {
      type: Number,
      min: 0,
    },
    algorithm: {
      type: String,
      trim: true,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
hotspotSchema.index({ riskLevel: 1 });
hotspotSchema.index({ crimeType: 1 });
hotspotSchema.index({ geometry: '2dsphere' });

// --- Statics ---
hotspotSchema.statics.RISK_LEVELS = RISK_LEVELS;

const Hotspot = mongoose.model('Hotspot', hotspotSchema);

module.exports = Hotspot;
