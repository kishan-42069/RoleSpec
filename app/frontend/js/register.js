/**
 * Registration page validation, live password strength checklist, and role selector sync.
 */
import { apiRequest, setSession } from './api.js';
import { renderNavbar } from './auth.js';
import { clearAlert, showAlert, showToast } from './ui.js';

renderNavbar('register');

const form = document.getElementById('register-form');
const nameInput = document.getElementById('register-name');
const emailInput = document.getElementById('register-email');
const passwordInput = document.getElementById('register-password');
const togglePasswordBtn = document.getElementById('toggle-register-password');
const roleSelect = document.getElementById('register-role');
const roleCards = document.querySelectorAll('[data-role-card]');
const strengthList = document.getElementById('password-strength-list');
const alertBox = document.getElementById('register-alert');
const submitBtn = document.getElementById('register-submit-btn');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

togglePasswordBtn.addEventListener('click', () => {
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  togglePasswordBtn.textContent = isHidden ? 'Hide' : 'Show';
});

function syncRoleCards(role) {
  roleCards.forEach((card) => {
    card.classList.toggle('selected', card.dataset.roleCard === role);
  });
}

roleCards.forEach((card) => {
  card.addEventListener('click', () => {
    roleSelect.value = card.dataset.roleCard;
    syncRoleCards(roleSelect.value);
  });
});

roleSelect.addEventListener('change', () => {
  syncRoleCards(roleSelect.value);
});

passwordInput.addEventListener('input', () => {
  const val = passwordInput.value;
  const checks = {
    length: val.length >= 8,
    case: /[a-z]/.test(val) && /[A-Z]/.test(val),
    digit: /\d/.test(val),
    special: /[^A-Za-z0-9]/.test(val)
  };
  strengthList.querySelectorAll('.strength-item').forEach((item) => {
    item.classList.toggle('met', Boolean(checks[item.dataset.rule]));
  });
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearAlert(alertBox);

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const role = roleSelect.value;

  if (!name || name.length < 2) {
    showAlert(alertBox, 'Full name must be at least 2 characters.');
    return;
  }
  if (!EMAIL_REGEX.test(email)) {
    showAlert(alertBox, 'Please enter a valid email address.');
    return;
  }
  if (!PASSWORD_REGEX.test(password)) {
    showAlert(
      alertBox,
      'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
    );
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating account...';

  try {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role })
    });
    setSession(data.token, data.user);
    showToast('Account created successfully!');
    window.location.href =
      data.user.role === 'recruiter' ? '/recruiter-dashboard.html' : '/jobs.html';
  } catch (err) {
    showAlert(alertBox, err.message || 'Registration failed.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create Account';
  }
});
