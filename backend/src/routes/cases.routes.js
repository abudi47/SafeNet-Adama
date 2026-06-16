const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/cases.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/cases:
 *   get:
 *     tags: [Cases]
 *     summary: List cases (filtered by role)
 *     description: |
 *       - **admin**: all stations (optional `station` query filters one station)
 *       - **commander** / **cso**: all non-deleted cases at own station
 *       - **officer** / **investigator**: assigned cases at own station only
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, registered, assigned, investigating, under_review, pending_closure, closed, rejected]
 *       - in: query
 *         name: crimeType
 *         schema:
 *           type: string
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *       - in: query
 *         name: station
 *         schema:
 *           type: string
 *         description: Admin only — filter list to this station ObjectId
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Full-text search on case description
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
 *         description: Paginated case list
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
 *                     $ref: '#/components/schemas/Case'
 *                 pagination:
 *                   type: object
 */
router.get('/', ctrl.list);

/**
 * @swagger
 * /api/cases/citizen-search:
 *   get:
 *     tags: [Cases]
 *     summary: Search National ID Service for citizens to link to a case
 *     description: |
 *       Proxies a search to the National ID (Fayda) service. Use this to find
 *       citizens by name, Fayda ID, or FN Number before linking them to a case.
 *       Supports:
 *       - Name partial match: `?q=Abebe`
 *       - Exact Fayda ID: `?q=FYD-1001-AA01`
 *       - Exact FN Number: `?q=FN-FYD1001AA01`
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         example: Abebe
 *     responses:
 *       200:
 *         description: Matching citizens from the National ID Service
 *       400:
 *         description: Query too short
 *       503:
 *         description: National ID Service unavailable
 */
router.get(
  '/citizen-search',
  authorize('admin', 'commander', 'investigator', 'officer'),
  ctrl.citizenSearch
);

/**
 * @swagger
 * /api/cases/stats:
 *   get:
 *     tags: [Cases]
 *     summary: Get case statistics
 *     description: Aggregated case counts by status and crime type. Same roles as dashboard; scoped by station for non-admin (see Cases controller).
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Case statistics
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.get(
  '/stats',
  authorize('admin', 'commander', 'officer', 'investigator', 'cso'),
  ctrl.getStats
);

/**
 * @swagger
 * /api/cases/{id}:
 *   get:
 *     tags: [Cases]
 *     summary: Get case by ID
 *     description: Returns full case details with populated references.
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
 *         description: Case details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Case'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', ctrl.getById);

/**
 * @swagger
 * /api/cases/{id}/timeline:
 *   get:
 *     tags: [Cases]
 *     summary: Get case timeline
 *     description: Returns notes, status changes, and audit trail for the case.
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
 *         description: Case timeline entries
 */
router.get('/:id/timeline', ctrl.getTimeline);

/**
 * @swagger
 * /api/cases:
 *   post:
 *     tags: [Cases]
 *     summary: Create a new case (FIR)
 *     description: CSO or admin creates an official First Information Report. Auto-generates case number.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [crimeType]
 *             properties:
 *               crimeType:
 *                 type: string
 *                 example: theft
 *               description:
 *                 type: string
 *                 minLength: 10
 *                 example: Victim reported theft of a motorcycle from a parking area near Merkato
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *                 default: medium
 *               stationId:
 *                 type: string
 *                 description: Admin/commander/CSO may set station; others use own station
 *               coordinates:
 *                 $ref: '#/components/schemas/CoordinatesInput'
 *               location:
 *                 $ref: '#/components/schemas/CaseLocation'
 *               reporterInfo:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                   phone:
 *                     type: string
 *                   nationalId:
 *                     type: string
 *     responses:
 *       201:
 *         description: Case created with auto-generated FIR number
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.post(
  '/',
  authorize('cso', 'admin', 'commander'),
  [
    body('crimeType').notEmpty().withMessage('Crime type is required'),
    body('description').optional().isLength({ min: 10 }),
  ],
  validate,
  ctrl.create
);

/**
 * @swagger
 * /api/cases/{id}:
 *   put:
 *     tags: [Cases]
 *     summary: Update case details
 *     description: Update description, priority, crime type. CSO/admin/investigator.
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
 *               crimeType:
 *                 type: string
 *               description:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *     responses:
 *       200:
 *         description: Case updated
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put('/:id', authorize('cso', 'admin', 'investigator'), ctrl.update);

/**
 * @swagger
 * /api/cases/{id}/status:
 *   put:
 *     tags: [Cases]
 *     summary: Change case status
 *     description: |
 *       Enforced transition rules:
 *       - `pending` → `registered` / `rejected`
 *       - `registered` → `assigned` / `rejected`
 *       - `assigned` → `investigating`
 *       - `investigating` → `under_review`
 *       - `under_review` → `pending_closure` / `investigating` (reject)
 *       - `pending_closure` → `closed` (commander only)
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
 *                 enum: [pending, registered, assigned, investigating, under_review, pending_closure, closed, rejected]
 *     responses:
 *       200:
 *         description: Status changed — emits real-time case:updated event
 *       400:
 *         description: Invalid status transition
 */
