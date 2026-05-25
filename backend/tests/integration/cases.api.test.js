const request = require('supertest');
const { createTestApp } = require('../helpers/createTestApp');
const { connectTestDb, clearDatabase, disconnectTestDb } = require('../helpers/db');
const { seedOfficerWithStation, loginToken, createCase } = require('../helpers/factories');

describe('Cases API integration', () => {
  const app = createTestApp();

  beforeAll(async () => connectTestDb());
  beforeEach(async () => clearDatabase());
  afterAll(async () => disconnectTestDb());

  it('CSO can create and fetch a case', async () => {
    const { cso, station } = await seedOfficerWithStation();
    const token = await loginToken(app, cso.badgeNumber);

    const createRes = await request(app)
      .post('/api/cases')
      .set('Authorization', `Bearer ${token}`)
      .send({
        crimeType: 'theft',
        description: 'Victim reported theft of property from a residence.',
        priority: 'medium',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.caseNumber).toBeTruthy();
    const stationRef = createRes.body.data.stationId?._id ?? createRes.body.data.stationId;
    expect(String(stationRef)).toBe(station._id.toString());

    const caseId = createRes.body.data._id;
    const getRes = await request(app)
      .get(`/api/cases/${caseId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.data.crimeType).toBe('theft');
  });

  it('officer cannot create cases (403)', async () => {
    const { officer } = await seedOfficerWithStation();
    const token = await loginToken(app, officer.badgeNumber);

    const res = await request(app)
      .post('/api/cases')
      .set('Authorization', `Bearer ${token}`)
      .send({
        crimeType: 'assault',
        description: 'Attempted unauthorized case creation by officer.',
      });

    expect(res.status).toBe(403);
  });

  it('CSO can update case priority', async () => {
    const { cso, station } = await seedOfficerWithStation();
    const token = await loginToken(app, cso.badgeNumber);
    const caseDoc = await createCase({ stationId: station._id, createdBy: cso._id });

    const res = await request(app)
      .put(`/api/cases/${caseDoc._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ priority: 'high' });

    expect(res.status).toBe(200);
    expect(res.body.data.priority).toBe('high');
  });

  it('lists cases scoped to user station', async () => {
    const { cso } = await seedOfficerWithStation();
    const token = await loginToken(app, cso.badgeNumber);

    await request(app)
      .post('/api/cases')
      .set('Authorization', `Bearer ${token}`)
      .send({
        crimeType: 'fraud',
        description: 'Financial fraud report filed at the station desk.',
      });

    const listRes = await request(app)
      .get('/api/cases')
      .set('Authorization', `Bearer ${token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);
  });
});
