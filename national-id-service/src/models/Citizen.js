const mongoose = require('mongoose');

/**
 * Address sub-schema — Ethiopian administrative hierarchy.
 */
const addressSchema = new mongoose.Schema(
  {
    kebele: { type: String, trim: true },
    woreda: { type: String, trim: true },
    zone: { type: String, trim: true },
    region: { type: String, trim: true },
    specificAddress: { type: String, trim: true },
  },
  { _id: false }
);

/**
 * Biometric placeholder sub-schema.
 * Stores hashed/encoded biometric identifiers only — never raw biometric data.
 */
const biometricSchema = new mongoose.Schema(
  {
    fingerprintHash: { type: String, select: false },
    faceEmbeddingHash: { type: String, select: false },
    irisHash: { type: String, select: false },
    enrolledAt: { type: Date },
  },
  { _id: false }
);

/**
 * Main Citizen schema.
 *
 * Two identity keys:
 *   faydaId  — Fayda digital ID card number  (FYD-XXXX-XXXX)
 *   fnNumber — Federal Number, a separate citizen registry code  (FN-XXXXXXXXXX)
 *
 * Both are required, unique, and indexed for fast lookup.
 */
const citizenSchema = new mongoose.Schema(
  {
    faydaId: {
      type: String,
      required: [true, 'Fayda ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      match: [
        /^FYD-[A-Z0-9]{4}-[A-Z0-9]{4}$/i,
        'Fayda ID must follow the format FYD-XXXX-XXXX (e.g. FYD-1001-AA01)',
      ],
    },

    fnNumber: {
      type: String,
      required: [true, 'FN Number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      match: [
        /^FN-[A-Z0-9]{10}$/i,
        'FN Number must follow the format FN-XXXXXXXXXX (10 alphanumeric characters)',
      ],
    },

    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
    },

    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },

    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: {
        values: ['male', 'female', 'other'],
        message: '{VALUE} is not a valid gender',
      },
    },

    nationality: {
      type: String,
      default: 'Ethiopian',
      trim: true,
    },

    address: {
      type: addressSchema,
      default: () => ({}),
    },

    phone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9\s\-()]{7,20}$/, 'Invalid phone number format'],
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },

    photo: {
      type: String, // URL to identity photo
    },

    biometrics: {
      type: biometricSchema,
      default: undefined,
    },

    verificationStatus: {
      type: String,
      enum: {
        values: ['active', 'suspended', 'expired', 'revoked'],
        message: '{VALUE} is not a valid verification status',
      },
      default: 'active',
    },

    issuedAt: {
      type: Date,
    },

    expiresAt: {
      type: Date,
    },

    // Soft-delete support
    isDeleted: { type: Boolean, default: false, select: false },
    deletedAt: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --- Indexes ---

// faydaId and fnNumber have unique:true on the field definition, which already
// creates an index. Adding schema.index() again causes Mongoose duplicate-index
// warnings, so we only add the supplementary indexes here.

// Regex / partial-name search (no text index needed — we use regex in the search controller)
// Keep a compound index that covers the common filter: status + name
citizenSchema.index({ verificationStatus: 1, fullName: 1 });

// Filter by status (e.g., list all suspended IDs)
citizenSchema.index({ verificationStatus: 1 });

// Exclude soft-deleted records efficiently
citizenSchema.index({ isDeleted: 1, verificationStatus: 1 });

// --- Virtuals ---

citizenSchema.virtual('age').get(function () {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const dob = new Date(this.dateOfBirth);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
});

citizenSchema.virtual('isExpired').get(function () {
  if (!this.expiresAt) return false;
  return new Date() > new Date(this.expiresAt);
});

// --- Pre-save hooks ---

// Auto-set verificationStatus to 'expired' if past expiresAt
citizenSchema.pre('save', function (next) {
  if (this.expiresAt && new Date() > new Date(this.expiresAt)) {
    if (this.verificationStatus === 'active') {
      this.verificationStatus = 'expired';
    }
  }
  next();
});

// --- Query helpers ---

// Default: never return soft-deleted records
citizenSchema.pre(/^find/, function (next) {
  if (!this.getOptions()._includeSoftDeleted) {
    this.where({ isDeleted: { $ne: true } });
  }
  next();
});

const Citizen = mongoose.model('Citizen', citizenSchema, 'citizens');

module.exports = Citizen;
