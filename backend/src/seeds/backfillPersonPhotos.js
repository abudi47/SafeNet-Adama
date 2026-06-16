/**
 * Assign demo portrait paths to wanted/missing criminal records that have no photo.
 * Does not change records with wantedStatus "clear".
 *
 * Usage: npm run seed:person-photos
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { CriminalRecord } = require('../models');
const { photoForWanted, photoForMissing } = require('./personPhotos');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safenet_upiis';

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const wanted = await CriminalRecord.find({ wantedStatus: 'wanted' }).sort({ createdAt: 1 });
  const missing = await CriminalRecord.find({ wantedStatus: 'missing' }).sort({ createdAt: 1 });

  let w = 0;
  let m = 0;
  for (const record of wanted) {
    if (!record.photo) {
      record.photo = photoForWanted(w++);
      await record.save();
      console.log(`  wanted: ${record.fullName} → ${record.photo}`);
    } else {
      w++;
    }
  }
  for (const record of missing) {
    if (!record.photo) {
      record.photo = photoForMissing(m++);
      await record.save();
      console.log(`  missing: ${record.fullName} → ${record.photo}`);
    } else {
      m++;
    }
  }

  console.log(`Done. Updated wanted/missing photos (pool index w=${w}, m=${m}).`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
