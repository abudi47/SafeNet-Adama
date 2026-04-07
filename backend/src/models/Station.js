const mongoose = require('mongoose');

const stationSchema = new mongoose.Schema(
  {
    stationCode: {
      type: String,
      required: [true, 'Station code is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Station name is required'],
      trim: true,
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
    },
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Station coordinates are required'],
      },
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
stationSchema.index({ coordinates: '2dsphere' });

// --- Virtual: officer count (populated via aggregation or manual lookup) ---
stationSchema.virtual('officers', {
  ref: 'User',
  localField: '_id',
  foreignField: 'stationId',
});

// Helper to get lat/lng in the format the frontend expects
stationSchema.virtual('lat').get(function () {
  return this.coordinates?.coordinates?.[1];
});

stationSchema.virtual('lng').get(function () {
  return this.coordinates?.coordinates?.[0];
});

// Static helper: create from { lat, lng } input
stationSchema.statics.fromLatLng = function (lat, lng) {
  return { type: 'Point', coordinates: [lng, lat] };
};

const Station = mongoose.model('Station', stationSchema);

module.exports = Station;
