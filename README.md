# RoleSpec (Automated QA Job Portal Project)

**RoleSpec** is a full-stack job portal web application (System Under Test) paired with two Page Object Model (POM) end-to-end test automation suites (**Selenium WebDriver** and **Playwright**) and a comparative evaluation report.

---

## Project Structure

```text
RoleSpec/
├── app/
│   ├── backend/                # Node.js + Express + SQLite REST API & seed data
│   ├── frontend/               # HTML5 + CSS3 + Vanilla JS UI
│   └── README.md               # App setup & API docs
├── tests/
│   ├── selenium/               # Python + Selenium WebDriver + pytest + pytest-html (POM)
│   │   ├── fixtures/
│   │   ├── pages/
│   │   ├── test_cases/
│   │   ├── reports/
│   │   └── screenshots/
│   └── playwright/             # TypeScript + @playwright/test (POM + fixtures)
│       ├── fixtures/
│       ├── pages/
│       ├── tests/
│       ├── playwright.config.ts
│       └── playwright-report/
├── docs/
│   ├── TEST_PLAN.md            # Scope, entry/exit criteria, Test Case Matrix (TC-01 to TC-15)
│   └── COMPARISON_REPORT.md    # Selenium vs. Playwright benchmarks & analysis
└── README.md                   # Master project documentation
```

---

## Dummy / Seeded Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Job Seeker** | `seeker@test.com` | `Seeker@123` |
| **Recruiter** | `recruiter@test.com` | `Recruiter@123` |

---

## Step-by-Step Terminal Commands

### 1. Start the Application (SUT)
Keep this running in **Terminal 1** before executing either test suite:
```bash
cd /home/kishanravi/RoleSpec/app/backend
npm install
npm start
```
Open `http://localhost:3000` in your browser to explore the portal manually.
*(To reset the SQLite database to its initial seeded state, run `npm run seed` inside `app/backend/`.)*

### 2. Run the Selenium WebDriver Suite (Terminal 2)
```bash
cd /home/kishanravi/RoleSpec/tests/selenium
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
./.venv/bin/python -m pytest --headless
```
- Omit `--headless` to watch Chrome run interactively.
- **View HTML Report:** open `tests/selenium/reports/report.html` in your browser.
- **Failure Screenshots:** automatically saved to `tests/selenium/screenshots/`.

### 3. Run the Playwright Suite (Terminal 2)
```bash
cd /home/kishanravi/RoleSpec/tests/playwright
npm install
npx playwright install
```
Run across all configured browsers (`chromium`, `firefox`, `webkit`):
```bash
npx playwright test
```
Or run on Chromium and Firefox (recommended on Fedora Linux if WebKit's `libicu74` dependency is unavailable):
```bash
npx playwright test --project=chromium --project=firefox
```
- **View HTML Report:** `npx playwright show-report`
- **View Failure Trace:** `npx playwright show-trace test-results/<failure-folder>/trace.zip`

---

## Documentation
- [Test Plan & Test Case Matrix (TC-01 to TC-15)](./docs/TEST_PLAN.md)
- [Selenium vs. Playwright Comparison Report](./docs/COMPARISON_REPORT.md)
- [Application & API Setup](./app/README.md)
