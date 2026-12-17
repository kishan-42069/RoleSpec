import { Locator, Page } from '@playwright/test';

/** Page Object for /job-detail.html handling job inspection and resume application submission. */
export class JobDetailPage {
  readonly title: Locator;
  readonly coverNoteInput: Locator;
  readonly resumeInput: Locator;
  readonly applySubmitBtn: Locator;
  readonly applyAlert: Locator;
  readonly alreadyAppliedBanner: Locator;
  readonly toast: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('job-detail-title');
    this.coverNoteInput = page.getByLabel('Cover Note', { exact: true });
    this.resumeInput = page.getByLabel('Resume (PDF or DOCX, max 5 MB)', { exact: true });
    this.applySubmitBtn = page.getByRole('button', { name: 'Submit Application' });
    this.applyAlert = page.getByTestId('apply-alert');
    this.alreadyAppliedBanner = page.getByTestId('already-applied-banner');
    this.toast = page.getByTestId('toast-notification');
  }

  async goto(jobId: number) {
    await this.page.goto(`/job-detail.html?id=${jobId}`);
    await this.title.waitFor({ state: 'visible' });
  }

  async submitApplication(coverNote: string, resumePath: string) {
    await this.coverNoteInput.fill(coverNote);
    await this.resumeInput.setInputFiles(resumePath);
    await this.applySubmitBtn.click();
  }
}
