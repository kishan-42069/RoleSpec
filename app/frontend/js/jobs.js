/**
 * Interactive job explorer with type pills, filter chips, master-detail preview, and error UI.
 */
import { apiRequest } from './api.js';
import { renderNavbar } from './auth.js';
import { delay, escapeHtml, formatSalary, showAlert } from './ui.js';

renderNavbar('jobs');

const filterForm = document.getElementById('job-filter-form');
const keywordInput = document.getElementById('filter-keyword');
const locationInput = document.getElementById('filter-location');
const typeSelect = document.getElementById('filter-type');
const minSalaryInput = document.getElementById('filter-min-salary');
const maxSalaryInput = document.getElementById('filter-max-salary');
const typePills = document.querySelectorAll('[data-type-pill]');
const chipsContainer = document.getElementById('active-filter-chips');
const clearBtn = document.getElementById('clear-filters-btn');
const emptyResetBtn = document.getElementById('empty-reset-btn');
const retryBtn = document.getElementById('retry-jobs-btn');

const resultCountEl = document.getElementById('jobs-result-count');
const pageAlert = document.getElementById('page-alert');
const spinner = document.getElementById('loading-spinner');
const errorBanner = document.getElementById('jobs-error-banner');
const errorText = document.getElementById('jobs-error-text');
const emptyState = document.getElementById('jobs-empty-state');
const jobsLayout = document.getElementById('jobs-layout');
const jobsGrid = document.getElementById('jobs-grid');

const previewPanel = document.getElementById('job-preview-panel');
const closePreviewBtn = document.getElementById('close-preview-btn');

let loadedJobs = [];
let selectedJobId = null;

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('error') === 'unauthorized') {
  showAlert(pageAlert, 'Access denied: you do not have permission to view that page.', 'error');
}
if (urlParams.get('q')) keywordInput.value = urlParams.get('q');
if (urlParams.get('type')) typeSelect.value = urlParams.get('type');

function syncTypePills() {
  typePills.forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.typePill === typeSelect.value);
  });
}

function renderActiveChips() {
  const chips = [];
  if (keywordInput.value.trim()) chips.push({ key: 'q', label: `Keyword: ${keywordInput.value.trim()}` });
  if (locationInput.value.trim()) chips.push({ key: 'location', label: `Location: ${locationInput.value.trim()}` });
  if (typeSelect.value) chips.push({ key: 'type', label: `Type: ${typeSelect.value}` });
  if (minSalaryInput.value.trim()) chips.push({ key: 'minSalary', label: `Min: INR ${Number(minSalaryInput.value).toLocaleString('en-IN')}` });
  if (maxSalaryInput.value.trim()) chips.push({ key: 'maxSalary', label: `Max: INR ${Number(maxSalaryInput.value).toLocaleString('en-IN')}` });

  if (chips.length === 0) {
    chipsContainer.innerHTML = '';
    chipsContainer.classList.add('hidden');
    return;
  }

  chipsContainer.classList.remove('hidden');
  chipsContainer.innerHTML = chips
    .map(
      (chip) => `
      <span class="filter-chip">
        ${escapeHtml(chip.label)}
        <button type="button" data-clear-key="${chip.key}" aria-label="Remove ${escapeHtml(chip.label)}">&times;</button>
      </span>
    `
    )
    .join('');

  chipsContainer.querySelectorAll('[data-clear-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.clearKey;
      if (key === 'q') keywordInput.value = '';
      if (key === 'location') locationInput.value = '';
      if (key === 'type') typeSelect.value = '';
      if (key === 'minSalary') minSalaryInput.value = '';
      if (key === 'maxSalary') maxSalaryInput.value = '';
      syncTypePills();
      fetchJobs();
    });
  });
}

