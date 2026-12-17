# RoleSpec — Comprehensive Project & Software Testing Report

## 1. Executive Summary
**RoleSpec** (originally specified as the *Job Testing Portal* in [job_testing_portal_project_prompt.md](./job_testing_portal_project_prompt.md)) is a full-stack web application built as the **System Under Test (SUT)** for a Software Testing course mini-project, paired with two independent end-to-end (E2E) test automation suites using **Selenium WebDriver** (Python + `pytest`) and **Playwright** (TypeScript + `@playwright/test`).

Both test suites follow the **Page Object Model (POM)** design pattern and verify the same core workflows—authentication, role-based access control (RBAC), multi-filter job search, resume file upload validation, duplicate-application prevention, and recruiter CRUD/applicant status management—plus Playwright-specific cross-browser testing and network failure interception (`TC-15`).

---

## 2. Project Architecture & File Inventory

```text
RoleSpec/
├── app/
│   ├── backend/
│   │   ├── data/portal.db                   # Auto-created & seeded SQLite database
│   │   ├── uploads/                         # Uploaded candidate resumes (.pdf / .docx)
│   │   ├── package.json                     # Express, better-sqlite3, bcryptjs, jwt, multer, cors
│   │   └── src/
│   │       ├── server.js                    # Express server, API routing, static UI hosting
│   │       ├── db.js                        # SQLite schema & idempotent seed logic
│   │       ├── seed.js                      # CLI database reset & re-seed script
│   │       ├── validators.js                # Email, password strength, job & status rules
│   │       ├── middleware/
│   │       │   ├── auth.js                  # JWT signing, requireAuth, requireRole
│   │       │   └── upload.js                # Multer disk storage, .pdf/.docx & 5 MB filter
│   │       └── routes/
│   │           ├── auth.js                  # /api/auth/register, /login, /me
│   │           ├── jobs.js                  # /api/jobs CRUD, /mine, query filters
│   │           └── applications.js          # /apply, /applications/me, status PATCH
│   ├── frontend/
│   │   ├── css/styles.css                   # RoleSpec Daylight Editorial design system
│   │   ├── js/
│   │   │   ├── api.js                       # Fetch wrapper, Bearer token & localStorage state
│   │   │   ├── auth.js                      # Navbar renderer, logout, requireRoleGuard
│   │   │   ├── ui.js                        # Alerts, single-slot toasts, confirmation modal
│   │   │   ├── login.js                     # Login validation, password toggle, demo quick-fill
│   │   │   ├── register.js                  # Registration validation, password meter, role sync
│   │   │   ├── jobs.js                      # Multi-filter search, pills, chips, quick preview
│   │   │   ├── job-detail.js                # Job spec view, resume drag-drop, apply logic
│   │   │   ├── seeker-dashboard.js          # Seeker KPIs, status filter tabs, table
│   │   │   └── recruiter-dashboard.js       # Recruiter KPIs, job CRUD, applicant review
│   │   ├── index.html                       # Editorial home page with live quick-search
│   │   ├── login.html                       # Sign-in page
│   │   ├── register.html                    # Registration page
│   │   ├── jobs.html                        # Open roles explorer & quick preview panel
│   │   ├── job-detail.html                  # Role specification & application form
│   │   ├── seeker-dashboard.html            # Job Seeker applications tracker
│   │   └── recruiter-dashboard.html         # Recruiter workspace
│   └── README.md                            # App setup & REST API documentation
├── tests/
│   ├── selenium/
│   │   ├── requirements.txt                 # selenium>=4.25.0, pytest>=8.3.0, pytest-html>=4.1.1
│   │   ├── pytest.ini                       # Test discovery & self-contained HTML report flags
│   │   ├── conftest.py                      # Chrome driver lifecycle, temp_job fixture, PNG hook
│   │   ├── fixtures/
│   │   │   ├── sample_resume.pdf            # Valid PDF fixture for upload tests
│   │   │   └── sample_bad.exe               # Invalid executable fixture for rejection test
│   │   ├── pages/
│   │   │   ├── base_page.py                 # Explicit WebDriverWait & scroll/retry primitives
│   │   │   ├── auth_page.py                 # LoginPage & RegisterPage
│   │   │   ├── jobs_page.py                 # JobsPage
│   │   │   ├── job_detail_page.py           # JobDetailPage
│   │   │   ├── seeker_dashboard_page.py     # SeekerDashboardPage
│   │   │   └── recruiter_dashboard_page.py  # RecruiterDashboardPage
│   │   ├── test_cases/
│   │   │   ├── test_auth.py                 # TC-01 to TC-04
│   │   │   ├── test_jobs_and_apply.py       # TC-05 to TC-10, TC-14
│   │   │   └── test_recruiter.py            # TC-11 to TC-14
│   │   ├── reports/report.html              # Generated pytest-html report
│   │   └── screenshots/                     # Auto-captured PNGs on Selenium test failure
│   └── playwright/
│       ├── package.json                     # @playwright/test@^1.49.1, typescript@^5.7.2
│       ├── tsconfig.json                    # Strict TypeScript compiler configuration
│       ├── playwright.config.ts             # Chromium, Firefox, WebKit; trace/video/HTML config
│       ├── fixtures/
│       │   ├── portal.fixture.ts            # POM fixtures + isolated API tempJob fixture
│       │   ├── sample_resume.pdf            # Valid PDF fixture
│       │   └── sample_bad.exe               # Invalid executable fixture
│       ├── pages/
│       │   ├── auth.page.ts                 # LoginPage & RegisterPage
│       │   ├── jobs.page.ts                 # JobsPage
│       │   ├── job-detail.page.ts           # JobDetailPage
│       │   ├── seeker-dashboard.page.ts     # SeekerDashboardPage
│       │   └── recruiter-dashboard.page.ts  # RecruiterDashboardPage
│       ├── tests/
│       │   ├── auth.spec.ts                 # TC-01 to TC-04
│       │   ├── jobs-and-apply.spec.ts       # TC-05 to TC-10, TC-14, TC-15
│       │   └── recruiter.spec.ts            # TC-11 to TC-14
│       └── playwright-report/               # Generated interactive HTML report
├── docs/
│   ├── TEST_PLAN.md                         # Scope, entry/exit criteria, TC-01 to TC-15 matrix
│   └── COMPARISON_REPORT.md                 # Selenium vs. Playwright benchmark & analysis
├── Context.md                               # Standing project rules
├── job_testing_portal_project_prompt.md     # Original project specification
├── README.md                                # Master setup & execution guide
└── report.md                                # This comprehensive project report
```

