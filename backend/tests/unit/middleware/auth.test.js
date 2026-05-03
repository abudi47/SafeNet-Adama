const jwt = require('jsonwebtoken');
const {
  authenticate,
  authorize,
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
  blacklistToken,
} = require('../../../src/middleware/auth');

describe('auth middleware', () => {
  const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  };

  describe('authorize', () => {
    it('returns 401 when req.user is missing', () => {
      const req = {};
      const res = mockRes();
      const next = jest.fn();

      authorize('officer')(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 403 when role is not allowed', () => {
      const req = { user: { role: 'officer' } };
      const res = mockRes();
      const next = jest.fn();

      authorize('admin', 'commander')(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('calls next when role matches', () => {
      const req = { user: { role: 'cso' } };
      const res = mockRes();
      const next = jest.fn();

      authorize('admin', 'cso')(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });
  });

  describe('authenticate', () => {
    it('returns 401 when Authorization header is missing', async () => {
      const req = { headers: {} };
      const res = mockRes();
      const next = jest.fn();

      await authenticate(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, message: 'Authentication required' }),
      );
    });

    it('returns 401 for malformed Bearer token', async () => {
      const req = { headers: { authorization: 'Bearer not-a-valid-jwt' } };
      const res = mockRes();
      const next = jest.fn();

      await authenticate(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
    });
  });

  describe('token helpers', () => {
    const user = { _id: '507f1f77bcf86cd799439011', role: 'officer', badgeNumber: 'OFF-01' };

    it('generates and verifies access token', () => {
      const token = generateToken(user);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      expect(decoded.id).toBe(user._id);
      expect(decoded.role).toBe('officer');
    });

    it('generates and verifies refresh token', () => {
      const token = generateRefreshToken(user);
      const decoded = verifyRefreshToken(token);
      expect(decoded.id).toBe(user._id);
      expect(decoded.type).toBe('refresh');
    });

    it('rejects blacklisted access token', async () => {
      jest.useFakeTimers();
      try {
        const token = generateToken(user);
        blacklistToken(token);

        const req = { headers: { authorization: `Bearer ${token}` } };
        const res = mockRes();
        const next = jest.fn();

        await authenticate(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith(
          expect.objectContaining({ message: 'Token has been revoked' }),
        );
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
