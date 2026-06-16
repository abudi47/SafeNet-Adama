const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     apiKeyAuth:
 *       type: apiKey
 *       in: header
 *       name: X-API-Key
 *       description: Service API key (same as API_KEY in .env)
 *   schemas:
 *     Error:
 *       type: object
 *       properties:
 *         success: { type: boolean, example: false }
 *         message: { type: string }
 *     Citizen:
 *       type: object
 *       properties:
 *         _id: { type: string }
 *         faydaId: { type: string, example: FYD-1001-AA01 }
 *         fnNumber: { type: string, example: FN-FYD1001AA01 }
 *         fullName: { type: string, example: Abebe Kebede Tesfaye }
 *         dateOfBirth: { type: string, format: date, example: '1990-05-15' }
 *         gender: { type: string, enum: [male, female, other] }
 *         verificationStatus: { type: string, enum: [active, suspended, expired, revoked] }
 *         phone: { type: string }
 *         email: { type: string, format: email }
 *
 * @swagger
 * /health:
 *   get:
 *     tags: [System]
 *     summary: Health check
 *     security: []
 *     responses:
 *       200:
 *         description: Service is running
 *
 * @swagger
 * /api/citizens:
 *   get:
 *     tags: [Citizens]
 *     summary: List citizens
 *     security: [{ apiKeyAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [active, suspended, expired, revoked] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated citizen list
 *   post:
 *     tags: [Citizens]
 *     summary: Create citizen
 *     security: [{ apiKeyAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [faydaId, fnNumber, fullName, dateOfBirth, gender]
 *             properties:
 *               faydaId: { type: string, example: FYD-2099-ZZ99 }
 *               fnNumber: { type: string, example: FN-FYD2099ZZ99 }
 *               fullName: { type: string, example: Test Citizen }
 *               dateOfBirth: { type: string, example: '1995-01-01' }
 *               gender: { type: string, enum: [male, female, other] }
 *     responses:
 *       201:
 *         description: Created
 *
 * @swagger
 * /api/citizens/search:
 *   get:
 *     tags: [Citizens]
 *     summary: Search by name or partial ID
 *     security: [{ apiKeyAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string, example: Abebe }
 *     responses:
 *       200:
 *         description: Matches
 *
 * @swagger
 * /api/citizens/fn/{fnNumber}:
 *   get:
 *     tags: [Citizens]
 *     summary: Lookup by FN number
 *     security: [{ apiKeyAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: fnNumber
 *         required: true
 *         schema: { type: string, example: FN-FYD1001AA01 }
 *     responses:
 *       200:
 *         description: Citizen found
 *       404:
 *         description: Not found
 *
 * @swagger
 * /api/citizens/fayda/{faydaId}:
 *   get:
 *     tags: [Citizens]
 *     summary: Lookup by Fayda ID
 *     security: [{ apiKeyAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: faydaId
 *         required: true
 *         schema: { type: string, example: FYD-1001-AA01 }
 *     responses:
 *       200:
 *         description: Citizen found
 *
 * @swagger
 * /api/citizens/{id}:
 *   get:
 *     tags: [Citizens]
 *     summary: Get citizen by MongoDB id
 *     security: [{ apiKeyAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Citizen
 *   put:
 *     tags: [Citizens]
 *     summary: Update citizen (faydaId/fnNumber immutable)
 *     security: [{ apiKeyAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullName: { type: string }
 *               phone: { type: string }
 *     responses:
 *       200:
 *         description: Updated
 *   delete:
 *     tags: [Citizens]
 *     summary: Soft-delete citizen
 *     security: [{ apiKeyAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Deleted
 *
 * @swagger
 * /api/verify:
 *   post:
 *     tags: [Verify]
 *     summary: Verify identity
 *     security: [{ apiKeyAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               faydaId: { type: string, example: FYD-1001-AA01 }
 *               fnNumber: { type: string, example: FN-FYD1001AA01 }
 *               dateOfBirth: { type: string, example: '1990-05-15' }
 *     responses:
 *       200:
 *         description: Verification result
 */

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SafeNet National ID Service',
      version: '1.0.0',
      description:
        'Fayda / FN citizen registry (standalone microservice).\n\n' +
        '**Try it out:** Click **Authorize**, paste your `API_KEY` as `X-API-Key`, then execute requests.\n\n' +
        '**Docs:** `/docs` (Swagger UI) · `/redoc` · `/openapi.json`',
    },
    servers: [
      {
        url: process.env.SWAGGER_BASE_URL || `http://localhost:${process.env.PORT || 6010}`,
        description: 'Local',
      },
    ],
    tags: [
      { name: 'System', description: 'Health' },
      { name: 'Citizens', description: 'Citizen CRUD & search' },
      { name: 'Verify', description: 'Identity verification' },
    ],
  },
  apis: [path.join(__dirname, 'swagger.js')],
};

module.exports = swaggerJsdoc(options);
