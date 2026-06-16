require('dotenv').config();
const http = require('http');
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { corsOriginCallback } = require('./config/corsOrigins');
const { initSocket } = require('./config/socket');
const { apiLimiter } = require('./middleware/rateLimiter');
const { mountApiDocs } = require('./config/apiDocs');

const fs = require('fs');
const uploadDir = path.join(__dirname, '../uploads/evidence');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
const photoDir = path.join(__dirname, '../uploads/photos');
if (!fs.existsSync(photoDir)) {
  fs.mkdirSync(photoDir, { recursive: true });
}

const app = express();
const server = http.createServer(app);

// --- Core Middleware ---
// Allow cross-origin XHR/fetch from allowed CORS origins (default CORP is too strict for APIs).
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors({ origin: corsOriginCallback, credentials: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// FastAPI-style docs (Swagger UI + ReDoc) — mounted before /api rate limit
mountApiDocs(app);

// Global rate limiter — 100 requests per 15 min per IP (docs paths excluded)
app.use('/api', apiLimiter);

// Serve uploaded evidence files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// --- Routes ---
const authRoutes = require('./routes/auth.routes');
const publicRoutes = require('./routes/public.routes');
const usersRoutes = require('./routes/users.routes');
const stationsRoutes = require('./routes/stations.routes');
const casesRoutes = require('./routes/cases.routes');
const criminalRecordsRoutes = require('./routes/criminalRecords.routes');
const evidenceRoutes = require('./routes/evidence.routes');
const alertsRoutes = require('./routes/alerts.routes');
const patrolsRoutes = require('./routes/patrols.routes');
const hotspotsRoutes = require('./routes/hotspots.routes');
const reportsRoutes = require('./routes/reports.routes');
const personsRoutes = require('./routes/persons.routes');
const auditLogsRoutes = require('./routes/auditLogs.routes');
const faydaRoutes = require('./routes/fayda.routes');
const pendingActionsRoutes = require('./routes/pendingActions.routes');
const casePersonLinksRoutes = require('./routes/casePersonLinks.routes');
const criminalRecordDraftsRoutes = require('./routes/criminalRecordDrafts.routes');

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

// --- Health Check ---
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'safenet-backend',
    timestamp: new Date().toISOString(),
  });
});

// --- 404 ---
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// --- Error Handler ---
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// --- Start ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  initSocket(server);

  // Start alert escalation checker
  const { startEscalationChecker } = require('./services/alertEscalation.service');
  startEscalationChecker();

  server.listen(PORT, () => {
    console.log(`SafeNet UPIIS API running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
    console.log(`API docs (Swagger): http://localhost:${PORT}/docs`);
    console.log(`API docs (ReDoc):   http://localhost:${PORT}/redoc`);
    console.log(`OpenAPI JSON:       http://localhost:${PORT}/openapi.json`);
    console.log(`Socket.io ready for real-time connections`);
    console.log(`Alert escalation checker started`);
  });
});

module.exports = { app, server };
