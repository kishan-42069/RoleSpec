/**
 * Shared UI helpers for alerts, toast notifications, confirmation modals, and formatting.
 */

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatSalary(min, max) {
  const fmt = (n) => Number(n).toLocaleString('en-IN');
  return `INR ${fmt(min)} - ${fmt(max)}`;
}

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'Under Review':
      return 'badge-under-review';
    case 'Shortlisted':
      return 'badge-shortlisted';
    case 'Rejected':
      return 'badge-rejected';
    default:
      return 'badge-applied';
  }
}

export function showAlert(container, message, type = 'error') {
  if (!container) return;
  container.className = `alert alert-${type}`;
  container.textContent = message;
  container.setAttribute('role', 'alert');
  container.classList.remove('hidden');
}

export function clearAlert(container) {
  if (!container) return;
  container.textContent = '';
  container.classList.add('hidden');
}

export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }

  // Keep only the most recent toast visible so rapid sequential actions don't stack stale alerts.
  container.innerHTML = '';

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('data-testid', 'toast-notification');
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

/**
 * Displays an accessible confirmation modal and invokes onConfirm when confirmed.
 */
export function openConfirmModal({ title, message, confirmLabel = 'Confirm', onConfirm }) {
  const existing = document.getElementById('confirm-modal-backdrop');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'confirm-modal-backdrop';
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('data-testid', 'confirm-modal');
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'confirm-modal-title');

  backdrop.innerHTML = `
    <div class="modal-box">
      <h3 id="confirm-modal-title" style="margin-top: 0;">${escapeHtml(title)}</h3>
      <p style="color: var(--text-muted); margin-bottom: 0;">${escapeHtml(message)}</p>
      <div class="modal-actions">
        <button type="button" id="modal-cancel-btn" data-testid="modal-cancel-btn" class="btn btn-secondary">Cancel</button>
        <button type="button" id="modal-confirm-btn" data-testid="modal-confirm-btn" class="btn btn-danger">${escapeHtml(confirmLabel)}</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
  backdrop.querySelector('#modal-cancel-btn').addEventListener('click', close);
  backdrop.querySelector('#modal-confirm-btn').addEventListener('click', async () => {
    const btn = backdrop.querySelector('#modal-confirm-btn');
    btn.disabled = true;
    try {
      await onConfirm();
      close();
    } finally {
      btn.disabled = false;
    }
  });
}

export function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
