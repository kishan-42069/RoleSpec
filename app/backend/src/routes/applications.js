/**
 * Job application submission, seeker tracking, and recruiter applicant status routes.
 */
const fs = require('fs');
const express = require('express');
const { db } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { uploadResume } = require('../middleware/upload');
const { VALID_APPLICATION_STATUSES } = require('../validators');

const router = express.Router();

/**
 * Removes a temporary uploaded file when request validation fails.
 */
function cleanupUploadedFile(file) {
  if (file && file.path && fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }
}

/**
 * Submits a job application with cover note and validated PDF/DOCX resume (Seeker only).
 */
router.post(
  '/jobs/:id/apply',
  requireAuth,
  requireRole('seeker'),
  uploadResume.single('resume'),
  (req, res) => {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({ error: 'Invalid job ID.' });
    }

    const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
    if (!job) {
      cleanupUploadedFile(req.file);
      return res.status(404).json({ error: 'Job not found.' });
    }

    const duplicate = db
      .prepare('SELECT id FROM applications WHERE job_id = ? AND seeker_id = ?')
      .get(jobId, req.user.id);
    if (duplicate) {
      cleanupUploadedFile(req.file);
      return res.status(409).json({ error: 'You have already applied for this job.' });
    }

    const coverNote = typeof req.body.cover_note === 'string' ? req.body.cover_note.trim() : '';
    if (!coverNote || coverNote.length < 10) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({ error: 'Cover note must be at least 10 characters.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Resume file (PDF or DOCX) is required.' });
    }

    const result = db
      .prepare(
        `INSERT INTO applications (job_id, seeker_id, cover_note, resume_filename, resume_path, status)
         VALUES (?, ?, ?, ?, ?, 'Applied')`
      )
      .run(jobId, req.user.id, coverNote, req.file.originalname, req.file.filename);

    const application = db
      .prepare('SELECT * FROM applications WHERE id = ?')
      .get(result.lastInsertRowid);

    return res.status(201).json({ application });
  }
);

/**
 * Returns all applications submitted by the authenticated Job Seeker.
 */
router.get('/applications/me', requireAuth, requireRole('seeker'), (req, res) => {
  const applications = db
    .prepare(
      `SELECT a.*, j.title AS job_title, j.company, j.location, j.job_type, j.salary_min, j.salary_max
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.seeker_id = ?
       ORDER BY a.created_at DESC, a.id DESC`
    )
    .all(req.user.id);

  return res.json({ applications });
});

/**
 * Returns all applicants for a job owned by the authenticated Recruiter.
 */
router.get('/jobs/:id/applications', requireAuth, requireRole('recruiter'), (req, res) => {
  const jobId = Number(req.params.id);
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found.' });
  }
  if (job.recruiter_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only view applicants for your own jobs.' });
  }

  const applications = db
    .prepare(
      `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email
       FROM applications a
       JOIN users u ON a.seeker_id = u.id
       WHERE a.job_id = ?
       ORDER BY a.created_at DESC, a.id DESC`
    )
    .all(jobId);

  return res.json({ job, applications });
});

/**
 * Updates an application's status (Recruiter owner only).
 */
router.patch('/applications/:id/status', requireAuth, requireRole('recruiter'), (req, res) => {
  const appId = Number(req.params.id);
  const { status } = req.body;

  if (!VALID_APPLICATION_STATUSES.includes(status)) {
    return res.status(400).json({
      error: `Invalid status. Allowed values: ${VALID_APPLICATION_STATUSES.join(', ')}.`
    });
  }

  const existing = db
    .prepare(
      `SELECT a.*, j.recruiter_id
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.id = ?`
    )
    .get(appId);

  if (!existing) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  if (existing.recruiter_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only update applicants for your own jobs.' });
  }

  db.prepare("UPDATE applications SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
    status,
    appId
  );

  const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(appId);
  return res.json({ application: updated });
});

module.exports = router;
