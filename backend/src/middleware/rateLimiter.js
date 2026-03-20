const rateLimit = require('express-rate-limit');

const isDev = process.env.NODE_ENV !== 'production';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 1000 : 100,
  message: { success: false, message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 100 : 10,
  message: { success: false, message: 'Too many login attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const publicReportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 50 : 5,
  message: { success: false, message: 'Report limit reached. Try again in an hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const publicTrackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 100 : 15,
  message: { success: false, message: 'Too many tracking requests. Try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { apiLimiter, authLimiter, publicReportLimiter, publicTrackLimiter };
