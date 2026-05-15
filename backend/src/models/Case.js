const mongoose = require('mongoose');

// --- Sub-schemas ---

const caseNoteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['general', 'investigation_update', 'status_change', 'evidence_note', 'cso_note'],
      default: 'general',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const reporterInfoSchema = new mongoose.Schema(
  {
    nationalId: { type: String },
    name: { type: String },
    phone: { type: String },
    email: { type: String },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    address: { type: String },
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [lng, lat]
      },
    },
  },
  { _id: false, minimize: false }
);

locationSchema.pre('validate', function (next) {
  if (this.coordinates) {
    const coords = this.coordinates.coordinates;
    if (!Array.isArray(coords) || coords.length < 2 || coords.some((c) => c == null || isNaN(c))) {
      this.coordinates = undefined;
    } else if (!this.coordinates.type) {
      this.coordinates.type = 'Point';
    }
  }
  next();
});

// --- Status constants ---
const CASE_STATUSES = [
  'pending',
  'registered',
  'assigned',
  'investigating',
  'under_review',
  'pending_closure',
  'closed',
  'rejected',
];

const VALID_TRANSITIONS = {
  pending: ['registered', 'rejected'],
  registered: ['assigned'],
  assigned: ['investigating'],
  investigating: ['under_review'],
  under_review: ['pending_closure', 'investigating'],
  pending_closure: ['closed'],
  closed: [],
  rejected: [],
};

const CRIME_TYPES = [
  'assault',
  'burglary',
  'theft',
  'robbery',
  'vehicle_theft',
  'drug_related',
  'weapons',
  'cybercrime',
  'fraud',
  'homicide',
  'domestic_violence',
  'vandalism',
  'other',
];

// --- Main schema ---

const caseSchema = new mongoose.Schema(
  {
    caseNumber: {
      type: String,
      unique: true,
      required: true,
    },
    crimeType: {
      type: String,
      required: [true, 'Crime type is required'],
      enum: { values: CRIME_TYPES, message: '{VALUE} is not a valid crime type' },
    },
    description: {
      type: String,
    },
    status: {
      type: String,
      enum: { values: CASE_STATUSES, message: '{VALUE} is not a valid case status' },
      default: 'pending',
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high', 'critical'],
        message: '{VALUE} is not a valid priority',
      },
      default: 'medium',
    },
    location: locationSchema,
    assignedOfficerIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    evidenceIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Evidence',
      },
    ],
    suspectIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CriminalRecord',
      },
    ],
    personIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Person',
      },
    ],
    mediaUrls: [{ type: String }],
    notes: [caseNoteSchema],
    reporterInfo: reporterInfoSchema,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    stationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
    },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
// Single-field indexes kept for ad-hoc filters not covered by compounds.
caseSchema.index({ status: 1 });
caseSchema.index({ priority: 1 });
caseSchema.index({ crimeType: 1 });
caseSchema.index({ assignedOfficerIds: 1 });
caseSchema.index({ 'location.coordinates': '2dsphere' });

// PERFORMANCE: Index for timeline queries
caseSchema.index({ createdBy: 1, createdAt: -1 });

// Compound indexes for the hottest query paths:
//   - List screen scoped to a station, ordered newest-first (CSO/officer/commander)
//   - Same path, but additionally filtered by status (the most common UI state)
//   - Officer "my cases" within a station
//   - Aggregations (station + non-deleted) for stats/dashboard
caseSchema.index({ stationId: 1, isDeleted: 1, createdAt: -1 });
caseSchema.index({ stationId: 1, status: 1, createdAt: -1 });
caseSchema.index({ stationId: 1, assignedOfficerIds: 1, createdAt: -1 });
caseSchema.index({ isDeleted: 1, createdAt: -1 });

// --- Auto-generate case number ---
caseSchema.pre('validate', async function (next) {
  if (this.isNew && !this.caseNumber) {
    const year = new Date().getFullYear();
    const prefix = `FIR-${year}-`;
    const MAX_RETRIES = 5;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const lastCase = await mongoose
        .model('Case')
        .findOne({ caseNumber: { $regex: `^${prefix}` } })
        .sort({ caseNumber: -1 })
        .select('caseNumber')
        .lean();

      let seq = 1;
      if (lastCase) {
        const lastSeq = parseInt(lastCase.caseNumber.split('-').pop(), 10);
        seq = (lastSeq || 0) + 1;
      }

      const candidate = `${prefix}${String(seq).padStart(4, '0')}`;
      const existing = await mongoose.model('Case').findOne({ caseNumber: candidate }).select('_id').lean();
      if (!existing) {
        this.caseNumber = candidate;
        return next();
      }
    }
    return next(new Error('Unable to generate unique case number after retries. Please try again.'));
  }
  next();
});

// --- Status transition validation ---
caseSchema.pre('save', function (next) {
  if (this.isModified('status') && !this.isNew) {
    const prev = this._original?.status;
    if (prev && VALID_TRANSITIONS[prev]) {
      if (!VALID_TRANSITIONS[prev].includes(this.status)) {
        return next(
          new Error(`Invalid status transition: ${prev} → ${this.status}`)
        );
      }
    }
  }
  next();
});

// Capture original status for transition validation
caseSchema.pre('init', function (doc) {
  this._original = { status: doc.status };
});

// --- Statics ---
caseSchema.statics.CASE_STATUSES = CASE_STATUSES;
caseSchema.statics.VALID_TRANSITIONS = VALID_TRANSITIONS;
caseSchema.statics.CRIME_TYPES = CRIME_TYPES;

const Case = mongoose.model('Case', caseSchema);

module.exports = Case;
