const request = require('supertest');
const { createTestApp } = require('../helpers/createTestApp');
const { connectTestDb, clearDatabase, disconnectTestDb } = require('../helpers/db');
const { createCitizen } = require('../helpers/factories');

const API_KEY = process.env.API_KEY || 'test-national-id-api-key';

describe('POST /api/verify', () => {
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

  it('returns 401 without API key', async () => {
    const res = await request(app).post('/api/verify').send({ faydaId: 'FYD-T001-A001' });
    expect(res.status).toBe(401);
  });

  it('returns 400 when neither faydaId nor fnNumber provided', async () => {
    const res = await request(app)
      .post('/api/verify')
      .set('X-API-Key', API_KEY)
      .send({ fullName: 'Someone' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/faydaId|fnNumber/i);
  });

  it('returns 400 for invalid faydaId format', async () => {
    const res = await request(app)
      .post('/api/verify')
      .set('X-API-Key', API_KEY)
      .send({ faydaId: 'INVALID-ID' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual(expect.any(Array));
  });

  it('returns verified:false for unknown faydaId', async () => {
    const res = await request(app)
      .post('/api/verify')
      .set('X-API-Key', API_KEY)
      .send({ faydaId: 'FYD-Z999-Z999' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.verified).toBe(false);
    expect(res.body.data.idStatus).toBe('not_found');
  });

  it('returns verified citizen when faydaId exists', async () => {
    const citizen = await createCitizen({
      faydaId: 'FYD-T010-A010',
      fnNumber: 'FN-TST0000010',
      fullName: 'Almaz Desta',
    });

    const res = await request(app)
      .post('/api/verify')
      .set('X-API-Key', API_KEY)
      .send({ faydaId: citizen.faydaId });

    expect(res.status).toBe(200);
    expect(res.body.data.verified).toBe(true);
    expect(res.body.data.citizen.fullName).toBe('Almaz Desta');
  });

  it('verifies by fnNumber', async () => {
    const citizen = await createCitizen({
      faydaId: 'FYD-T011-A011',
      fnNumber: 'FN-TST0000011',
    });

    const res = await request(app)
      .post('/api/verify')
      .set('X-API-Key', API_KEY)
      .send({ fnNumber: citizen.fnNumber });

    expect(res.status).toBe(200);
    expect(res.body.data.verified).toBe(true);
    expect(res.body.data.citizen.faydaId).toBe(citizen.faydaId);
  });
});
