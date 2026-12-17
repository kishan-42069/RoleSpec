/**
 * Recruiter workspace for job CRUD, KPI summary, confirmation modals, and applicant review.
 */
import { apiRequest } from './api.js';
import { renderNavbar, requireRoleGuard } from './auth.js';
import { clearAlert, escapeHtml, formatSalary, openConfirmModal, showAlert, showToast } from './ui.js';

renderNavbar('recruiter-dashboard');

const pageAlert = document.getElementById('recruiter-page-alert');
const formHeading = document.getElementById('job-form-heading');
const formAlert = document.getElementById('job-form-alert');
const jobForm = document.getElementById('recruiter-job-form');
const editingJobIdInput = document.getElementById('editing-job-id');
const titleInput = document.getElementById('job-title');
const companyInput = document.getElementById('job-company');
const locationInput = document.getElementById('job-location');
const typeSelect = document.getElementById('job-type');
const salaryMinInput = document.getElementById('job-salary-min');
const salaryMaxInput = document.getElementById('job-salary-max');
const descriptionInput = document.getElementById('job-description');
const saveJobBtn = document.getElementById('save-job-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

const loadingEl = document.getElementById('recruiter-loading');
const emptyEl = document.getElementById('recruiter-jobs-empty');
const jobsTable = document.getElementById('recruiter-jobs-table');
const jobsTbody = document.getElementById('recruiter-jobs-tbody');

const applicantsSection = document.getElementById('applicants-section');
const applicantsHeading = document.getElementById('applicants-heading');
const applicantsEmpty = document.getElementById('applicants-empty');
const applicantsTable = document.getElementById('applicants-table');
const applicantsTbody = document.getElementById('applicants-tbody');
const closeApplicantsBtn = document.getElementById('close-applicants-btn');

const STATUS_OPTIONS = ['Applied', 'Under Review', 'Shortlisted', 'Rejected'];
let cachedJobs = [];

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('error') === 'unauthorized') {
  showAlert(pageAlert, 'Access denied: recruiters cannot access seeker-only pages.', 'error');
}

function resetJobForm() {
  jobForm.reset();
  editingJobIdInput.value = '';
  formHeading.textContent = 'Post a New Job';
  saveJobBtn.textContent = 'Create Job';
  cancelEditBtn.classList.add('hidden');
  clearAlert(formAlert);
}

function validateFormFields() {
  const title = titleInput.value.trim();
  const company = companyInput.value.trim();
  const location = locationInput.value.trim();
  const jobType = typeSelect.value;
  const salaryMin = Number(salaryMinInput.value);
  const salaryMax = Number(salaryMaxInput.value);
  const description = descriptionInput.value.trim();

  if (!title || !company || !location || !description) {
    return 'All job fields are required.';
  }
  if (salaryMinInput.value === '' || salaryMaxInput.value === '' || salaryMin < 0 || salaryMax < 0) {
    return 'Please enter valid non-negative minimum and maximum salaries.';
  }
  if (salaryMin > salaryMax) {
    return 'Minimum salary cannot exceed maximum salary.';
  }
  if (description.length < 10) {
    return 'Job description must be at least 10 characters.';
  }

  return {
    title,
    company,
    location,
    job_type: jobType,
    salary_min: salaryMin,
    salary_max: salaryMax,
    description
  };
}

