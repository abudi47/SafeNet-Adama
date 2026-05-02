const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { photoUpload } = require('../config/upload');
const ctrl = require('../controllers/persons.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/persons:
 *   get:
 *     tags: [Persons]
 *     summary: List person records
 *     description: List victims, witnesses, complainants, and relatives. Filterable by type and case.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [victim, witness, complainant, relative]
 *       - in: query
 *         name: caseId
 *         schema:
 *           type: string
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name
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
 *         description: Paginated person list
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
 *                     $ref: '#/components/schemas/Person'
 */
router.get('/', authorize('investigator', 'admin', 'commander', 'officer', 'cso'), ctrl.list);

/**
 * @swagger
 * /api/persons/lookup/{nationalId}:
 *   get:
 *     tags: [Persons]
 *     summary: Lookup person by national ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: nationalId
 *         required: true
 *         schema:
 *           type: string
 *         example: FYD-7777-XY01
 *     responses:
 *       200:
 *         description: Person found
 *       404:
 *         description: No person with this national ID
 */
router.get('/lookup/:nationalId', ctrl.lookupByNationalId);

/**
 * @swagger
 * /api/persons/{id}:
 *   get:
 *     tags: [Persons]
 *     summary: Get person by ID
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
 *         description: Person details
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', ctrl.getById);

/**
 * @swagger
 * /api/persons:
 *   post:
 *     tags: [Persons]
 *     summary: Create a person record
 *     description: CSO, investigator, or admin creates a victim/witness/complainant record.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, type]
 *             properties:
 *               fullName:
 *                 type: string
 *                 example: Hirut Alemu
 *               type:
 *                 type: string
 *                 enum: [victim, witness, complainant, relative]
 *               nationalId:
 *                 type: string
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *               statement:
 *                 type: string
 *               linkedCases:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of case ObjectIds
 *     responses:
 *       201:
 *         description: Person record created
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 */
router.post(
  '/',
  authorize('officer', 'investigator', 'cso', 'admin'),
  photoUpload.single('photo'),
  [
    body('fullName').notEmpty().withMessage('Full name is required'),
    body('type').isIn(['victim', 'witness', 'complainant', 'relative']).withMessage('Invalid person type'),
  ],
  validate,
  ctrl.create
);

/**
 * @swagger
 * /api/persons/{id}:
 *   put:
 *     tags: [Persons]
 *     summary: Update a person record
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
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *               statement:
 *                 type: string
 *     responses:
 *       200:
 *         description: Person updated
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put(
  '/:id',
  authorize('officer', 'investigator', 'cso', 'admin', 'commander'),
  photoUpload.single('photo'),
  ctrl.update
);

/**
 * @swagger
 * /api/persons/{id}:
 *   delete:
 *     tags: [Persons]
 *     summary: Soft-delete a person record
 *     description: Marks the person as deleted (isDeleted=true). Admin/commander only.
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
 *         description: Person soft-deleted
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete('/:id', authorize('admin', 'commander'), ctrl.remove);

module.exports = router;