---

## 3. System Under Test (SUT) — Backend & Data Layer

### 3.1 Technology Stack (`app/backend/package.json`)
- **Runtime & Framework:** Node.js + Express (`^4.21.2`)
- **Database:** SQLite via `better-sqlite3` (`^11.7.0`) stored at `app/backend/data/portal.db`
- **Authentication & Security:** `bcryptjs` (`^2.4.3`) password hashing (cost factor `10`) and `jsonwebtoken` (`^9.0.2`, 24-hour expiration)
- **File Uploads:** `multer` (`^1.4.5-lts.1`) storing validated resumes in `app/backend/uploads/`
- **Cross-Origin Support:** `cors` (`^2.8.5`)
- **Serving Model:** Express serves both `/api/*` REST endpoints and static frontend assets on `http://localhost:3000`. Unknown `/api/*` routes return JSON `404` instead of HTML.

### 3.2 Relational Database Schema (`app/backend/src/db.js`)
Foreign keys are enforced (`PRAGMA foreign_keys = ON`):

1. **`users`**
   - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
   - `name` (`TEXT NOT NULL`)
   - `email` (`TEXT NOT NULL UNIQUE`)
   - `password_hash` (`TEXT NOT NULL`)
   - `role` (`TEXT NOT NULL CHECK (role IN ('seeker', 'recruiter'))`)
   - `created_at` (`TEXT NOT NULL DEFAULT (datetime('now'))`)

2. **`jobs`**
   - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
   - `recruiter_id` (`INTEGER NOT NULL`, FK → `users.id ON DELETE CASCADE`)
   - `title`, `company`, `location` (`TEXT NOT NULL`)
   - `job_type` (`TEXT NOT NULL CHECK (job_type IN ('Full-time', 'Internship', 'Remote'))`)
   - `salary_min`, `salary_max` (`INTEGER NOT NULL`)
   - `description` (`TEXT NOT NULL`)
   - `created_at`, `updated_at` (`TEXT NOT NULL`)

