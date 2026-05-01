/**
 * Multi-Station Seed Script
 * Creates users for each role at each station with assigned cases
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Station, Case, CriminalRecord, Evidence, Alert, PatrolLog, Person, Report, AuditLog, Hotspot } = require('../models');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/safenet';
const SALT_ROUNDS = 12;

// Station data
const STATIONS = [
  {
    stationCode: 'ADM-01',
    name: 'Adama Central Police Station',
    district: 'Central',
    coordinates: { type: 'Point', coordinates: [39.2680, 8.5440] },
    contactPhone: '+251 222 111 001',
  },
  {
    stationCode: 'ADM-02',
    name: 'Adama East Police Station',
    district: 'East',
    coordinates: { type: 'Point', coordinates: [39.2850, 8.5500] },
    contactPhone: '+251 222 111 002',
  },
  {
    stationCode: 'ADM-03',
    name: 'Adama West Police Station',
    district: 'West',
    coordinates: { type: 'Point', coordinates: [39.2500, 8.5380] },
    contactPhone: '+251 222 111 003',
  },
];

// Crime types for variety (must match Case model enum)
const CRIME_TYPES = [
  'assault', 'burglary', 'theft', 'robbery', 'vehicle_theft',
  'drug_related', 'weapons', 'cybercrime', 'fraud', 'homicide',
  'domestic_violence', 'vandalism', 'other'
];

const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['pending', 'registered', 'assigned', 'investigating', 'under_review', 'pending_closure', 'closed'];

async function clearDatabase() {
  console.log('🗑️  Clearing existing data...');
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
    // Skip AuditLog - it's immutable and protected from deletion
    Hotspot.deleteMany({}),
  ]);
  console.log('✅ Database cleared (audit logs preserved)');
}

async function seedStations() {
  console.log('🏢 Seeding stations...');
  const stations = await Station.insertMany(STATIONS);
  console.log(`✅ Created ${stations.length} stations`);
  return stations;
}

async function seedUsers(stations) {
  console.log('👥 Seeding users for each station...');
  const users = [];

  // Hash password helper
  const hashPassword = async (password) => {
    return await bcrypt.hash(password, SALT_ROUNDS);
  };

  // City-wide Admin (not station-specific in practice, but assigned to Central)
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

  // Create users for each station
  stations.forEach((station, stationIndex) => {
    const stationNum = stationIndex + 1;
    const prefix = station.stationCode.split('-')[1]; // 01, 02, 03

    // Commander (1 per station)
    users.push({
      badgeNumber: `CMD-${prefix}`,
      fullName: `Commander ${['Ibrahim', 'Fatima', 'Yohannes'][stationIndex]} ${['Ali', 'Mohammed', 'Tesfaye'][stationIndex]}`,
      email: `commander.${prefix}@safenet.gov.et`,
      passwordHash: 'Commander@2026', // Will be hashed below
      role: 'commander',
      stationId: station._id,
      rank: 'Commander',
      phone: `+251 911 00${stationNum} 001`,
      status: 'active',
    });

    // CSO (2 per station)
    for (let i = 1; i <= 2; i++) {
      users.push({
        badgeNumber: `CSO-${prefix}-${i.toString().padStart(2, '0')}`,
        fullName: `CSO ${['Aisha', 'Meron', 'Sara', 'Hanna', 'Tigist', 'Rahel'][stationIndex * 2 + i - 1]} ${['Abdi', 'Bekele', 'Tadesse', 'Girma', 'Kebede', 'Alemu'][stationIndex * 2 + i - 1]}`,
        email: `cso.${prefix}.${i}@safenet.gov.et`,
        passwordHash: 'CSO@2026', // Will be hashed below
        role: 'cso',
        stationId: station._id,
        rank: 'Customer Service Officer',
        phone: `+251 911 00${stationNum} 0${i + 1}0`,
        status: 'active',
      });
    }

    // Investigators (3 per station)
    for (let i = 1; i <= 3; i++) {
      users.push({
        badgeNumber: `INV-${prefix}-${i.toString().padStart(2, '0')}`,
        fullName: `Investigator ${['Dawit', 'Selam', 'Binyam', 'Hiwot', 'Mulugeta', 'Almaz', 'Tesfaye', 'Bethlehem', 'Girma'][stationIndex * 3 + i - 1]} ${['Haile', 'Desta', 'Wolde', 'Gebre', 'Mengistu', 'Assefa', 'Tadesse', 'Kebede', 'Alemu'][stationIndex * 3 + i - 1]}`,
        email: `inv.${prefix}.${i}@safenet.gov.et`,
        passwordHash: 'Investigator@2026', // Will be hashed below
        role: 'investigator',
        stationId: station._id,
        rank: ['Detective', 'Senior Detective', 'Lead Investigator'][i - 1],
        phone: `+251 911 00${stationNum} 1${i}0`,
        status: 'active',
      });
    }

    // Officers (5 per station)
    for (let i = 1; i <= 5; i++) {
      users.push({
        badgeNumber: `OFF-${prefix}-${i.toString().padStart(2, '0')}`,
        fullName: `Officer ${['Abebe', 'Tigist', 'Kebede', 'Marta', 'Yonas', 'Selamawit', 'Tadesse', 'Hanna', 'Girma', 'Bethlehem', 'Mulugeta', 'Almaz', 'Tesfaye', 'Rahel', 'Binyam'][stationIndex * 5 + i - 1]} ${['Bekele', 'Tadesse', 'Alemu', 'Girma', 'Haile', 'Desta', 'Wolde', 'Gebre', 'Mengistu', 'Assefa', 'Kebede', 'Tesfaye', 'Abdi', 'Mohammed', 'Ali'][stationIndex * 5 + i - 1]}`,
        email: `off.${prefix}.${i}@safenet.gov.et`,
        passwordHash: 'Officer@2026', // Will be hashed below
        role: 'officer',
        stationId: station._id,
        rank: ['Constable', 'Corporal', 'Sergeant', 'Sergeant', 'Corporal'][i - 1],
        phone: `+251 911 00${stationNum} 2${i}0`,
        status: 'active',
      });
    }
  });

  // Hash all passwords before inserting
  console.log('🔐 Hashing passwords...');
  for (const user of users) {
    if (user.passwordHash && !user.passwordHash.startsWith('$2')) {
      user.passwordHash = await hashPassword(user.passwordHash);
    }
  }

  const createdUsers = await User.insertMany(users);
  console.log(`✅ Created ${createdUsers.length} users across ${stations.length} stations`);
  
  // Log credentials for each role
  console.log('\n📋 Test Credentials:');
  console.log('━'.repeat(60));
  stations.forEach((station, idx) => {
    const prefix = station.stationCode.split('-')[1];
    console.log(`\n${station.name}:`);
    console.log(`  Commander: CMD-${prefix} / Commander@2026`);
    console.log(`  CSO:       CSO-${prefix}-01 / CSO@2026`);
    console.log(`  Investigator: INV-${prefix}-01 / Investigator@2026`);
    console.log(`  Officer:   OFF-${prefix}-01 / Officer@2026`);
  });
  console.log(`\nCity-wide Admin: ADM-001 / Admin@2026`);
  console.log('━'.repeat(60));
  
  return createdUsers;
}

async function seedCases(stations, users) {
  console.log('📁 Seeding cases for each station...');
  const cases = [];
  let caseCounter = 1;

  for (const station of stations) {
    const stationUsers = users.filter(u => u.stationId.toString() === station._id.toString());
    const investigators = stationUsers.filter(u => u.role === 'investigator');
    const officers = stationUsers.filter(u => u.role === 'officer');
    const csos = stationUsers.filter(u => u.role === 'cso');

    // Create 15-20 cases per station with various statuses
    const numCases = 15 + Math.floor(Math.random() * 6);

    for (let i = 0; i < numCases; i++) {
      const crimeType = CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)];
      const priority = PRIORITIES[Math.floor(Math.random() * PRIORITIES.length)];
      const status = STATUSES[Math.floor(Math.random() * STATUSES.length)];
      
      // Random location near station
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
            createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Random date within last 30 days
          },
        ],
      };

      // Assign officers for non-pending cases
      if (status !== 'pending' && status !== 'rejected') {
        const numOfficers = 1 + Math.floor(Math.random() * 2); // 1-2 officers
        caseData.assignedOfficerIds = [];
        
        // Add investigator
        if (investigators.length > 0) {
          caseData.assignedOfficerIds.push(investigators[Math.floor(Math.random() * investigators.length)]._id);
        }
        
        // Add officer(s)
        for (let j = 0; j < numOfficers && officers.length > 0; j++) {
          const officer = officers[Math.floor(Math.random() * officers.length)];
          if (!caseData.assignedOfficerIds.includes(officer._id)) {
            caseData.assignedOfficerIds.push(officer._id);
          }
        }
      }

      cases.push(caseData);
      caseCounter++;
    }
  }

  const createdCases = await Case.insertMany(cases);
  console.log(`✅ Created ${createdCases.length} cases across ${stations.length} stations`);
  
  // Log case distribution
  console.log('\n📊 Case Distribution:');
  for (const station of stations) {
    const stationCases = createdCases.filter(c => c.stationId.toString() === station._id.toString());
    const byStatus = {};
    stationCases.forEach(c => {
      byStatus[c.status] = (byStatus[c.status] || 0) + 1;
    });
    console.log(`  ${station.name}: ${stationCases.length} cases`);
    console.log(`    Status breakdown:`, byStatus);
  }
  
  return createdCases;
}

async function seedCriminalRecords(cases) {
  console.log('🔍 Seeding criminal records...');
  const records = [];

  // Create 10 criminal records
  for (let i = 1; i <= 10; i++) {
    records.push({
      nationalId: `ET-${(1000000 + i).toString()}`,
      fullName: `Suspect ${['Abebe', 'Kebede', 'Tadesse', 'Girma', 'Tesfaye', 'Mulugeta', 'Binyam', 'Dawit', 'Yonas', 'Haile'][i - 1]} ${['Bekele', 'Alemu', 'Haile', 'Desta', 'Wolde', 'Gebre', 'Mengistu', 'Assefa', 'Kebede', 'Tadesse'][i - 1]}`,
      dateOfBirth: new Date(1980 + Math.floor(Math.random() * 30), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
      gender: i % 2 === 0 ? 'male' : 'female',
      address: `Adama, ${['Central', 'East', 'West'][Math.floor(Math.random() * 3)]} District`,
      wantedStatus: ['clear', 'wanted', 'missing'][Math.floor(Math.random() * 3)],
      criminalHistory: [
        {
          crimeType: CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)],
          date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
          disposition: ['convicted', 'acquitted', 'pending'][Math.floor(Math.random() * 3)],
        },
      ],
    });
  }

  const createdRecords = await CriminalRecord.insertMany(records);
  console.log(`✅ Created ${createdRecords.length} criminal records`);
  return createdRecords;
}

async function main() {
  try {
    console.log('🚀 Starting multi-station seed process...\n');
    
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    await clearDatabase();
    const stations = await seedStations();
    const users = await seedUsers(stations);
    const cases = await seedCases(stations, users);
    const criminalRecords = await seedCriminalRecords(cases);

    console.log('\n✅ Seed completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`  Stations: ${stations.length}`);
    console.log(`  Users: ${users.length}`);
    console.log(`  Cases: ${cases.length}`);
    console.log(`  Criminal Records: ${criminalRecords.length}`);
    
    console.log('\n🔐 Quick Test Logins:');
    console.log('  Admin:        ADM-001 / Admin@2026');
    console.log('  Commander:    CMD-01 / Commander@2026');
    console.log('  CSO:          CSO-01-01 / CSO@2026');
    console.log('  Investigator: INV-01-01 / Investigator@2026');
    console.log('  Officer:      OFF-01-01 / Officer@2026');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

main();
