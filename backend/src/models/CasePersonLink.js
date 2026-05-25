const mongoose = require('mongoose');

const ObjectId = mongoose.Schema.Types.ObjectId;

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

const RELATIONSHIP_TYPES = [
  'suspect',
  'witness',
  'victim',
  'relative',
  'complainant',
  'officer',
  'informant',
  'associate',
  'other',
];

const SUSPECT_PRIORITIES = ['low', 'medium', 'high', 'main', 'final'];

const SUSPECT_STATUSES = [
  'under_investigation',
  'cleared',
  'wanted',
  'confirmed_criminal_candidate',
];

// ---------------------------------------------------------------------------
// Citizen snapshot sub-schema
// Stores a read-only copy of the citizen's data at the moment of linking.
// This ensures the case record remains consistent even if the NID service
// record is later updated.
// ---------------------------------------------------------------------------
const citizenSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String },
    dateOfBirth: { type: Date },
    gender: { type: String },
    phone: { type: String },
    email: { type: String },
    photo: { type: String },
    nationality: { type: String },
    address: {
      kebele: String,
      woreda: String,
      zone: String,
      region: String,
    },
  },
  { _id: false }
);

// ---------------------------------------------------------------------------
// Main schema
// ---------------------------------------------------------------------------

const casePersonLinkSchema = new mongoose.Schema(
  {
    caseId: {
      type: ObjectId,
      ref: 'Case',
      required: [true, 'caseId is required'],
    },

    // National ID Service identifiers — source of truth
    citizenFaydaId: {
      type: String,
      trim: true,
      uppercase: true,
    },
    citizenFnNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },

    // Read-only snapshot captured from the NID service at link time
    citizenSnapshot: {
      type: citizenSnapshotSchema,
      default: () => ({}),
    },

    relationshipType: {
      type: String,
      required: [true, 'relationshipType is required'],
      enum: {
        values: RELATIONSHIP_TYPES,
        message: '{VALUE} is not a valid relationship type',
      },
    },

    // Free-text role description used when relationshipType = 'other'
    customRole: {
      type: String,
      trim: true,
    },

    // Suspect-specific classification (only meaningful when relationshipType = 'suspect')
    suspectPriority: {
      type: String,
      enum: {
        values: SUSPECT_PRIORITIES,
        message: '{VALUE} is not a valid suspect priority',
      },
      default: 'low',
    },

    suspectStatus: {
      type: String,
      enum: {
        values: SUSPECT_STATUSES,
        message: '{VALUE} is not a valid suspect status',
      },
      default: 'under_investigation',
    },

    notes: {
      type: String,
      trim: true,
    },

    // References to evidence items (IDs or descriptions)
    evidenceReferences: [{ type: String }],

    /** Case-specific mugshot (investigation photo), separate from NID card photo in citizenSnapshot */
    mugshotUrl: {
      type: String,
      trim: true,
    },

    linkedByOfficerId: {
      type: ObjectId,
      ref: 'User',
      required: [true, 'linkedByOfficerId is required'],
    },

    // Soft delete
    isDeleted: { type: Boolean, default: false, select: false },
    deletedAt: { type: Date, select: false },
    deletedBy: { type: ObjectId, ref: 'User', select: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ---------------------------------------------------------------------------
// Indexes
// ---------------------------------------------------------------------------

// Primary access pattern: all links for a case
casePersonLinkSchema.index({ caseId: 1, isDeleted: 1 });

// Lookup by citizen identifiers (cross-case history)
casePersonLinkSchema.index({ citizenFaydaId: 1 });
casePersonLinkSchema.index({ citizenFnNumber: 1 });

// Prevent duplicate (same citizen, same role, same case)
casePersonLinkSchema.index(
  { caseId: 1, citizenFaydaId: 1, relationshipType: 1 },
  { unique: true, sparse: true }
);

// Suspect list queries (filter by priority/status within a case)
casePersonLinkSchema.index({ caseId: 1, relationshipType: 1, suspectPriority: 1 });

// ---------------------------------------------------------------------------
// Query middleware — exclude soft-deleted by default
// ---------------------------------------------------------------------------
casePersonLinkSchema.pre(/^find/, function (next) {
  if (!this.getOptions()._includeSoftDeleted) {
    this.where({ isDeleted: { $ne: true } });
  }
  next();
});

// ---------------------------------------------------------------------------
// Statics
// ---------------------------------------------------------------------------
casePersonLinkSchema.statics.RELATIONSHIP_TYPES = RELATIONSHIP_TYPES;
casePersonLinkSchema.statics.SUSPECT_PRIORITIES = SUSPECT_PRIORITIES;
casePersonLinkSchema.statics.SUSPECT_STATUSES = SUSPECT_STATUSES;

const CasePersonLink = mongoose.model('CasePersonLink', casePersonLinkSchema, 'case_person_links');

module.exports = CasePersonLink;
