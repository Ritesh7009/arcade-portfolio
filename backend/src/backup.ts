import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

// A restore is the same operation with the snapshot as source and a fresh destination.
const [source, target] = process.argv.slice(2);
if (!source || !target || !existsSync(source) ||
    ['', '-wal', '-shm', '-journal'].some(suffix => existsSync(target + suffix))) {
  throw new Error('Supply an existing source and a new destination without sidecars.');
}
process.umask(0o077);
const db = new DatabaseSync(source, { readOnly: true });
try {
  db.prepare('VACUUM INTO ?').run(target);
} finally {
  db.close();
}
const copy = new DatabaseSync(target, { readOnly: true });
try {
  if (copy.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok') {
    throw new Error('Snapshot failed integrity check. Do not restore it.');
  }
  copy.prepare('SELECT id FROM contacts LIMIT 1').get();
  copy.prepare('SELECT id FROM scores LIMIT 1').get();
  console.log('SQLite snapshot verified.');
} finally {
  copy.close();
}
