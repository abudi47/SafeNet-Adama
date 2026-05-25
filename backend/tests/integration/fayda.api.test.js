jest.mock('../../src/services/fayda.service', () => ({
  verifyNationalId: jest.fn(),
  searchCitizens: jest.fn(),
}));

const request = require('supertest');
const { verifyNationalId, searchCitizens } = require('../../src/services/fayda.service');
const { createTestApp } = require('../helpers/createTestApp');
const { connectTestDb, clearDatabase, disconnectTestDb } = require('../helpers/db');
const { seedOfficerWithStation, loginToken, createCriminalRecord } = require('../helpers/factories');

describe('Fayda API integration', () => {
  const app = createTestApp();

  beforeAll(async () => connectTestDb());
  beforeEach(async () => {
    await clearDatabase();
    jest.clearAllMocks();
  });
  afterAll(async () => disconnectTestDb());

  it('GET /api/fayda/verify/:id returns Fayda + criminal record cross-check', async () => {
    const { officer } = await seedOfficerWithStation();
    const token = await loginToken(app, officer.badgeNumber);

    await createCriminalRecord({
      nationalId: 'FYD-TST-FAYDA01',
      fullName: 'Wanted Suspect',
      wantedStatus: 'wanted',
    });

    verifyNationalId.mockResolvedValue({
      verified: true,
      idStatus: 'active',
      citizen: { fullName: 'Wanted Suspect', faydaId: 'FYD-TST-FAYDA01' },
      message: 'Identity verified',
    });

    const res = await request(app)
      .get('/api/fayda/verify/FYD-TST-FAYDA01')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.fayda.verified).toBe(true);
    expect(res.body.data.criminalRecord.found).toBe(true);
    expect(res.body.data.criminalRecord.wantedStatus).toBe('wanted');
    expect(verifyNationalId).toHaveBeenCalledWith('FYD-TST-FAYDA01');
  });

  it('GET /api/fayda/verify requires authentication', async () => {
    const res = await request(app).get('/api/fayda/verify/FYD-TST-FAYDA01');
    expect(res.status).toBe(401);
  });

  it('GET /api/fayda/search returns 400 for short query', async () => {
    const { officer } = await seedOfficerWithStation();
    const token = await loginToken(app, officer.badgeNumber);

    const res = await request(app)
      .get('/api/fayda/search?q=a')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(searchCitizens).not.toHaveBeenCalled();
  });

  it('GET /api/fayda/search delegates to Fayda service', async () => {
    const { officer } = await seedOfficerWithStation();
    const token = await loginToken(app, officer.badgeNumber);

    searchCitizens.mockResolvedValue([
      { faydaId: 'FYD-T001-A001', fullName: 'Test Citizen' },
    ]);

    const res = await request(app)
      .get('/api/fayda/search?q=abebe')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(searchCitizens).toHaveBeenCalledWith('abebe');
  });
});
