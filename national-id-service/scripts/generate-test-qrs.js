/**
 * Generate Fayda QR code PNG files for manual mobile testing.
 *
 * Usage:
 *   cd national-id-service
 *   npm install
 *   npm run generate-qrs
 *
 * Output: test-qr-codes/*.png (open on another screen or print to scan)
 */

const fs = require('fs');
const path = require('path');
const { buildFaydaQrPayload, generateQrPngBuffer } = require('../src/utils/faydaQr');

const SAMPLE_IDS = [
  { faydaId: 'FYD-1001-AA01', fullName: 'Abebe Kebede' },
  { faydaId: 'FYD-1002-BB02', fullName: 'Tigist Hailu' },
  { faydaId: 'FYD-1003-CC03', fullName: 'Mohammed Ali Hussen' },
  { faydaId: 'FYD-1004-DD04', fullName: 'Hana Tesfaye' },
  { faydaId: 'FYD-1234-AB89', fullName: 'Yonas Tadesse' },
];

const OUT_DIR = path.join(__dirname, '..', 'test-qr-codes');

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const manifest = [];

  for (const sample of SAMPLE_IDS) {
    const filename = `${sample.faydaId}.png`;
    const filepath = path.join(OUT_DIR, filename);
    const payload = buildFaydaQrPayload(sample.faydaId);
    const buffer = await generateQrPngBuffer(sample.faydaId, { width: 400 });

    fs.writeFileSync(filepath, buffer);
    manifest.push({ ...sample, filename, payload });

    console.log(`  ✓  ${filename.padEnd(22)} ${sample.fullName}`);
  }

  const indexPath = path.join(OUT_DIR, 'index.json');
  fs.writeFileSync(indexPath, JSON.stringify(manifest, null, 2));

  console.log('\n──────────────────────────────────────────────');
  console.log(`  Generated ${manifest.length} QR codes in:`);
  console.log(`  ${OUT_DIR}`);
  console.log('──────────────────────────────────────────────\n');
  console.log('  Scan these with SafeNet Mobile → Search → Verify by ID → Scan QR');
}

main().catch((err) => {
  console.error('QR generation failed:', err);
  process.exit(1);
});
