"""Page Object for the Recruiter Dashboard (/recruiter-dashboard.html)."""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select

from .base_page import BasePage


class RecruiterDashboardPage(BasePage):
    """Encapsulates recruiter job CRUD, delete confirmation modal, and applicant status updates."""

    TITLE_INPUT = (By.CSS_SELECTOR, "[data-testid='job-title-input']")
    COMPANY_INPUT = (By.CSS_SELECTOR, "[data-testid='job-company-input']")
    LOCATION_INPUT = (By.CSS_SELECTOR, "[data-testid='job-location-input']")
    TYPE_SELECT = (By.CSS_SELECTOR, "[data-testid='job-type-select']")
    SALARY_MIN_INPUT = (By.CSS_SELECTOR, "[data-testid='job-salary-min-input']")
    SALARY_MAX_INPUT = (By.CSS_SELECTOR, "[data-testid='job-salary-max-input']")
    DESCRIPTION_INPUT = (By.CSS_SELECTOR, "[data-testid='job-description-input']")
    SAVE_JOB_BTN = (By.CSS_SELECTOR, "[data-testid='save-job-btn']")
    FORM_ALERT = (By.CSS_SELECTOR, "[data-testid='job-form-alert']")
    JOBS_TABLE = (By.CSS_SELECTOR, "[data-testid='recruiter-jobs-table']")
    CONFIRM_MODAL = (By.CSS_SELECTOR, "[data-testid='confirm-modal']")
    MODAL_CONFIRM_BTN = (By.CSS_SELECTOR, "[data-testid='modal-confirm-btn']")
    APPLICANTS_SECTION = (By.CSS_SELECTOR, "[data-testid='applicants-section']")

    LOADING_SPINNER = (By.CSS_SELECTOR, "[data-testid='recruiter-loading']")

    def load(self):
        self.open("/recruiter-dashboard.html")
        self.wait_visible(self.TITLE_INPUT)
        self.wait_invisible(self.LOADING_SPINNER)

    def fill_and_save_job(self, title, company, location, job_type, salary_min, salary_max, description):
        self.fill(self.TITLE_INPUT, title)
        self.fill(self.COMPANY_INPUT, company)
        self.fill(self.LOCATION_INPUT, location)
        Select(self.wait_visible(self.TYPE_SELECT)).select_by_value(job_type)
        self.fill(self.SALARY_MIN_INPUT, str(salary_min))
        self.fill(self.SALARY_MAX_INPUT, str(salary_max))
        self.fill(self.DESCRIPTION_INPUT, description)
        self.click(self.SAVE_JOB_BTN)

    def get_form_alert_text(self):
        return self.get_text(self.FORM_ALERT)

    def find_job_id_by_title(self, title):
        self.wait_visible(self.JOBS_TABLE)
        rows = self.driver.find_elements(By.CSS_SELECTOR, "#recruiter-jobs-tbody tr")
        for row in rows:
            cells = row.find_elements(By.TAG_NAME, "td")
            if cells and cells[0].text.strip() == title:
                testid = row.get_attribute("data-testid")
                return int(testid.replace("recruiter-job-row-", ""))
        return None

    def wait_for_job_id_by_title(self, title):
        return self.wait.until(lambda _d: self.find_job_id_by_title(title))

    def wait_until_job_removed(self, title):
        return self.wait.until(lambda _d: self.find_job_id_by_title(title) is None)

    def edit_job(self, job_id, new_title, new_salary_max):
        self.click((By.CSS_SELECTOR, f"[data-testid='edit-job-btn-{job_id}']"))
        self.fill(self.TITLE_INPUT, new_title)
        self.fill(self.SALARY_MAX_INPUT, str(new_salary_max))
        self.click(self.SAVE_JOB_BTN)

    def delete_job_with_modal(self, job_id):
        self.click((By.CSS_SELECTOR, f"[data-testid='delete-job-btn-{job_id}']"))
        self.wait_visible(self.CONFIRM_MODAL)
        self.click(self.MODAL_CONFIRM_BTN)
        self.wait_invisible(self.CONFIRM_MODAL)

    def open_applicants(self, job_id):
        self.click((By.CSS_SELECTOR, f"[data-testid='view-applicants-btn-{job_id}']"))
        self.wait_visible(self.APPLICANTS_SECTION)

    def update_first_applicant_status(self, new_status):
        select_el = self.wait_visible((By.CSS_SELECTOR, "#applicants-tbody select.status-select"))
        self.scroll_into_center(select_el)
        Select(select_el).select_by_value(new_status)