function buildQueryString() {
  const params = new URLSearchParams();
  if (keywordInput.value.trim()) params.set('q', keywordInput.value.trim());
  if (locationInput.value.trim()) params.set('location', locationInput.value.trim());
  if (typeSelect.value) params.set('type', typeSelect.value);
  if (minSalaryInput.value.trim()) params.set('minSalary', minSalaryInput.value.trim());
  if (maxSalaryInput.value.trim()) params.set('maxSalary', maxSalaryInput.value.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

function showPreview(job) {
  selectedJobId = job.id;
  document.getElementById('preview-type').textContent = job.job_type;
  document.getElementById('preview-title').textContent = job.title;
  document.getElementById('preview-meta').textContent = `${job.company} • ${job.location}`;
  document.getElementById('preview-salary').textContent = formatSalary(job.salary_min, job.salary_max);
  document.getElementById('preview-description').textContent = job.description;
  document.getElementById('preview-apply-link').href = `/job-detail.html?id=${job.id}`;

  previewPanel.classList.remove('hidden');
  jobsLayout.classList.remove('no-preview');

  jobsGrid.querySelectorAll('.job-card').forEach((card) => {
    card.classList.toggle('selected', Number(card.dataset.jobId) === job.id);
  });
}

function hidePreview() {
  selectedJobId = null;
  previewPanel.classList.add('hidden');
  jobsLayout.classList.add('no-preview');
  jobsGrid.querySelectorAll('.job-card').forEach((card) => card.classList.remove('selected'));
}

function renderJobs(jobs) {
  jobsGrid.innerHTML = jobs
    .map(
      (job) => `
      <article
        class="card job-card ${selectedJobId === job.id ? 'selected' : ''}"
        data-testid="job-card-${job.id}"
        data-job-id="${job.id}"
      >
        <div>
          <div class="job-card-head">
            <div style="display: flex; gap: 0.7rem; align-items: flex-start;">
              <span class="company-monogram" aria-hidden="true">${escapeHtml(job.company.slice(0, 2).toUpperCase())}</span>
              <div>
                <h3>${escapeHtml(job.title)}</h3>
                <p class="job-meta">${escapeHtml(job.company)} &bull; ${escapeHtml(job.location)}</p>
              </div>
            </div>
            <span class="badge badge-type">${escapeHtml(job.job_type)}</span>
          </div>
          <p class="job-salary" style="margin: 0.75rem 0 0.45rem;">${formatSalary(job.salary_min, job.salary_max)}</p>
          <p style="color: var(--text-muted); font-size: 0.88rem; margin: 0;">
            ${escapeHtml(job.description.slice(0, 115))}${job.description.length > 115 ? '...' : ''}
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; align-items: center;">
          <a
            href="/job-detail.html?id=${job.id}"
            id="view-job-${job.id}"
            data-testid="view-job-btn-${job.id}"
            class="btn btn-primary btn-sm"
          >
            View Details
          </a>
          <button type="button" class="btn btn-secondary btn-sm preview-trigger-btn" data-preview-id="${job.id}">
            Quick Preview
          </button>
        </div>
      </article>
    `
    )
    .join('');

  jobsGrid.querySelectorAll('.job-card').forEach((card) => {
    card.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      const job = loadedJobs.find((item) => item.id === Number(card.dataset.jobId));
      if (job) showPreview(job);
    });
  });
}

async function fetchJobs() {
  syncTypePills();
  renderActiveChips();
  jobsGrid.innerHTML = '';
  hidePreview();
  emptyState.classList.add('hidden');
  errorBanner.classList.add('hidden');
  spinner.classList.remove('hidden');

  try {
    // Brief minimum spinner duration ensures loading state transitions are observable in E2E tests.
    const [data] = await Promise.all([
      apiRequest(`/api/jobs${buildQueryString()}`),
      delay(150)
    ]);

    loadedJobs = data.jobs || [];
    resultCountEl.textContent =
      loadedJobs.length === 1 ? 'Showing 1 open role' : `Showing ${loadedJobs.length} open roles`;

    if (loadedJobs.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }
    renderJobs(loadedJobs);
  } catch (err) {
    resultCountEl.textContent = 'Unable to load roles';
    errorText.textContent = err.message || 'Unable to load jobs. Please try again.';
    errorBanner.classList.remove('hidden');
  } finally {
    spinner.classList.add('hidden');
  }
}

function resetFilters() {
  filterForm.reset();
  fetchJobs();
}

typePills.forEach((pill) => {
  pill.addEventListener('click', () => {
    typeSelect.value = pill.dataset.typePill;
    fetchJobs();
  });
});

typeSelect.addEventListener('change', syncTypePills);
closePreviewBtn.addEventListener('click', hidePreview);

filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  fetchJobs();
});

clearBtn.addEventListener('click', resetFilters);
emptyResetBtn.addEventListener('click', resetFilters);
retryBtn.addEventListener('click', fetchJobs);

fetchJobs();
