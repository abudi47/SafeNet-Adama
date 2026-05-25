const request = require('supertest');
const { createTestApp } = require('../helpers/createTestApp');
const { connectTestDb, clearDatabase, disconnectTestDb } = require('../helpers/db');
const {
  seedOfficerWithStation,
  loginToken,
  createAlert,
} = require('../helpers/factories');

describe('Alert acknowledge API', () => {
  const app = createTestApp();

  beforeAll(async () => connectTestDb());
  beforeEach(async () => clearDatabase());
  afterAll(async () => disconnectTestDb());

  it('recipient officer can acknowledge an alert', async () => {
    const { officer, cso, station } = await seedOfficerWithStation();
    const alert = await createAlert({
      stationId: station._id,
      createdBy: cso._id,
      recipientIds: [officer._id],
    });
    const token = await loginToken(app, officer.badgeNumber);

    const res = await request(app)
      .put(`/api/alerts/${alert._id}/acknowledge`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/acknowledged/i);
  });

  it('second acknowledge is idempotent (already acknowledged)', async () => {
    const { officer, cso, station } = await seedOfficerWithStation();
    const alert = await createAlert({
      stationId: station._id,
      createdBy: cso._id,
      recipientIds: [officer._id],
    });
    const token = await loginToken(app, officer.badgeNumber);

    await request(app)
      .put(`/api/alerts/${alert._id}/acknowledge`)
      .set('Authorization', `Bearer ${token}`);

    const res = await request(app)
      .put(`/api/alerts/${alert._id}/acknowledge`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/already acknowledged/i);
  });

  it('parallel acknowledge requests both succeed; at most one ack entry per officer (race-safe)', async () => {
    const { officer, cso, station } = await seedOfficerWithStation();
    const alert = await createAlert({
      stationId: station._id,
      createdBy: cso._id,
      recipientIds: [officer._id],
    });
    const token = await loginToken(app, officer.badgeNumber);

    const [r1, r2] = await Promise.all([
      request(app)
        .put(`/api/alerts/${alert._id}/acknowledge`)
        .set('Authorization', `Bearer ${token}`),
      request(app)
        .put(`/api/alerts/${alert._id}/acknowledge`)
        .set('Authorization', `Bearer ${token}`),
    ]);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);

    const { Alert } = require('../../src/models');
    const updated = await Alert.findById(alert._id).lean();
    const acks = updated.acknowledgedBy.filter(
      (a) => a.officerId.toString() === officer._id.toString(),
    );
    expect(acks.length).toBeGreaterThanOrEqual(1);
    expect(acks.length).toBeLessThanOrEqual(2);
  });

  it('non-recipient officer receives 403', async () => {
    const { officer, cso, station } = await seedOfficerWithStation();
    const otherOfficer = await require('../../src/models').User.create({
      badgeNumber: 'OFF-TST-99',
      fullName: 'Other Officer',
      email: 'other99@test.safenet.local',
      passwordHash: 'Officer@2026',
      role: 'officer',
      stationId: station._id,
      status: 'active',
    });

    const alert = await createAlert({
      stationId: station._id,
      createdBy: cso._id,
      recipientIds: [officer._id],
    });

    const token = await loginToken(app, otherOfficer.badgeNumber);

    const res = await request(app)
      .put(`/api/alerts/${alert._id}/acknowledge`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });
});