function startEditingJob(job) {
  editingJobIdInput.value = String(job.id);
  titleInput.value = job.title;
  companyInput.value = job.company;
  locationInput.value = job.location;
  typeSelect.value = job.job_type;
  salaryMinInput.value = job.salary_min;
  salaryMaxInput.value = job.salary_max;
  descriptionInput.value = job.description;

  formHeading.textContent = `Edit Job: ${job.title}`;
  saveJobBtn.textContent = 'Update Job';
  cancelEditBtn.classList.remove('hidden');
  clearAlert(formAlert);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadApplicants(jobId) {
  try {
    const data = await apiRequest(`/api/jobs/${jobId}/applications`);
    const applications = data.applications || [];
    applicantsHeading.textContent = `Applicants for ${data.job.title}`;
    applicantsSection.classList.remove('hidden');

    if (applications.length === 0) {
      applicantsTable.classList.add('hidden');
      applicantsEmpty.classList.remove('hidden');
      return;
    }

    applicantsEmpty.classList.add('hidden');
    applicantsTable.classList.remove('hidden');
    applicantsTbody.innerHTML = applications
      .map((app) => {
        const optionsHtml = STATUS_OPTIONS.map(
          (status) =>
            `<option value="${status}" ${app.status === status ? 'selected' : ''}>${status}</option>`
        ).join('');

        return `
          <tr data-testid="applicant-row-${app.id}">
            <td>
              <strong>${escapeHtml(app.applicant_name)}</strong>
              <div style="font-size: 0.8rem; color: var(--text-soft);">${escapeHtml(app.applicant_email)}</div>
            </td>
            <td>${escapeHtml(app.resume_filename)}</td>
            <td style="max-width: 240px;">${escapeHtml(app.cover_note)}</td>
            <td>
              <select
                aria-label="Status for ${escapeHtml(app.applicant_name)}"
                data-testid="status-select-${app.id}"
                data-application-id="${app.id}"
                class="status-select"
              >
                ${optionsHtml}
              </select>
            </td>
          </tr>
        `;
      })
      .join('');

    applicantsTbody.querySelectorAll('.status-select').forEach((select) => {
      select.addEventListener('change', async (event) => {
        const appId = event.target.dataset.applicationId;
        const newStatus = event.target.value;
        try {
          await apiRequest(`/api/applications/${appId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: newStatus })
          });
          showToast(`Applicant status updated to ${newStatus}.`);
        } catch (err) {
          showToast(err.message || 'Failed to update status.', 'error');
        }
      });
    });
  } catch (err) {
    showToast(err.message || 'Failed to load applicants.', 'error');
  }
}

function renderJobsTable(jobs) {
  document.getElementById('kpi-recruiter-jobs').textContent = String(jobs.length);
  document.getElementById('kpi-recruiter-applicants').textContent = String(
    jobs.reduce((sum, job) => sum + Number(job.applicant_count || 0), 0)
  );

  if (jobs.length === 0) {
    jobsTable.classList.add('hidden');
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  jobsTable.classList.remove('hidden');
  jobsTbody.innerHTML = jobs
    .map(
      (job) => `
      <tr data-testid="recruiter-job-row-${job.id}">
        <td><strong>${escapeHtml(job.title)}</strong></td>
        <td>${escapeHtml(job.company)}</td>
        <td>${escapeHtml(job.location)}</td>
        <td><span class="badge badge-type">${escapeHtml(job.job_type)}</span></td>
        <td class="tabular cell-nowrap">${formatSalary(job.salary_min, job.salary_max)}</td>
        <td class="tabular" data-testid="applicant-count-${job.id}">${job.applicant_count}</td>
        <td class="cell-nowrap">
          <div style="display: flex; gap: 0.4rem; flex-wrap: nowrap;">
            <button
              type="button"
              class="btn btn-secondary btn-sm view-applicants-btn"
              data-testid="view-applicants-btn-${job.id}"
              data-job-id="${job.id}"
            >
              Applicants
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-sm edit-job-btn"
              data-testid="edit-job-btn-${job.id}"
              data-job-id="${job.id}"
            >
              Edit
            </button>
            <button
              type="button"
              class="btn btn-danger btn-sm delete-job-btn"
              data-testid="delete-job-btn-${job.id}"
              data-job-id="${job.id}"
            >
              Delete
            </button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');

  jobsTbody.querySelectorAll('.view-applicants-btn').forEach((btn) => {
    btn.addEventListener('click', () => loadApplicants(Number(btn.dataset.jobId)));
  });

  jobsTbody.querySelectorAll('.edit-job-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const job = cachedJobs.find((item) => item.id === Number(btn.dataset.jobId));
      if (job) startEditingJob(job);
    });
  });

  jobsTbody.querySelectorAll('.delete-job-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const job = cachedJobs.find((item) => item.id === Number(btn.dataset.jobId));
      if (!job) return;
      openConfirmModal({
        title: 'Delete Job Posting',
        message: `Are you sure you want to delete "${job.title}"? All associated applications will also be removed.`,
        confirmLabel: 'Delete Job',
        onConfirm: async () => {
          await apiRequest(`/api/jobs/${job.id}`, { method: 'DELETE' });
          showToast('Job posting deleted.');
          applicantsSection.classList.add('hidden');
          await loadRecruiterJobs();
        }
      });
    });
  });
}

async function loadRecruiterJobs() {
  loadingEl.classList.remove('hidden');
  try {
    const data = await apiRequest('/api/jobs/mine');
    cachedJobs = data.jobs || [];
    renderJobsTable(cachedJobs);
  } catch (err) {
    showAlert(pageAlert, err.message || 'Unable to load posted jobs.');
  } finally {
    loadingEl.classList.add('hidden');
  }
}

jobForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearAlert(formAlert);

  const payloadOrError = validateFormFields();
  if (typeof payloadOrError === 'string') {
    showAlert(formAlert, payloadOrError);
    return;
  }

  const editingId = editingJobIdInput.value;
  saveJobBtn.disabled = true;

  try {
    if (editingId) {
      await apiRequest(`/api/jobs/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify(payloadOrError)
      });
      showToast('Job posting updated successfully!');
    } else {
      await apiRequest('/api/jobs', {
        method: 'POST',
        body: JSON.stringify(payloadOrError)
      });
      showToast('Job posting created successfully!');
    }
    resetJobForm();
    await loadRecruiterJobs();
  } catch (err) {
    showAlert(formAlert, err.message || 'Failed to save job posting.');
  } finally {
    saveJobBtn.disabled = false;
  }
});

cancelEditBtn.addEventListener('click', resetJobForm);
closeApplicantsBtn.addEventListener('click', () => {
  applicantsSection.classList.add('hidden');
});

async function init() {
  const user = await requireRoleGuard('recruiter');
  if (!user) return;
  renderNavbar('recruiter-dashboard');
  await loadRecruiterJobs();
}

init();
