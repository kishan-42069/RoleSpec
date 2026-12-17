# Selenium WebDriver vs. Playwright — Comparative Analysis Report

This report compares **Selenium WebDriver (Python + pytest)** and **Playwright (TypeScript + `@playwright/test`)** based directly on building and executing both Page Object Model (POM) automation suites against the **Job Testing Portal** System Under Test (`http://localhost:3000`).

---

## 1. Setup & Configuration Effort

| Aspect | Selenium WebDriver (`tests/selenium/`) | Playwright (`tests/playwright/`) |
| :--- | :--- | :--- |
| **Language & Runner** | Python 3.14 + `pytest` + `pytest-html` | TypeScript + `@playwright/test` |
| **Installation Steps** | Create Python `.venv`, `pip install -r requirements.txt` | `npm install` + `npx playwright install` |
| **Driver / Browser Management** | Selenium 4 Manager auto-resolves `chromedriver` for installed Chrome | Bundled Chromium, Firefox, and WebKit binaries managed via CLI |
| **OS Dependency Caveat** | Relies on host Chrome installation; needed `--incognito` and password-manager prefs to suppress Chrome popup focus interference | Chromium and Firefox ran immediately on Fedora 44; WebKit required Ubuntu-targeted `libicu74` (`sudo npx playwright install-deps webkit` did not satisfy it natively on Fedora 44) |
| **Config Files** | `pytest.ini` + `conftest.py` (WebDriver fixture, failure hook) | Single declarative `playwright.config.ts` (projects, retries, trace, video, HTML reporter) |

**Takeaway:** Playwright provides a more unified, out-of-the-box test runner with built-in fixtures, reporters, and parallel execution, whereas Selenium required custom `conftest.py` boilerplate for driver lifecycle and failure screenshots.

---

## 2. Execution Speed Benchmark

Measured locally on Fedora 44 against the Express + SQLite server (`http://localhost:3000`):

| Metric | Selenium (`pytest --headless`) | Playwright (`--project=chromium --project=firefox`) |
| :--- | :--- | :--- |
| **Browsers Executed** | Chrome (headless) | Chromium + Firefox (headless, parallel workers) |
| **Tests Executed** | 10 tests (`TC-01`–`TC-14`) | 22 test runs (11 specs x 2 browsers, `TC-01`–`TC-15`) |
| **Total Wall-Clock Time** | **36.28 s** | **8.7 s** |
| **Average Time per Test Run** | ~3.63 s / test | ~0.40 s / test |
| **Pass Rate** | 10 / 10 (100%) | 22 / 22 (100% on Chromium + Firefox) |

**Why Playwright was ~4x faster overall (despite running 2.2x more test runs):**
1. Playwright runs tests across parallel workers using lightweight isolated **BrowserContexts** instead of launching a fresh full browser process per test.
2. Playwright communicates over persistent WebSocket/CDP protocols rather than HTTP JSON Wire/W3C WebDriver round-trips per command.

---

## 3. Handling of Flaky Tests & Waits

During real execution against the Job Testing Portal, several concrete synchronization differences emerged:

- **Explicit Waits & Stale DOM Elements (`StaleElementReferenceException`):**
  - In Selenium, replacing toast notifications (`showToast()`) or re-rendering the recruiter jobs table caused `StaleElementReferenceException` when polling DOM nodes mid-update. Fixing this required adding `StaleElementReferenceException` to `WebDriverWait(..., ignored_exceptions=...)` in `BasePage`.
  - In Playwright, auto-waiting and web-first assertions (`await expect(locator).toContainText(...)`, `await expect(locator).toBeVisible()`) re-query locators automatically without throwing stale-element exceptions.
- **Scrolling, Input Reliability & Browser Popups:**
  - In Selenium headless Chrome, off-screen submit buttons (`Submit Application`), deferred ES modules (`<script type="module">`), and Chrome's post-login password save/leak popups caused dropped keystrokes and missed clicks until `BasePage` added `document.readyState === "complete"` checks, `scrollIntoView`, value verification retries, and `--incognito` + password-manager disable prefs.
  - Playwright's isolated browser contexts and actionability checks (auto-scrolling, visibility, stability, and hit-target checks before clicking/typing) passed on the first execution across Chromium and Firefox.
- **Network Mocking (`TC-15`):**
  - Playwright natively supports `page.route('**/api/jobs*', ...)` to simulate HTTP 500 errors and verify error/retry UI without extra proxy tools, whereas Selenium WebDriver has no built-in network interception API in standard Python bindings.

---

## 4. Debugging Tools (Screenshots vs. Trace Viewer)

| Capability | Selenium | Playwright |
| :--- | :--- | :--- |
| **Failure Artifact** | Custom `pytest_runtest_makereport` hook saves PNG to `tests/selenium/screenshots/` | Built-in `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`, `trace: 'retain-on-failure'`, and `error-context.md` |
| **HTML Report** | `pytest-html` self-contained report (`tests/selenium/reports/report.html`) | Interactive Playwright HTML report (`tests/playwright/playwright-report/index.html`) |
| **Root-Cause Inspection** | Static screenshot at failure moment + Python stacktrace | **Trace Viewer** (`npx playwright show-trace ...`) showing step-by-step DOM snapshots, network requests, console logs, and exact failing locator |

During debugging in this project, Selenium screenshots were useful for catching visual state (such as off-screen buttons and empty inputs), while Playwright's `error-context.md` and `trace.zip` immediately surfaced exact environment errors (such as missing WebKit `libicu74`).

---

## 5. Best-Use Recommendations

- **Choose Playwright when:**
  - Testing modern JavaScript/SPA/async web apps where auto-waiting, network interception (`page.route`), parallel context isolation, and Trace Viewer debugging dramatically reduce flakiness and execution time.
  - Starting greenfield E2E suites in TypeScript/JavaScript or Python (`pytest-playwright`).
- **Choose Selenium WebDriver when:**
  - Maintaining legacy enterprise test suites already standardized on Selenium Grid, Java/C#/Python WebDriver ecosystems, or W3C WebDriver compliance across specialized browsers/devices.
  - Academic foundations require understanding low-level WebDriver protocol mechanics and explicit `WebDriverWait` / `ExpectedConditions` synchronization patterns.
