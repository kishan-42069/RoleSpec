/**
 * Input validation helpers for authentication, job postings, and application statuses.
 */

const VALID_ROLES = ['seeker', 'recruiter'];
const VALID_JOB_TYPES = ['Full-time', 'Internship', 'Remote'];
const VALID_APPLICATION_STATUSES = ['Applied', 'Under Review', 'Shortlisted', 'Rejected'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

/**
 * Validates email format.
 */
function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

/**
 * Validates password strength: min 8 chars, upper, lower, digit, and special character.
 */
function isStrongPassword(password) {
  return typeof password === 'string' && PASSWORD_REGEX.test(password);
}

/**
 * Validates job creation and update payloads and returns a list of field errors.
 */
function validateJobPayload(body) {
  const errors = [];
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const company = typeof body.company === 'string' ? body.company.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const jobType = body.job_type;
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const salaryMin = Number(body.salary_min);
  const salaryMax = Number(body.salary_max);

  if (!title) errors.push('Job title is required.');
  if (!company) errors.push('Company name is required.');
  if (!location) errors.push('Location is required.');
  if (!VALID_JOB_TYPES.includes(jobType)) {
    errors.push('Job type must be Full-time, Internship, or Remote.');
  }
  if (!Number.isFinite(salaryMin) || salaryMin < 0) {
    errors.push('Minimum salary must be a valid non-negative number.');
  }
  if (!Number.isFinite(salaryMax) || salaryMax < 0) {
    errors.push('Maximum salary must be a valid non-negative number.');
  }
  if (Number.isFinite(salaryMin) && Number.isFinite(salaryMax) && salaryMin > salaryMax) {
    errors.push('Minimum salary cannot exceed maximum salary.');
  }
  if (!description || description.length < 10) {
    errors.push('Job description must be at least 10 characters.');
  }

  return errors;
}

module.exports = {
  VALID_ROLES,
  VALID_JOB_TYPES,
  VALID_APPLICATION_STATUSES,
  isValidEmail,
  isStrongPassword,
  validateJobPayload
};
