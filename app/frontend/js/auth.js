/**
 * Navigation rendering, session verification, and role-based route protection for RoleSpec.
 */
import { apiRequest, clearSession, getStoredUser, getToken, setSession } from './api.js';
import { escapeHtml } from './ui.js';

export function logout() {
  clearSession();
  window.location.href = '/login.html';
}

/**
 * Renders the shared top navigation bar based on current authentication state and role.
 */
export function renderNavbar(activePage = '') {
  const header = document.getElementById('navbar');
  if (!header) return;

  const user = getStoredUser();
  const isLoggedIn = Boolean(getToken() && user);

  const dashboardLink =
    user && user.role === 'recruiter'
      ? `<a href="/recruiter-dashboard.html" data-testid="nav-recruiter-dashboard" class="nav-link ${activePage === 'recruiter-dashboard' ? 'active' : ''}">Recruiter Workspace</a>`
      : isLoggedIn
        ? `<a href="/seeker-dashboard.html" data-testid="nav-seeker-dashboard" class="nav-link ${activePage === 'seeker-dashboard' ? 'active' : ''}">My Applications</a>`
        : '';

  const authLinks = isLoggedIn
    ? `
      <span class="nav-user" data-testid="nav-user-info">${escapeHtml(user.name)} (${escapeHtml(user.role)})</span>
      <button type="button" id="logout-btn" data-testid="logout-btn" class="btn btn-secondary btn-sm">Logout</button>
    `
    : `
      <a href="/login.html" data-testid="nav-login" class="nav-link ${activePage === 'login' ? 'active' : ''}">Login</a>
      <a href="/register.html" data-testid="nav-register" class="btn btn-primary btn-sm">Register</a>
    `;

  header.innerHTML = `
    <nav class="navbar" aria-label="Primary Navigation">
      <div class="navbar-inner">
        <a href="/index.html" class="brand" data-testid="nav-brand">
          <span class="brand-mark" aria-hidden="true">RS</span>
          <span>RoleSpec</span>
        </a>
        <div class="nav-links">
          <a href="/jobs.html" data-testid="nav-jobs" class="nav-link ${activePage === 'jobs' ? 'active' : ''}">Browse Jobs</a>
          ${dashboardLink}
          ${authLinks}
        </div>
      </div>
    </nav>
  `;

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }
}

/**
 * Verifies the stored session against /api/auth/me and enforces expected role access.
 */
export async function requireRoleGuard(expectedRole) {
  const token = getToken();
  if (!token) {
    window.location.href = '/login.html?error=auth_required';
    return null;
  }

  try {
    const data = await apiRequest('/api/auth/me');
    setSession(token, data.user);
    if (expectedRole && data.user.role !== expectedRole) {
      const target =
        data.user.role === 'recruiter'
          ? '/recruiter-dashboard.html?error=unauthorized'
          : '/jobs.html?error=unauthorized';
      window.location.href = target;
      return null;
    }
    return data.user;
  } catch {
    clearSession();
    window.location.href = '/login.html?error=auth_required';
    return null;
  }
}
