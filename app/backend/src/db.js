/**
 * Initializes the SQLite database connection, creates tables, and seeds initial data.
 */
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'portal.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('foreign_keys = ON');

/**
 * Creates core relational tables if they do not exist.
 */
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('seeker', 'recruiter')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recruiter_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT NOT NULL,
      job_type TEXT NOT NULL CHECK (job_type IN ('Full-time', 'Internship', 'Remote')),
      salary_min INTEGER NOT NULL,
      salary_max INTEGER NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (recruiter_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      seeker_id INTEGER NOT NULL,
      cover_note TEXT NOT NULL,
      resume_filename TEXT NOT NULL,
      resume_path TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Applied'
        CHECK (status IN ('Applied', 'Under Review', 'Shortlisted', 'Rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (job_id, seeker_id),
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      FOREIGN KEY (seeker_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

/**
 * Seeds default test accounts, sample jobs, and initial applications when empty.
 */
function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0) {
    return;
  }

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  );
  const seekerHash = bcrypt.hashSync('Seeker@123', 10);
  const recruiterHash = bcrypt.hashSync('Recruiter@123', 10);

  const seekerResult = insertUser.run('Alex Seeker', 'seeker@test.com', seekerHash, 'seeker');
  const recruiterResult = insertUser.run('Jordan Recruiter', 'recruiter@test.com', recruiterHash, 'recruiter');

  const seekerId = seekerResult.lastInsertRowid;
  const recruiterId = recruiterResult.lastInsertRowid;

  const insertJob = db.prepare(`
    INSERT INTO jobs (recruiter_id, title, company, location, job_type, salary_min, salary_max, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleJobs = [
    [
      recruiterId,
      'QA Automation Engineer',
      'QualityFirst Labs',
      'Bengaluru',
      'Full-time',
      900000,
      1500000,
      'Design and maintain end-to-end test suites using Selenium WebDriver and Playwright across web applications.'
    ],
    [
      recruiterId,
      'Frontend Software Engineer',
      'PixelCraft Systems',
      'Hyderabad',
      'Full-time',
      1100000,
      1800000,
      'Build accessible, high-performance user interfaces with semantic HTML5, modern CSS, and JavaScript.'
    ],
    [
      recruiterId,
      'Backend Node.js Developer',
      'CloudBridge Tech',
      'Remote',
      'Remote',
      1200000,
      2000000,
      'Architect scalable REST APIs using Node.js, Express, and relational databases with strong test coverage.'
    ],
    [
      recruiterId,
      'Software Testing Intern',
      'NexaSoft Solutions',
      'Pune',
      'Internship',
      240000,
      360000,
      'Assist QA leads with writing test plans, executing regression checklists, and automating UI smoke tests.'
    ],
    [
      recruiterId,
      'Full-Stack JavaScript Engineer',
      'FinEdge Digital',
      'Mumbai',
      'Full-time',
      1400000,
      2200000,
      'Own end-to-end product features from REST endpoints and SQLite/PostgreSQL schemas to responsive UI views.'
    ],
    [
      recruiterId,
      'DevOps & CI/CD Engineer',
      'ShipFast Cloud',
      'Remote',
      'Remote',
      1500000,
      2400000,
      'Automate cross-browser E2E pipelines, container builds, and artifact reporting in CI workflows.'
    ],
    [
      recruiterId,
      'Product QA Intern',
      'BrightPath Apps',
      'Bengaluru',
      'Internship',
      300000,
      420000,
      'Collaborate with developers to validate API error handling, accessibility, and edge-case UI flows.'
    ]
  ];

  const insertedJobIds = [];
  for (const job of sampleJobs) {
    const info = insertJob.run(...job);
    insertedJobIds.push(info.lastInsertRowid);
  }

  // Seed one initial application so Seeker and Recruiter dashboards start with visible state.
  db.prepare(`
    INSERT INTO applications (job_id, seeker_id, cover_note, resume_filename, resume_path, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    insertedJobIds[3],
    seekerId,
    'Excited to contribute to regression testing and test automation as a Software Testing Intern.',
    'alex_seeker_resume.pdf',
    'seeded/alex_seeker_resume.pdf',
    'Under Review'
  );
}

initSchema();
seedDatabase();

module.exports = { db, initSchema, seedDatabase };
