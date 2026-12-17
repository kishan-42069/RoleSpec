"""Job search, filtering, empty state, and application submission tests (TC-05 to TC-10, TC-14)."""
from conftest import FIXTURES_DIR
from pages.auth_page import LoginPage
from pages.job_detail_page import JobDetailPage
from pages.jobs_page import JobsPage
from pages.seeker_dashboard_page import SeekerDashboardPage


def test_tc05_keyword_search_and_multi_filter(driver, base_url):
    jobs_page = JobsPage(driver, base_url)
    jobs_page.load()

    jobs_page.search_jobs(
        keyword="QA",
        location="Bengaluru",
        job_type="Full-time",
        min_salary=500000,
    )
    titles = jobs_page.get_job_titles()
    assert len(titles) >= 1
    assert any("QA Automation Engineer" in title for title in titles)


def test_tc06_empty_search_results(driver, base_url):
    jobs_page = JobsPage(driver, base_url)
    jobs_page.load()

    jobs_page.search_jobs(keyword="ZZZZ_NonExistentJob_999")
    assert jobs_page.is_empty_state_visible()


def test_tc07_tc09_tc10_apply_duplicate_and_dashboard_tracking(driver, base_url, temp_job):
    login_page = LoginPage(driver, base_url)
    login_page.load()
    login_page.login("seeker@test.com", "Seeker@123")
    login_page.wait_url_contains("/jobs.html")

    # TC-07: Submit valid application with PDF upload
    detail_page = JobDetailPage(driver, base_url)
    detail_page.load(temp_job["id"])
    detail_page.submit_application(
        cover_note="I have strong experience automating UI workflows with Selenium and Playwright.",
        resume_file_path=FIXTURES_DIR / "sample_resume.pdf",
    )
    assert "submitted" in detail_page.get_toast_text().lower()
    assert detail_page.is_already_applied_visible()

    # TC-09: Revisit same job and verify duplicate submission is blocked
    detail_page.load(temp_job["id"])
    assert detail_page.is_already_applied_visible()

    # TC-10: Check Seeker Dashboard shows Applied status
    dashboard = SeekerDashboardPage(driver, base_url)
    dashboard.load()
    status = dashboard.get_application_status_by_job_title(temp_job["title"])
    assert status == "Applied"


def test_tc08_invalid_resume_file_rejection(driver, base_url, temp_job):
    login_page = LoginPage(driver, base_url)
    login_page.load()
    login_page.login("seeker@test.com", "Seeker@123")
    login_page.wait_url_contains("/jobs.html")

    detail_page = JobDetailPage(driver, base_url)
    detail_page.load(temp_job["id"])
    detail_page.submit_application(
        cover_note="Attempting to upload an unsupported executable file format.",
        resume_file_path=FIXTURES_DIR / "sample_bad.exe",
    )
    assert "only pdf and docx" in detail_page.get_apply_alert_text().lower()
