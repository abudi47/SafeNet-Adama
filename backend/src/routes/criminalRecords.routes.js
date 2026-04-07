const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { photoUpload } = require('../config/upload');
const ctrl = require('../controllers/criminalRecords.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/criminal-records:
 *   get:
 *     tags: [Criminal Records]
 *     summary: List criminal records
 *     description: Supports full-text search on name and filtering by wanted status.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Full-text search on fullName
 *       - in: query
 *         name: wantedStatus
 *         schema:
 *           type: string
 *           enum: [clear, wanted, missing]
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
 *         description: Paginated criminal records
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
 *                     $ref: '#/components/schemas/CriminalRecord'
 */
router.get('/', authorize('investigator', 'admin', 'commander', 'officer'), ctrl.list);

/**
 * @swagger
 * /api/criminal-records/lookup/{nationalId}:
 *   get:
 *     tags: [Criminal Records]
 *     summary: Lookup by national ID
 *     description: Find a criminal record by Fayda national ID.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: nationalId
 *         required: true
 *         schema:
 *           type: string
 *         example: FYD-1234-AB89
 *     responses:
 *       200:
 *         description: Criminal record found
 *       404:
 *         description: No record for this national ID
 */
router.get('/lookup/:nationalId', ctrl.lookupByNationalId);

/**
 * @swagger
 * /api/criminal-records/{id}:
 *   get:
 *     tags: [Criminal Records]
 *     summary: Get criminal record by ID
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
 *         description: Criminal record details
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', authorize('investigator', 'admin', 'commander', 'officer'), ctrl.getById);

/**
 * @swagger
 * /api/criminal-records:
 *   post:
 *     tags: [Criminal Records]
 *     summary: Create a criminal record
 *     description: Admin, investigator, or CSO can create a new criminal record.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nationalId, fullName]
 *             properties:
 *               nationalId:
 *                 type: string
 *                 example: FYD-7890-HI78
 *               fullName:
 *                 type: string
 *                 example: Girma Tadesse
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *               gender:
 *                 type: string
 *                 enum: [male, female]
 *               address:
 *                 type: string
 *               photo:
 *                 type: string
 *               wantedStatus:
 *                 type: string
 *                 enum: [clear, wanted, missing]
 *                 default: clear
 *     responses:
 *       201:
 *         description: Criminal record created
 *       409:
 *         description: National ID already exists
 */
router.post(
  '/',
  authorize('investigator', 'admin', 'commander'),
  photoUpload.single('photo'),
  [
    body('nationalId').notEmpty().withMessage('National ID is required'),
    body('fullName').notEmpty().withMessage('Full name is required'),
  ],
  validate,
  ctrl.create
);

/**
 * @swagger
 * /api/criminal-records/{id}:
 *   put:
 *     tags: [Criminal Records]
 *     summary: Update a criminal record
 *     description: Admin or investigator can update details (charges, convictions, etc.)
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
 *               fullName:
 *                 type: string
 *               address:
 *                 type: string
 *               charges:
 *                 type: array
 *                 items:
 *                   type: object
 *               convictions:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Record updated
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put('/:id', authorize('investigator', 'admin', 'commander'), photoUpload.single('photo'), ctrl.update);

/**
 * @swagger
 * /api/criminal-records/{id}/wanted-status:
 *   put:
 *     tags: [Criminal Records]
 *     summary: Update wanted/missing status
 *     description: Admin or commander can flag a person as wanted, missing, or clear.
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
 *             required: [wantedStatus]
 *             properties:
 *               wantedStatus:
 *                 type: string
 *                 enum: [clear, wanted, missing]
 *     responses:
 *       200:
 *         description: Wanted status updated
 */
router.put(
  '/:id/wanted-status',
  authorize('admin', 'commander'),
  [body('wantedStatus').isIn(['clear', 'wanted', 'missing']).withMessage('Invalid wanted status')],
  validate,
  ctrl.updateWantedStatus
);

module.exports = router;
