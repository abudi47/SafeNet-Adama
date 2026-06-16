const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { publicReportLimiter, publicTrackLimiter } = require('../middleware/rateLimiter');
const { reportUpload } = require('../config/upload');
const ctrl = require('../controllers/public.controller');

/**
 * @swagger
 * /api/public/report:
 *   post:
 *     tags: [Public]
 *     summary: Submit a crime report (no auth)
 *     description: Citizens can report a crime anonymously. Rate limited to 5 reports/hour per IP in production (50/hour in development).
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [crimeType, description, reporterInfo]
 *             properties:
 *               crimeType:
 *                 type: string
 *                 example: theft
 *               description:
 *                 type: string
 *                 minLength: 20
 *                 example: Victim reported theft of a motorcycle from a parking area near Merkato. Suspect fled on foot toward Kebele 03.
 *               stationId:
 *                 type: string
 *                 description: Optional station ObjectId; omit to auto-route from GPS
 *               coordinates:
 *                 $ref: '#/components/schemas/CoordinatesInput'
 *               location:
 *                 type: object
 *                 properties:
 *                   address:
 *                     type: string
 *                     example: Kebele 03, near Merkato area
 *                   coordinates:
 *                     $ref: '#/components/schemas/GeoPoint'
 *               reporterInfo:
 *                 type: object
 *                 required: [name, phone]
 *                 properties:
 *                   name:
 *                     type: string
 *                     example: Abebe Tesfaye
 *                   phone:
 *                     type: string
 *                     example: "+251 911 234 567"
 *                   email:
 *                     type: string
 *     responses:
 *       201:
 *         description: Report submitted — returns case number for tracking
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       429:
 *         description: Rate limit exceeded (5 reports/hour per IP)
 */
router.post(
  '/report',
  publicReportLimiter,
  reportUpload.array('photos', 3),
  [
    body('crimeType').notEmpty().withMessage('Crime type is required'),
    body('description').isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),
    body('reporterInfo.name')
      .if(body('reporterInfo').exists())
      .notEmpty().withMessage('Reporter name is required'),
    body('reporterInfo.phone')
      .if(body('reporterInfo').exists())
      .notEmpty().withMessage('Reporter phone is required'),
    body('reporterInfo.nationalId')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 5, max: 32 })
      .withMessage('National ID (Fayda) must be between 5 and 32 characters'),
  ],
  validate,
  ctrl.submitReport
);

/**
 * @swagger
 * /api/public/track/{caseNumber}:
 *   get:
 *     tags: [Public]
 *     summary: Track a case by FIR number
 *     description: Citizens can check the current status of their case. Rate limited to 15 lookups/hour per IP in production (100/hour in development).
 *     security: []
 *     parameters:
 *       - in: path
 *         name: caseNumber
 *         required: true
 *         schema:
 *           type: string
 *         example: FIR-2026-0042
 *     responses:
 *       200:
 *         description: Case status
 *       404:
 *         description: Case not found
 */
router.get('/track/:caseNumber', publicTrackLimiter, ctrl.trackCase);

/**
 * @swagger
 * /api/public/wanted:
 *   get:
 *     tags: [Public]
 *     summary: List wanted persons
 *     security: []
 *     parameters:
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
 *         description: Wanted persons list
 */
router.get('/wanted', ctrl.getWanted);
router.get('/wanted/:id', ctrl.getWantedById);

/**
 * @swagger
 * /api/public/missing:
 *   get:
 *     tags: [Public]
 *     summary: List missing persons
 *     security: []
 *     parameters:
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
 *         description: Missing persons list
 */
router.get('/missing', ctrl.getMissing);
router.get('/missing/:id', ctrl.getMissingById);

/**
 * @swagger
 * /api/public/hotspots:
 *   get:
 *     tags: [Public]
 *     summary: Get crime hotspot zones
 *     security: []
 *     responses:
 *       200:
 *         description: Active hotspot zones with risk levels
 */
router.get('/hotspots', ctrl.getHotspots);

/**
 * @swagger
 * /api/public/stats:
 *   get:
 *     tags: [Public]
 *     summary: Public safety statistics
 *     security: []
 *     responses:
 *       200:
 *         description: Aggregated crime stats for the public
 */
router.get('/stats', ctrl.getStats);

/**
 * @swagger
 * /api/public/stations:
 *   get:
 *     tags: [Public]
 *     summary: List active police stations
 *     description: Used to populate the station picker on the public crime report form.
 *     security: []
 *     responses:
 *       200:
 *         description: Active stations
 */
router.get('/stations', ctrl.listStations);

/**
 * @swagger
 * /api/public/stations/nearest:
 *   get:
 *     tags: [Public]
 *     summary: Find the nearest active police station to given coordinates
 *     security: []
 *     parameters:
 *       - in: query
 *         name: lng
 *         required: true
 *         schema:
 *           type: number
 *         example: 39.2671
 *       - in: query
 *         name: lat
 *         required: true
 *         schema:
 *           type: number
 *         example: 8.5469
 *     responses:
 *       200:
 *         description: The closest active station
 *       400:
 *         description: lng and lat are required
 *       404:
 *         description: No active stations available
 */
router.get('/stations/nearest', ctrl.getNearestStation);

module.exports = router;
