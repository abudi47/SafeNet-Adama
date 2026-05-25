const router = require('express').Router();
const { body } = require('express-validator');
const { validateApiKey } = require('../middleware/apiKey');
const citizenRoutes = require('./citizen.routes');
const citizenCtrl = require('../controllers/citizen.controller');
const { handleValidationErrors } = require('../middleware/errorHandler');

// All API routes require a valid service-to-service API key
router.use(validateApiKey);

// Citizens resource
router.use('/citizens', citizenRoutes);

// Verify endpoint at /api/verify (top-level for clarity)
router.post(
  '/verify',
  [
    body('faydaId').optional().matches(/^FYD-[A-Z0-9]{4}-[A-Z0-9]{4}$/i).withMessage('Invalid faydaId format'),
    body('fnNumber').optional().matches(/^FN-[A-Z0-9]{10}$/i).withMessage('Invalid fnNumber format'),
    body('dateOfBirth').optional().isISO8601().withMessage('dateOfBirth must be YYYY-MM-DD'),
    handleValidationErrors,
  ],
  citizenCtrl.verify
);

module.exports = router;
