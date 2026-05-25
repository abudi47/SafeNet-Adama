const router = require('express').Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/criminalRecordDrafts.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/criminal-record-drafts:
 *   get:
 *     tags: [CriminalRecordDrafts]
 *     summary: List criminal record drafts
 *     description: |
 *       - **admin**: sees all drafts
 *       - **commander**: sees drafts for cases in their station
 *       - **investigator**: sees drafts they submitted
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *       - in: query
 *         name: caseId
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Paginated list of drafts
 */
router.get(
  '/',
  authorize('admin', 'commander', 'investigator', 'officer'),
  ctrl.list
);

/**
 * @swagger
 * /api/criminal-record-drafts/{id}:
 *   get:
 *     tags: [CriminalRecordDrafts]
 *     summary: Get a single criminal record draft
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Draft details with full populated references
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get(
  '/:id',
  authorize('admin', 'commander', 'investigator'),
  [param('id').isMongoId().withMessage('Invalid draft ID')],
  validate,
  ctrl.getById
);

/**
 * @swagger
 * /api/criminal-record-drafts/{id}/approve:
 *   put:
 *     tags: [CriminalRecordDrafts]
 *     summary: Approve a criminal record draft
 *     description: |
 *       **Commander / Admin only.**
 *
 *       Approving a draft:
 *       1. Creates an official `CriminalRecord` from the draft's citizen snapshot
 *       2. Sets the draft status to `approved`
 *       3. Updates the `CasePersonLink` suspect status to `confirmed_criminal_candidate`
 *       4. Backfills the case's `suspectIds` for backwards compatibility
 *
 *       If an official criminal record already exists for the citizen, the draft is
 *       linked to the existing record rather than creating a duplicate.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *                 description: Optional commander notes attached to the approval
 *     responses:
 *       200:
 *         description: Draft approved — official criminal record created or linked
 *       400:
 *         description: Draft is not in pending state
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put(
  '/:id/approve',
  authorize('admin', 'commander'),
  [
    param('id').isMongoId().withMessage('Invalid draft ID'),
    body('notes').optional().isString(),
  ],
  validate,
  ctrl.approve
);

/**
 * @swagger
 * /api/criminal-record-drafts/{id}/reject:
 *   put:
 *     tags: [CriminalRecordDrafts]
 *     summary: Reject a criminal record draft
 *     description: |
 *       **Commander / Admin only.**
 *       A rejection reason is required. The draft is marked as `rejected` and
 *       no criminal record is created. The investigator may create a new draft
 *       with corrections.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rejectionReason]
 *             properties:
 *               rejectionReason:
 *                 type: string
 *                 example: Insufficient evidence to support the recommended charges.
 *     responses:
 *       200:
 *         description: Draft rejected
 *       400:
 *         description: Rejection reason is required or draft is not pending
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put(
  '/:id/reject',
  authorize('admin', 'commander'),
  [
    param('id').isMongoId().withMessage('Invalid draft ID'),
    body('rejectionReason').notEmpty().withMessage('rejectionReason is required'),
  ],
  validate,
  ctrl.reject
);

module.exports = router;
