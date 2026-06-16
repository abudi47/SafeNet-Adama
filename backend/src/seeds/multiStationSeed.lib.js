/**
 * Shared multi-station seed helpers (3 stations: ADM-01 Central, ADM-02 East, ADM-03 West).
 */

const bcrypt = require('bcryptjs');
const {
  User,
  Station,
  Case,
  CriminalRecord,
  Evidence,
  Alert,
  PatrolLog,
  Person,
  Report,
  Hotspot,
} = require('../models');
const { STATIONS } = require('./stations.config');

const SALT_ROUNDS = 12;

const CRIME_TYPES = [
  'assault', 'burglary', 'theft', 'robbery', 'vehicle_theft',
  'drug_related', 'weapons', 'cybercrime', 'fraud', 'homicide',
  'domestic_violence', 'vandalism', 'other',
];

const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['pending', 'registered', 'assigned', 'investigating', 'under_review', 'pending_closure', 'closed'];

async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function clearDatabase({ dropAuditLogs = false } = {}) {
  await Promise.all([
    User.deleteMany({}),
    Station.deleteMany({}),
    Case.deleteMany({}),
    CriminalRecord.deleteMany({}),
    Evidence.deleteMany({}),
    Alert.deleteMany({}),
    PatrolLog.deleteMany({}),
    Person.deleteMany({}),
    Report.deleteMany({}),
    Hotspot.deleteMany({}),
  ]);
  if (dropAuditLogs) {
    const mongoose = require('mongoose');
    await mongoose.connection.db.collection('audit_logs').drop().catch(() => {});
  }
}

async function seedStations() {
  return Station.insertMany(STATIONS);
}

async function seedUsers(stations) {
  const users = [];

  users.push({
    badgeNumber: 'ADM-001',
    fullName: 'Ahmed Hassan',
    email: 'ahmed.admin@safenet.gov.et',
    passwordHash: await hashPassword('Admin@2026'),
    role: 'admin',
    stationId: stations[0]._id,
    rank: 'Chief Administrator',
    phone: '+251 911 000 001',
    status: 'active',
  });

  stations.forEach((station, stationIndex) => {
    const stationNum = stationIndex + 1;
    const prefix = station.stationCode.split('-')[1];

    users.push({
      badgeNumber: `CMD-${prefix}`,
      fullName: `Commander ${['Ibrahim', 'Fatima', 'Yohannes'][stationIndex]} ${['Ali', 'Mohammed', 'Tesfaye'][stationIndex]}`,
      email: `commander.${prefix}@safenet.gov.et`,
      passwordHash: 'Commander@2026',
      role: 'commander',
      stationId: station._id,
      rank: 'Commander',
      phone: `+251 911 00${stationNum} 001`,
      status: 'active',
    });

    for (let i = 1; i <= 2; i++) {
      users.push({
        badgeNumber: `CSO-${prefix}-${i.toString().padStart(2, '0')}`,
        fullName: `CSO ${['Aisha', 'Meron', 'Sara', 'Hanna', 'Tigist', 'Rahel'][stationIndex * 2 + i - 1]} ${['Abdi', 'Bekele', 'Tadesse', 'Girma', 'Kebede', 'Alemu'][stationIndex * 2 + i - 1]}`,
        email: `cso.${prefix}.${i}@safenet.gov.et`,
        passwordHash: 'CSO@2026',
        role: 'cso',
        stationId: station._id,
        rank: 'Customer Service Officer',
        phone: `+251 911 00${stationNum} 0${i + 1}0`,
        status: 'active',
      });
    }

    for (let i = 1; i <= 3; i++) {
      users.push({
        badgeNumber: `INV-${prefix}-${i.toString().padStart(2, '0')}`,
        fullName: `Investigator ${['Dawit', 'Selam', 'Binyam', 'Hiwot', 'Mulugeta', 'Almaz', 'Tesfaye', 'Bethlehem', 'Girma'][stationIndex * 3 + i - 1]} ${['Haile', 'Desta', 'Wolde', 'Gebre', 'Mengistu', 'Assefa', 'Tadesse', 'Kebede', 'Alemu'][stationIndex * 3 + i - 1]}`,
        email: `inv.${prefix}.${i}@safenet.gov.et`,
        passwordHash: 'Investigator@2026',
        role: 'investigator',
        stationId: station._id,
        rank: ['Detective', 'Senior Detective', 'Lead Investigator'][i - 1],
        phone: `+251 911 00${stationNum} 1${i}0`,
        status: 'active',
      });
    }

    for (let i = 1; i <= 5; i++) {
      users.push({
        badgeNumber: `OFF-${prefix}-${i.toString().padStart(2, '0')}`,
        fullName: `Officer ${['Abebe', 'Tigist', 'Kebede', 'Marta', 'Yonas', 'Selamawit', 'Tadesse', 'Hanna', 'Girma', 'Bethlehem', 'Mulugeta', 'Almaz', 'Tesfaye', 'Rahel', 'Binyam'][stationIndex * 5 + i - 1]} ${['Bekele', 'Tadesse', 'Alemu', 'Girma', 'Haile', 'Desta', 'Wolde', 'Gebre', 'Mengistu', 'Assefa', 'Kebede', 'Tesfaye', 'Abdi', 'Mohammed', 'Ali'][stationIndex * 5 + i - 1]}`,
        email: `off.${prefix}.${i}@safenet.gov.et`,
        passwordHash: 'Officer@2026',
        role: 'officer',
        stationId: station._id,
        rank: ['Constable', 'Corporal', 'Sergeant', 'Sergeant', 'Corporal'][i - 1],
        phone: `+251 911 00${stationNum} 2${i}0`,
        status: 'active',
      });
    }
  });

  for (const user of users) {
    if (user.passwordHash && !user.passwordHash.startsWith('$2')) {
      user.passwordHash = await hashPassword(user.passwordHash);
    }
  }

  return User.insertMany(users);
}

