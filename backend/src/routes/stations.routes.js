const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/stations.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/stations:
 *   get:
 *     tags: [Stations]
 *     summary: List all stations
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Station list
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
 *                     $ref: '#/components/schemas/Station'
 */
router.get('/', ctrl.list);

/**
 * @swagger
 * /api/stations/{id}:
 *   get:
 *     tags: [Stations]
 *     summary: Get station by ID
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
 *         description: Station details
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', ctrl.getById);

/**
 * @swagger
 * /api/stations/{id}/officers:
 *   get:
 *     tags: [Stations]
 *     summary: List officers at a station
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
 *         description: Officers assigned to station
 */
router.get('/:id/officers', authorize('admin', 'commander'), ctrl.getOfficers);

/**
 * @swagger
 * /api/stations/{id}/stats:
 *   get:
 *     tags: [Stations]
 *     summary: Get station statistics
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
 *         description: Case counts, officer counts, etc.
 */
router.get('/:id/stats', ctrl.getStationStats);

/**
 * @swagger
 * /api/stations:
 *   post:
 *     tags: [Stations]
 *     summary: Create a new station
 *     description: Admin only.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [stationCode, name, district, lat, lng, contactPhone]
 *             properties:
 *               stationCode:
 *                 type: string
 *                 example: ADA-05
 *               name:
 *                 type: string
 *                 example: Adama South District Station
 *               district:
 *                 type: string
 *                 example: South Adama
 *               lat:
 *                 type: number
 *                 example: 8.5350
 *               lng:
 *                 type: number
 *                 example: 39.2600
 *               contactPhone:
 *                 type: string
 *                 example: "+251 221 100 500"
 *               address:
 *                 type: string
 *     responses:
 *       201:
 *         description: Station created
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       409:
 *         description: Station code already exists
 */
router.post(
  '/',
  authorize('admin'),
  [
    body('stationCode').notEmpty().withMessage('Station code is required'),
    body('name').notEmpty().withMessage('Station name is required'),
    body('district').notEmpty().withMessage('District is required'),
    body('lat').isNumeric().withMessage('Latitude is required'),
    body('lng').isNumeric().withMessage('Longitude is required'),
    body('contactPhone').notEmpty().withMessage('Contact phone is required'),
  ],
  validate,
  ctrl.create
);

/**
 * @swagger
 * /api/stations/{id}:
 *   put:
 *     tags: [Stations]
 *     summary: Update a station
 *     description: Admin only.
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
 *               name:
 *                 type: string
 *               district:
 *                 type: string
 *               contactPhone:
 *                 type: string
 *               address:
 *                 type: string
 *     responses:
 *       200:
 *         description: Station updated
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put('/:id', authorize('admin'), ctrl.update);

/**
 * @swagger
 * /api/stations/{id}:
 *   delete:
 *     tags: [Stations]
 *     summary: Delete a station
 *     description: Admin only. Fails if active officers are still assigned.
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
 *         description: Station deleted
 *       400:
 *         description: Cannot delete — active officers assigned
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete('/:id', authorize('admin'), ctrl.remove);

module.exports = router;
