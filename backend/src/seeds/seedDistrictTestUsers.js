/**
 * Ensures primary CSO test accounts exist for each of the 3 stations (ADM-01 … ADM-03).
 * Badges match login Quick Fill: CSO-01-01, CSO-02-01, CSO-03-01 — password CSO@2026.
 *
 * Run after stations exist: npm run seed:district-testers
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
require('./assertDemoSeedAllowed')();
const mongoose = require('mongoose');
const { User, Station } = require('../models');
const { STATIONS } = require('./stations.config');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safenet_upiis';
const PASSWORD = 'CSO@2026';

const ROWS = STATIONS.map((station, index) => {
  const prefix = station.stationCode.split('-')[1];
  return {
    badge: `CSO-${prefix}-01`,
    code: station.stationCode,
    name: `CSO — ${station.district} (${station.stationCode})`,
    email: `cso.${prefix}.1@safenet.gov.et`,
    phone: `+251 911 00${index + 1} 020`,
  };
});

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
        rank: 'Customer Service Officer',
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
