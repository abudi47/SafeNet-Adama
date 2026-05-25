const request = require('supertest');
const { createTestApp } = require('../helpers/createTestApp');
const { connectTestDb, clearDatabase, disconnectTestDb } = require('../helpers/db');
const { seedOfficerWithStation } = require('../helpers/factories');

describe('Alerts authorization integration', () => {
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

  async function loginAs(badgeNumber, password = 'Officer@2026') {
    const res = await request(app).post('/api/auth/login').send({ badgeNumber, password });
    return res.body.data.token;
  }

  it('officer cannot create broadcast alerts (403)', async () => {
    const { officer, station } = await seedOfficerWithStation();
    const token = await loginAs(officer.badgeNumber);

    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'crime',
        priority: 'high',
        title: 'Active robbery',
        message: 'Location: Bole Road\n\nSuspect fled on foot.',
        recipientIds: [`station:${station._id}`],
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('cso can create crime alert (201)', async () => {
    const { cso, station } = await seedOfficerWithStation();
    const token = await loginAs(cso.badgeNumber);

    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'crime',
        priority: 'high',
        title: 'Station broadcast',
        message: 'Location: Test area\n\nAll units respond.',
        recipientIds: [`station:${station._id}`],
        locationAddress: 'Bole, Addis Ababa',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Station broadcast');
    expect(res.body.data.acknowledgedBy).toEqual([]);
  });

  it('rejects alert creation with invalid type (400)', async () => {
    const { cso, station } = await seedOfficerWithStation();
    const token = await loginAs(cso.badgeNumber);

    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'invalid_type',
        priority: 'high',
        title: 'Bad type',
        message: 'Test',
        recipientIds: [`station:${station._id}`],
      });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual(expect.any(Array));
  });
});
