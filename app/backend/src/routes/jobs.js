/**
 * Job listing, search/filtering, and recruiter CRUD routes.
 */
const express = require('express');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validateJobPayload } = require('../validators');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'job-testing-portal-dev-secret-change-in-prod';

/**
 * Lists jobs with optional keyword, location, type, and salary filters.
 */
router.get('/', (req, res) => {
  const { q, location, type, minSalary, maxSalary } = req.query;
  const conditions = [];
  const params = [];

  if (typeof q === 'string' && q.trim()) {
    const pattern = `%${q.trim()}%`;
    conditions.push('(j.title LIKE ? OR j.company LIKE ? OR j.description LIKE ?)');
    params.push(pattern, pattern, pattern);
  }
  if (typeof location === 'string' && location.trim()) {
    conditions.push('LOWER(j.location) LIKE LOWER(?)');
    params.push(`%${location.trim()}%`);
  }
  if (typeof type === 'string' && type.trim()) {
    conditions.push('j.job_type = ?');
    params.push(type.trim());
  }
  if (minSalary !== undefined && String(minSalary).trim() !== '') {
    const minVal = Number(minSalary);
    if (Number.isFinite(minVal)) {
      conditions.push('j.salary_max >= ?');
      params.push(minVal);
    }
  }
  if (maxSalary !== undefined && String(maxSalary).trim() !== '') {
    const maxVal = Number(maxSalary);
    if (Number.isFinite(maxVal)) {
      conditions.push('j.salary_min <= ?');
      params.push(maxVal);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const jobs = db
    .prepare(
      `SELECT j.*, u.name AS recruiter_name
       FROM jobs j
       JOIN users u ON j.recruiter_id = u.id
       ${whereClause}
       ORDER BY j.created_at DESC, j.id DESC`
    )
    .all(...params);

  return res.json({ jobs });
});

/**
 * Lists jobs owned by the currently authenticated recruiter along with applicant counts.
 */
router.get('/mine', requireAuth, requireRole('recruiter'), (req, res) => {
  const jobs = db
    .prepare(
      `SELECT j.*,
              (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count
       FROM jobs j
       WHERE j.recruiter_id = ?
       ORDER BY j.created_at DESC, j.id DESC`
    )
    .all(req.user.id);

  return res.json({ jobs });
});

/**
 * Retrieves a single job by ID and indicates whether the current seeker has already applied.
 */
router.get('/:id', (req, res) => {
  const jobId = Number(req.params.id);
  if (!Number.isInteger(jobId) || jobId <= 0) {
    return res.status(400).json({ error: 'Invalid job ID.' });
  }

  const job = db
    .prepare(
      `SELECT j.*, u.name AS recruiter_name
       FROM jobs j
       JOIN users u ON j.recruiter_id = u.id
       WHERE j.id = ?`
    )
    .get(jobId);

  if (!job) {
    return res.status(404).json({ error: 'Job not found.' });
  }

  let hasApplied = false;
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(authHeader.slice(7).trim(), JWT_SECRET);
      if (decoded.role === 'seeker') {
        const existing = db
          .prepare('SELECT id FROM applications WHERE job_id = ? AND seeker_id = ?')
          .get(jobId, decoded.id);
        hasApplied = Boolean(existing);
      }
    } catch {
      // Ignore invalid optional token on public job details lookup.
    }
  }

  return res.json({ job, hasApplied });
});

/**
 * Creates a new job posting (Recruiter only).
 */
router.post('/', requireAuth, requireRole('recruiter'), (req, res) => {
  const errors = validateJobPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0], errors });
  }

  const result = db
    .prepare(
      `INSERT INTO jobs (recruiter_id, title, company, location, job_type, salary_min, salary_max, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      req.body.title.trim(),
      req.body.company.trim(),
      req.body.location.trim(),
      req.body.job_type,
      Number(req.body.salary_min),
      Number(req.body.salary_max),
      req.body.description.trim()
    );

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid);
  return res.status(201).json({ job });
});

/**
 * Updates an existing job posting owned by the authenticated recruiter.
 */
router.put('/:id', requireAuth, requireRole('recruiter'), (req, res) => {
  const jobId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!existing) {
    return res.status(404).json({ error: 'Job not found.' });
  }
  if (existing.recruiter_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit your own job postings.' });
  }

  const errors = validateJobPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0], errors });
  }

  db.prepare(
    `UPDATE jobs
     SET title = ?, company = ?, location = ?, job_type = ?, salary_min = ?, salary_max = ?, description = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    req.body.title.trim(),
    req.body.company.trim(),
    req.body.location.trim(),
    req.body.job_type,
    Number(req.body.salary_min),
    Number(req.body.salary_max),
    req.body.description.trim(),
    jobId
  );

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  return res.json({ job });
});

/**
 * Deletes a job posting owned by the authenticated recruiter.
 */
router.delete('/:id', requireAuth, requireRole('recruiter'), (req, res) => {
  const jobId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!existing) {
    return res.status(404).json({ error: 'Job not found.' });
  }
  if (existing.recruiter_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own job postings.' });
  }

  db.prepare('DELETE FROM jobs WHERE id = ?').run(jobId);
  return res.json({ message: 'Job deleted successfully.' });
});

module.exports = router;
