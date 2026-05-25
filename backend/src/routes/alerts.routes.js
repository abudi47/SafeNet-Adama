const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/alerts.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/alerts:
 *   get:
 *     tags: [Alerts]
 *     summary: List alerts
 *     description: Returns alerts relevant to the current user (received or broadcast).
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [crime, missing, wanted, emergency]
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, resolved, expired]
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
 *         description: Alert list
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
 *                     $ref: '#/components/schemas/Alert'
 */
router.get('/', ctrl.list);

/**
 * @swagger
 * /api/alerts/active:
 *   get:
 *     tags: [Alerts]
 *     summary: Get active alerts
 *     description: Returns only currently active (unresolved, unexpired) alerts.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Active alerts
 */
router.get('/active', ctrl.getActive);

/**
 * @swagger
 * /api/alerts/{id}:
 *   get:
 *     tags: [Alerts]
 *     summary: Get alert by ID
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
 *         description: Alert details
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', ctrl.getById);

/**
 * @swagger
 * /api/alerts:
 *   post:
 *     tags: [Alerts]
 *     summary: Broadcast a new alert
 *     description: |
 *       Commander or admin broadcasts an alert to specific recipients.
 *       Emits real-time `alert:new` event (or `alert:critical` for high priority).
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, priority, title, message, recipientIds]
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [crime, missing, wanted, emergency]
 *                 example: wanted
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high]
 *                 example: high
 *               title:
 *                 type: string
 *                 example: "Wanted: Abebe Kebede — Armed Robbery"
 *               message:
 *                 type: string
 *                 example: Suspect Abebe Kebede is wanted for armed robbery. Last seen in Kebele 05. Do not approach alone.
 *               recipientIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 minItems: 1
 *                 description: User IDs of recipients
 *               relatedCaseId:
 *                 type: string
 *               location:
 *                 type: object
 *                 properties:
 *                   lat:
 *                     type: number
 *                   lng:
 *                     type: number
 *     responses:
 *       201:
 *         description: Alert broadcast
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.post(
  '/',
  authorize('admin', 'commander', 'cso'),
  [
    body('type').isIn(['crime', 'missing', 'wanted', 'emergency']).withMessage('Invalid alert type'),
    body('priority').isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid priority'),
    body('title').notEmpty().withMessage('Title is required'),
    body('message').notEmpty().withMessage('Message is required'),
    body('recipientIds').isArray({ min: 1 }).withMessage('At least one recipient is required'),
    body('caseId').optional().isMongoId().withMessage('Invalid case ID'),
    body('locationAddress').optional().isString(),
  ],
  validate,
  ctrl.create
);

/**
 * @swagger
 * /api/alerts/{id}/acknowledge:
 *   put:
 *     tags: [Alerts]
 *     summary: Acknowledge an alert
 *     description: Officer acknowledges receipt of the alert.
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
 *         description: Alert acknowledged
 */
router.put('/:id/acknowledge', ctrl.acknowledge);

/**
 * @swagger
 * /api/alerts/{id}/resolve:
 *   put:
 *     tags: [Alerts]
 *     summary: Resolve an alert
 *     description: Commander/admin marks an alert as resolved.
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
 *         description: Alert resolved
 */
router.put('/:id/resolve', authorize('commander', 'admin', 'cso'), ctrl.resolve);

/**
 * @swagger
 * /api/alerts/{id}/escalate:
 *   post:
 *     tags: [Alerts]
 *     summary: Manually escalate an alert
 *     description: Commander/admin can manually escalate an alert to the next level.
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
 *         description: Alert escalated successfully
 *       400:
 *         description: Cannot escalate (already at max level or inactive)
 *       404:
 *         description: Alert not found
 */
router.post('/:id/escalate', authorize('commander', 'admin'), ctrl.escalate);

/**
 * @swagger
 * /api/alerts/{id}:
 *   delete:
 *     tags: [Alerts]
 *     summary: Delete a resolved alert
 *     description: Commander/admin can delete an alert that has been resolved.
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
 *         description: Alert deleted
 *       400:
 *         description: Cannot delete active alert
 */
router.delete('/:id', authorize('commander', 'admin'), ctrl.remove);

module.exports = router;
