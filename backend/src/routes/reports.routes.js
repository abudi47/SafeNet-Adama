const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/reports.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/reports/dashboard:
 *   get:
 *     tags: [Reports]
 *     summary: Get dashboard KPIs
 *     description: Returns real-time aggregated metrics for the command dashboard. Available to all authenticated users.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data with case counts, patrol status, alert summary
 */
router.get('/dashboard', authorize('admin', 'commander', 'officer', 'investigator', 'cso'), ctrl.getDashboard);

router.use(authorize('admin', 'commander'));

/**
 * @swagger
 * /api/reports:
 *   get:
 *     tags: [Reports]
 *     summary: List generated reports
 *     description: Admin/commander view past reports.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [daily, weekly, monthly]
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
 *         description: Report list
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
 *                     $ref: '#/components/schemas/Report'
 */
router.get('/', ctrl.list);

/**
 * @swagger
 * /api/reports/{id}:
 *   get:
 *     tags: [Reports]
 *     summary: Get report by ID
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
 *         description: Full report data
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', ctrl.getById);

/**
 * @swagger
 * /api/reports/{id}/export:
 *   get:
 *     tags: [Reports]
 *     summary: Export report as JSON or CSV
 *     description: Download a generated report in the specified format.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [json, csv]
 *           default: json
 *     responses:
 *       200:
 *         description: Report file download
 *         content:
 *           application/json: {}
 *           text/csv: {}
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id/export', ctrl.exportReport);

/**
 * @swagger
 * /api/reports/generate:
 *   post:
 *     tags: [Reports]
 *     summary: Generate a new report
 *     description: Generate a daily, weekly, or monthly analytics report for a given period.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, period]
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [daily, weekly, monthly]
 *                 example: weekly
 *               period:
 *                 type: object
 *                 required: [start, end]
 *                 properties:
 *                   start:
 *                     type: string
 *                     format: date-time
 *                     example: "2026-03-01T00:00:00Z"
 *                   end:
 *                     type: string
 *                     format: date-time
 *                     example: "2026-03-31T23:59:59Z"
 *     responses:
 *       201:
 *         description: Report generated
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 */
router.post(
  '/generate',
  [
    body('type').isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid report type'),
    body('period.start').isISO8601().withMessage('Valid start date required'),
    body('period.end').isISO8601().withMessage('Valid end date required'),
  ],
  validate,
  ctrl.generate
);

module.exports = router;
