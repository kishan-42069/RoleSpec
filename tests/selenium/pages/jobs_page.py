"""Page Object for Job Listing and Search (/jobs.html)."""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select

from .base_page import BasePage


class JobsPage(BasePage):
    """Encapsulates job search, multi-filter controls, spinner, and empty-state waits."""

    KEYWORD_INPUT = (By.CSS_SELECTOR, "[data-testid='filter-keyword']")
    LOCATION_INPUT = (By.CSS_SELECTOR, "[data-testid='filter-location']")
    TYPE_SELECT = (By.CSS_SELECTOR, "[data-testid='filter-type']")
    MIN_SALARY_INPUT = (By.CSS_SELECTOR, "[data-testid='filter-min-salary']")
    MAX_SALARY_INPUT = (By.CSS_SELECTOR, "[data-testid='filter-max-salary']")
    SEARCH_BTN = (By.CSS_SELECTOR, "[data-testid='search-jobs-btn']")
    CLEAR_BTN = (By.CSS_SELECTOR, "[data-testid='clear-filters-btn']")
    SPINNER = (By.CSS_SELECTOR, "[data-testid='loading-spinner']")
    EMPTY_STATE = (By.CSS_SELECTOR, "[data-testid='empty-state']")
    PAGE_ALERT = (By.CSS_SELECTOR, "[data-testid='page-alert']")
    JOB_CARDS = (By.CSS_SELECTOR, ".job-card")

    def load(self):
        self.open("/jobs.html")
        self.wait_for_results_loaded()

    def wait_for_results_loaded(self):
        self.wait_invisible(self.SPINNER)

    def search_jobs(self, keyword="", location="", job_type="", min_salary="", max_salary=""):
        self.fill(self.KEYWORD_INPUT, keyword)
        self.fill(self.LOCATION_INPUT, location)
        Select(self.wait_visible(self.TYPE_SELECT)).select_by_value(job_type)
        self.fill(self.MIN_SALARY_INPUT, str(min_salary) if min_salary != "" else "")
        self.fill(self.MAX_SALARY_INPUT, str(max_salary) if max_salary != "" else "")
        self.click(self.SEARCH_BTN)
        self.wait_for_results_loaded()

    def get_job_titles(self):
        self.wait_for_results_loaded()
        cards = self.driver.find_elements(*self.JOB_CARDS)
        return [card.find_element(By.TAG_NAME, "h3").text for card in cards]

    def is_empty_state_visible(self):
        return self.wait_visible(self.EMPTY_STATE).is_displayed()

    def get_page_alert_text(self):
        return self.get_text(self.PAGE_ALERT)

    def open_job_detail(self, job_id):
        self.click((By.CSS_SELECTOR, f"[data-testid='view-job-btn-{job_id}']"))
        self.wait_url_contains(f"/job-detail.html?id={job_id}")