3. **`applications`**
   - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
   - `job_id` (`INTEGER NOT NULL`, FK → `jobs.id ON DELETE CASCADE`)
   - `seeker_id` (`INTEGER NOT NULL`, FK → `users.id ON DELETE CASCADE`)
   - `cover_note`, `resume_filename`, `resume_path` (`TEXT NOT NULL`)
   - `status` (`TEXT NOT NULL DEFAULT 'Applied' CHECK (status IN ('Applied', 'Under Review', 'Shortlisted', 'Rejected'))`)
   - `created_at`, `updated_at` (`TEXT NOT NULL`)
   - `UNIQUE (job_id, seeker_id)` — database-level guarantee preventing duplicate applications.

### 3.3 Seed Data & Demo Credentials
When `users` is empty on startup (or via `npm run seed`), `seedDatabase()` inserts:
- **Job Seeker:** `Alex Seeker` — `seeker@test.com` / `Seeker@123`
- **Recruiter:** `Jordan Recruiter` — `recruiter@test.com` / `Recruiter@123`
- **7 Seeded Job Postings:**
  1. *QA Automation Engineer* (`QualityFirst Labs`, Bengaluru, `Full-time`, INR 9,00,000–15,00,000)
  2. *Frontend Software Engineer* (`PixelCraft Systems`, Hyderabad, `Full-time`, INR 11,00,000–18,00,000)
  3. *Backend Node.js Developer* (`CloudBridge Tech`, Remote, `Remote`, INR 12,00,000–20,00,000)
  4. *Software Testing Intern* (`NexaSoft Solutions`, Pune, `Internship`, INR 2,40,000–3,60,000)
  5. *Full-Stack JavaScript Engineer* (`FinEdge Digital`, Mumbai, `Full-time`, INR 14,00,000–22,00,000)
  6. *DevOps & CI/CD Engineer* (`ShipFast Cloud`, Remote, `Remote`, INR 15,00,000–24,00,000)
  7. *Product QA Intern* (`BrightPath Apps`, Bengaluru, `Internship`, INR 3,00,000–4,20,000)
- **1 Seeded Application:** `Alex Seeker` applied to *Software Testing Intern* with status `Under Review`.

### 3.4 Input Validation & File Upload Rules (`validators.js`, `upload.js`)
- **Email:** `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- **Password Strength:** Minimum 8 characters, at least 1 lowercase, 1 uppercase, 1 digit, and 1 special character (`/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/`).
- **Job Payload:** Required `title`, `company`, `location`, `job_type` (`Full-time`, `Internship`, `Remote`), non-negative numeric `salary_min` and `salary_max` with `salary_min <= salary_max`, and `description` ≥ 10 characters.
- **Resume Upload (`upload.js`):** Extension must be `.pdf` or `.docx`, MIME type checked against PDF/DOCX (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, plus `application/octet-stream` compatibility for automated upload clients), and max size `5 MB` (`LIMIT_FILE_SIZE` returns HTTP `400`).

### 3.5 REST API Reference

| Endpoint | Method | Auth / Role | Behavior & Status Codes |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Public | Returns `{ status: 'ok', timestamp }` (`200`) |
| `/api/auth/register` | `POST` | Public | Validates input, checks duplicate email (`409`), creates user, returns `{ token, user }` (`201`) |
| `/api/auth/login` | `POST` | Public | Verifies bcrypt password (`401` on mismatch), returns `{ token, user }` (`200`) |
| `/api/auth/me` | `GET` | Bearer JWT | Returns authenticated `{ user }` (`200` / `401`) |
| `/api/jobs` | `GET` | Public | Filters by `q`, `location`, `type`, `minSalary`, `maxSalary` (`200`) |
| `/api/jobs/mine` | `GET` | `recruiter` | Lists recruiter's own jobs with `applicant_count` (`200`) |
| `/api/jobs/:id` | `GET` | Public (opt. JWT) | Returns `{ job, hasApplied }` (`200` / `400` / `404`) |
| `/api/jobs` | `POST` | `recruiter` | Validates & inserts job posting (`201` / `400`) |
| `/api/jobs/:id` | `PUT` | `recruiter` (owner) | Verifies ownership (`403`), updates job (`200`) |
| `/api/jobs/:id` | `DELETE` | `recruiter` (owner) | Verifies ownership (`403`), deletes job + cascade (`200`) |
| `/api/jobs/:id/apply` | `POST` | `seeker` | Multipart `cover_note` + `resume`; prevents duplicates (`409`), creates application (`201`) |
| `/api/applications/me` | `GET` | `seeker` | Lists seeker's applications joined with job details (`200`) |
| `/api/jobs/:id/applications` | `GET` | `recruiter` (owner) | Lists applicants for a job (`200` / `403` / `404`) |
| `/api/applications/:id/status` | `PATCH` | `recruiter` (owner) | Updates status to `Applied`, `Under Review`, `Shortlisted`, or `Rejected` (`200`) |

---

## 4. System Under Test (SUT) — Frontend & UX Design

### 4.1 RoleSpec Daylight Editorial Design System (`app/frontend/css/styles.css`)
To avoid generic gradient-heavy templates, the UI uses a flat, high-contrast editorial design:
- **Color Palette:** Warm off-white canvas (`#f7f7f5`), pure white elevated cards (`#ffffff`), `1px` hairline borders (`#e4e4df`), charcoal ink text (`#111827`), and solid Forest Teal primary accent (`#0f766e`), with zero gradients.
- **Typography & Layout:** `Inter` system font stack, `tabular-nums` for salary bands and KPI counters, sticky single-row navigation bar (`RS` monogram + `RoleSpec` brand).

