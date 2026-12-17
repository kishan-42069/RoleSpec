import { Locator, Page } from '@playwright/test';

/** Page Object for /seeker-dashboard.html tracking submitted application statuses. */
export class SeekerDashboardPage {
  readonly applicationsTable: Locator;

  constructor(private readonly page: Page) {
    this.applicationsTable = page.getByTestId('applications-table');
  }

  async goto() {
    await this.page.goto('/seeker-dashboard.html');
    await this.applicationsTable.waitFor({ state: 'visible' });
  }

  rowByJobTitle(jobTitle: string): Locator {
    return this.page.locator('#applications-tbody tr', { hasText: jobTitle });
  }
}
