const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *   schemas:
 *     Error:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *     Success:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *     User:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         badgeNumber:
 *           type: string
 *         fullName:
 *           type: string
 *         email:
 *           type: string
 *         role:
 *           type: string
 *           enum: [officer, investigator, admin, commander, cso]
 *         stationId:
 *           type: string
 *         phone:
 *           type: string
 *         rank:
 *           type: string
 *         status:
 *           type: string
 *           enum: [active, suspended, inactive]
 *         createdAt:
 *           type: string
 *           format: date-time
 *     Station:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         stationCode:
 *           type: string
 *         name:
 *           type: string
 *         district:
 *           type: string
 *         coordinates:
 *           type: object
 *           properties:
 *             type:
 *               type: string
 *               example: Point
 *             coordinates:
 *               type: array
 *               items:
 *                 type: number
 *               example: [39.2671, 8.5469]
 *         contactPhone:
 *           type: string
 *         isActive:
 *           type: boolean
 *     GeoPoint:
 *       type: object
 *       description: GeoJSON Point (longitude first, then latitude)
 *       properties:
 *         type:
 *           type: string
 *           example: Point
 *         coordinates:
 *           type: array
 *           minItems: 2
 *           maxItems: 2
 *           items:
 *             type: number
 *           example: [39.268, 8.544]
 *     CaseLocation:
 *       type: object
 *       properties:
 *         address:
 *           type: string
 *           example: Kebele 03, near Merkato
 *         coordinates:
 *           $ref: '#/components/schemas/GeoPoint'
 *     CoordinatesInput:
 *       type: object
 *       description: Alternate body field accepted on create/report (merged into location)
 *       properties:
 *         lng:
 *           type: number
 *           example: 39.268
 *         lat:
 *           type: number
 *           example: 8.544
 *     Pagination:
 *       type: object
 *       properties:
 *         page:
 *           type: integer
 *         limit:
 *           type: integer
 *         total:
 *           type: integer
 *         pages:
 *           type: integer
 *     PendingActions:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           type: object
 *           properties:
 *             totalActions:
 *               type: integer
 *             items:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   type:
 *                     type: string
 *                   title:
 *                     type: string
 *                   description:
 *                     type: string
 *                   priority:
 *                     type: string
 *                   caseId:
 *                     type: string
 *                   caseNumber:
 *                     type: string
 *                   href:
 *                     type: string
 *     Case:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         caseNumber:
 *           type: string
 *           example: FIR-2026-0042
 *         crimeType:
 *           type: string
 *         description:
 *           type: string
 *         location:
 *           $ref: '#/components/schemas/CaseLocation'
 *         status:
 *           type: string
 *           enum: [pending, registered, assigned, investigating, under_review, pending_closure, closed, rejected]
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         stationId:
 *           type: string
 *         createdBy:
 *           type: string
 *         assignedOfficerIds:
 *           type: array
 *           items:
 *             type: string
 *         suspectIds:
 *           type: array
 *           items:
 *             type: string
 *         evidenceIds:
 *           type: array
 *           items:
 *             type: string
 *         personIds:
 *           type: array
 *           items:
 *             type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *     CriminalRecord:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         nationalId:
 *           type: string
 *         fullName:
 *           type: string
 *         wantedStatus:
 *           type: string
 *           enum: [clear, wanted, missing]
 *         criminalHistory:
 *           type: array
 *           items:
 *             type: object
 *         physicalDescription:
 *           type: object
 *         createdAt:
 *           type: string
 *           format: date-time
 *     Evidence:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         qrCode:
 *           type: string
 *         caseId:
 *           type: string
 *         type:
 *           type: string
 *           enum: [physical, digital, document, photo, video]
 *         description:
 *           type: string
 *         mediaUrls:
 *           type: array
 *           items:
 *             type: string
 *         status:
 *           type: string
 *           enum: [collected, in_transit, in_storage, in_analysis, analyzed, in_court, archived, disposed]
 *         chainOfCustody:
 *           type: array
 *           items:
 *             type: object
 *         collectedBy:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *     Alert:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         type:
 *           type: string
 *           enum: [crime, missing, wanted, emergency]
 *         priority:
 *           type: string
 *           enum: [low, medium, high]
 *         title:
 *           type: string
 *         message:
 *           type: string
 *         status:
 *           type: string
 *           enum: [active, resolved]
 *         createdBy:
 *           type: string
 *         recipientIds:
 *           type: array
 *           items:
 *             type: string
 *         acknowledgedBy:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               officerId:
 *                 type: string
 *               acknowledgedAt:
 *                 type: string
 *                 format: date-time
 *         createdAt:
 *           type: string
 *           format: date-time
 *     Patrol:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         officerId:
 *           type: string
 *         stationId:
 *           type: string
 *         status:
 *           type: string
 *           enum: [active, completed]
 *         route:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               lat:
 *                 type: number
 *               lng:
 *                 type: number
 *               timestamp:
 *                 type: string
 *                 format: date-time
 *         startTime:
 *           type: string
 *           format: date-time
 *         endTime:
 *           type: string
 *           format: date-time
 *         vehicleId:
 *           type: string
 *     Hotspot:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         zoneName:
 *           type: string
 *         riskLevel:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         geometry:
 *           type: object
 *           properties:
 *             type:
 *               type: string
 *               example: Polygon
 *             coordinates:
 *               type: array
 *         crimeType:
 *           type: string
 *         confidenceScore:
 *           type: number
 *         predictedCount:
 *           type: integer
 *         algorithm:
 *           type: string
 *     Report:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         title:
 *           type: string
 *         type:
 *           type: string
 *           enum: [daily, weekly, monthly]
 *         period:
 *           type: object
 *           properties:
 *             start:
 *               type: string
 *               format: date-time
 *             end:
 *               type: string
 *               format: date-time
 *         data:
 *           type: object
 *         generatedBy:
 *           type: string
 *         stationId:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *     Person:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         fullName:
 *           type: string
 *         nationalId:
 *           type: string
 *         type:
 *           type: string
 *           enum: [victim, witness, complainant, relative]
 *         phone:
 *           type: string
 *         address:
 *           type: string
 *         statement:
 *           type: string
 *         caseIds:
 *           type: array
 *           items:
 *             type: string
 *     AuditLog:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         userId:
 *           type: string
 *         action:
 *           type: string
 *         entityType:
 *           type: string
 *         entityId:
 *           type: string
 *         details:
 *           type: object
 *         ipAddress:
 *           type: string
 *         timestamp:
 *           type: string
 *           format: date-time
 *   responses:
 *     Unauthorized:
 *       description: Missing or invalid JWT token
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     Forbidden:
 *       description: Insufficient role permissions
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     NotFound:
 *       description: Resource not found
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     ValidationError:
 *       description: Request validation failed
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               success:
 *                 type: boolean
 *                 example: false
 *               errors:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     field:
 *                       type: string
 *                     message:
 *                       type: string
 *
 * @swagger
 * /api/health:
 *   get:
 *     tags: [System]
 *     summary: API health check
 *     description: Returns service status. No authentication required.
 *     security: []
 *     responses:
 *       200:
 *         description: API is running
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 service:
 *                   type: string
 *                   example: safenet-backend
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SafeNet UPIIS Backend API',
      version: '1.0.0',
      description:
        'SafeNet Adama Urban Police Integrated Information System (UPIIS) — Backend REST API.\n\n' +
        '**Test APIs (FastAPI-style):** [`/docs`](/docs) · [`/redoc`](/redoc) · [`/openapi.json`](/openapi.json)\n\n' +
        '**Authentication:** Obtain a JWT from `POST /api/auth/login` and pass it as `Authorization: Bearer <token>`.\n\n' +
        '**Roles:** `admin` · `commander` · `cso` · `officer` · `investigator`\n\n' +
        '**Stations:** `ADM-01` Central · `ADM-02` East · `ADM-03` West\n\n' +
        '**Case coordinates:** GPS (`coordinates` or `location.coordinates`) or station centroid fallback for ML.\n\n' +
        '**Rate Limits:** 100 req/15 min (global) · 5/15 min (auth) · 5/hr (public reports)',
      contact: { name: 'SafeNet UPIIS' },
      license: { name: 'ISC' },
    },
    servers: [
      {
        url: process.env.SWAGGER_BASE_URL || 'http://localhost:5000',
        description: 'Local development',
      },
    ],
    tags: [
      { name: 'System', description: 'Health and service metadata' },
      { name: 'Auth', description: 'Authentication & account management' },
      { name: 'Public', description: 'Public endpoints (no auth required)' },
      { name: 'Users', description: 'User management (admin, commander)' },
      { name: 'Stations', description: 'Police station management (ADM-01–03)' },
      { name: 'Cases', description: 'Crime case lifecycle & management' },
      { name: 'CasePersonLinks', description: 'Link citizens / suspects to cases' },
      { name: 'Criminal Records', description: 'Criminal record registry' },
      { name: 'CriminalRecordDrafts', description: 'Draft criminal records pending approval' },
      { name: 'Evidence', description: 'Evidence collection & chain of custody' },
      { name: 'Alerts', description: 'Alert broadcasting & acknowledgement' },
      { name: 'Patrols', description: 'Officer patrol GPS tracking' },
      { name: 'Hotspots', description: 'ML crime hotspot zones (proxies ml-service)' },
      { name: 'Reports', description: 'Analytics & report generation' },
      { name: 'Persons', description: 'Victim, witness & complainant records' },
      { name: 'Pending Actions', description: 'Role-based action inbox for dashboards' },
      { name: 'Audit Logs', description: 'Immutable system audit trail' },
      { name: 'Fayda', description: 'National ID verification (legacy mock)' },
    ],
  },
  apis: [
    path.join(__dirname, './swagger.js'),
    path.join(__dirname, '../routes/*.js'),
  ],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
