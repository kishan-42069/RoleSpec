import path from 'path';
import { test, expect } from '../fixtures/portal.fixture';

const VALID_RESUME = path.resolve(__dirname, '../fixtures/sample_resume.pdf');

test.describe('Recruiter Job CRUD & Applicant Status Management (TC-11 to TC-14)', () => {
  test('TC-11 & TC-12: Job form validation, create, edit, and delete with confirmation modal', async ({
    page,
    loginPage,
    recruiterDashboardPage,
  }) => {
    await loginPage.goto();
    await loginPage.login('recruiter@test.com', 'Recruiter@123');
    await expect(page).toHaveURL(/\/recruiter-dashboard\.html/);

    // TC-11: Invalid salary range validation
    await recruiterDashboardPage.fillAndSaveJob({
      title: 'Invalid Salary Role',
      company: 'TestCorp',
      location: 'Pune',
      jobType: 'Full-time',
      salaryMin: 2000000,
      salaryMax: 1000000,
      description: 'Minimum salary intentionally exceeds maximum salary.',
    });
    await expect(recruiterDashboardPage.formAlert).toContainText(/cannot exceed/i);

    // TC-11: Valid job creation
    const uniqueTitle = `PW QA Architect ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await recruiterDashboardPage.fillAndSaveJob({
      title: uniqueTitle,
      company: 'PlaywrightWorks',
      location: 'Remote',
      jobType: 'Remote',
      salaryMin: 1400000,
      salaryMax: 2100000,
      description: 'Architect cross-browser Playwright test frameworks and CI pipelines.',
    });
    await expect(recruiterDashboardPage.toast).toContainText(/created/i);
    await expect(recruiterDashboardPage.jobRowByTitle(uniqueTitle)).toBeVisible();

    // TC-12: Edit and delete via confirmation modal
    const updatedTitle = `${uniqueTitle} Edited`;
    await recruiterDashboardPage.editJobByTitle(uniqueTitle, updatedTitle, 2300000);
    await expect(recruiterDashboardPage.toast).toContainText(/updated/i);
    await expect(recruiterDashboardPage.jobRowByTitle(updatedTitle)).toBeVisible();

    await recruiterDashboardPage.deleteJobWithModal(updatedTitle);
    await expect(recruiterDashboardPage.toast).toContainText(/deleted/i);
    await expect(recruiterDashboardPage.jobRowByTitle(updatedTitle)).toHaveCount(0);
  });

  test('TC-13: Recruiter updates applicant status and seeker sees updated status', async ({
    page,
    loginPage,
    jobDetailPage,
    recruiterDashboardPage,
    seekerDashboardPage,
    tempJob,
  }) => {
    // Seeker submits application
    await loginPage.goto();
    await loginPage.login('seeker@test.com', 'Seeker@123');
    await expect(page).toHaveURL(/\/jobs\.html/);

    await jobDetailPage.goto(tempJob.id);
    await jobDetailPage.submitApplication(
      'Submitting application for recruiter status workflow test.',
      VALID_RESUME
    );
    await expect(jobDetailPage.toast).toContainText(/submitted/i);

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login\.html/);

    // Recruiter updates status to Shortlisted
    await loginPage.login('recruiter@test.com', 'Recruiter@123');
    await expect(page).toHaveURL(/\/recruiter-dashboard\.html/);

    await recruiterDashboardPage.openApplicants(tempJob.id);
    await recruiterDashboardPage.updateFirstApplicantStatus('Shortlisted');
    await expect(recruiterDashboardPage.toast).toContainText(/shortlisted/i);

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login\.html/);

    // Seeker verifies updated status on dashboard
    await loginPage.login('seeker@test.com', 'Seeker@123');
    await expect(page).toHaveURL(/\/jobs\.html/);

    await seekerDashboardPage.goto();
    const row = seekerDashboardPage.rowByJobTitle(tempJob.title);
    await expect(row).toContainText('Shortlisted');
  });
});
