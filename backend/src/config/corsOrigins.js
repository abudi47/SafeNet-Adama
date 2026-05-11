/**
 * Allowed browser origins for CORS (Express + Socket.IO).
 * - CORS_ORIGIN: comma-separated list, e.g. https://app.vercel.app,http://localhost:3000
 * - Trailing slashes are stripped (browsers never send them on Origin).
 * - Local dev URLs are always merged so a production API can be used from localhost.
 */

const LOCAL_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

function normalizeOrigin(value) {
  return String(value).trim().replace(/\/+$/, '');
}

function getCorsAllowedOrigins() {
  const raw = process.env.CORS_ORIGIN;
  const fromEnv = raw
    ? raw.split(',').map(normalizeOrigin).filter(Boolean)
    : [];
  return Array.from(new Set([...fromEnv, ...LOCAL_DEV_ORIGINS]));
}

/**
 * Express `cors` package: dynamic origin (required when credentials: true).
 */
function corsOriginCallback(origin, callback) {
  if (!origin) {
    return callback(null, true);
  }
  const allowed = getCorsAllowedOrigins();
  if (allowed.includes(origin)) {
    return callback(null, true);
  }
  return callback(null, false);
}

module.exports = {
  getCorsAllowedOrigins,
  corsOriginCallback,
};
