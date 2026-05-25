const request = require('supertest');
const { createTestApp } = require('../helpers/createTestApp');
const { connectTestDb, clearDatabase, disconnectTestDb } = require('../helpers/db');
const { seedOfficerWithStation } = require('../helpers/factories');

describe('Auth API integration', () => {
  const app = createTestApp();

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  describe('POST /api/auth/login', () => {
    it('returns 401 for invalid credentials', async () => {
      const { officer } = await seedOfficerWithStation();

      const res = await request(app)
        .post('/api/auth/login')
        .send({ badgeNumber: officer.badgeNumber, password: 'WrongPassword1!' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/invalid/i);
    });

    it('returns token and user profile on valid login', async () => {
      const { officer } = await seedOfficerWithStation();

      const res = await request(app)
        .post('/api/auth/login')
        .send({ badgeNumber: officer.badgeNumber, password: 'Officer@2026' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toEqual(expect.any(String));
      expect(res.body.data.refreshToken).toEqual(expect.any(String));
      expect(res.body.data.user).toMatchObject({
        badgeNumber: officer.badgeNumber,
        role: 'officer',
      });
    });

    it('returns 400 when badge number is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ password: 'Officer@2026' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toEqual(expect.any(Array));
    });
  });

  describe('protected routes', () => {
    it('GET /api/alerts returns 401 without token', async () => {
      const res = await request(app).get('/api/alerts');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/alerts returns 200 with valid officer token', async () => {
      const { officer } = await seedOfficerWithStation();

      const login = await request(app)
        .post('/api/auth/login')
        .send({ badgeNumber: officer.badgeNumber, password: 'Officer@2026' });

      const res = await request(app)
        .get('/api/alerts')
        .set('Authorization', `Bearer ${login.body.data.token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
