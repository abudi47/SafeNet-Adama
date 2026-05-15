/**
 * Upsert four district CSO test accounts (one per station ADA-01 … ADA-04).
 * Password for all: DistrictTest@2026
 *
 * Run after stations exist:  node src/seeds/seedDistrictTestUsers.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { User, Station } = require('../models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safenet_upiis';
const PASSWORD = 'DistrictTest@2026';

const ROWS = [
  { badge: 'TST-ADA01', code: 'ADA-01', name: 'Test CSO — Central (ADA-01)', email: 'district.test.ada01@safenet.gov.et', phone: '+251 900 001 001' },
  { badge: 'TST-ADA02', code: 'ADA-02', name: 'Test CSO — East (ADA-02)', email: 'district.test.ada02@safenet.gov.et', phone: '+251 900 002 002' },
  { badge: 'TST-ADA03', code: 'ADA-03', name: 'Test CSO — West (ADA-03)', email: 'district.test.ada03@safenet.gov.et', phone: '+251 900 003 003' },
  { badge: 'TST-ADA04', code: 'ADA-04', name: 'Test CSO — North (ADA-04)', email: 'district.test.ada04@safenet.gov.et', phone: '+251 900 004 004' },
];

async function run() {
  console.log(`[District testers] Connecting to ${MONGODB_URI}`);
  await mongoose.connect(MONGODB_URI);

  const stations = await Station.find({ isActive: true }).select('_id stationCode').lean();
  const byCode = new Map(stations.map((s) => [s.stationCode, s._id]));

  for (const row of ROWS) {
    const stationId = byCode.get(row.code);
    if (!stationId) {
      console.error(`[District testers] Station ${row.code} not found. Skipping ${row.badge}.`);
      continue;
    }

    let user = await User.findOne({ badgeNumber: row.badge });
    if (user) {
      user.fullName = row.name;
      user.email = row.email;
      user.phone = row.phone;
      user.role = 'cso';
      user.stationId = stationId;
      user.status = 'active';
      user.passwordHash = PASSWORD;
      await user.save();
      console.log(`  · Updated ${row.badge} → ${row.code}`);
    } else {
      await User.create({
        badgeNumber: row.badge,
        fullName: row.name,
        email: row.email,
        passwordHash: PASSWORD,
        role: 'cso',
        stationId,
        phone: row.phone,
        rank: 'Sergeant',
        status: 'active',
      });
      console.log(`  · Created ${row.badge} → ${row.code}`);
    }
  }

  console.log(`[District testers] Done. Password for all: ${PASSWORD}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[District testers] Failed:', err);
  process.exit(1);
});
