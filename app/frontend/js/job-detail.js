/**
 * Job detail specification view with interactive resume dropzone and character counter.
 */
import { apiRequest, getStoredUser, getToken } from './api.js';
import { renderNavbar } from './auth.js';
import { clearAlert, escapeHtml, formatSalary, showAlert, showToast } from './ui.js';

renderNavbar('jobs');

const params = new URLSearchParams(window.location.search);
const jobId = params.get('id');

const loadingEl = document.getElementById('detail-loading');
const errorEl = document.getElementById('detail-error');
const detailCard = document.getElementById('job-detail-card');
const applySection = document.getElementById('apply-section');
const authNotice = document.getElementById('apply-auth-notice');
const alreadyAppliedBanner = document.getElementById('already-applied-banner');
const applyAlert = document.getElementById('apply-alert');
const applyForm = document.getElementById('apply-form');
const coverNoteInput = document.getElementById('cover-note');
const coverNoteCounter = document.getElementById('cover-note-counter');
const resumeDropzone = document.getElementById('resume-dropzone');
const resumeInput = document.getElementById('resume-upload');
const resumeFilePill = document.getElementById('resume-file-pill');
const applySubmitBtn = document.getElementById('apply-submit-btn');

const ALLOWED_RESUME_EXTS = ['.pdf', '.docx'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function updateSelectedFilePill(file) {
  if (!file) {
    resumeFilePill.classList.add('hidden');
    resumeFilePill.textContent = '';
    return;
  }
  const sizeKb = Math.max(1, Math.round(file.size / 1024));
  resumeFilePill.textContent = `${file.name} (${sizeKb} KB)`;
  resumeFilePill.classList.remove('hidden');
}

coverNoteInput.addEventListener('input', () => {
  const len = coverNoteInput.value.trim().length;
  coverNoteCounter.textContent = `${len} chars${len < 10 ? ' (min 10)' : ''}`;
});

resumeInput.addEventListener('change', () => {
  updateSelectedFilePill(resumeInput.files && resumeInput.files[0]);
});

resumeDropzone.addEventListener('dragover', (event) => {
  event.preventDefault();
  resumeDropzone.classList.add('dragover');
});

resumeDropzone.addEventListener('dragleave', () => {
  resumeDropzone.classList.remove('dragover');
});

resumeDropzone.addEventListener('drop', (event) => {
  event.preventDefault();
  resumeDropzone.classList.remove('dragover');
  const files = event.dataTransfer && event.dataTransfer.files;
  if (files && files.length > 0) {
    const transfer = new DataTransfer();
    transfer.items.add(files[0]);
    resumeInput.files = transfer.files;
    updateSelectedFilePill(files[0]);
  }
});

function renderJobDetail(job) {
  detailCard.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap;">
      <div style="display: flex; gap: 0.85rem; align-items: center;">
        <span class="company-monogram" style="width: 44px; height: 44px; font-size: 1rem;" aria-hidden="true">
          ${escapeHtml(job.company.slice(0, 2).toUpperCase())}
        </span>
        <div>
          <h1 style="margin: 0 0 0.25rem; font-size: 1.5rem;" data-testid="job-detail-title">${escapeHtml(job.title)}</h1>
          <p class="job-meta" style="margin: 0;">
            <strong data-testid="job-detail-company">${escapeHtml(job.company)}</strong>
            &bull; <span data-testid="job-detail-location">${escapeHtml(job.location)}</span>
            &bull; Posted by ${escapeHtml(job.recruiter_name || 'Recruiter')}
          </p>
        </div>
      </div>
      <span class="badge badge-type" data-testid="job-detail-type">${escapeHtml(job.job_type)}</span>
    </div>
    <p class="job-salary" style="margin: 1.1rem 0; padding: 0.75rem 0.9rem; background: var(--surface-subtle); border: 1px solid var(--border); border-radius: var(--radius-sm);" data-testid="job-detail-salary">
      Compensation: ${formatSalary(job.salary_min, job.salary_max)}
    </p>
    <h2 style="font-size: 1.05rem; margin-bottom: 0.45rem;">Role Specification</h2>
    <p style="white-space: pre-line; margin-top: 0; color: var(--text-muted);" data-testid="job-detail-description">
      ${escapeHtml(job.description)}
    </p>
  `;
  detailCard.classList.remove('hidden');
}

function configureApplySection(hasApplied) {
  applySection.classList.remove('hidden');
  const user = getStoredUser();
  const isLoggedIn = Boolean(getToken() && user);

  if (!isLoggedIn) {
    authNotice.classList.remove('hidden');
    return;
  }

  if (user.role !== 'seeker') {
    showAlert(applyAlert, 'Recruiter accounts cannot apply to job postings.', 'info');
    return;
  }

  if (hasApplied) {
    alreadyAppliedBanner.classList.remove('hidden');
    return;
  }

  applyForm.classList.remove('hidden');
}

async function init() {
  if (!jobId) {
    loadingEl.classList.add('hidden');
    showAlert(errorEl, 'Missing job ID.');
    return;
  }

  try {
    const data = await apiRequest(`/api/jobs/${encodeURIComponent(jobId)}`);
    renderJobDetail(data.job);
    configureApplySection(Boolean(data.hasApplied));
  } catch (err) {
    showAlert(errorEl, err.message || 'Unable to load job details.');
  } finally {
    loadingEl.classList.add('hidden');
  }
}

applyForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearAlert(applyAlert);

  const coverNote = coverNoteInput.value.trim();
  const file = resumeInput.files && resumeInput.files[0];

  if (!coverNote || coverNote.length < 10) {
    showAlert(applyAlert, 'Cover note must be at least 10 characters.');
    return;
  }
  if (!file) {
    showAlert(applyAlert, 'Please select a PDF or DOCX resume file.');
    return;
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_RESUME_EXTS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    showAlert(applyAlert, 'Invalid file type. Only PDF and DOCX resumes are allowed.');
    return;
  }
  if (file.size > MAX_FILE_BYTES) {
    showAlert(applyAlert, 'Resume file size must not exceed 5 MB.');
    return;
  }

  const formData = new FormData();
  formData.append('cover_note', coverNote);
  formData.append('resume', file);

  applySubmitBtn.disabled = true;
  applySubmitBtn.textContent = 'Submitting...';

  try {
    await apiRequest(`/api/jobs/${encodeURIComponent(jobId)}/apply`, {
      method: 'POST',
      body: formData
    });
    showToast('Application submitted successfully!');
    applyForm.classList.add('hidden');
    alreadyAppliedBanner.classList.remove('hidden');
  } catch (err) {
    showAlert(applyAlert, err.message || 'Failed to submit application.');
  } finally {
    applySubmitBtn.disabled = false;
    applySubmitBtn.textContent = 'Submit Application';
  }
});

init();