### 4.2 Pages & Interactive Capabilities

| Page | Key Interactive Features | Testability & Locator Strategy |
| :--- | :--- | :--- |
| `index.html` | Embedded quick-search bar (`q` + `type` routing to `/jobs.html`), live Open Roles & Remote counters, popular type pills, latest 3 job cards | `data-testid="hero-browse-btn"`, `hero-login-btn`, `hero-register-btn` |
| `login.html` | Client email/required validation, **Show/Hide password toggle**, 1-click **Fill Seeker Demo** & **Fill Recruiter Demo** buttons | `data-testid="login-email"`, `login-password`, `login-submit-btn`, `login-alert` |
| `register.html` | Live **4-rule Password Strength Checklist**, Show/Hide toggle, interactive **Job Seeker / Recruiter role cards** synced with `<select>` | `data-testid="register-name"`, `register-email`, `register-password`, `register-role`, `register-submit-btn`, `register-alert` |
| `jobs.html` | Keyword, location, type, min/max salary filters, **quick type pills**, removable **active filter chips**, **Quick Preview** side panel, loading spinner (`150ms` min visibility), empty state (`"No jobs found"`), retryable error banner | `data-testid="filter-keyword"`, `filter-location`, `filter-type`, `filter-min-salary`, `filter-max-salary`, `search-jobs-btn`, `loading-spinner`, `empty-state`, `error-banner`, `retry-jobs-btn` |
| `job-detail.html` | 2-column Role Specification + Application Panel, live cover-note character counter, drag-and-drop **Resume Dropzone** with selected file size pill, client + server `.pdf`/`.docx` validation, `"Already Applied"` banner | `data-testid="job-detail-title"`, `cover-note`, `resume-upload`, `apply-submit-btn`, `apply-alert`, `already-applied-banner` |
| `seeker-dashboard.html` | Route-guarded (`seeker` only), KPI summary strip (`Total Applied`, `Under Review`, `Shortlisted`), interactive **status filter tabs** (`All`, `Applied`, `Under Review`, `Shortlisted`, `Rejected`) | `data-testid="applications-table"`, `application-row-<id>`, `application-status-<id>` |
| `recruiter-dashboard.html` | Route-guarded (`recruiter` only), KPI strip (`Published Roles`, `Total Applicants`), 3-column job composer (create & edit), jobs table with non-wrapping salary/actions, accessible **delete confirmation modal** (`role="dialog"`), inline **Applicants panel** with live status `<select>` | `data-testid="recruiter-job-form"`, `save-job-btn`, `recruiter-jobs-table`, `edit-job-btn-<id>`, `delete-job-btn-<id>`, `confirm-modal`, `modal-confirm-btn`, `applicants-section`, `status-select-<id>` |

