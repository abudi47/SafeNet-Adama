/**
 * FastAPI-style interactive API docs (Swagger UI + ReDoc + OpenAPI JSON).
 * Mount BEFORE rate-limited /api routes — docs paths are not throttled.
 */
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const SWAGGER_UI_OPTIONS = {
  customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .info .title { font-size: 1.6rem }
  `,
  customSiteTitle: 'SafeNet API — Try it out',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    tryItOutEnabled: true,
    filter: true,
    deepLinking: true,
    docExpansion: 'list',
    defaultModelsExpandDepth: 2,
    displayOperationId: false,
    syntaxHighlight: { activate: true, theme: 'agate' },
  },
};

function sendOpenApiJson(_req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
}

function redocHtml(specUrl) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SafeNet API — ReDoc</title>
  <style>body { margin: 0; padding: 0; }</style>
</head>
<body>
  <redoc spec-url="${specUrl}"></redoc>
  <script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script>
</body>
</html>`;
}

/**
 * @param {import('express').Express} app
 */
function mountApiDocs(app) {
  const jsonPaths = ['/openapi.json', '/api-docs.json'];
  jsonPaths.forEach((p) => app.get(p, sendOpenApiJson));

  app.get('/redoc', (_req, res) => {
    res.type('html').send(redocHtml('/openapi.json'));
  });

  // FastAPI-style primary path: /docs (legacy /api-docs redirects here)
  app.get('/api-docs', (_req, res) => res.redirect(302, '/docs'));
  const setup = swaggerUi.setup(swaggerSpec, SWAGGER_UI_OPTIONS);
  app.use('/docs', swaggerUi.serve, setup);
}

module.exports = { mountApiDocs, swaggerSpec, SWAGGER_UI_OPTIONS };
