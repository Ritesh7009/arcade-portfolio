import { createStore } from './db.js';

try {
  process.loadEnvFile();
} catch {
  // Use default DB_PATH when no .env file is present.
}

const dbPath = process.env.DB_PATH ?? './data/arcade.db';
const store = createStore(dbPath);
const rows = store.listContacts();
store.close();

if (rows.length === 0) {
  console.log('No contact messages yet.');
} else {
  for (const row of rows) {
    console.log(`[#${row.id}] ${row.createdAt} | ${row.name} <${row.email}>`);
    console.log(row.message);
    console.log('---');
  }
}

