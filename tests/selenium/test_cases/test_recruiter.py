"""Recruiter job CRUD, confirmation modal, and applicant status update tests (TC-11 to TC-14)."""
import uuid

from conftest import FIXTURES_DIR
from pages.auth_page import LoginPage
from pages.job_detail_page import JobDetailPage
from pages.recruiter_dashboard_page import RecruiterDashboardPage
from pages.seeker_dashboard_page import SeekerDashboardPage


def test_tc11_tc12_recruiter_create_edit_delete_job(driver, base_url):
    login_page = LoginPage(driver, base_url)
    login_page.load()
    login_page.login("recruiter@test.com", "Recruiter@123")
    login_page.wait_url_contains("/recruiter-dashboard.html")

    recruiter_page = RecruiterDashboardPage(driver, base_url)
    recruiter_page.load()

    # TC-11: Salary range validation (min > max)
    recruiter_page.fill_and_save_job(
        title="Invalid Salary Job",
        company="TestCorp",
        location="Pune",
        job_type="Full-time",
        salary_min=2000000,
        salary_max=1000000,
        description="Testing salary validation when minimum exceeds maximum.",
    )
    assert "cannot exceed" in recruiter_page.get_form_alert_text().lower()

    # TC-11: Valid job creation
    unique_title = f"Platform QA Lead {uuid.uuid4().hex[:6]}"
    recruiter_page.fill_and_save_job(
        title=unique_title,
        company="QualityHub",
        location="Hyderabad",
        job_type="Remote",
        salary_min=1300000,
        salary_max=1900000,
        description="Lead QA engineering initiatives and cross-browser E2E automation.",
    )
    recruiter_page.wait_for_toast_containing("created")

    job_id = recruiter_page.wait_for_job_id_by_title(unique_title)
    assert job_id is not None

    # TC-12: Edit job and delete with confirmation modal
    updated_title = f"{unique_title} Updated"
    recruiter_page.edit_job(job_id, updated_title, 2100000)
    recruiter_page.wait_for_toast_containing("updated")
    assert recruiter_page.wait_for_job_id_by_title(updated_title) == job_id

    recruiter_page.delete_job_with_modal(job_id)
    recruiter_page.wait_for_toast_containing("deleted")
    assert recruiter_page.wait_until_job_removed(updated_title)


def test_tc13_recruiter_updates_applicant_status(driver, base_url, temp_job):
    # Step 1: Seeker applies to temp_job
    login_page = LoginPage(driver, base_url)
    login_page.load()
    login_page.login("seeker@test.com", "Seeker@123")
    login_page.wait_url_contains("/jobs.html")

    detail_page = JobDetailPage(driver, base_url)
    detail_page.load(temp_job["id"])
    detail_page.submit_application(
        cover_note="Applying so recruiter can shortlist this application.",
        resume_file_path=FIXTURES_DIR / "sample_resume.pdf",
    )
    assert "submitted" in detail_page.get_toast_text().lower()
    detail_page.logout()

    # Step 2: Recruiter updates applicant status to Shortlisted
    login_page.login("recruiter@test.com", "Recruiter@123")
    login_page.wait_url_contains("/recruiter-dashboard.html")

    recruiter_page = RecruiterDashboardPage(driver, base_url)
    recruiter_page.load()
    recruiter_page.open_applicants(temp_job["id"])
    recruiter_page.update_first_applicant_status("Shortlisted")
    assert "shortlisted" in recruiter_page.get_toast_text().lower()
    recruiter_page.logout()

    # Step 3: Seeker verifies updated status on dashboard
    login_page.login("seeker@test.com", "Seeker@123")
    login_page.wait_url_contains("/jobs.html")
    seeker_dashboard = SeekerDashboardPage(driver, base_url)
    seeker_dashboard.load()
    assert seeker_dashboard.get_application_status_by_job_title(temp_job["title"]) == "Shortlisted"
