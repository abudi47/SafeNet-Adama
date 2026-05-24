/**
 * Backfill location.coordinates on cases missing GeoJSON points.
 * Uses station centroid when the case has stationId but no incident GPS.
 *
 * Usage:
 *   node src/seeds/backfillCaseCoordinates.js
 *   node src/seeds/backfillCaseCoordinates.js --dry-run
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { Case, Station } = require('../models');
const { resolveCaseLocation } = require('../utils/caseLocation');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safenet_upiis';

function hasGeoPoint(caseDoc) {
  const coords = caseDoc.location?.coordinates?.coordinates;
  return (
    Array.isArray(coords) &&
    coords.length >= 2 &&
    coords.every((c) => c != null && c !== '' && Number.isFinite(parseFloat(c)))
  );
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');

  await mongoose.connect(MONGODB_URI);
  const stations = await Station.find({ isActive: true }).select('name district coordinates').lean();
  const stationById = new Map(stations.map((s) => [s._id.toString(), s]));

  const cases = await Case.find({
    isDeleted: { $ne: true },
    $or: [
      { 'location.coordinates': { $exists: false } },
      { 'location.coordinates.coordinates': { $exists: false } },
      { 'location.coordinates.coordinates': { $size: 0 } },
    ],
  })
    .select('_id caseNumber location stationId')
    .lean();

  let updated = 0;
  let skipped = 0;

  for (const c of cases) {
    if (hasGeoPoint(c)) {
      skipped++;
      continue;
    }

    const station = c.stationId ? stationById.get(c.stationId.toString()) : null;
    const { location: resolved } = resolveCaseLocation({
      location: c.location,
      station,
    });

    if (!resolved?.coordinates) {
      skipped++;
      continue;
    }

    if (!dryRun) {
      await Case.updateOne({ _id: c._id }, { $set: { location: resolved } });
    }
    updated++;
    console.log(`${dryRun ? '[dry-run] ' : ''}${c.caseNumber}: coords from station ${station?.name || 'n/a'}`);
  }

  console.log(`Done. ${updated} updated, ${skipped} skipped (no station coords).`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
