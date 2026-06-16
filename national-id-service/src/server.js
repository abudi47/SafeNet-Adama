require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { mountApiDocs } = require('./config/apiDocs');

const app = express();

// --- Security ---
app.use(helmet());
app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5000')
      .split(',')
      .map((o) => o.trim()),
    credentials: false,
  })
);

// --- Rate Limiting ---
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX || '200', 10),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please try again later.' },
  })
);

// --- Logging ---
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// --- Body Parsing ---
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

// --- Interactive API docs (no API key required for /docs) ---
mountApiDocs(app);

// --- Routes ---
app.use('/api', routes);

// --- Health Check ---
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'safenet-national-id-service',
    timestamp: new Date().toISOString(),
  });
});

// --- 404 ---
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// --- Error Handler ---
app.use(errorHandler);

// --- Start ---
const PORT = process.env.PORT || 6010;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(
      `National ID Service running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`
    );
    console.log(`Health: http://localhost:${PORT}/health`);
    console.log(`Swagger UI: http://localhost:${PORT}/docs`);
    console.log(`ReDoc: http://localhost:${PORT}/redoc`);
  });
});

module.exports = app;
