const request = require('supertest');
const { createTestApp } = require('../helpers/createTestApp');
const { connectTestDb, clearDatabase, disconnectTestDb } = require('../helpers/db');
const { createStation } = require('../helpers/factories');
const { Case } = require('../../src/models');

describe('Public crime report API', () => {
  const app = createTestApp();

  beforeAll(async () => connectTestDb());
  beforeEach(async () => clearDatabase());
  afterAll(async () => disconnectTestDb());

  it('returns 400 when description is too short', async () => {
    const station = await createStation();

    const res = await request(app)
      .post('/api/public/report')
      .send({
        crimeType: 'theft',
        description: 'Too short',
        stationId: station._id.toString(),
        reporterInfo: { name: 'Citizen', phone: '+251911000000' },
      });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual(expect.any(Array));
  });

  it('returns 400 when station is missing', async () => {
    const res = await request(app)
      .post('/api/public/report')
      .send({
        crimeType: 'theft',
        description: 'A detailed description of the incident that occurred yesterday evening.',
        reporterInfo: { name: 'Citizen', phone: '+251911000000' },
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/station/i);
  });

  it('creates pending case when stationId is provided', async () => {
    const station = await createStation({ stationCode: 'PUB-01' });

    const res = await request(app)
      .post('/api/public/report')
      .send({
        crimeType: 'theft',
        description: 'Victim reported theft of a motorcycle from a parking area near Merkato.',
        stationId: station._id.toString(),
        reporterInfo: {
          name: 'Abebe Tesfaye',
          phone: '+251911000001',
          nationalId: 'FYD-CITIZEN-001',
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.caseNumber).toBeTruthy();

    const saved = await Case.findOne({ caseNumber: res.body.data.caseNumber }).lean();
    expect(saved.status).toBe('pending');
    expect(saved.reporterInfo.name).toBe('Abebe Tesfaye');
  });
});
