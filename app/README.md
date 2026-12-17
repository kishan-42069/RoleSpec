# RoleSpec — Application Setup (SUT)

This directory contains the System Under Test (SUT) web application:
- `backend/`: Node.js + Express REST API and SQLite (`better-sqlite3`) database.
- `frontend/`: Static HTML5, CSS3, and Vanilla JavaScript pages served directly by Express.

---

## 1. Prerequisites
- **Node.js** v18+ and **npm**

---

## 2. Install & Start the Server
```bash
cd /home/kishanravi/RoleSpec/app/backend
npm install
npm start
```

The portal and API are served at:
- **Web UI:** `http://localhost:3000`
- **Health Check:** `http://localhost:3000/api/health`

To reset and re-seed the SQLite database (`app/backend/data/portal.db`):
```bash
cd /home/kishanravi/RoleSpec/app/backend
npm run seed
```

---

## 3. Seeded Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Job Seeker** | `seeker@test.com` | `Seeker@123` |
| **Recruiter** | `recruiter@test.com` | `Recruiter@123` |

---

## 4. REST API Overview

| Endpoint | Method | Access | Description |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Public | Server health status |
| `/api/auth/register` | `POST` | Public | Register a `seeker` or `recruiter` account |
| `/api/auth/login` | `POST` | Public | Authenticate and receive JWT |
| `/api/auth/me` | `GET` | Authenticated | Fetch current user profile |
| `/api/jobs` | `GET` | Public | Search/filter jobs (`q`, `location`, `type`, `minSalary`, `maxSalary`) |
| `/api/jobs/mine` | `GET` | Recruiter | List jobs owned by authenticated recruiter |
| `/api/jobs/:id` | `GET` | Public | Get job detail (plus `hasApplied` for seekers) |
| `/api/jobs` | `POST` | Recruiter | Create a new job posting |
| `/api/jobs/:id` | `PUT` | Recruiter | Update own job posting |
| `/api/jobs/:id` | `DELETE` | Recruiter | Delete own job posting |
| `/api/jobs/:id/apply` | `POST` | Seeker | Apply with `cover_note` and PDF/DOCX `resume` (<= 5 MB) |
| `/api/applications/me` | `GET` | Seeker | List seeker's submitted applications |
| `/api/jobs/:id/applications` | `GET` | Recruiter | View applicants for own job |
| `/api/applications/:id/status` | `PATCH` | Recruiter | Update applicant status (`Applied`, `Under Review`, `Shortlisted`, `Rejected`) |
