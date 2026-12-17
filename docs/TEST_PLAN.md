# Test Plan — Job Testing Portal

## 1. Purpose & Objectives
This Test Plan defines the testing scope, strategy, environment, entry/exit criteria, and test case matrix (`TC-01` to `TC-15`) for the **Job Testing Portal** web application (System Under Test). The objective is to validate core functional workflows, input validations, role-based access control, and deliberate UI/network edge cases using two end-to-end automation frameworks (**Selenium WebDriver** and **Playwright**) for direct comparison.

---

## 2. Scope

### In-Scope
- **Authentication & Session Management:** Registration (Job Seeker & Recruiter), login, form validation (email format, password strength, required fields), `localStorage` JWT persistence, role-based route protection, and logout.
- **Job Seeker Workflows:** Job listing browse, keyword search, multi-filter filtering (location, job type, salary range), empty search state, job detail view, resume upload validation (`.pdf`/`.docx`, max 5 MB), duplicate application prevention, and application status dashboard.
- **Recruiter Workflows:** Create/edit/delete job postings with validation, confirmation modal on deletion, view job applicants, and update applicant status (`Applied`, `Under Review`, `Shortlisted`, `Rejected`).
- **Dynamic UI & Resilience:** Loading spinners, toast notifications, modals, and API failure error banners (tested via Playwright network interception).

### Out-of-Scope
- Real email/SMTP notifications or password reset emails.
- Cloud deployment, load/stress testing, and external OAuth providers.
- Malware scanning of uploaded binary files beyond extension/MIME and size validation.

---

## 3. Test Environment & Tools

| Component | Technology / Configuration |
| :--- | :--- |
| **Application URL** | `http://localhost:3000` |
| **Backend & Database** | Node.js, Express, SQLite (`better-sqlite3`), `app/backend/data/portal.db` |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript |
| **Test Suite 1** | Python, Selenium WebDriver, `pytest`, `pytest-html` (Chrome headless/headed) |
| **Test Suite 2** | TypeScript, `@playwright/test` (Chromium, Firefox, WebKit) |
| **Design Pattern** | Page Object Model (POM) in both suites |

### Seeded Test Accounts
- **Job Seeker:** `seeker@test.com` / `Seeker@123`
- **Recruiter:** `recruiter@test.com` / `Recruiter@123`

---

## 4. Entry & Exit Criteria

### Entry Criteria
- Backend server starts cleanly and SQLite database is seeded with initial users, jobs, and applications.
- All interactive DOM elements expose stable `id`, `name`, `data-testid`, and ARIA attributes.
- Python (`pytest`, `selenium`, `pytest-html`) and Node.js (`@playwright/test`) dependencies and browser binaries are installed.

### Exit Criteria
- All 15 test cases (`TC-01` to `TC-15`) are implemented and executed.
- 100% pass rate on core regression flows in Selenium (Chrome) and Playwright (Chromium, Firefox, WebKit).
- Failure artifacts (Selenium screenshots, Playwright HTML report, traces, and videos on failure/retry) are verified to generate properly.
- `COMPARISON_REPORT.md` is updated with observed timings and qualitative findings.

---

## 5. Test Case Matrix (`TC-01` to `TC-15`)