### 4.3 Deliberate Testing Edge Cases Built into the SUT
1. **Empty Search Results:** Searching unmatched keywords renders `[data-testid="empty-state"]` with `"No jobs found"` and a reset button.
2. **Invalid File Rejection:** Selecting `.exe` triggers client-side extension validation in `job-detail.js` and is also enforced server-side by Multer (`upload.js`).
3. **Unauthorized Route Redirection:** `requireRoleGuard()` in `auth.js` calls `/api/auth/me`; a seeker navigating to `/recruiter-dashboard.html` is redirected to `/jobs.html?error=unauthorized` with an error alert, and unauthenticated users are sent to `/login.html?error=auth_required`.
4. **Dynamic UI Timing:** Loading spinners, toast notifications (`showToast()`), and confirmation modals (`openConfirmModal()`) require proper explicit waits in Selenium and auto-waiting in Playwright.

---

## 5. Test Automation Suite 1: Selenium WebDriver (`tests/selenium/`)

- **Framework:** Python 3.14 + `selenium>=4.25.0` + `pytest>=8.3.0` + `pytest-html>=4.1.1`
- **Configuration:** [pytest.ini](file:///home/kishanravi/RoleSpec/tests/selenium/pytest.ini) runs `test_cases/test_*.py` with `-v --html=reports/report.html --self-contained-html`.
- **WebDriver & Fixtures ([conftest.py](file:///home/kishanravi/RoleSpec/tests/selenium/conftest.py)):**
  - Supports `--headless` CLI flag or `HEADLESS=1` env var.
  - Configures `--incognito` and disables Chrome password manager/leak-detection popups (`PasswordLeakDetection`, `PasswordManagerOnboarding`, `credentials_enable_service: False`) so post-login dialogs do not steal input focus.
  - `temp_job` fixture seeds an isolated job via `POST /api/jobs` before application/status tests and cleans it up with `DELETE` afterward.
  - `pytest_runtest_makereport` hook captures PNG screenshots automatically into `tests/selenium/screenshots/` on test failure.
- **Page Object Model (`tests/selenium/pages/`):**
  - `BasePage` (`base_page.py`): Wraps `WebDriverWait(..., ignored_exceptions=(NoSuchElementException, StaleElementReferenceException))` with `wait_page_ready()`, `scroll_into_center()`, `wait_visible()`, `wait_invisible()`, `wait_clickable()`, `wait_url_contains()`, retry-verified `fill()`, and `wait_for_toast_containing()`.
  - `LoginPage`, `RegisterPage`, `JobsPage`, `JobDetailPage`, `SeekerDashboardPage`, `RecruiterDashboardPage`.

---

## 6. Test Automation Suite 2: Playwright (`tests/playwright/`)

- **Framework:** TypeScript (`^5.7.2`) + `@playwright/test` (`^1.49.1`)
- **Configuration ([playwright.config.ts](file:///home/kishanravi/RoleSpec/tests/playwright/playwright.config.ts)):**
  - **Cross-Browser Projects:** `chromium` (`Desktop Chrome`), `firefox` (`Desktop Firefox`), `webkit` (`Desktop Safari`).
  - **Parallel Execution & Retries:** `fullyParallel: true`, `retries: 1` locally (`2` in CI).
  - **Debugging Artifacts:** `trace: 'retain-on-failure'`, `video: 'retain-on-failure'`, `screenshot: 'only-on-failure'`, plus HTML reporter in `playwright-report/`.
- **Fixtures & Page Objects:**
  - `portal.fixture.ts` injects `loginPage`, `registerPage`, `jobsPage`, `jobDetailPage`, `seekerDashboardPage`, `recruiterDashboardPage`, and an isolated `tempJob` API fixture.
  - Page Objects use Playwright's recommended locators (`getByRole`, `getByLabel(..., { exact: true })`, `getByTestId`) and web-first assertions (`toBeVisible()`, `toBeHidden()`, `toContainText()`, `toHaveURL()`).
- **Network Interception (`TC-15` in `jobs-and-apply.spec.ts`):**
  - Uses `page.route('**/api/jobs*', ...)` to return HTTP `500` JSON, verifies the spinner hides and `[data-testid="error-banner"]` displays `"Simulated server failure fetching jobs."`, then unroutes and clicks `Retry` to verify clean recovery.

---

## 7. Test Case Matrix (`TC-01` to `TC-15`)

| ID | Module | Scenario Covered | Selenium Test | Playwright Test |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Auth | Valid login (Seeker & Recruiter) + session persistence across reload | `test_tc01_valid_login_and_session_persistence` | `TC-01: Valid login and session persistence across reload` |
| **TC-02** | Auth | Empty fields, malformed email, and wrong password error alerts | `test_tc02_invalid_login_and_field_validation` | `TC-02: Invalid login credentials and required field validation` |
| **TC-03** | Auth | Weak password rejection & valid new account registration | `test_tc03_registration_validation_and_success` | `TC-03: Registration password strength validation and valid registration` |
| **TC-04** | Auth / RBAC | Seeker blocked from `/recruiter-dashboard.html` + logout route guard | `test_tc04_unauthorized_route_redirect_and_logout` | `TC-04: Unauthorized route redirection and secure logout` |
| **TC-05** | Seeker | Keyword (`QA`) + Location (`Bengaluru`) + Type (`Full-time`) + Min Salary (`500000`) | `test_tc05_keyword_search_and_multi_filter` | `TC-05: Keyword search and multi-filter job listing` |
| **TC-06** | Seeker | Empty search results (`ZZZZ_NonExistentJob_999`) show `"No jobs found"` | `test_tc06_empty_search_results` | `TC-06: Empty search results display No jobs found state` |
| **TC-07** | Seeker | Apply to job with cover note and valid `sample_resume.pdf` upload | `test_tc07_tc09_tc10_apply_duplicate_and_dashboard_tracking` | `TC-07, TC-09, TC-10: Apply with PDF, prevent duplicates, and track on dashboard` |
| **TC-08** | Seeker | Reject unsupported `.exe` file (`sample_bad.exe`) with alert | `test_tc08_invalid_resume_file_rejection` | `TC-08: Reject invalid .exe resume file upload` |
| **TC-09** | Seeker | Prevent duplicate application when revisiting applied job | Covered in `test_tc07_tc09_tc10...` | Covered in `TC-07, TC-09, TC-10...` |
| **TC-10** | Seeker | Seeker dashboard displays application and `Applied` status badge | Covered in `test_tc07_tc09_tc10...` | Covered in `TC-07, TC-09, TC-10...` |
| **TC-11** | Recruiter | Salary validation (`min > max`) + valid job creation | `test_tc11_tc12_recruiter_create_edit_delete_job` | `TC-11 & TC-12: Job form validation, create, edit, and delete with confirmation modal` |
| **TC-12** | Recruiter | Edit existing job + delete job via confirmation modal | Covered in `test_tc11_tc12...` | Covered in `TC-11 & TC-12...` |
| **TC-13** | Recruiter | Recruiter updates applicant status to `Shortlisted`; Seeker verifies update | `test_tc13_recruiter_updates_applicant_status` | `TC-13: Recruiter updates applicant status and seeker sees updated status` |
| **TC-14** | Dynamic UI | Explicit waits vs. auto-waiting on spinners, toasts, and modals | Exercised across `TC-05`–`TC-13` | Exercised across `TC-05`–`TC-13` |
| **TC-15** | Resilience | Network interception (`GET /api/jobs*` HTTP 500) + Retry UI recovery | N/A (Playwright-specific) | `TC-15: Network interception mocks failed job fetch and verifies error UI + retry` |

---

## 8. Observed Test Execution Benchmarks & Troubleshooting Log

### 8.1 Pre-Redesign Verified Run Results (Fedora 44, `http://localhost:3000`)
- **Selenium (`./.venv/bin/python -m pytest --headless`):** **10 passed in 36.28 s** (~3.63 s/test, Chrome headless).
- **Playwright (`npx playwright test --project=chromium --project=firefox`):** **22 passed in 8.7 s** (~0.40 s/test run across Chromium and Firefox).
- **Playwright WebKit (`npx playwright test`):** All 11 WebKit runs failed at `browserType.launch` because Playwright's prebuilt Linux WebKit binary expects Ubuntu's `libicu74` system dependency (`sudo npx playwright install-deps webkit` did not resolve it natively on Fedora 44).

> **Note on Current Workspace State:** After the verified 10/10 and 22/22 runs above, the UI was rebranded/redesigned to **RoleSpec** (including `styles.css` layout adjustments) and Playwright Page Objects were updated with `{ exact: true }` on `getByLabel(...)` calls to fix strict-mode collisions caused by newly added `aria-label` attributes (`"Toggle password visibility"` and `"Quick job type filter"`). Re-run both suites using the commands in Section 10 to confirm final pass status on the redesigned UI.

### 8.2 Real-World Bugs Diagnosed & Resolved During Testing
1. **Virtual Environment Path Mismatch:** Running `pytest` invoked system `pytest` (`ModuleNotFoundError: No module named 'selenium'`); resolved by running `./.venv/bin/python -m pytest`.
2. **Stale Toast Accumulation (`ui.js`):** Sequential actions in `TC-11`/`TC-12` stacked multiple toast nodes, causing Selenium to read the older `"created"` toast when expecting `"updated"`. Fixed by clearing `#toast-container` before inserting the latest toast and adding `wait_for_toast_containing()`.
3. **Off-Screen Elements & Deferred ES Modules:** `Submit Application` sat near the bottom viewport edge; fixed in Selenium `BasePage` via `scrollIntoView({block: 'center'})` and `document.readyState === "complete"`.
4. **Chrome Password Popup Focus Theft:** Headless Chrome's post-login password leak/save prompt intercepted keystrokes and clicks; fixed in `conftest.py` using `--incognito` and password-manager disable preferences.
5. **DOM Re-render `StaleElementReferenceException`:** Rapid toast/table updates threw stale-element errors in `TC-11`/`TC-12`; fixed by adding `StaleElementReferenceException` to `WebDriverWait(..., ignored_exceptions=...)`.
6. **Playwright Strict-Mode Substring Collisions:** Adding `aria-label="Toggle password visibility"` and `aria-label="Quick job type filter"` caused `getByLabel('Password')` and `getByLabel('Job Type')` to match two elements each; fixed by passing `{ exact: true }` in Playwright Page Objects.

---

## 9. Comparative Evaluation: Selenium WebDriver vs. Playwright

| Dimension | Selenium WebDriver (Python + `pytest`) | Playwright (TypeScript + `@playwright/test`) |
| :--- | :--- | :--- |
| **Speed (Observed)** | **36.28 s** for 10 tests (~3.63 s/test) | **8.7 s** for 22 test runs (~0.40 s/test) |
| **Architecture** | Out-of-process W3C WebDriver HTTP calls per command; new browser session per test | Persistent WebSocket/CDP connection; lightweight isolated `BrowserContext` per test in parallel workers |
| **Synchronization** | Manual `WebDriverWait` + `ExpectedConditions` + explicit `StaleElementReferenceException` handling | Built-in auto-waiting, actionability checks, and web-first retrying assertions |
| **Network Mocking** | Not built into standard Python Selenium bindings | Native `page.route()` request/response interception (`TC-15`) |
| **Debugging** | `pytest-html` + custom failure PNG screenshot hook | Built-in HTML report + **Trace Viewer** (`trace.zip` timeline/DOM/network) + video on failure |
| **Best Fit** | Legacy enterprise grids, W3C driver compliance, teaching low-level wait mechanics | Modern web apps, fast CI pipelines, cross-browser E2E + API/network edge-case testing |

---

## 10. Setup, Execution & Demo Commands

### Terminal 1 — Start RoleSpec Server
```bash
cd /home/kishanravi/RoleSpec/app/backend
npm install
npm start
```
- Live Web UI: `http://localhost:3000`
- Reset & Re-seed DB: `npm run seed`

### Terminal 2 — Run Selenium Suite
```bash
cd /home/kishanravi/RoleSpec/tests/selenium
python3 -m venv .venv
./.venv/bin/pip install -r requirements.txt
./.venv/bin/python -m pytest --headless
```
- Watch Chrome visibly (for live demo): omit `--headless` (`./.venv/bin/python -m pytest`).
- HTML Report: `tests/selenium/reports/report.html`
- Failure Screenshots: `tests/selenium/screenshots/`

### Terminal 2 — Run Playwright Suite
```bash
cd /home/kishanravi/RoleSpec/tests/playwright
npm install
npx playwright install
npx playwright test --project=chromium --project=firefox
```
- Interactive Demo UI Mode: `npx playwright test --project=chromium --ui`
- Open HTML Report: `npx playwright show-report`
- Inspect a Failure Trace: `npx playwright show-trace test-results/<folder>/trace.zip`
