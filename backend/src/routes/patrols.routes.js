const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/patrols.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/patrols:
 *   get:
 *     tags: [Patrols]
 *     summary: List patrols
 *     description: List all patrols. Filterable by status and station.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, completed]
 *       - in: query
 *         name: stationId
 *         schema:
 *           type: string
 *       - in: query
 *         name: officerId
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
 *         description: Paginated patrol list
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
 *                     $ref: '#/components/schemas/Patrol'
 */
router.get('/', ctrl.list);

/**
 * @swagger
 * /api/patrols/active:
 *   get:
 *     tags: [Patrols]
 *     summary: Get active patrols
 *     description: Returns all currently active patrols with latest GPS positions.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Active patrols with GPS data
 */
router.get('/active', authorize('admin', 'commander', 'officer'), ctrl.getActive);

/**
 * @swagger
 * /api/patrols/start:
 *   post:
 *     tags: [Patrols]
 *     summary: Start a patrol
 *     description: Officer starts a GPS-tracked patrol. Emits real-time `patrol:event`.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               vehicleId:
 *                 type: string
 *               location:
 *                 type: object
 *                 properties:
 *                   lat: { type: number }
 *                   lng: { type: number }
 *                 description: Optional starting GPS fix (browser geolocation recommended). Omit for empty route until first tracker update.
 *               lat:
 *                 type: number
 *                 description: Deprecated but accepted; prefer `location.lat`
 *               lng:
 *                 type: number
 *                 description: Deprecated but accepted; prefer `location.lng`
 *               area:
 *                 type: string
 *                 example: Kebele 01 — Adama Central
 *     responses:
 *       201:
 *         description: Patrol started
 *       400:
 *         description: Officer already has an active patrol
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.post('/start', authorize('officer'), ctrl.start);

/**
 * @swagger
 * /api/patrols/{id}:
 *   get:
 *     tags: [Patrols]
 *     summary: Get patrol by ID
 *     description: Returns full patrol data including route history. The literal "start" is reserved for `POST /api/patrols/start` and rejected here.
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
 *         description: Patrol details with route
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', (req, res, next) => {
  if (req.params.id === 'start') {
    return res.status(404).json({ success: false, message: 'Patrol not found' });
  }
  return ctrl.getById(req, res, next);
});

/**
 * @swagger
 * /api/patrols/{id}/location:
 *   put:
 *     tags: [Patrols]
 *     summary: Update patrol GPS location
 *     description: Officer sends GPS update. IDOR-protected — only the patrol owner can update. Emits `patrol:location`.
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
 *             required: [lat, lng]
 *             properties:
 *               lat:
 *                 type: number
 *                 example: 8.5480
 *               lng:
 *                 type: number
 *                 example: 39.2690
 *     responses:
 *       200:
 *         description: Location updated
 *       403:
 *         description: Not your patrol (IDOR check)
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put('/:id/location', authorize('officer'), ctrl.updateLocation);

/**
 * @swagger
 * /api/patrols/{id}/end:
 *   put:
 *     tags: [Patrols]
 *     summary: End a patrol
 *     description: Officer ends their active patrol. Duration is auto-calculated. IDOR-protected. Emits `patrol:event`.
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
 *         description: Patrol ended — duration calculated
 *       403:
 *         description: Not your patrol (IDOR check)
 */
router.put('/:id/end', authorize('officer'), ctrl.end);

module.exports = router;
