"""Authentication, registration validation, RBAC redirect, and logout tests (TC-01 to TC-04)."""
import uuid

from selenium.webdriver.common.by import By

from pages.auth_page import LoginPage, RegisterPage
from pages.jobs_page import JobsPage


def test_tc01_valid_login_and_session_persistence(driver, base_url):
    login_page = LoginPage(driver, base_url)
    login_page.load()
    login_page.login("seeker@test.com", "Seeker@123")
    login_page.wait_url_contains("/jobs.html")

    # Reload page and verify authenticated user remains logged in.
    driver.refresh()
    jobs_page = JobsPage(driver, base_url)
    jobs_page.wait_for_results_loaded()
    nav_user_text = jobs_page.get_text((By.CSS_SELECTOR, "[data-testid='nav-user-info']"))
    assert "seeker" in nav_user_text.lower()

    jobs_page.logout()
    login_page.login("recruiter@test.com", "Recruiter@123")
    login_page.wait_url_contains("/recruiter-dashboard.html")


def test_tc02_invalid_login_and_field_validation(driver, base_url):
    login_page = LoginPage(driver, base_url)
    login_page.load()

    # Empty form submission
    login_page.login("", "")
    assert "required" in login_page.get_alert_text().lower()

    # Malformed email
    login_page.login("bad-email", "SomePass@1")
    assert "valid email" in login_page.get_alert_text().lower()

    # Wrong password for existing account
    login_page.login("seeker@test.com", "WrongPass@999")
    assert "invalid email or password" in login_page.get_alert_text().lower()


def test_tc03_registration_validation_and_success(driver, base_url):
    register_page = RegisterPage(driver, base_url)
    register_page.load()

    # Weak password validation
    register_page.register("Test Candidate", "candidate@example.com", "weak", "seeker")
    assert "at least 8 characters" in register_page.get_alert_text().lower()

    # Valid registration with unique email
    unique_email = f"seeker_{uuid.uuid4().hex[:8]}@example.com"
    register_page.register("Test Candidate", unique_email, "StrongPass@1", "seeker")
    register_page.wait_url_contains("/jobs.html")


def test_tc04_unauthorized_route_redirect_and_logout(driver, base_url):
    login_page = LoginPage(driver, base_url)
    login_page.load()
    login_page.login("seeker@test.com", "Seeker@123")
    login_page.wait_url_contains("/jobs.html")

    # Seeker attempting to access Recruiter Dashboard should be redirected with an alert.
    driver.get(f"{base_url}/recruiter-dashboard.html")
    jobs_page = JobsPage(driver, base_url)
    jobs_page.wait_url_contains("/jobs.html")
    assert "access denied" in jobs_page.get_page_alert_text().lower()

    # Secure logout prevents accessing protected seeker dashboard.
    jobs_page.logout()
    driver.get(f"{base_url}/seeker-dashboard.html")
    login_page.wait_url_contains("/login.html")
