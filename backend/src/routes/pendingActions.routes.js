const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { getPendingActions } = require('../controllers/pendingActions.controller');

/**
 * @swagger
 * /api/pending-actions:
 *   get:
 *     tags: [Pending Actions]
 *     summary: Get pending actions for the current user
 *     description: |
 *       Returns a role-specific inbox of items requiring attention (unassigned cases,
 *       pending closure, unacknowledged alerts, etc.). Used by dashboard action centers.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Pending action items
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PendingActions'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/', authenticate, getPendingActions);

module.exports = router;
