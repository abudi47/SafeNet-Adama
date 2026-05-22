/**
 * SafeNet UPIIS — Case Station Backfill
 *
 * Assigns a `stationId` to every Case that currently has none, by:
 *   1. Using the case's GPS (location.coordinates) to find the nearest active station.
 *   2. Falling back to a default station (ADM-01 by default; pass --default=<stationCode>).
 *
 * Required when migrating from the legacy public-submit flow that left
 * `stationId` null on citizen reports.
 *
 * Usage:
 *   node src/seeds/backfillCaseStations.js
 *   node src/seeds/backfillCaseStations.js --default=ADM-01
 *   node src/seeds/backfillCaseStations.js --dry-run
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { Case, Station } = require('../models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safenet_upiis';

function parseArgs(argv) {
  const args = { dryRun: false, defaultCode: 'ADM-01' };
  for (const arg of argv.slice(2)) {
    if (arg === '--dry-run') args.dryRun = true;
    else if (arg.startsWith('--default=')) args.defaultCode = arg.split('=')[1];
  }
  return args;
}

async function findNearestStation(lng, lat) {
  return Station.findOne({
    isActive: true,
    coordinates: {
      $near: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
      },
    },
  })
    .select('_id stationCode name')
    .lean();
}

async function run() {
  const { dryRun, defaultCode } = parseArgs(process.argv);

  console.log(`[Backfill] Connecting to ${MONGODB_URI}`);
  await mongoose.connect(MONGODB_URI);

  const defaultStation = await Station.findOne({ stationCode: defaultCode.toUpperCase() })
    .select('_id stationCode name')
    .lean();

  if (!defaultStation) {
    console.error(`[Backfill] Default station "${defaultCode}" not found. Aborting.`);
    process.exit(1);
  }

  const orphans = await Case.find({
    $or: [{ stationId: { $exists: false } }, { stationId: null }],
    isDeleted: { $ne: true },
  })
    .select('_id caseNumber location stationId')
    .lean();

  console.log(`[Backfill] Found ${orphans.length} cases without a station.`);
  console.log(`[Backfill] Default fallback station: ${defaultStation.stationCode} (${defaultStation.name})`);
  if (dryRun) console.log('[Backfill] DRY RUN — no writes will be made.');

  let nearestAssigned = 0;
  let defaultAssigned = 0;

  for (const c of orphans) {
    const coords = c.location?.coordinates?.coordinates;
    let target = null;

    if (Array.isArray(coords) && coords.length >= 2 && coords.every((n) => Number.isFinite(n))) {
      target = await findNearestStation(coords[0], coords[1]);
      if (target) nearestAssigned += 1;
    }

    if (!target) {
      target = defaultStation;
      defaultAssigned += 1;
    }

    console.log(
      `  · ${c.caseNumber || c._id} -> ${target.stationCode} (${target.name})`
    );

    if (!dryRun) {
      await Case.updateOne({ _id: c._id }, { $set: { stationId: target._id } });
    }
  }

  console.log(`[Backfill] Done. Nearest-by-GPS: ${nearestAssigned}, fallback: ${defaultAssigned}.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[Backfill] Failed:', err);
  process.exit(1);
});
