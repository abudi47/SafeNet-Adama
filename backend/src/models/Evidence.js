const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

// --- Sub-schemas ---

const custodyEntrySchema = new mongoose.Schema(
  {
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
    },
  },
  { _id: true }
);

// --- Status constants ---
const EVIDENCE_STATUSES = [
  'collected',
  'in_transit',
  'received',
  'in_analysis',
  'in_storage',
  'in_court',
  'disposed',
  'archived',
];

const EVIDENCE_TYPES = ['physical', 'digital', 'document', 'photo', 'video'];

// --- Main schema ---

const evidenceSchema = new mongoose.Schema(
  {
    caseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
      required: [true, 'Case reference is required'],
    },
    qrCode: {
      type: String,
      unique: true,
    },
    type: {
      type: String,
      required: [true, 'Evidence type is required'],
      enum: { values: EVIDENCE_TYPES, message: '{VALUE} is not a valid evidence type' },
    },
    description: {
      type: String,
      required: [true, 'Evidence description is required'],
    },
    status: {
      type: String,
      enum: { values: EVIDENCE_STATUSES, message: '{VALUE} is not a valid evidence status' },
      default: 'collected',
    },
    mediaUrls: [{ type: String }],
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
    chainOfCustody: [custodyEntrySchema],
    collectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Collecting officer is required'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
evidenceSchema.index({ caseId: 1 });
// qrCode unique index is already declared on the field definition
evidenceSchema.index({ status: 1 });
evidenceSchema.index({ collectedBy: 1 });

// --- Strip empty GeoJSON location ---
evidenceSchema.pre('validate', function (next) {
  if (this.location && (!this.location.coordinates || this.location.coordinates.length === 0)) {
    this.location = undefined;
  }
  if (this.isNew && !this.qrCode) {
    this.qrCode = `EV-${uuidv4().split('-')[0].toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
  }
  next();
});

// Add initial custody entry on creation
evidenceSchema.pre('save', function (next) {
  if (this.isNew && this.chainOfCustody.length === 0) {
    this.chainOfCustody.push({
      officerId: this.collectedBy,
      action: 'collected',
      timestamp: new Date(),
      notes: 'Evidence initially collected at scene',
    });
  }
  next();
});

// --- Statics ---
evidenceSchema.statics.EVIDENCE_STATUSES = EVIDENCE_STATUSES;
evidenceSchema.statics.EVIDENCE_TYPES = EVIDENCE_TYPES;

const Evidence = mongoose.model('Evidence', evidenceSchema, 'evidence');

module.exports = Evidence;