router.put(
  '/:id/status',
  authorize('cso', 'admin', 'commander', 'investigator', 'officer'),
  [body('status').notEmpty().withMessage('Status is required')],
  validate,
  ctrl.updateStatus
);

/**
 * @swagger
 * /api/cases/{id}/assign:
 *   put:
 *     tags: [Cases]
 *     summary: Assign officers to case
 *     description: Admin/commander assigns one or more officers/investigators. Emits real-time case:updated event.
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
 *             required: [officerIds]
 *             properties:
 *               officerIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 minItems: 1
 *                 example: ["665a1b2c3d4e5f6a7b8c9d0e"]
 *     responses:
 *       200:
 *         description: Officers assigned
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 */
router.put(
  '/:id/assign',
  authorize('admin', 'commander'),
  [body('officerIds').isArray({ min: 1 }).withMessage('At least one officer is required')],
  validate,
  ctrl.assign
);

/**
 * @swagger
 * /api/cases/{id}/notes:
 *   post:
 *     tags: [Cases]
 *     summary: Add a note to a case
 *     description: Any authenticated user can add investigation notes to a case timeline.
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
 *             required: [text]
 *             properties:
 *               text:
 *                 type: string
 *                 example: Witness identified near the scene. Following up.
 *               type:
 *                 type: string
 *                 enum: [general, investigation_update, evidence_note, status_change]
 *                 default: general
 *     responses:
 *       200:
 *         description: Note added
 */
router.post(
  '/:id/notes',
  [body('text').notEmpty().withMessage('Note text is required')],
  validate,
  ctrl.addNote
);

/**
 * @swagger
 * /api/cases/{id}/suspects:
 *   put:
 *     tags: [Cases]
 *     summary: Link suspects (criminal records) to case
 *     description: Investigator/admin links criminal record IDs as suspects.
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
 *             required: [suspectIds]
 *             properties:
 *               suspectIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 minItems: 1
 *     responses:
 *       200:
 *         description: Suspects linked
 */
router.put(
  '/:id/suspects',
  authorize('investigator', 'admin', 'commander'),
  [body('suspectIds').isArray({ min: 1 })],
  validate,
  ctrl.linkSuspects
);

/**
 * @swagger
 * /api/cases/{id}:
 *   delete:
 *     tags: [Cases]
 *     summary: Soft-delete a case
 *     description: Marks the case as deleted (isDeleted=true). Hidden from list/getById. Admin/commander only.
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
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Case soft-deleted
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete('/:id', authorize('admin', 'commander'), ctrl.remove);

/**
 * @swagger
 * /api/cases/{id}/assignment-suggestions:
 *   get:
 *     tags: [Cases]
 *     summary: Get assignment suggestions for a case
 *     description: Returns intelligent suggestions for which officer to assign based on workload, expertise, and location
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
 *         description: Assignment suggestions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     suggestions:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           officer:
 *                             type: object
 *                           score:
 *                             type: number
 *                           activeCases:
 *                             type: number
 *                           recommendation:
 *                             type: string
 *                           reasons:
 *                             type: array
 */
router.get('/:id/assignment-suggestions', authorize('commander', 'admin'), ctrl.getAssignmentSuggestions);

/**
 * @swagger
 * /api/cases/station/{stationId}/workload:
 *   get:
 *     tags: [Cases]
 *     summary: Get station workload summary
 *     description: Returns workload summary for all officers at a station
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: stationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Station workload summary
 */
router.get('/station/:stationId/workload', authorize('commander', 'admin'), ctrl.getStationWorkload);

/**
 * @swagger
 * /api/cases/{id}/closure-report:
 *   get:
 *     tags: [Cases]
 *     summary: Download case closure PDF report
 *     description: Generates and downloads a comprehensive colorised PDF report for a closed case. Includes evidence, suspects, persons, timeline and closure summary.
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
 *         description: PDF binary stream
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       400:
 *         description: Case is not closed
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get(
  '/:id/closure-report',
  authorize('admin', 'commander', 'cso', 'officer', 'investigator'),
  ctrl.generateClosureReport
);

module.exports = router;
