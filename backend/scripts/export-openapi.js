#!/usr/bin/env node
/**
 * Export OpenAPI 3 spec to a JSON file (for Postman, Insomnia, CI, or docs/).
 *
 * Usage:
 *   node scripts/export-openapi.js
 *   node scripts/export-openapi.js ../docs/api/openapi.json
 */

const fs = require('fs');
const path = require('path');

const outArg = process.argv[2];
const outPath = outArg
  ? path.resolve(process.cwd(), outArg)
  : path.resolve(__dirname, '../openapi.json');

// eslint-disable-next-line global-require
const spec = require('../src/config/swagger');

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(spec, null, 2), 'utf8');

const pathCount = Object.keys(spec.paths || {}).length;
console.log(`Wrote OpenAPI 3.0 spec (${pathCount} paths) → ${outPath}`);
