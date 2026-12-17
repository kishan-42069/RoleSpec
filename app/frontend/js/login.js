/**
 * Login page validation, password visibility toggle, demo quick-fill, and role redirection.
 */
import { apiRequest, setSession } from './api.js';
import { renderNavbar } from './auth.js';
import { clearAlert, showAlert, showToast } from './ui.js';

renderNavbar('login');

const form = document.getElementById('login-form');
const emailInput = document.getElementById('login-email');
const passwordInput = document.getElementById('login-password');
const togglePasswordBtn = document.getElementById('toggle-login-password');
const fillSeekerBtn = document.getElementById('fill-seeker-demo');
const fillRecruiterBtn = document.getElementById('fill-recruiter-demo');
const alertBox = document.getElementById('login-alert');
const submitBtn = document.getElementById('login-submit-btn');

const params = new URLSearchParams(window.location.search);
if (params.get('error') === 'auth_required') {
  showAlert(alertBox, 'Please sign in to access that page.', 'info');
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

togglePasswordBtn.addEventListener('click', () => {
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  togglePasswordBtn.textContent = isHidden ? 'Hide' : 'Show';
});

fillSeekerBtn.addEventListener('click', () => {
  emailInput.value = 'seeker@test.com';
  passwordInput.value = 'Seeker@123';
  clearAlert(alertBox);
});

fillRecruiterBtn.addEventListener('click', () => {
  emailInput.value = 'recruiter@test.com';
  passwordInput.value = 'Recruiter@123';
  clearAlert(alertBox);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearAlert(alertBox);

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showAlert(alertBox, 'Email and password are required.');
    return;
  }
  if (!EMAIL_REGEX.test(email)) {
    showAlert(alertBox, 'Please enter a valid email address.');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Signing in...';

  try {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setSession(data.token, data.user);
    showToast('Signed in successfully!');
    window.location.href =
      data.user.role === 'recruiter' ? '/recruiter-dashboard.html' : '/jobs.html';
  } catch (err) {
    showAlert(alertBox, err.message || 'Invalid email or password.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign In';
  }
});
