const { Station, User, CriminalRecord, Case, Alert } = require('../../src/models');

async function createStation(overrides = {}) {
  return Station.create({
    stationCode: 'TST-01',
    name: 'Test Station',
    district: 'Test District',
    coordinates: {
      type: 'Point',
      coordinates: [39.269, 8.548],
    },
    contactPhone: '+251911000000',
    isActive: true,
    ...overrides,
  });
}

async function createUser({ stationId, role = 'officer', badgeNumber = 'OFF-TST-01', password = 'Officer@2026', ...rest } = {}) {
  if (!stationId) throw new Error('createUser requires stationId');
  return User.create({
    badgeNumber,
    fullName: 'Test Officer',
    email: `${badgeNumber.toLowerCase().replace(/[^a-z0-9]/g, '')}@test.safenet.local`,
    passwordHash: password,
    role,
    stationId,
    phone: '+251911000001',
    rank: 'Constable',
    status: 'active',
    ...rest,
  });
}

async function createCase({ stationId, ...rest } = {}) {
  if (!stationId) throw new Error('createCase requires stationId');
  return Case.create({
    caseNumber: `CASE-${Date.now()}`,
    crimeType: 'theft',
    description: 'Test case description for integration tests.',
    status: 'investigating',
    priority: 'medium',
    stationId,
    location: {
      type: 'Point',
      coordinates: [39.269, 8.548],
      address: 'Test location, Addis Ababa',
    },
    ...rest,
  });
}

async function createCriminalRecord(overrides = {}) {
  const nationalId = overrides.nationalId || `FYD-TEST-${Date.now().toString(36).toUpperCase()}`;
  return CriminalRecord.create({
    nationalId,
    fullName: 'Test Person',
    wantedStatus: 'clear',
    gender: 'male',
    address: 'Bole, Addis Ababa',
    charges: [],
    criminalHistory: [],
    ...overrides,
  });
}

async function loginToken(app, badgeNumber, password = 'Officer@2026') {
  const request = require('supertest');
  const res = await request(app).post('/api/auth/login').send({ badgeNumber, password });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${badgeNumber}: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data.token;
}

async function createAlert({ stationId, createdBy, recipientIds, ...rest } = {}) {
  return Alert.create({
    type: 'crime',
    priority: 'high',
    title: 'Test alert',
    message: 'Location: Test area\n\nRespond.',
    recipientIds: recipientIds || [],
    stationId,
    createdBy,
    status: 'active',
    acknowledgedBy: [],
    requiresAcknowledgment: true,
    ...rest,
  });
}

async function seedOfficerWithStation() {
  const station = await createStation();
  const officer = await createUser({ stationId: station._id, role: 'officer' });
  const cso = await createUser({
    stationId: station._id,
    role: 'cso',
    badgeNumber: 'CSO-TST-01',
    email: 'cso@test.safenet.local',
  });
  return { station, officer, cso };
}

module.exports = {
  createStation,
  createUser,
  createCase,
  createCriminalRecord,
  createAlert,
  loginToken,
  seedOfficerWithStation,
};
