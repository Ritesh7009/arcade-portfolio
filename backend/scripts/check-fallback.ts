import { readFileSync } from 'node:fs';
import { buildFallbackSource, fallbackOutPath } from './gen-fallback.js';

const expected = buildFallbackSource();
const actual = readFileSync(fallbackOutPath, 'utf8');

if (actual !== expected) {
  console.error('frontend/src/data/fallback.ts is out of sync with backend/src/data.ts.');
  console.error('Run: cd backend && npm run gen:fallback');
  process.exit(1);
}

console.log('Fallback data is in sync with backend/src/data.ts.');

