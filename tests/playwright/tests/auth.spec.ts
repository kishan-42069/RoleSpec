import { test, expect } from '../fixtures/portal.fixture';

test.describe('Authentication & Authorization (TC-01 to TC-04)', () => {
  test('TC-01: Valid login and session persistence across reload', async ({ page, loginPage, jobsPage }) => {
    await loginPage.goto();
    await loginPage.login('seeker@test.com', 'Seeker@123');
    await expect(page).toHaveURL(/\/jobs\.html/);

    await page.reload();
    await expect(jobsPage.spinner).toBeHidden();
    await expect(page.getByTestId('nav-user-info')).toContainText('seeker');

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login\.html/);

    await loginPage.login('recruiter@test.com', 'Recruiter@123');
    await expect(page).toHaveURL(/\/recruiter-dashboard\.html/);
  });

  test('TC-02: Invalid login credentials and required field validation', async ({ loginPage }) => {
    await loginPage.goto();

    await loginPage.login('', '');
    await expect(loginPage.alertBox).toContainText(/required/i);

    await loginPage.login('bad-email', 'SomePass@1');
    await expect(loginPage.alertBox).toContainText(/valid email/i);

    await loginPage.login('seeker@test.com', 'WrongPass@999');
    await expect(loginPage.alertBox).toContainText(/invalid email or password/i);
  });

  test('TC-03: Registration password strength validation and valid registration', async ({ page, registerPage }) => {
    await registerPage.goto();

    await registerPage.register('Test Candidate', 'candidate@example.com', 'weak', 'seeker');
    await expect(registerPage.alertBox).toContainText(/at least 8 characters/i);

    const uniqueEmail = `pw_seeker_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@example.com`;
    await registerPage.register('Test Candidate', uniqueEmail, 'StrongPass@1', 'seeker');
    await expect(page).toHaveURL(/\/jobs\.html/);
  });

  test('TC-04: Unauthorized route redirection and secure logout', async ({ page, loginPage, jobsPage }) => {
    await loginPage.goto();
    await loginPage.login('seeker@test.com', 'Seeker@123');
    await expect(page).toHaveURL(/\/jobs\.html/);

    await page.goto('/recruiter-dashboard.html');
    await expect(page).toHaveURL(/\/jobs\.html\?error=unauthorized/);
    await expect(jobsPage.pageAlert).toContainText(/access denied/i);

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login\.html/);

    await page.goto('/seeker-dashboard.html');
    await expect(page).toHaveURL(/\/login\.html/);
  });
});
