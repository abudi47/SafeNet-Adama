const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/hotspots.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/hotspots:
 *   get:
 *     tags: [Hotspots]
 *     summary: List hotspot zones
 *     description: Returns all predicted crime hotspot areas with risk levels.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: riskLevel
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Hotspot zones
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
 *                     $ref: '#/components/schemas/Hotspot'
 */
router.get('/', ctrl.list);

/**
 * @swagger
 * /api/hotspots/model-status:
 *   get:
 *     tags: [Hotspots]
 *     summary: Get ML model status
 *     description: Returns info about the current ML model (algorithms, last trained, accuracy).
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Model status info
 */
router.get('/model-status', ctrl.getModelStatus);

/**
 * @swagger
 * /api/hotspots/crime-trends:
 *   get:
 *     tags: [Hotspots]
 *     summary: Get crime trend analysis
 *     description: Returns crime trends by type, time period, and location from the ML service.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: months
 *         schema:
 *           type: integer
 *           default: 6
 *         description: Number of months to analyze
 *     responses:
 *       200:
 *         description: Crime trend data
 */
router.get('/crime-trends', ctrl.getCrimeTrends);

/**
 * @swagger
 * /api/hotspots/{id}:
 *   get:
 *     tags: [Hotspots]
 *     summary: Get hotspot by ID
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
 *         description: Hotspot details
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', ctrl.getById);

/**
 * @swagger
 * /api/hotspots/predict:
 *   post:
 *     tags: [Hotspots]
 *     summary: Run ML hotspot prediction
 *     description: |
 *       Triggers the Flask ML microservice to analyze case data and generate hotspot predictions.
 *       Uses K-Means, DBSCAN, and Random Forest algorithms.
 *       Falls back to cached data if ML service is offline.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Prediction results with hotspot zones
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       503:
 *         description: ML service offline — cached data returned
 */
router.post('/predict', authorize('commander', 'admin'), ctrl.predict);

/**
 * @swagger
 * /api/hotspots/retrain:
 *   post:
 *     tags: [Hotspots]
 *     summary: Retrain ML model
 *     description: Commander/admin triggers a full model retrain with latest case data.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Model retrained successfully
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       503:
 *         description: ML service offline
 */
router.post('/retrain', authorize('commander', 'admin'), ctrl.retrain);

module.exports = router;
