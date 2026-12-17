"""Page Object for the Job Seeker Application Dashboard (/seeker-dashboard.html)."""
from selenium.webdriver.common.by import By

from .base_page import BasePage


class SeekerDashboardPage(BasePage):
    """Encapsulates application status table inspection for Job Seekers."""

    APPLICATIONS_TABLE = (By.CSS_SELECTOR, "[data-testid='applications-table']")

    def load(self):
        self.open("/seeker-dashboard.html")
        self.wait_visible(self.APPLICATIONS_TABLE)

    def get_application_status_by_job_title(self, job_title):
        self.wait_visible(self.APPLICATIONS_TABLE)
        rows = self.driver.find_elements(By.CSS_SELECTOR, "#applications-tbody tr")
        for row in rows:
            cells = row.find_elements(By.TAG_NAME, "td")
            if cells and job_title in cells[0].text:
                return cells[5].text.strip()
        return None
