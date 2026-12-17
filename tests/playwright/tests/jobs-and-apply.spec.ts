import path from 'path';
import { test, expect } from '../fixtures/portal.fixture';

const VALID_RESUME = path.resolve(__dirname, '../fixtures/sample_resume.pdf');
const INVALID_RESUME = path.resolve(__dirname, '../fixtures/sample_bad.exe');

test.describe('Job Search, Application & Network Interception (TC-05 to TC-10, TC-14, TC-15)', () => {
  test('TC-05: Keyword search and multi-filter job listing', async ({ jobsPage }) => {
    await jobsPage.goto();
    await jobsPage.searchJobs({
      keyword: 'QA',
      location: 'Bengaluru',
      jobType: 'Full-time',
      minSalary: '500000',
    });

    const matchingCard = jobsPage.jobCards.filter({ hasText: 'QA Automation Engineer' }).first();
    await expect(matchingCard).toBeVisible();
    await expect(matchingCard).toContainText('Bengaluru');
  });

  test('TC-06: Empty search results display No jobs found state', async ({ jobsPage }) => {
    await jobsPage.goto();
    await jobsPage.searchJobs({ keyword: 'ZZZZ_NonExistentJob_999' });

    await expect(jobsPage.emptyState).toBeVisible();
    await expect(jobsPage.emptyState).toContainText('No jobs found');
  });

  test('TC-07, TC-09, TC-10: Apply with PDF, prevent duplicates, and track on dashboard', async ({
    page,
    loginPage,
    jobDetailPage,
    seekerDashboardPage,
    tempJob,
  }) => {
    await loginPage.goto();
    await loginPage.login('seeker@test.com', 'Seeker@123');
    await expect(page).toHaveURL(/\/jobs\.html/);

    // TC-07: Valid PDF application
    await jobDetailPage.goto(tempJob.id);
    await jobDetailPage.submitApplication(
      'Strong Playwright and TypeScript automation background.',
      VALID_RESUME
    );
    await expect(jobDetailPage.toast).toContainText(/submitted/i);
    await expect(jobDetailPage.alreadyAppliedBanner).toBeVisible();

    // TC-09: Duplicate application prevented on revisit
    await jobDetailPage.goto(tempJob.id);
    await expect(jobDetailPage.alreadyAppliedBanner).toBeVisible();

    // TC-10: Seeker dashboard shows Applied status
    await seekerDashboardPage.goto();
    const row = seekerDashboardPage.rowByJobTitle(tempJob.title);
    await expect(row).toBeVisible();
    await expect(row).toContainText('Applied');
  });

  test('TC-08: Reject invalid .exe resume file upload', async ({ page, loginPage, jobDetailPage, tempJob }) => {
    await loginPage.goto();
    await loginPage.login('seeker@test.com', 'Seeker@123');
    await expect(page).toHaveURL(/\/jobs\.html/);

    await jobDetailPage.goto(tempJob.id);
    await jobDetailPage.submitApplication(
      'Testing client-side and server-side rejection of invalid file formats.',
      INVALID_RESUME
    );
    await expect(jobDetailPage.applyAlert).toContainText(/only pdf and docx/i);
  });

  test('TC-15: Network interception mocks failed job fetch and verifies error UI + retry', async ({
    page,
    jobsPage,
  }) => {
    await page.route('**/api/jobs*', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Simulated server failure fetching jobs.' }),
      });
    });

    await page.goto('/jobs.html');
    await expect(jobsPage.spinner).toBeHidden();
    await expect(jobsPage.errorBanner).toBeVisible();
    await expect(jobsPage.errorBanner).toContainText('Simulated server failure fetching jobs.');

    // Restore network and verify Retry recovers cleanly
    await page.unroute('**/api/jobs*');
    await jobsPage.retryBtn.click();
    await expect(jobsPage.spinner).toBeHidden();
    await expect(jobsPage.errorBanner).toBeHidden();
    await expect(jobsPage.jobCards.first()).toBeVisible();
  });
});
