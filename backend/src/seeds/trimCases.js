/**
 * SafeNet UPIIS — Case Trim
 *
 * Reduces the cases collection to a target size with FAIR distribution
 * across the 4 stations. Newest cases are kept first; the rest are removed.
 *
 * Usage:
 *   node src/seeds/trimCases.js                       # default: keep 500 total (~125 / station)
 *   node src/seeds/trimCases.js --target=500
 *   node src/seeds/trimCases.js --per-station=125
 *   node src/seeds/trimCases.js --hard                # hard delete (default is soft delete)
 *   node src/seeds/trimCases.js --dry-run             # preview without writing
 *
 * Strategy:
 *   For each active station, sort cases newest-first and keep the top N.
 *   Anything older than the cutoff is removed. By default the script
 *   soft-deletes (sets isDeleted=true) so audit trails / FK integrity
 *   stays intact. Pass --hard to permanently delete.
 *
 *   "Orphan" cases (stationId = null) are always removed. Run
 *   `npm run backfill:case-stations` first if you want them assigned.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { Case, Station } = require('../models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safenet_upiis';

function parseArgs(argv) {
  const args = {
    target: 500,
    perStation: null,
    hard: false,
    dryRun: false,
  };
  for (const arg of argv.slice(2)) {
    if (arg === '--hard') args.hard = true;
    else if (arg === '--dry-run') args.dryRun = true;
    else if (arg.startsWith('--target=')) args.target = parseInt(arg.split('=')[1], 10);
    else if (arg.startsWith('--per-station=')) args.perStation = parseInt(arg.split('=')[1], 10);
  }
  return args;
}

async function run() {
  const args = parseArgs(process.argv);

  console.log(`[Trim] Connecting to ${MONGODB_URI}`);
  await mongoose.connect(MONGODB_URI);

  const stations = await Station.find({ isActive: true })
    .select('_id stationCode name')
    .sort({ stationCode: 1 })
    .lean();

  if (stations.length === 0) {
    console.error('[Trim] No active stations. Aborting.');
    process.exit(1);
  }

  const perStation = args.perStation ?? Math.floor(args.target / stations.length);
  const action = args.hard ? 'HARD DELETE' : 'SOFT DELETE';
  console.log(
    `[Trim] Target keep: ${perStation} cases per station ` +
    `× ${stations.length} stations = ${perStation * stations.length} total. Action: ${action}.`
  );
  if (args.dryRun) console.log('[Trim] DRY RUN — no writes will be made.');

  const totalBefore = await Case.countDocuments({ isDeleted: { $ne: true } });
  console.log(`[Trim] Cases before: ${totalBefore}`);

  let removedTotal = 0;
  let keptTotal = 0;

  // Step 1: per-station trimming.
  for (const station of stations) {
    // Find the cutoff: the (perStation)th newest case for this station.
    const cutoffPivot = await Case.find({
      stationId: station._id,
      isDeleted: { $ne: true },
    })
      .sort({ createdAt: -1 })
      .skip(perStation - 1)
      .limit(1)
      .select('_id createdAt')
      .lean();

    const totalForStation = await Case.countDocuments({
      stationId: station._id,
      isDeleted: { $ne: true },
    });

    if (!cutoffPivot[0] || totalForStation <= perStation) {
      console.log(
        `  · ${station.stationCode} ${station.name}: ` +
        `${totalForStation} cases (≤ ${perStation}, no trimming needed)`
      );
      keptTotal += totalForStation;
      continue;
    }

    const cutoffDate = cutoffPivot[0].createdAt;
    const trimFilter = {
      stationId: station._id,
      isDeleted: { $ne: true },
      createdAt: { $lt: cutoffDate },
    };

    const removeCount = await Case.countDocuments(trimFilter);
    console.log(
      `  · ${station.stationCode} ${station.name}: ` +
      `${totalForStation} → ${perStation} (removing ${removeCount}, cutoff: ${cutoffDate.toISOString()})`
    );

    if (!args.dryRun) {
      if (args.hard) {
        const result = await Case.deleteMany(trimFilter);
        removedTotal += result.deletedCount || 0;
      } else {
        const result = await Case.updateMany(trimFilter, {
          $set: { isDeleted: true, deletedAt: new Date() },
        });
        removedTotal += result.modifiedCount || 0;
      }
    } else {
      removedTotal += removeCount;
    }

    keptTotal += perStation;
  }

  // Step 2: orphans (no stationId) — always purge.
  const orphanFilter = {
    $or: [{ stationId: null }, { stationId: { $exists: false } }],
    isDeleted: { $ne: true },
  };
  const orphanCount = await Case.countDocuments(orphanFilter);
  if (orphanCount > 0) {
    console.log(`  · Orphan cases (no station): removing ${orphanCount}`);
    if (!args.dryRun) {
      if (args.hard) {
        const result = await Case.deleteMany(orphanFilter);
        removedTotal += result.deletedCount || 0;
      } else {
        const result = await Case.updateMany(orphanFilter, {
          $set: { isDeleted: true, deletedAt: new Date() },
        });
        removedTotal += result.modifiedCount || 0;
      }
    } else {
      removedTotal += orphanCount;
    }
  }

  const totalAfter = await Case.countDocuments({ isDeleted: { $ne: true } });
  console.log(`[Trim] Removed: ${removedTotal}. Kept: ~${keptTotal}. Cases after: ${totalAfter}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[Trim] Failed:', err);
  process.exit(1);
});
