const mongoose = require('mongoose');

const ObjectId = mongoose.Schema.Types.ObjectId;

const DRAFT_STATUSES = ['pending', 'approved', 'rejected'];

// ---------------------------------------------------------------------------
// Citizen snapshot (same shape as CasePersonLink for consistency)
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

const criminalRecordDraftSchema = new mongoose.Schema(
  {
    // Case and suspect link this draft was generated from
    caseId: {
      type: ObjectId,
      ref: 'Case',
      required: [true, 'caseId is required'],
    },
    casePersonLinkId: {
      type: ObjectId,
      ref: 'CasePersonLink',
      required: [true, 'casePersonLinkId is required'],
    },

    // National ID service identifiers
    citizenFaydaId: {
      type: String,
      required: [true, 'citizenFaydaId is required'],
      trim: true,
      uppercase: true,
    },
    citizenFnNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },

    // Snapshot captured at draft-creation time
    citizenSnapshot: {
      type: citizenSnapshotSchema,
      default: () => ({}),
    },

    status: {
      type: String,
      enum: {
        values: DRAFT_STATUSES,
        message: '{VALUE} is not a valid draft status',
      },
      default: 'pending',
    },

    // Officer who created the draft (recommended final suspect)
    recommendedByOfficerId: {
      type: ObjectId,
      ref: 'User',
      required: [true, 'recommendedByOfficerId is required'],
    },

    // Commander who approved or rejected the draft
    approvedByCommanderId: {
      type: ObjectId,
      ref: 'User',
    },
    rejectedByCommanderId: {
      type: ObjectId,
      ref: 'User',
    },
    rejectionReason: {
      type: String,
      trim: true,
    },

    // Charges and crime details recommended by the investigator
    charges: [{ type: String, trim: true }],
    crimeTypes: [{ type: String, trim: true }],

    evidenceSummary: {
      type: String,
      trim: true,
    },

    notes: {
      type: String,
      trim: true,
    },

    // Set after approval — points to the official CriminalRecord that was created
    criminalRecordId: {
      type: ObjectId,
      ref: 'CriminalRecord',
    },

    // Timestamps for approval/rejection actions
    approvedAt: { type: Date },
    rejectedAt: { type: Date },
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

// Commanders review pending drafts — this is the hottest query
criminalRecordDraftSchema.index({ status: 1, createdAt: -1 });

// Link back to case
criminalRecordDraftSchema.index({ caseId: 1, status: 1 });

// Lookup by citizen (for cross-case history)
criminalRecordDraftSchema.index({ citizenFaydaId: 1 });

// One active (pending) draft per citizen per case to prevent duplicates
criminalRecordDraftSchema.index(
  { caseId: 1, citizenFaydaId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'pending' },
  }
);

// ---------------------------------------------------------------------------
// Statics
// ---------------------------------------------------------------------------
criminalRecordDraftSchema.statics.DRAFT_STATUSES = DRAFT_STATUSES;

const CriminalRecordDraft = mongoose.model(
  'CriminalRecordDraft',
  criminalRecordDraftSchema,
  'criminal_record_drafts'
);

module.exports = CriminalRecordDraft;
