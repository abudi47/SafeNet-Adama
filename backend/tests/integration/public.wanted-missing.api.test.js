const request = require('supertest');
const mongoose = require('mongoose');
const { createTestApp } = require('../helpers/createTestApp');
const { connectTestDb, clearDatabase, disconnectTestDb } = require('../helpers/db');
const { createStation, createCase, createCriminalRecord } = require('../helpers/factories');

describe('Public wanted/missing API integration', () => {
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

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('safenet-backend');
  });

  it('GET /api/public/wanted returns paginated list', async () => {
    await createCriminalRecord({
      nationalId: 'FYD-WANTED-001',
      fullName: 'Wanted Test Person',
      wantedStatus: 'wanted',
      charges: ['armed_robbery'],
    });

    const res = await request(app).get('/api/public/wanted');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].fullName).toBe('Wanted Test Person');
    expect(res.body.pagination.total).toBe(1);
  });

  it('GET /api/public/wanted/:id returns full detail with summary', async () => {
    const station = await createStation();
    const caseDoc = await createCase({
      stationId: station._id,
      description: 'Suspect fled after robbery near market.',
    });
    const record = await createCriminalRecord({
      nationalId: 'FYD-WANTED-DETAIL',
      fullName: 'Detail Wanted Person',
      wantedStatus: 'wanted',
      charges: ['theft'],
      primaryCaseId: caseDoc._id,
      physicalDescription: { height: '175cm', distinguishingMarks: 'Scar on left cheek' },
    });

    const res = await request(app).get(`/api/public/wanted/${record._id}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      _id: record._id.toString(),
      fullName: 'Detail Wanted Person',
      wantedStatus: 'wanted',
    });
    expect(res.body.data.summary).toEqual(expect.stringContaining('wanted'));
    expect(res.body.data.charges).toContain('theft');
    expect(res.body.data.relatedCase).toMatchObject({
      caseNumber: caseDoc.caseNumber,
      description: expect.stringContaining('robbery'),
    });
  });

  it('GET /api/public/wanted/:id returns 404 for missing record', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/public/wanted/${fakeId}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/public/wanted/:id returns 404 when person is missing status not wanted', async () => {
    const record = await createCriminalRecord({
      nationalId: 'FYD-MISSING-NOT-WANTED',
      fullName: 'Missing Only',
      wantedStatus: 'missing',
    });

    const res = await request(app).get(`/api/public/wanted/${record._id}`);
    expect(res.status).toBe(404);
  });

  it('GET /api/public/missing/:id returns detail for missing person', async () => {
    const record = await createCriminalRecord({
      nationalId: 'FYD-MISSING-DETAIL',
      fullName: 'Missing Detail Person',
      wantedStatus: 'missing',
      address: 'Merkato, Addis Ababa',
    });

    const res = await request(app).get(`/api/public/missing/${record._id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.fullName).toBe('Missing Detail Person');
    expect(res.body.data.summary).toEqual(expect.stringContaining('missing'));
    expect(res.body.data.lastSeenLocation).toBe('Merkato, Addis Ababa');
  });

  it('GET /api/public/missing returns 404 for invalid ObjectId shape', async () => {
    const res = await request(app).get('/api/public/missing/not-valid-id');
    expect(res.status).toBe(404);
  });
});
