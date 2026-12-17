import { Locator, Page, expect } from '@playwright/test';

/** Page Object for /recruiter-dashboard.html covering job CRUD, modal confirmation, and applicants. */
export class RecruiterDashboardPage {
  readonly titleInput: Locator;
  readonly companyInput: Locator;
  readonly locationInput: Locator;
  readonly typeSelect: Locator;
  readonly salaryMinInput: Locator;
  readonly salaryMaxInput: Locator;
  readonly descriptionInput: Locator;
  readonly saveJobBtn: Locator;
  readonly formAlert: Locator;
  readonly jobsTable: Locator;
  readonly confirmModal: Locator;
  readonly modalConfirmBtn: Locator;
  readonly applicantsSection: Locator;
  readonly toast: Locator;

  constructor(private readonly page: Page) {
    this.titleInput = page.getByLabel('Job Title', { exact: true });
    this.companyInput = page.getByLabel('Company', { exact: true });
    this.locationInput = page.getByLabel('Location', { exact: true });
    this.typeSelect = page.getByLabel('Job Type', { exact: true });
    this.salaryMinInput = page.getByLabel('Minimum Salary (INR)', { exact: true });
    this.salaryMaxInput = page.getByLabel('Maximum Salary (INR)', { exact: true });
    this.descriptionInput = page.getByLabel('Job Description', { exact: true });
    this.saveJobBtn = page.getByTestId('save-job-btn');
    this.formAlert = page.getByTestId('job-form-alert');
    this.jobsTable = page.getByTestId('recruiter-jobs-table');
    this.confirmModal = page.getByRole('dialog');
    this.modalConfirmBtn = page.getByTestId('modal-confirm-btn');
    this.applicantsSection = page.getByTestId('applicants-section');
    this.toast = page.getByTestId('toast-notification');
  }

  async goto() {
    await this.page.goto('/recruiter-dashboard.html');
    await this.titleInput.waitFor({ state: 'visible' });
  }

  async fillAndSaveJob(job: {
    title: string;
    company: string;
    location: string;
    jobType: 'Full-time' | 'Internship' | 'Remote';
    salaryMin: number;
    salaryMax: number;
    description: string;
  }) {
    await this.titleInput.fill(job.title);
    await this.companyInput.fill(job.company);
    await this.locationInput.fill(job.location);
    await this.typeSelect.selectOption(job.jobType);
    await this.salaryMinInput.fill(String(job.salaryMin));
    await this.salaryMaxInput.fill(String(job.salaryMax));
    await this.descriptionInput.fill(job.description);
    await this.saveJobBtn.click();
  }

  jobRowByTitle(title: string): Locator {
    return this.page.locator('#recruiter-jobs-tbody tr', { hasText: title });
  }

  async editJobByTitle(currentTitle: string, newTitle: string, newSalaryMax: number) {
    const row = this.jobRowByTitle(currentTitle);
    await row.getByRole('button', { name: 'Edit' }).click();
    await this.titleInput.fill(newTitle);
    await this.salaryMaxInput.fill(String(newSalaryMax));
    await this.saveJobBtn.click();
  }

  async deleteJobWithModal(title: string) {
    const row = this.jobRowByTitle(title);
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(this.confirmModal).toBeVisible();
    await this.modalConfirmBtn.click();
    await expect(this.confirmModal).toBeHidden();
  }

  async openApplicants(jobId: number) {
    await this.page.getByTestId(`view-applicants-btn-${jobId}`).click();
    await expect(this.applicantsSection).toBeVisible();
  }

  async updateFirstApplicantStatus(status: 'Applied' | 'Under Review' | 'Shortlisted' | 'Rejected') {
    const select = this.page.locator('#applicants-tbody select.status-select').first();
    await select.selectOption(status);
  }
}
