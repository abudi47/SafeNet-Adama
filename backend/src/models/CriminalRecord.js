const mongoose = require('mongoose');

// --- Sub-schemas ---

const criminalHistoryEntrySchema = new mongoose.Schema(
  {
    crimeType: { type: String, required: true },
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
    date: { type: Date },
    disposition: { type: String },
    sentence: { type: String },
  },
  { _id: true }
);

const physicalDescriptionSchema = new mongoose.Schema(
  {
    height: { type: String },
    weight: { type: String },
    distinguishingMarks: { type: String },
  },
  { _id: false }
);

// --- Main schema ---

const criminalRecordSchema = new mongoose.Schema(
  {
    // Fayda ID — primary national identity key (kept as nationalId for backwards compatibility)
    nationalId: {
      type: String,
      required: [true, 'National ID (Fayda) is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    // FN Number — federal citizen registry number from the National ID Service
    fnNumber: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
    },
    address: {
      type: String,
      trim: true,
    },
    photo: {
      type: String, // Cloudinary URL
    },
    wantedStatus: {
      type: String,
      enum: {
        values: ['clear', 'wanted', 'missing'],
        message: '{VALUE} is not a valid wanted status',
      },
      default: 'clear',
    },
    // Primary case that led to this criminal record (set at approval time)
    primaryCaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
    },
    // Charges filed against this individual
    charges: [{ type: String, trim: true }],
    // Prosecution outcome
    convictionStatus: {
      type: String,
      enum: ['pending', 'convicted', 'acquitted', 'dismissed'],
      default: 'pending',
    },
    // Sentencing outcome
    sentenceStatus: {
      type: String,
      enum: ['pending', 'sentenced', 'served', 'suspended', 'acquitted'],
      default: 'pending',
    },
    criminalHistory: [criminalHistoryEntrySchema],
    associatedCases: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Case',
      },
    ],
    physicalDescription: physicalDescriptionSchema,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Commander who approved the criminal record draft that created this record
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Reference to the approved CriminalRecordDraft this record was generated from
    draftId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CriminalRecordDraft',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---
criminalRecordSchema.index({ wantedStatus: 1 });
criminalRecordSchema.index({ fullName: 'text' });
// PERFORMANCE: Compound index for public API queries (wanted/missing lists sorted by date)
criminalRecordSchema.index({ wantedStatus: 1, createdAt: -1 });
// PERFORMANCE: Index for case lookups
criminalRecordSchema.index({ associatedCases: 1 });

// --- Virtuals ---
criminalRecordSchema.virtual('offenseCount').get(function () {
  return this.criminalHistory?.length || 0;
});

const CriminalRecord = mongoose.model('CriminalRecord', criminalRecordSchema, 'criminal_records');

module.exports = CriminalRecord;
