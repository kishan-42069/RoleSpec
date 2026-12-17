import { Locator, Page, expect } from '@playwright/test';

/** Page Object for /jobs.html supporting multi-filter search, spinner, empty state, and error UI. */
export class JobsPage {
  readonly keywordInput: Locator;
  readonly locationInput: Locator;
  readonly typeSelect: Locator;
  readonly minSalaryInput: Locator;
  readonly maxSalaryInput: Locator;
  readonly searchBtn: Locator;
  readonly clearBtn: Locator;
  readonly spinner: Locator;
  readonly emptyState: Locator;
  readonly errorBanner: Locator;
  readonly retryBtn: Locator;
  readonly pageAlert: Locator;
  readonly jobCards: Locator;

  constructor(private readonly page: Page) {
    this.keywordInput = page.getByLabel('Keyword', { exact: true });
    this.locationInput = page.getByLabel('Location', { exact: true });
    this.typeSelect = page.getByLabel('Job Type', { exact: true });
    this.minSalaryInput = page.getByLabel('Min Salary (INR)', { exact: true });
    this.maxSalaryInput = page.getByLabel('Max Salary (INR)', { exact: true });
    this.searchBtn = page.getByRole('button', { name: 'Search Jobs' });
    this.clearBtn = page.getByRole('button', { name: 'Clear Filters' });
    this.spinner = page.getByTestId('loading-spinner');
    this.emptyState = page.getByTestId('empty-state');
    this.errorBanner = page.getByTestId('error-banner');
    this.retryBtn = page.getByRole('button', { name: 'Retry' });
    this.pageAlert = page.getByTestId('page-alert');
    this.jobCards = page.locator('.job-card');
  }

  async goto() {
    await this.page.goto('/jobs.html');
    await expect(this.spinner).toBeHidden();
  }

  async searchJobs(filters: {
    keyword?: string;
    location?: string;
    jobType?: string;
    minSalary?: string;
    maxSalary?: string;
  }) {
    await this.keywordInput.fill(filters.keyword ?? '');
    await this.locationInput.fill(filters.location ?? '');
    await this.typeSelect.selectOption(filters.jobType ?? '');
    await this.minSalaryInput.fill(filters.minSalary ?? '');
    await this.maxSalaryInput.fill(filters.maxSalary ?? '');
    await this.searchBtn.click();
    await expect(this.spinner).toBeHidden();
  }
}
