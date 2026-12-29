/**
 * Multi-Station Seed Script
 * 3 stations (ADM-01 Central, ADM-02 East, ADM-03 West) with users and cases.
 *
 * Usage: npm run seed:multi
 */

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
require('./assertDemoSeedAllowed')();
const {
  clearDatabase,
  seedStations,
  seedUsers,
  seedCases,
  seedCriminalRecords,
  logQuickCredentials,
} = require('./multiStationSeed.lib');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/safenet_upiis';

async function main() {
  try {
    console.log('🚀 Starting multi-station seed process...\n');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    await clearDatabase();
    const stations = await seedStations();
    console.log(`✅ Created ${stations.length} stations`);
    const users = await seedUsers(stations);
    console.log(`✅ Created ${users.length} users`);
    const cases = await seedCases(stations, users);
    console.log(`✅ Created ${cases.length} cases`);
    const criminalRecords = await seedCriminalRecords();
    console.log(`✅ Created ${criminalRecords.length} criminal records`);

    logQuickCredentials(stations);

    console.log('\n✅ Seed completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`  Stations: ${stations.length}`);
    console.log(`  Users: ${users.length}`);
    console.log(`  Cases: ${cases.length}`);
    console.log(`  Criminal Records: ${criminalRecords.length}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

main();
