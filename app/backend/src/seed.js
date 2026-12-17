/**
 * Resets and re-seeds the SQLite database for clean manual or automated test runs.
 */
const { db, initSchema, seedDatabase } = require('./db');

initSchema();
db.exec('DELETE FROM applications; DELETE FROM jobs; DELETE FROM users;');
seedDatabase();
console.log('Database reset and seeded successfully.');
