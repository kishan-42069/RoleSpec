import { test as base, expect } from '@playwright/test';
import { LoginPage, RegisterPage } from '../pages/auth.page';
import { JobsPage } from '../pages/jobs.page';
import { JobDetailPage } from '../pages/job-detail.page';
import { SeekerDashboardPage } from '../pages/seeker-dashboard.page';
import { RecruiterDashboardPage } from '../pages/recruiter-dashboard.page';

export interface TempJob {
  id: number;
  title: string;
}

type PortalFixtures = {
  loginPage: LoginPage;
  registerPage: RegisterPage;
  jobsPage: JobsPage;
  jobDetailPage: JobDetailPage;
  seekerDashboardPage: SeekerDashboardPage;
  recruiterDashboardPage: RecruiterDashboardPage;
  tempJob: TempJob;
};

/** Reusable Playwright fixtures providing Page Objects and isolated API-seeded temp jobs. */
export const test = base.extend<PortalFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },
  jobsPage: async ({ page }, use) => {
    await use(new JobsPage(page));
  },
  jobDetailPage: async ({ page }, use) => {
    await use(new JobDetailPage(page));
  },
  seekerDashboardPage: async ({ page }, use) => {
    await use(new SeekerDashboardPage(page));
  },
  recruiterDashboardPage: async ({ page }, use) => {
    await use(new RecruiterDashboardPage(page));
  },
  tempJob: async ({ request }, use) => {
    const loginRes = await request.post('/api/auth/login', {
      data: { email: 'recruiter@test.com', password: 'Recruiter@123' },
    });
    expect(loginRes.ok()).toBeTruthy();
    const { token } = await loginRes.json();

    const uniqueTitle = `SDET Specialist ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const createRes = await request.post('/api/jobs', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: uniqueTitle,
        company: 'PlaywrightTest Corp',
        location: 'Bengaluru',
        job_type: 'Full-time',
        salary_min: 1000000,
        salary_max: 1600000,
        description: 'Automated cross-browser testing role for Playwright validation.',
      },
    });
    expect(createRes.ok()).toBeTruthy();
    const { job } = await createRes.json();

    await use({ id: job.id, title: job.title });

    await request.delete(`/api/jobs/${job.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
});

export { expect };
