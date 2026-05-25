const express = require('express');
const routes = require('../../src/routes');
const errorHandler = require('../../src/middleware/errorHandler');

function createTestApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', routes);
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'safenet-national-id-service' });
  });
  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });
  app.use(errorHandler);
  return app;
}

module.exports = { createTestApp };