async function seedCases(stations, users) {
  const cases = [];
  let caseCounter = 1;

  for (const station of stations) {
    const stationUsers = users.filter((u) => u.stationId.toString() === station._id.toString());
    const investigators = stationUsers.filter((u) => u.role === 'investigator');
    const officers = stationUsers.filter((u) => u.role === 'officer');
    const csos = stationUsers.filter((u) => u.role === 'cso');
    const numCases = 15 + Math.floor(Math.random() * 6);

    for (let i = 0; i < numCases; i++) {
      const crimeType = CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)];
      const priority = PRIORITIES[Math.floor(Math.random() * PRIORITIES.length)];
      const status = STATUSES[Math.floor(Math.random() * STATUSES.length)];
      const lat = station.coordinates.coordinates[1] + (Math.random() - 0.5) * 0.02;
      const lng = station.coordinates.coordinates[0] + (Math.random() - 0.5) * 0.02;

      const caseData = {
        caseNumber: `FIR-2026-${caseCounter.toString().padStart(4, '0')}`,
        crimeType,
        description: `${crimeType.replace('_', ' ')} incident reported in ${station.district} district. Investigation ongoing.`,
        status,
        priority,
        location: {
          address: `${station.district} District, Adama`,
          coordinates: { type: 'Point', coordinates: [lng, lat] },
        },
        stationId: station._id,
        createdBy: csos[0]?._id,
        notes: [
          {
            text: `Case registered at ${station.name}`,
            addedBy: csos[0]?._id,
            type: 'status_change',
            createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
          },
        ],
      };

      if (status !== 'pending' && status !== 'rejected') {
        caseData.assignedOfficerIds = [];
        if (investigators.length > 0) {
          caseData.assignedOfficerIds.push(investigators[Math.floor(Math.random() * investigators.length)]._id);
        }
        for (let j = 0; j < 1 + Math.floor(Math.random() * 2) && officers.length > 0; j++) {
          const officer = officers[Math.floor(Math.random() * officers.length)];
          if (!caseData.assignedOfficerIds.some((id) => id.equals(officer._id))) {
            caseData.assignedOfficerIds.push(officer._id);
          }
        }
      }

      cases.push(caseData);
      caseCounter++;
    }
  }

  return Case.insertMany(cases);
}

async function seedCriminalRecords() {
  const { photoForWanted, photoForMissing } = require('./personPhotos');
  const firstNames = ['Abebe', 'Kebede', 'Tadesse', 'Girma', 'Tesfaye', 'Mulugeta', 'Binyam', 'Dawit', 'Yonas', 'Haile'];
  const lastNames = ['Bekele', 'Alemu', 'Haile', 'Desta', 'Wolde', 'Gebre', 'Mengistu', 'Assefa', 'Kebede', 'Tadesse'];
  const records = [];
  let wantedIdx = 0;
  let missingIdx = 0;

  for (let i = 1; i <= 10; i++) {
    const wantedStatus = ['clear', 'wanted', 'missing'][Math.floor(Math.random() * 3)];
    const gender = i % 2 === 0 ? 'male' : 'female';
    let photo;
    if (wantedStatus === 'wanted') {
      photo = photoForWanted(wantedIdx++);
    } else if (wantedStatus === 'missing') {
      photo = photoForMissing(missingIdx++);
    }

    records.push({
      nationalId: `ET-${(1000000 + i).toString()}`,
      fullName: `${firstNames[i - 1]} ${lastNames[i - 1]}`,
      dateOfBirth: new Date(1980 + Math.floor(Math.random() * 30), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
      gender,
      address: `Adama, ${['Central', 'East', 'West'][Math.floor(Math.random() * 3)]} District`,
      wantedStatus,
      photo,
      charges:
        wantedStatus === 'wanted'
          ? [CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)]]
          : undefined,
      criminalHistory: [
        {
          crimeType: CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)],
          date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
          disposition: ['convicted', 'acquitted', 'pending'][Math.floor(Math.random() * 3)],
        },
      ],
    });
  }
  return CriminalRecord.insertMany(records);
}

function logQuickCredentials(stations) {
  console.log('\n📋 Test Credentials (login Quick Fill):');
  console.log('━'.repeat(60));
  stations.forEach((station) => {
    const prefix = station.stationCode.split('-')[1];
    console.log(`\n${station.name} (${station.stationCode}):`);
    console.log(`  Commander:    CMD-${prefix} / Commander@2026`);
    console.log(`  CSO:          CSO-${prefix}-01 / CSO@2026`);
    console.log(`  Investigator: INV-${prefix}-01 / Investigator@2026`);
    console.log(`  Officer:      OFF-${prefix}-01 / Officer@2026`);
  });
  console.log('\nCity-wide Admin: ADM-001 / Admin@2026');
  console.log('━'.repeat(60));
}

module.exports = {
  STATIONS,
  clearDatabase,
  seedStations,
  seedUsers,
  seedCases,
  seedCriminalRecords,
  logQuickCredentials,
};
