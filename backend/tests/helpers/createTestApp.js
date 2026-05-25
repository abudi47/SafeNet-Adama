const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const errorHandler = require('../../src/middleware/errorHandler');

/**
 * Express app for integration tests — mirrors production routes without
 * starting HTTP server, Socket.io, or alert escalation.
 */
function createTestApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  const authRoutes = require('../../src/routes/auth.routes');
  const publicRoutes = require('../../src/routes/public.routes');
  const usersRoutes = require('../../src/routes/users.routes');
  const stationsRoutes = require('../../src/routes/stations.routes');
  const casesRoutes = require('../../src/routes/cases.routes');
  const criminalRecordsRoutes = require('../../src/routes/criminalRecords.routes');
  const evidenceRoutes = require('../../src/routes/evidence.routes');
  const alertsRoutes = require('../../src/routes/alerts.routes');
  const patrolsRoutes = require('../../src/routes/patrols.routes');
  const hotspotsRoutes = require('../../src/routes/hotspots.routes');
  const reportsRoutes = require('../../src/routes/reports.routes');
  const personsRoutes = require('../../src/routes/persons.routes');
  const auditLogsRoutes = require('../../src/routes/auditLogs.routes');
  const faydaRoutes = require('../../src/routes/fayda.routes');
  const pendingActionsRoutes = require('../../src/routes/pendingActions.routes');
  const casePersonLinksRoutes = require('../../src/routes/casePersonLinks.routes');
  const criminalRecordDraftsRoutes = require('../../src/routes/criminalRecordDrafts.routes');

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/stations', stationsRoutes);
  app.use('/api/cases', casesRoutes);
  app.use('/api/criminal-records', criminalRecordsRoutes);
  app.use('/api/evidence', evidenceRoutes);
  app.use('/api/alerts', alertsRoutes);
  app.use('/api/patrols', patrolsRoutes);
  app.use('/api/hotspots', hotspotsRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/persons', personsRoutes);
  app.use('/api/audit-logs', auditLogsRoutes);
  app.use('/api/fayda', faydaRoutes);
  app.use('/api/pending-actions', pendingActionsRoutes);
  app.use('/api/cases/:caseId/persons', casePersonLinksRoutes);
  app.use('/api/criminal-record-drafts', criminalRecordDraftsRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'safenet-backend',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createTestApp };
