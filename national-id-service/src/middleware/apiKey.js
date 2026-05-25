/**
 * Service-to-service API key authentication.
 *
 * Every request to the National ID Service must include the header:
 *   X-API-Key: <API_KEY from .env>
 *
 * In production, rotate this key regularly and store it in a secrets manager.
 * For stronger security, consider short-lived JWTs signed by a shared secret instead.
 */
const validateApiKey = (req, res, next) => {
  if (!process.env.API_KEY) {
    console.error('CRITICAL: API_KEY env variable is not set. Refusing all requests.');
    return res.status(503).json({
      success: false,
      message: 'Service is not properly configured. Contact the administrator.',
    });
  }

  const providedKey = req.headers['x-api-key'];

  if (!providedKey) {
    return res.status(401).json({
      success: false,
      message: 'Missing X-API-Key header.',
    });
  }

  // Constant-time comparison to prevent timing attacks
  const expected = Buffer.from(process.env.API_KEY);
  const provided = Buffer.from(providedKey);

  if (expected.length !== provided.length) {
    return res.status(401).json({ success: false, message: 'Invalid API key.' });
  }

  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected[i] ^ provided[i];
  }

  if (diff !== 0) {
    return res.status(401).json({ success: false, message: 'Invalid API key.' });
  }

  next();
};

module.exports = { validateApiKey };
