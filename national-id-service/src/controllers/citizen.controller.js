const Citizen = require('../models/Citizen');
const {
  buildFaydaQrPayload,
  generateQrDataUrl,
  generateQrPngBuffer,
} = require('../utils/faydaQr');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Fields exposed on all list/lookup responses (no biometrics, no deleted flags). */
const PUBLIC_FIELDS =
  'faydaId fnNumber fullName dateOfBirth gender nationality address phone email photo verificationStatus issuedAt expiresAt createdAt updatedAt';

/** Fields included only when fetching a single record in detail. */
const DETAIL_FIELDS = PUBLIC_FIELDS;

/**
 * Build a safe update object, allowing only mutable citizen fields.
 * faydaId and fnNumber are immutable after creation.
 */
function buildUpdatePayload(body) {
  const allowed = [
    'fullName',
    'dateOfBirth',
    'gender',
    'nationality',
    'address',
    'phone',
    'email',
    'photo',
    'verificationStatus',
    'issuedAt',
    'expiresAt',
  ];
  return allowed.reduce((acc, key) => {
    if (body[key] !== undefined) acc[key] = body[key];
    return acc;
  }, {});
}

// ---------------------------------------------------------------------------
// POST /citizens  — Create a new citizen record
// ---------------------------------------------------------------------------
exports.create = async (req, res, next) => {
  try {
    const citizen = await Citizen.create(req.body);
    const result = await Citizen.findById(citizen._id).select(DETAIL_FIELDS).lean();
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /citizens  — List citizens (paginated + filterable)
// ---------------------------------------------------------------------------
exports.list = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      region,
      gender,
      q,
    } = req.query;

    const filter = {};

    if (status) filter.verificationStatus = status;
    if (region) filter['address.region'] = new RegExp(region, 'i');
    if (gender) filter.gender = gender;
    if (q) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (q.toUpperCase().startsWith('FYD-') || q.toUpperCase().startsWith('FN-')) {
        filter.$or = [
          { faydaId: new RegExp(escaped, 'i') },
          { fnNumber: new RegExp(escaped, 'i') },
        ];
      } else {
        filter.fullName = new RegExp(escaped, 'i');
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [citizens, total] = await Promise.all([
      Citizen.find(filter).select(PUBLIC_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      Citizen.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: citizens,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /citizens/search  — Name / partial-ID search
// ---------------------------------------------------------------------------
exports.search = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters.',
      });
    }

    const query = q.trim();
    let filter;

    if (query.toUpperCase().startsWith('FYD-') || query.toUpperCase().startsWith('FN-')) {
      // Exact-prefix match on ID fields
      filter = {
        isDeleted: { $ne: true },
        $or: [
          { faydaId: new RegExp('^' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
          { fnNumber: new RegExp('^' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        ],
      };
    } else {
      // Regex for partial / case-insensitive name matching (works without text index)
      const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter = {
        isDeleted: { $ne: true },
        fullName: new RegExp(escaped, 'i'),
      };
    }

    const citizens = await Citizen.find(filter)
      .select('faydaId fnNumber fullName dateOfBirth gender photo verificationStatus address phone')
      .limit(20)
      .lean();

    res.json({ success: true, data: citizens, total: citizens.length });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /citizens/:id  — Get by MongoDB _id
// ---------------------------------------------------------------------------
exports.getById = async (req, res, next) => {
  try {
    const citizen = await Citizen.findById(req.params.id).select(DETAIL_FIELDS).lean();
    if (!citizen) {
      return res.status(404).json({ success: false, message: 'Citizen record not found.' });
    }
    res.json({ success: true, data: citizen });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /citizens/fn/:fnNumber  — Get by FN Number
// ---------------------------------------------------------------------------
exports.getByFnNumber = async (req, res, next) => {
  try {
    const fnNumber = req.params.fnNumber.toUpperCase().trim();
    const citizen = await Citizen.findOne({ fnNumber }).select(DETAIL_FIELDS).lean();
    if (!citizen) {
      return res.status(404).json({
        success: false,
        message: `No citizen found with FN Number: ${fnNumber}`,
      });
    }
    res.json({ success: true, data: citizen });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /citizens/fayda/:faydaId  — Get by Fayda ID
// ---------------------------------------------------------------------------
exports.getByFaydaId = async (req, res, next) => {
  try {
    const faydaId = req.params.faydaId.toUpperCase().trim();
    const citizen = await Citizen.findOne({ faydaId }).select(DETAIL_FIELDS).lean();
    if (!citizen) {
      return res.status(404).json({
        success: false,
        message: `No citizen found with Fayda ID: ${faydaId}`,
      });
    }
    res.json({ success: true, data: citizen });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// GET /citizens/fayda/:faydaId/qr  — QR code for Fayda ID card
// ---------------------------------------------------------------------------
exports.getQrCode = async (req, res, next) => {
  try {
    const faydaId = req.params.faydaId.toUpperCase().trim();
    const citizen = await Citizen.findOne({ faydaId }).select('faydaId fullName').lean();

    if (!citizen) {
      return res.status(404).json({
        success: false,
        message: `No citizen found with Fayda ID: ${faydaId}`,
      });
    }

    const format = (req.query.format || 'png').toLowerCase();
    const payload = buildFaydaQrPayload(faydaId);

    if (format === 'json') {
      const qrDataUrl = await generateQrDataUrl(faydaId);
      return res.json({
        success: true,
        data: {
          faydaId: citizen.faydaId,
          fullName: citizen.fullName,
          payload,
          qrDataUrl,
        },
      });
    }

    const buffer = await generateQrPngBuffer(faydaId);
    res.set('Content-Type', 'image/png');
    res.set('Content-Disposition', `inline; filename="${faydaId}.png"`);
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
};

// ---------------------------------------------------------------------------
// PUT /citizens/:id  — Update citizen record
// ---------------------------------------------------------------------------
exports.update = async (req, res, next) => {
  try {
    const payload = buildUpdatePayload(req.body);

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No updatable fields provided.' });
    }

    const citizen = await Citizen.findByIdAndUpdate(
      req.params.id,
      { $set: payload },
      { new: true, runValidators: true }
    )
      .select(DETAIL_FIELDS)
      .lean();

    if (!citizen) {
      return res.status(404).json({ success: false, message: 'Citizen record not found.' });
    }

    res.json({ success: true, data: citizen });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// DELETE /citizens/:id  — Soft-delete citizen record
// ---------------------------------------------------------------------------
exports.remove = async (req, res, next) => {
  try {
    const citizen = await Citizen.findByIdAndUpdate(
      req.params.id,
      { $set: { isDeleted: true, deletedAt: new Date() } },
      { new: true }
    ).lean();

    if (!citizen) {
      return res.status(404).json({ success: false, message: 'Citizen record not found.' });
    }

    res.json({ success: true, message: 'Citizen record deleted.' });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// POST /verify  — Verify citizen identity
// ---------------------------------------------------------------------------
/**
 * Accepts one or more identity attributes and returns verification status.
 *
 * Body (at least one of faydaId / fnNumber required):
 *   { faydaId, fnNumber, fullName, dateOfBirth }
 *
 * Response:
 *   { verified, idStatus, citizen, message }
 */
exports.verify = async (req, res, next) => {
  try {
    const { faydaId, fnNumber, fullName, dateOfBirth } = req.body;

    if (!faydaId && !fnNumber) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one of: faydaId or fnNumber.',
      });
    }

    // Build lookup filter — try the strongest identifier first
    let filter = {};
    if (faydaId) filter.faydaId = faydaId.toUpperCase().trim();
    else if (fnNumber) filter.fnNumber = fnNumber.toUpperCase().trim();

    const citizen = await Citizen.findOne(filter).select(DETAIL_FIELDS).lean();

    if (!citizen) {
      return res.json({
        success: true,
        data: {
          verified: false,
          idStatus: 'not_found',
          citizen: null,
          message: 'No Fayda record found for this national ID.',
        },
      });
    }

    // Optional secondary attribute check (cross-verification)
    if (fullName) {
      const normalize = (s) => s?.toLowerCase().replace(/\s+/g, ' ').trim();
      const nameMatch = normalize(citizen.fullName) === normalize(fullName);
      if (!nameMatch) {
        return res.json({
          success: true,
          data: {
            verified: false,
            idStatus: 'attribute_mismatch',
            citizen: null,
            message: 'Identity attributes do not match the record.',
          },
        });
      }
    }

    if (dateOfBirth) {
      const provided = new Date(dateOfBirth).toISOString().split('T')[0];
      const stored = new Date(citizen.dateOfBirth).toISOString().split('T')[0];
      if (provided !== stored) {
        return res.json({
          success: true,
          data: {
            verified: false,
            idStatus: 'attribute_mismatch',
            citizen: null,
            message: 'Identity attributes do not match the record.',
          },
        });
      }
    }

    // Status-based verification
    const status = citizen.verificationStatus;

    if (status === 'suspended') {
      return res.json({
        success: true,
        data: {
          verified: false,
          idStatus: 'suspended',
          citizen: { faydaId: citizen.faydaId, fnNumber: citizen.fnNumber, fullName: citizen.fullName, photo: citizen.photo },
          message: 'This Fayda ID has been suspended.',
        },
      });
    }

    if (status === 'expired' || citizen.isExpired) {
      return res.json({
        success: true,
        data: {
          verified: false,
          idStatus: 'expired',
          citizen: { faydaId: citizen.faydaId, fnNumber: citizen.fnNumber, fullName: citizen.fullName, photo: citizen.photo },
          message: 'This Fayda ID has expired and needs renewal.',
        },
      });
    }

    if (status === 'revoked') {
      return res.json({
        success: true,
        data: {
          verified: false,
          idStatus: 'revoked',
          citizen: null,
          message: 'This Fayda ID has been revoked.',
        },
      });
    }

    // Active and all checks passed
    res.json({
      success: true,
      data: {
        verified: true,
        idStatus: 'active',
        citizen,
        message: 'Identity verified successfully.',
      },
    });
  } catch (err) {
    next(err);
  }
};
