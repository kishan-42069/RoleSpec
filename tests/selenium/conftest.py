"""Pytest configuration, WebDriver lifecycle, failure screenshots, and API test helpers."""
import json
import os
import urllib.request
from datetime import datetime
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

BASE_URL = os.environ.get("PORTAL_BASE_URL", "http://localhost:3000")
SCREENSHOT_DIR = Path(__file__).parent / "screenshots"
REPORT_DIR = Path(__file__).parent / "reports"
FIXTURES_DIR = Path(__file__).parent / "fixtures"

SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)


def pytest_addoption(parser):
    """Registers custom CLI option for running Chrome in headless mode."""
    parser.addoption(
        "--headless",
        action="store_true",
        default=False,
        help="Run Chrome in headless mode",
    )


def api_call(path, method="GET", payload=None, token=None):
    """Performs a lightweight JSON HTTP call against the SUT backend for test setup/teardown."""
    url = f"{BASE_URL}{path}"
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


@pytest.fixture
def base_url():
    """Provides the SUT base URL."""
    return BASE_URL


@pytest.fixture
def driver(request):
    """Creates a fresh Chrome WebDriver instance per test and quits cleanly after."""
    options = Options()
    if request.config.getoption("--headless") or os.environ.get("HEADLESS") == "1":
        options.add_argument("--headless=new")
        options.add_argument("--disable-gpu")
    options.add_argument("--incognito")
    options.add_argument("--window-size=1440,900")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-background-timer-throttling")
    options.add_argument("--disable-backgrounding-occluded-windows")
    options.add_argument("--disable-renderer-backgrounding")
    options.add_argument(
        "--disable-features=CalculateNativeWinOcclusion,PasswordLeakDetection,PasswordManagerOnboarding"
    )
    options.add_experimental_option(
        "prefs",
        {
            "credentials_enable_service": False,
            "profile.password_manager_enabled": False,
            "profile.password_manager_leak_detection": False,
        },
    )

    browser = webdriver.Chrome(options=options)
    yield browser
    browser.quit()


@pytest.fixture
def temp_job():
    """Creates a temporary recruiter job for isolated application tests and deletes it afterward."""
    auth = api_call(
        "/api/auth/login",
        method="POST",
        payload={"email": "recruiter@test.com", "password": "Recruiter@123"},
    )
    token = auth["token"]
    created = api_call(
        "/api/jobs",
        method="POST",
        token=token,
        payload={
            "title": "SDET Automation Specialist",
            "company": "TestMatrix Inc",
            "location": "Bengaluru",
            "job_type": "Full-time",
            "salary_min": 1000000,
            "salary_max": 1600000,
            "description": "Build automated end-to-end tests with Selenium WebDriver and Playwright.",
        },
    )
    job = created["job"]
    yield job
    try:
        api_call(f"/api/jobs/{job['id']}", method="DELETE", token=token)
    except Exception:
        pass


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    """Automatically captures a PNG screenshot when a Selenium test fails."""
    outcome = yield
    report = outcome.get_result()

    if report.when == "call" and report.failed:
        browser = item.funcargs.get("driver")
        if browser:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"{item.name}_{timestamp}.png"
            filepath = SCREENSHOT_DIR / filename
            browser.save_screenshot(str(filepath))
