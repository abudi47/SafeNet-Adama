const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { evidenceUpload } = require('../config/upload');
const ctrl = require('../controllers/evidence.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/evidence:
 *   get:
 *     tags: [Evidence]
 *     summary: List evidence items
 *     description: Filter by case, type, status, or custodian.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: caseId
 *         schema:
 *           type: string
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [physical, digital, document, photo, video]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [collected, in_transit, received, in_analysis, in_storage, in_court, disposed, archived]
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
 *         description: Paginated evidence list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Evidence'
 */
router.get('/', authorize('investigator', 'admin', 'commander', 'officer'), ctrl.list);

/**
 * @swagger
 * /api/evidence/scan/{qrCode}:
 *   get:
 *     tags: [Evidence]
 *     summary: Scan evidence QR code
 *     description: Look up evidence by its unique QR code identifier.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: qrCode
 *         required: true
 *         schema:
 *           type: string
 *         example: EVD-2026-a1b2c3d4
 *     responses:
 *       200:
 *         description: Evidence found
 *       404:
 *         description: No evidence with this QR code
 */
router.get('/scan/:qrCode', ctrl.scanQR);

/**
 * @swagger
 * /api/evidence/{id}:
 *   get:
 *     tags: [Evidence]
 *     summary: Get evidence by ID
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
 *         description: Evidence details with chain of custody
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', ctrl.getById);

/**
 * @swagger
 * /api/evidence:
 *   post:
 *     tags: [Evidence]
 *     summary: Collect evidence (file upload)
 *     description: |
 *       Officer or investigator collects evidence. Supports multipart file upload (max 10 files, 50MB each).
 *       Files are uploaded to Cloudinary (if configured) or stored locally.
 *       Each evidence item gets a unique QR code for tracking.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [caseId, type, description]
 *             properties:
 *               caseId:
 *                 type: string
 *                 description: MongoDB ObjectId of the related case
 *               type:
 *                 type: string
 *                 enum: [physical, digital, document, photo, video]
 *               description:
 *                 type: string
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Up to 10 files (JPEG, PNG, WebP, MP4, PDF, DOCX)
 *     responses:
 *       201:
 *         description: Evidence collected — QR code generated
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       413:
 *         description: File too large (max 50MB)
 */
router.post(
  '/',
  authorize('officer', 'investigator', 'commander', 'admin'),
  evidenceUpload.array('files', 10),
  [
    body('caseId').isMongoId().withMessage('Valid case ID is required'),
    body('type').isIn(['physical', 'digital', 'document', 'photo', 'video']).withMessage('Invalid evidence type'),
    body('description').notEmpty().withMessage('Description is required'),
  ],
  validate,
  ctrl.create
);

/**
 * @swagger
 * /api/evidence/{id}/transfer:
 *   put:
 *     tags: [Evidence]
 *     summary: Transfer evidence custody
 *     description: Transfer evidence to another officer. Logged in chain of custody.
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
 *             required: [toOfficerId, action]
 *             properties:
 *               toOfficerId:
 *                 type: string
 *                 description: User ID of receiving officer (e.g. investigator POL-042)
 *               action:
 *                 type: string
 *                 example: transferred_to_lab
 *                 description: "collected | received | transferred_to_lab | returned_from_lab | stored | disposed"
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Custody transferred
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put(
  '/:id/transfer',
  authorize('officer', 'investigator'),
  [
    body('toOfficerId').isMongoId().withMessage('Valid officer ID is required'),
    body('action').notEmpty().withMessage('Transfer action is required'),
  ],
  validate,
  ctrl.transfer
);

/**
 * @swagger
 * /api/evidence/{id}/status:
 *   put:
 *     tags: [Evidence]
 *     summary: Update evidence status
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [collected, in_transit, received, in_analysis, in_storage, in_court, disposed, archived]
 *     responses:
 *       200:
 *         description: Evidence status updated
 */
router.put(
  '/:id/status',
  authorize('investigator', 'admin'),
  [body('status').notEmpty().withMessage('Status is required')],
  validate,
  ctrl.updateStatus
);

module.exports = router;
