const router = require('express').Router();
const { body, param, query } = require('express-validator');
const ctrl = require('../controllers/citizen.controller');
const { handleValidationErrors } = require('../middleware/errorHandler');

// ---------------------------------------------------------------------------
// Validators
// ---------------------------------------------------------------------------

const createValidators = [
  body('faydaId')
    .notEmpty().withMessage('faydaId is required')
    .matches(/^FYD-[A-Z0-9]{4}-[A-Z0-9]{4}$/i)
    .withMessage('faydaId must follow the format FYD-XXXX-XXXX'),
  body('fnNumber')
    .notEmpty().withMessage('fnNumber is required')
    .matches(/^FN-[A-Z0-9]{10}$/i)
    .withMessage('fnNumber must follow the format FN-XXXXXXXXXX'),
  body('fullName').notEmpty().withMessage('fullName is required').isLength({ min: 2 }),
  body('dateOfBirth').notEmpty().withMessage('dateOfBirth is required').isISO8601().withMessage('dateOfBirth must be a valid date (YYYY-MM-DD)'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('gender must be male, female, or other'),
  body('verificationStatus').optional().isIn(['active', 'suspended', 'expired', 'revoked']),
  body('phone').optional().matches(/^\+?[0-9\s\-()]{7,20}$/).withMessage('Invalid phone number'),
  body('email').optional().isEmail().withMessage('Invalid email address'),
  handleValidationErrors,
];

const updateValidators = [
  param('id').isMongoId().withMessage('Invalid citizen ID'),
  body('faydaId').not().exists().withMessage('faydaId cannot be updated after creation'),
  body('fnNumber').not().exists().withMessage('fnNumber cannot be updated after creation'),
  body('fullName').optional().isLength({ min: 2 }),
  body('dateOfBirth').optional().isISO8601().withMessage('dateOfBirth must be a valid date'),
  body('gender').optional().isIn(['male', 'female', 'other']),
  body('verificationStatus').optional().isIn(['active', 'suspended', 'expired', 'revoked']),
  body('phone').optional().matches(/^\+?[0-9\s\-()]{7,20}$/).withMessage('Invalid phone number'),
  body('email').optional().isEmail().withMessage('Invalid email address'),
  handleValidationErrors,
];

const verifyValidators = [
  body('faydaId').optional().matches(/^FYD-[A-Z0-9]{4}-[A-Z0-9]{4}$/i).withMessage('Invalid faydaId format'),
  body('fnNumber').optional().matches(/^FN-[A-Z0-9]{10}$/i).withMessage('Invalid fnNumber format'),
  body('dateOfBirth').optional().isISO8601().withMessage('dateOfBirth must be YYYY-MM-DD'),
  handleValidationErrors,
];

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/**
 * POST /api/citizens
 * Create a new citizen record.
 */
router.post('/', createValidators, ctrl.create);

/**
 * GET /api/citizens
 * List citizens with optional filters: ?status=active&region=Oromia&gender=male&q=Abebe&page=1&limit=20
 */
router.get('/', ctrl.list);

/**
 * GET /api/citizens/search
 * Search citizens by name or partial ID: ?q=Abebe
 * Must be defined BEFORE /:id to avoid route shadowing.
 */
router.get('/search', ctrl.search);

/**
 * GET /api/citizens/fn/:fnNumber
 * Lookup by FN Number.
 */
router.get(
  '/fn/:fnNumber',
  [param('fnNumber').notEmpty().withMessage('fnNumber is required'), handleValidationErrors],
  ctrl.getByFnNumber
);

/**
 * GET /api/citizens/fayda/:faydaId/qr
 * Generate a QR code PNG (or JSON with data URL via ?format=json) for a Fayda ID.
 */
router.get(
  '/fayda/:faydaId/qr',
  [param('faydaId').notEmpty().withMessage('faydaId is required'), handleValidationErrors],
  ctrl.getQrCode
);

/**
 * GET /api/citizens/fayda/:faydaId
 * Lookup by Fayda ID.
 */
router.get(
  '/fayda/:faydaId',
  [param('faydaId').notEmpty().withMessage('faydaId is required'), handleValidationErrors],
  ctrl.getByFaydaId
);

/**
 * GET /api/citizens/:id
 * Lookup by MongoDB _id.
 */
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid citizen ID'), handleValidationErrors],
  ctrl.getById
);

/**
 * PUT /api/citizens/:id
 * Update mutable fields of a citizen record (faydaId and fnNumber are immutable).
 */
router.put('/:id', updateValidators, ctrl.update);

/**
 * DELETE /api/citizens/:id
 * Soft-delete a citizen record.
 */
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid citizen ID'), handleValidationErrors],
  ctrl.remove
);

/**
 * POST /api/verify
 * Verify a citizen's identity.
 * Body: { faydaId?, fnNumber?, fullName?, dateOfBirth? }
 */
// Note: /verify is registered at the index router level for a cleaner URL (/api/verify)

module.exports = router;
