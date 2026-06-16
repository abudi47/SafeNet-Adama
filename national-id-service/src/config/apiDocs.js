const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const SWAGGER_UI_OPTIONS = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'National ID API — Try it out',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    tryItOutEnabled: true,
    filter: true,
    docExpansion: 'list',
  },
};

function sendOpenApiJson(_req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
}

function redocHtml(specUrl) {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><title>National ID API — ReDoc</title>
<style>body{margin:0}</style></head><body>
<redoc spec-url="${specUrl}"></redoc>
<script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script>
</body></html>`;
}

function mountApiDocs(app) {
  app.get('/openapi.json', sendOpenApiJson);
  app.get('/api-docs.json', sendOpenApiJson);
  app.get('/redoc', (_req, res) => res.type('html').send(redocHtml('/openapi.json')));

  const setup = swaggerUi.setup(swaggerSpec, SWAGGER_UI_OPTIONS);
  app.use('/docs', swaggerUi.serve, setup);
  app.use('/api-docs', swaggerUi.serve, setup);
}

module.exports = { mountApiDocs, swaggerSpec };
