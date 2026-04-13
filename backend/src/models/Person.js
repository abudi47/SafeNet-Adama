const mongoose = require('mongoose');

const PERSON_TYPES = ['victim', 'witness', 'complainant', 'relative'];

const personSchema = new mongoose.Schema(
  {
    nationalId: {
      type: String,
      trim: true,
      uppercase: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Person type is required'],
      enum: { values: PERSON_TYPES, message: '{VALUE} is not a valid person type' },
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    photo: {
      type: String,
      trim: true,
    },
    statement: {
      type: String,
    },
    caseIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Case',
      },
    ],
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
personSchema.index({ nationalId: 1 });
personSchema.index({ type: 1 });
personSchema.index({ caseIds: 1 });

// --- Statics ---
personSchema.statics.PERSON_TYPES = PERSON_TYPES;

const Person = mongoose.model('Person', personSchema, 'persons');

module.exports = Person;
