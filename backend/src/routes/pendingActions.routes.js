const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { getPendingActions } = require('../controllers/pendingActions.controller');

/**
 * @route   GET /api/pending-actions
 * @desc    Get pending actions for current user
 * @access  Private
 */
router.get('/', authenticate, getPendingActions);

module.exports = router;
