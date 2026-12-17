"""Page Object for Job Details & Application submission (/job-detail.html)."""
from selenium.webdriver.common.by import By

from .base_page import BasePage


class JobDetailPage(BasePage):
    """Encapsulates job detail inspection and resume upload application actions."""

    JOB_TITLE = (By.CSS_SELECTOR, "[data-testid='job-detail-title']")
    COVER_NOTE = (By.CSS_SELECTOR, "[data-testid='cover-note']")
    RESUME_UPLOAD = (By.CSS_SELECTOR, "[data-testid='resume-upload']")
    APPLY_SUBMIT_BTN = (By.CSS_SELECTOR, "[data-testid='apply-submit-btn']")
    APPLY_ALERT = (By.CSS_SELECTOR, "[data-testid='apply-alert']")
    ALREADY_APPLIED_BANNER = (By.CSS_SELECTOR, "[data-testid='already-applied-banner']")

    def load(self, job_id):
        self.open(f"/job-detail.html?id={job_id}")
        self.wait_visible(self.JOB_TITLE)

    def submit_application(self, cover_note, resume_file_path):
        self.fill(self.COVER_NOTE, cover_note)
        file_input = self.wait_visible(self.RESUME_UPLOAD)
        self.scroll_into_center(file_input)
        file_input.send_keys(str(resume_file_path))
        self.click(self.APPLY_SUBMIT_BTN)

    def get_apply_alert_text(self):
        return self.get_text(self.APPLY_ALERT)

    def is_already_applied_visible(self):
        return self.wait_visible(self.ALREADY_APPLIED_BANNER).is_displayed()
