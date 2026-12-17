/**
 * Express server entry point serving the REST API and static frontend assets.
 */
const path = require('path');
const express = require('express');
const cors = require('cors');
const multer = require('multer');

require('./db');
const authRoutes = require('./routes/auth');
const jobsRoutes = require('./routes/jobs');
const applicationsRoutes = require('./routes/applications');

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, '..', '..', 'frontend');

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api', applicationsRoutes);

// Return JSON 404 for unknown API paths instead of falling through to static HTML.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(express.static(FRONTEND_DIR));

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Resume file size must not exceed 5 MB.' });
    }
    return res.status(400).json({ error: err.message });
  }
  const status = err.statusCode || 500;
  return res.status(status).json({ error: err.message || 'Internal server error.' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`RoleSpec running at http://localhost:${PORT}`);
  });
}

module.exports = app;