| ID | Module | Test Scenario | Preconditions | Steps & Test Data | Expected Result | Selenium | Playwright |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| **TC-01** | Auth | Valid login & session persistence (Seeker & Recruiter) | User on `/login.html`; seeded accounts exist | 1. Enter `seeker@test.com` / `Seeker@123` and submit.<br>2. Reload page.<br>3. Logout and repeat with `recruiter@test.com` / `Recruiter@123`. | Seeker redirects to `/jobs.html` (or dashboard); Recruiter redirects to `/recruiter-dashboard.html`. Session persists across reload. | Yes | Yes |
| **TC-02** | Auth | Invalid login & required field validation | User on `/login.html` | 1. Submit empty form.<br>2. Enter invalid email (`bad-email`) and submit.<br>3. Enter `seeker@test.com` with wrong password `WrongPass1!`. | Required field / email validation errors appear; invalid credentials show error alert `"Invalid email or password"` without redirecting. | Yes | Yes |
| **TC-03** | Auth | Registration validation (email & password strength) | User on `/register.html` | 1. Enter valid name, invalid email `abc@`, weak password `weak`.<br>2. Fix email and enter strong password (`Valid@123`), select role `seeker`, submit. | Weak password (<8 chars or missing upper/lower/digit/special char) and invalid email are rejected; valid registration succeeds and logs/redirects user. | Yes | Yes |
| **TC-04** | Auth / RBAC | Unauthorized route redirect & secure logout | Logged in as Job Seeker (`seeker@test.com`) | 1. Navigate directly to `/recruiter-dashboard.html`.<br>2. Click Logout.<br>3. Navigate to `/seeker-dashboard.html`. | Step 1 redirects Job Seeker away with unauthorized notice; Step 2 clears token; Step 3 redirects unauthenticated user to `/login.html`. | Yes | Yes |
| **TC-05** | Job Seeker | Keyword search & multi-filter job listing | Seeded jobs exist; user on `/jobs.html` | 1. Enter keyword (e.g., `"QA"` or `"Engineer"`).<br>2. Select location (e.g., `"Bengaluru"`), job type (`"Full-time"`), and min salary.<br>3. Submit/apply filters. | Matching job cards render with correct title, location, type, and salary range; non-matching jobs are excluded. | Yes | Yes |
| **TC-06** | Job Seeker | Empty search results handling | User on `/jobs.html` | 1. Search keyword `"ZZZZ_NonExistentJob_999"`.<br>2. Observe job list container. | Loading spinner completes and `"No jobs found"` empty-state UI is displayed clearly. | Yes | Yes |
| **TC-07** | Job Seeker | End-to-end job application with valid PDF/DOCX upload | Logged in as Seeker; unapplied job exists | 1. Open job detail page.<br>2. Enter cover note.<br>3. Upload valid `.pdf` (or `.docx`) under 5 MB.<br>4. Click Apply. | Success toast appears, application button updates to `"Applied"`, and application is saved in DB. | Yes | Yes |
| **TC-08** | Job Seeker | Invalid resume file type rejection (`.exe`) | Logged in as Seeker on job detail page | 1. Enter cover note.<br>2. Select/upload a `.exe` file.<br>3. Attempt to submit application. | Client and/or API rejects `.exe` file with explicit validation error alert; application is not created. | Yes | Yes |
| **TC-09** | Job Seeker | Duplicate job application prevention | Seeker already applied to Job X | 1. Revisit Job X detail page.<br>2. Check apply button/form state (and verify backend 409 conflict if forced). | UI indicates `"Already Applied"` / disables duplicate submission; backend returns `409 Conflict` on duplicate attempt. | Yes | Yes |
| **TC-10** | Job Seeker | Application status tracking on dashboard | Seeker has >=1 submitted application | 1. Navigate to `/seeker-dashboard.html`.<br>2. Inspect applications table/cards. | Displays job title, company, applied date, and current status badge (`Applied`, `Under Review`, `Shortlisted`, or `Rejected`). | Yes | Yes |
| **TC-11** | Recruiter | Create job posting & form validation | Logged in as Recruiter on `/recruiter-dashboard.html` | 1. Submit empty job form (verify validation).<br>2. Enter invalid salary range (`min > max`).<br>3. Fill valid job fields and submit. | Invalid submissions show field errors; valid job is created, toast displays, and new job appears in recruiter & seeker listings. | Yes | Yes |
| **TC-12** | Recruiter | Edit & delete job posting with confirmation modal | Recruiter owns at least 1 job | 1. Click Edit on job, update title/salary, save.<br>2. Click Delete on job, confirm in modal. | Edit updates job details and shows success toast; Delete opens confirmation modal and removes job upon confirmation. | Yes | Yes |
| **TC-13** | Recruiter | View applicants & update application status | Job has >=1 applicant; logged in as Recruiter | 1. Open Applicants view for a job.<br>2. Change applicant status from `Applied` to `Shortlisted` (or `Under Review`).<br>3. Log in as that Seeker and check dashboard. | Status updates immediately with confirmation toast; Seeker dashboard reflects updated `Shortlisted` status. | Yes | Yes |
| **TC-14** | Dynamic UI | Loading spinners, modals & toast notifications | User interacts with `/jobs.html` and dashboards | 1. Trigger filtered search / form submission.<br>2. Observe loading spinner -> content transition.<br>3. Trigger toast notification and confirmation modal. | Selenium `WebDriverWait` / `ExpectedConditions` and Playwright auto-waiting reliably synchronize on dynamic DOM state changes without `time.sleep`. | Yes | Yes |
| **TC-15** | Resilience | Network/API failure error UI handling | Playwright test intercepts `GET /api/jobs*` | 1. Abort or return HTTP `500` for `GET /api/jobs*`.<br>2. Navigate to `/jobs.html`. | Loading spinner stops and accessible error alert (`role="alert"`) displays a user-friendly failure message with retry option. | N/A (Playwright-specific) | Yes |

---

## 6. Defect & Failure Reporting Strategy
- **Selenium:** `pytest-html` generates `tests/selenium/reports/report.html`. A `pytest` hook captures full-page PNG screenshots into `tests/selenium/screenshots/` automatically whenever a test fails.
- **Playwright:** Generates HTML report in `tests/playwright/playwright-report/`, with **Trace Viewer** (`retain-on-failure` / `on-first-retry`) and **Video Recording** (`retain-on-failure`) enabled across Chromium, Firefox, and WebKit.
