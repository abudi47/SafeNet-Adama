const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const ctrl = require('../controllers/fayda.controller');

/**
 * @swagger
 * /api/fayda/public/verify/{nationalId}:
 *   get:
 *     tags: [Fayda]
 *     summary: Public ID verification (basic)
 *     description: |
 *       No auth required. Returns minimal identity info (name + photo) for citizen-facing forms.
 *       Uses mock Fayda service with 12 realistic Adama citizens.
 *     security: []
 *     parameters:
 *       - in: path
 *         name: nationalId
 *         required: true
 *         schema:
 *           type: string
 *         example: FYD-1001-AA01
 *     responses:
 *       200:
 *         description: Basic identity info
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 verified:
 *                   type: boolean
 *                 citizen:
 *                   type: object
 *                   properties:
 *                     fullName:
 *                       type: string
 *                     photo:
 *                       type: string
 *       404:
 *         description: National ID not found
 */
router.get('/public/verify/:nationalId', ctrl.publicVerify);

router.use(authenticate);

/**
 * @swagger
 * /api/fayda/verify/{nationalId}:
 *   get:
 *     tags: [Fayda]
 *     summary: Full ID verification + criminal check
 *     description: |
 *       Authenticated endpoint. Returns full identity data from Fayda AND cross-checks
 *       against the criminal records database. Returns criminal record if one exists.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: nationalId
 *         required: true
 *         schema:
 *           type: string
 *         example: FYD-1001-AA01
 *     responses:
 *       200:
 *         description: Full identity + criminal record cross-check
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 verified:
 *                   type: boolean
 *                 citizen:
 *                   type: object
 *                 idStatus:
 *                   type: string
 *                   enum: [active, suspended, expired]
 *                 criminalRecord:
 *                   $ref: '#/components/schemas/CriminalRecord'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: National ID not found
 */
router.get('/verify/:nationalId', ctrl.verify);

/**
 * @swagger
 * /api/fayda/search:
 *   get:
 *     tags: [Fayda]
 *     summary: Search citizens by name
 *     description: Search the mock Fayda database by name (partial match).
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Name to search for
 *         example: Abebe
 *     responses:
 *       200:
 *         description: Matching citizens
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 results:
 *                   type: array
 *                   items:
 *                     type: object
 *       400:
 *         description: Search query required
 */
router.get('/search', ctrl.search);

module.exports = router;
