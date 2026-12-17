# Project Prompt: Job Testing Portal (Automated QA Mini-Project)

## 1. Project Overview
Build a full-stack **Job Testing Portal** web application designed specifically as a mini-project for a **Software Testing** course. The project consists of two core parts:
1. **The System Under Test (SUT):** A functional, modern Job Portal web application with realistic user workflows (job seekers and recruiters) and intentional edge cases/validations suitable for automated testing.
2. **The Test Automation Suite:** A dual-framework end-to-end (E2E) testing suite utilizing both **Selenium WebDriver** and **Playwright** to test, validate, and benchmark the application's features.

---

## 2. Role & Objective
Act as a **Senior Full-Stack Developer & QA Automation Architect**. Generate the complete project architecture, clean application code, and well-structured test automation suites using the **Page Object Model (POM)** design pattern for both Selenium and Playwright.

---

## 3. Core Tech Stack
- **Frontend:** HTML5, CSS3 (or Tailwind CSS), Vanilla JavaScript / React (keep it lightweight and easy to run locally).
- **Backend / Data:** Node.js + Express with a lightweight database (SQLite / JSON Server / in-memory store with seed data) or Python Flask.
- **Test Framework 1 (Selenium):** Selenium WebDriver (Python with `pytest` OR JavaScript with `mocha`/`jest`).
- **Test Framework 2 (Playwright):** Playwright (`@playwright/test` in TypeScript/JavaScript OR `pytest-playwright` in Python).
- **Reporting:** Allure Reports / HTML Test Reports (built-in Playwright HTML reporter & `pytest-html`).

---

## 4. Application Features (System Under Test)
Include meaningful `id`, `name`, `data-testid`, and ARIA attributes on all interactive elements to support reliable locator strategies.

### A. Authentication & User Roles
- **User Registration & Login:** Separate roles for **Job Seeker** and **Recruiter**.
- **Form Validations:** Email format checks, password strength rules, required fields, and error alerts.
- **Session Management:** Login persistence, protected routes, and secure logout.

### B. Job Seeker Module
- **Job Listing & Search:** Browse jobs with keyword search, location filter, job type filter (Full-time, Internship, Remote), and salary range filter.
- **Job Details & Application:** View job descriptions, apply with a cover note and resume file upload (PDF/DOCX validation), and prevent duplicate applications.
- **Application Dashboard:** Track application status (`Applied`, `Under Review`, `Shortlisted`, `Rejected`).

### C. Recruiter Module
- **Post a Job:** Create, edit, and delete job postings with full form validation.
- **Applicant Management:** View applicants for each job posting and update their application status.

### D. Deliberate Testing Scenarios (Edge Cases)
- Empty search results handling ("No jobs found" state).
- Invalid file type upload rejection (e.g., uploading `.exe` instead of `.pdf`).
- Unauthorized route access redirection (Job Seeker trying to access Recruiter dashboard).
- Dynamic UI elements (modals, toast notifications, loading spinners) to test explicit waits vs. auto-waiting.

---

## 5. Software Testing Requirements

### A. Test Suite 1: Selenium WebDriver
- Implement **Page Object Model (POM)**.
- Demonstrate **Explicit Waits** (`WebDriverWait` / `ExpectedConditions`) for dynamic elements.
- Cover:
  1. Valid & invalid login flows.
  2. Job search and multi-filter combinations.
  3. End-to-end job application submission (including file upload).
  4. Recruiter job creation and status update.
- Capture **screenshots automatically on test failure**.

### B. Test Suite 2: Playwright
- Implement **Page Object Model (POM)** with reusable fixtures.
- Leverage Playwright's **auto-waiting**, **role-based locators** (`getByRole`, `getByLabel`, `getByTestId`), and **web-first assertions**.
- Cover the **exact same core test scenarios** as Selenium to enable a direct comparison.
- Include at least:
  1. **Cross-browser testing** (Chromium, Firefox, WebKit).
  2. **API / Network interception test** (mocking a failed job fetch to test error UI).
  3. **Trace Viewer & Video Recording** enabled on failure/retry.

### C. Comparative Analysis Deliverable (`COMPARISON_REPORT.md`)
Generate a template report comparing **Selenium vs. Playwright** based on this project:
- Setup & configuration effort.
- Execution speed (benchmark table).
- Handling of flaky tests & waits.
- Debugging tools (Screenshots vs. Trace Viewer).
- Best-use recommendations.

---

## 6. Recommended Folder Structure
```text
job-testing-portal/
├── app/                        # Job Portal Web Application (SUT)
│   ├── frontend/               # UI pages & components
│   ├── backend/                # REST API & seed data
│   └── README.md               # App setup instructions
├── tests/
│   ├── selenium/               # Selenium WebDriver suite (POM)
│   │   ├── pages/
│   │   ├── test_cases/
│   │   ├── reports/
│   │   └── screenshots/
│   └── playwright/             # Playwright suite (POM)
│       ├── pages/
│       ├── tests/
│       ├── playwright.config.ts
│       └── playwright-report/
├── docs/
│   ├── TEST_PLAN.md            # Scope, test matrix, entry/exit criteria
│   └── COMPARISON_REPORT.md    # Selenium vs. Playwright evaluation
├── PROMPT.md                   # This project prompt
└── README.md                   # Master project documentation
```

---

## 7. Instructions for Execution
When executing this prompt, please deliver the solution **step by step**:
1. **Step 1:** Provide the `TEST_PLAN.md` with a structured Test Case Matrix (TC-01 to TC-15).
2. **Step 2:** Build the **Job Testing Portal** web application with clean UI and seed data.
3. **Step 3:** Write the **Selenium WebDriver** automation suite with POM and reporting.
4. **Step 4:** Write the **Playwright** automation suite with POM, cross-browser config, and reporting.
5. **Step 5:** Provide step-by-step terminal commands to run the app, execute both test suites, and view the reports.

---

## 8. Constraints & Quality Standards
- Code must be modular, well-commented, and beginner-friendly for academic evaluation/viva.
- Provide clear dummy credentials (e.g., `seeker@test.com` / `recruiter@test.com`) in the README.
- Ensure all commands work locally without requiring paid cloud services or API keys.