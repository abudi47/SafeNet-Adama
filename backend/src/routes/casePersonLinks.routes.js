/**
 * Case Person Links — nested router mounted at /api/cases/:caseId/persons
 *
 * { mergeParams: true } makes :caseId available in req.params inside this router.
 */
const router = require('express').Router({ mergeParams: true });
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { photoUpload } = require('../config/upload');
const ctrl = require('../controllers/casePersonLinks.controller');

router.use(authenticate);

/**
 * @swagger
 * /api/cases/{caseId}/persons:
 *   post:
 *     tags: [CasePersonLinks]
 *     summary: Link a citizen to a case
 *     description: |
 *       Fetches citizen data from the National ID Service and links them to the case
 *       with a defined relationship type. The citizen snapshot is stored at link time.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caseId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               citizenFaydaId:
 *                 type: string
 *                 example: FYD-1001-AA01
 *               citizenFnNumber:
 *                 type: string
 *                 example: FN-FYD1001AA01
 *               relationshipType:
 *                 type: string
 *                 enum: [suspect, witness, victim, relative, complainant, officer, informant, associate, other]
 *               customRole:
 *                 type: string
 *                 description: Required when relationshipType is "other"
 *               suspectPriority:
 *                 type: string
 *                 enum: [low, medium, high, main, final]
 *                 description: Only used when relationshipType is "suspect"
 *               notes:
 *                 type: string
 *               evidenceReferences:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Citizen linked to case
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       404:
 *         description: Case or citizen not found
 */
router.post(
  '/',
  authorize('admin', 'commander', 'investigator', 'officer'),
  [
    body('citizenFaydaId').optional().isString().trim(),
    body('citizenFnNumber').optional().isString().trim(),
    body('relationshipType')
      .notEmpty().withMessage('relationshipType is required')
      .isIn(['suspect', 'witness', 'victim', 'relative', 'complainant', 'officer', 'informant', 'associate', 'other']),
    body('suspectPriority')
      .optional()
      .isIn(['low', 'medium', 'high', 'main', 'final']),
    body('notes').optional().isString(),
    body('evidenceReferences').optional().isArray(),
  ],
  validate,
  ctrl.linkPerson
);

/**
 * @swagger
 * /api/cases/{caseId}/persons:
 *   get:
 *     tags: [CasePersonLinks]
 *     summary: List persons linked to a case
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: relationshipType
 *         schema:
 *           type: string
 *           enum: [suspect, witness, victim, relative, complainant, officer, informant, associate, other]
 *       - in: query
 *         name: suspectPriority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, main, final]
 *       - in: query
 *         name: suspectStatus
 *         schema:
 *           type: string
 *           enum: [under_investigation, cleared, wanted, confirmed_criminal_candidate]
 *     responses:
 *       200:
 *         description: List of case person links
 */
router.get('/', ctrl.listLinks);

/**
 * @swagger
 * /api/cases/{caseId}/persons/{linkId}:
 *   get:
 *     tags: [CasePersonLinks]
 *     summary: Get a single case person link
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: linkId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Case person link details
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get(
  '/:linkId',
  [param('linkId').isMongoId().withMessage('Invalid link ID')],
  validate,
  ctrl.getLinkById
);

/**
 * @swagger
 * /api/cases/{caseId}/persons/{linkId}:
 *   put:
 *     tags: [CasePersonLinks]
 *     summary: Update a case person link
 *     description: Update notes, customRole, and evidence references for a link.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: linkId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *               customRole:
 *                 type: string
 *               evidenceReferences:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Link updated
 */
router.put(
  '/:linkId',
  authorize('admin', 'commander', 'investigator', 'officer'),
  [param('linkId').isMongoId().withMessage('Invalid link ID')],
  validate,
  ctrl.updateLink
);

/**
 * @swagger
 * /api/cases/{caseId}/persons/{linkId}/suspect:
 *   put:
 *     tags: [CasePersonLinks]
 *     summary: Update suspect classification
 *     description: |
 *       Promote or update the suspect priority and status.
 *       Only valid for links with relationshipType = "suspect".
 *
 *       **Suspect Priority Levels:**
 *       - `low` — Initial/unclassified
 *       - `medium` — Some evidence
 *       - `high` — Strong evidence
 *       - `main` — Primary suspect
 *       - `final` — Recommended for criminal record upon case closure
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: linkId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               suspectPriority:
 *                 type: string
 *                 enum: [low, medium, high, main, final]
 *               suspectStatus:
 *                 type: string
 *                 enum: [under_investigation, cleared, wanted, confirmed_criminal_candidate]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Suspect classification updated
 */
router.put(
  '/:linkId/suspect',
  authorize('admin', 'commander', 'investigator', 'officer'),
  [
    param('linkId').isMongoId().withMessage('Invalid link ID'),
    body('suspectPriority').optional().isIn(['low', 'medium', 'high', 'main', 'final']),
    body('suspectStatus').optional().isIn(['under_investigation', 'cleared', 'wanted', 'confirmed_criminal_candidate']),
  ],
  validate,
  ctrl.updateSuspectClassification
);

/**
 * @swagger
 * /api/cases/{caseId}/persons/{linkId}/draft:
 *   post:
 *     tags: [CasePersonLinks]
 *     summary: Create a criminal record draft for a final/main suspect
 *     description: |
 *       Creates a CriminalRecordDraft that awaits commander approval.
 *       The suspect must be at "main" or "final" priority.
 *       No official criminal record is created until the draft is approved.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: linkId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               charges:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Theft", "Assault"]
 *               crimeTypes:
 *                 type: array
 *                 items:
 *                   type: string
 *               evidenceSummary:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Criminal record draft created — awaiting commander approval
 *       400:
 *         description: Suspect not at required priority level
 *       409:
 *         description: Pending draft already exists for this suspect on this case
 */
router.put(
  '/:linkId/mugshot',
  authorize('admin', 'commander', 'investigator', 'officer'),
  [param('linkId').isMongoId().withMessage('Invalid link ID')],
  validate,
  photoUpload.single('mugshot'),
  ctrl.uploadMugshot
);

router.delete(
  '/:linkId/mugshot',
  authorize('admin', 'commander', 'investigator', 'officer'),
  [param('linkId').isMongoId().withMessage('Invalid link ID')],
  validate,
  ctrl.removeMugshot
);

router.post(
  '/:linkId/draft',
  authorize('admin', 'commander', 'investigator', 'officer'),
  [
    param('linkId').isMongoId().withMessage('Invalid link ID'),
    body('charges').optional().isArray(),
    body('crimeTypes').optional().isArray(),
  ],
  validate,
  ctrl.createDraft
);

/**
 * @swagger
 * /api/cases/{caseId}/persons/{linkId}:
 *   delete:
 *     tags: [CasePersonLinks]
 *     summary: Remove a person link from a case
 *     description: Soft-deletes the link. The citizen record in NID service is unaffected.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: linkId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Person link removed
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete(
  '/:linkId',
  authorize('admin', 'commander', 'investigator'),
  [param('linkId').isMongoId().withMessage('Invalid link ID')],
  validate,
  ctrl.removeLink
);

module.exports = router;
