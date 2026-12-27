# System Testing & Code Coverage Report (c.2 & c.3)

## 1. Test Environment & Tools
- **Project:** DRL-Tracker (HTML/CSS/JS ES Modules, client-side `localStorage`)
- **Branch:** `feat/tt-officer` (merged with `origin/main`)
- **Automated System Testing Tool (c.2):** Playwright (`@playwright/test`, Chromium headless, 1 worker, static server `http://127.0.0.1:5500`)
- **Code Coverage Tool (c.3):** Playwright V8 JS Coverage converted to Istanbul format (`v8-to-istanbul`, `istanbul-lib-coverage`, `istanbul-lib-report`, `istanbul-reports`)
- **Test File:** `tests/system/officer.spec.js`
- **Coverage Output:** `coverage/index.html`, `coverage/coverage-summary.json`
- **Execution Command:** `npm run test:system`
- **Overall Result:** 7 passed (13.2s)

## 2. Automated System Test Cases (c.2)

| # | Test Scenario | Duration | Status |
|---|---|---|---|
| 1 | Auth: wrong password validation, role redirect for 5 roles, `authGuard` blocking unauthorized access | 2.3s | Pass |
| 2 | UC13 (Faculty): scope filtering (Faculty-only), block Reject without reason, Reject to `Draft`, Approve to `Approved`, `SystemLog` & `Notification` | 712ms | Pass |
| 3 | UC13 (University): scope filtering (University-only), block Reject without reason, Reject to `Draft`, Approve to `Approved` | 609ms | Pass |
| 4 | UC11 (Faculty): details modal open/close, criteria & reason validation, `REQUIRES ADDITIONAL EVIDENCE`, `INVALID`, `VALID` | 2.1s | Pass |
| 5 | UC12 (Faculty): score breakdown modal, skip unchanged save, reason & 0–100 range validation, save adjustment, submit `FACULTY RECOMMENDED` | 2.3s | Pass |
| 6 | UC16 (University): student supporting records modal, adjust score with reason validation, `RETURNED TO FACULTY`, `UNIVERSITY APPROVED` & `officialScore` update | 1.7s | Pass |
| 7 | End-to-End cross-role flow: Faculty (UC11 → UC12) → University (UC16) → Faculty sees semester locked | 1.3s | Pass |

## 3. Code Coverage Summary (c.3)

| Test Type | Statement Coverage | Branch Coverage | Function Coverage | Line Coverage |
|---|---:|---:|---:|---:|
| **System Testing (TT)** | 64.03% | 77.39% | 63.85% | 64.03% |
| **Unit Testing (TV)** | *(TV điền)* | *(TV điền)* | *(TV điền)* | *(TV điền)* |

## 4. Detailed Coverage per File (System Testing)

| File | % Stmts | % Branch | % Funcs | % Lines |
|---|---:|---:|---:|---:|
| `src/js/auth/authConstants.js` | 100 | 100 | 100 | 100 |
| `src/js/auth/authGuard.js` | 60.86 | 50 | 20 | 60.86 |
| `src/js/auth/authService.js` | 47.12 | 42.85 | 25 | 47.12 |
| `src/js/auth/mockAccounts.js` | 100 | 100 | 100 | 100 |
| `src/js/officer/facultyOfficer.js` | 70.82 | 73.68 | 82.35 | 70.82 |
| `src/js/officer/universityOfficer.js` | 50.82 | 62.16 | 64.28 | 50.82 |
| `src/js/share/storage.js` | 62.33 | 98.37 | 64.1 | 62.33 |
| `src/js/student/scoreCalculator.js` | 78.07 | 57.57 | 75 | 78.07 |
| **All files (8 loaded files)** | **64.03** | **77.39** | **63.85** | **64.03** |

## 5. Coverage Notes & Observed Issues
- **Scope note:** The 64.03% aggregate reflects the 8 JS files loaded during the 7 automated Auth + Officer tests (`UC11`, `UC12`, `UC13`, `UC16`). Uncovered modules outside this suite include `src/js/admin/*`, `src/js/organization/*`, and student modules other than `scoreCalculator.js`; `src/js/auth/login.js` was not captured in the Istanbul table after redirect.
- **Uncovered lines within covered files:** Mainly defensive `catch`/error branches, `storage` cross-tab event listeners, appeal/resubmit helpers in `storage.js`, and empty-state rendering branches.
- **Defects noted during inspection:**
  1. `src/js/officer/facultyOfficer.js` (`renderExceptionalActivities`): references undeclared variable `appeals` in the `record.status === "INVALID"` condition (latent `ReferenceError` if the status filter is widened beyond `PENDING`).
  2. `src/js/share/storage.js` (`approveOfficialScores`): does not push the finalized semester into `lockedSemesters` in `localStorage`, so the `Locked Semesters` KPI card (`#lockedSemesterCount`) on `university_officer.html` stays `0` even though the proposal status is `UNIVERSITY APPROVED` and inputs are disabled.