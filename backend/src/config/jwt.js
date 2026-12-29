const DEV_JWT_SECRET = 'safenet-dev-secret';

/** The fallback secret is public, so production must provide its own. */
function getJwtSecret(env = process.env) {
  if (env.JWT_SECRET) return env.JWT_SECRET;
  if (env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production.');
  }
  console.warn('WARNING: Using the default JWT_SECRET. Set JWT_SECRET before deploying.');
  return DEV_JWT_SECRET;
}

module.exports = { getJwtSecret };
