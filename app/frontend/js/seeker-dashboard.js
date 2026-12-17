/**
 * Job Seeker dashboard with KPI counters, interactive status filter tabs, and tracking table.
 */
import { apiRequest } from './api.js';
import { renderNavbar, requireRoleGuard } from './auth.js';
import { escapeHtml, getStatusBadgeClass, showAlert } from './ui.js';

renderNavbar('seeker-dashboard');

const loadingEl = document.getElementById('seeker-loading');
const alertEl = document.getElementById('seeker-alert');
const emptyEl = document.getElementById('seeker-empty');
const tabsEl = document.getElementById('seeker-tabs');
const cardEl = document.getElementById('applications-card');
const tbody = document.getElementById('applications-tbody');

let allApplications = [];
let activeFilter = 'ALL';

function updateKpis(applications) {
  document.getElementById('kpi-seeker-total').textContent = String(applications.length);
  document.getElementById('kpi-seeker-review').textContent = String(
    applications.filter((a) => a.status === 'Under Review').length
  );
  document.getElementById('kpi-seeker-shortlisted').textContent = String(
    applications.filter((a) => a.status === 'Shortlisted').length
  );
}

function renderTable() {
  const filtered =
    activeFilter === 'ALL'
      ? allApplications
      : allApplications.filter((app) => app.status === activeFilter);

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">
          No applications with status "${escapeHtml(activeFilter)}".
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (app) => `
      <tr data-testid="application-row-${app.id}">
        <td>
          <a href="/job-detail.html?id=${app.job_id}" data-testid="application-job-link-${app.job_id}" style="font-weight: 600;">
            ${escapeHtml(app.job_title)}
          </a>
        </td>
        <td>${escapeHtml(app.company)}</td>
        <td>${escapeHtml(app.location)}</td>
        <td><span class="badge badge-type">${escapeHtml(app.job_type)}</span></td>
        <td>${escapeHtml(app.resume_filename)}</td>
        <td>
          <span
            class="badge ${getStatusBadgeClass(app.status)}"
            data-testid="application-status-${app.id}"
          >
            ${escapeHtml(app.status)}
          </span>
        </td>
      </tr>
    `
    )
    .join('');
}

tabsEl.querySelectorAll('[data-status-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.statusTab;
    tabsEl.querySelectorAll('[data-status-tab]').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.statusTab === activeFilter);
    });
    renderTable();
  });
});

async function init() {
  const user = await requireRoleGuard('seeker');
  if (!user) return;
  renderNavbar('seeker-dashboard');

  try {
    const data = await apiRequest('/api/applications/me');
    allApplications = data.applications || [];
    updateKpis(allApplications);

    if (allApplications.length === 0) {
      emptyEl.classList.remove('hidden');
      return;
    }

    tabsEl.classList.remove('hidden');
    cardEl.classList.remove('hidden');
    renderTable();
  } catch (err) {
    showAlert(alertEl, err.message || 'Unable to load applications.');
  } finally {
    loadingEl.classList.add('hidden');
  }
}

init();
