g# Church Management System

A full-stack church management system: **React** frontend, **FastAPI** backend,
**SQLAlchemy** ORM, **MySQL** (production) / **SQLite** (dev & tests), JWT auth,
role-based access control, attendance tracking with QR codes, recurring
schedules, and reporting.

## Features

- One-time **church setup wizard** (church profile + Church Admin account)
- Public **Register a Church** flow that creates a church and its first Church Admin
- Member sign-up searches public church names; private churches are hidden and can be joined with a Church Admin-generated invite code
- **Dashboard** with stat cards and charts (weekly trend, membership growth,
  attendance per event, upcoming activities)
- **Member management** with categories (youth, children, visitors, new
  converts…), search, profiles, and per-member **QR codes** for check-in
- **Events & activities** with categories, venues, ministries, statuses, and a
  month/week **calendar view**
- **Attendance check-in** — manual status marking (present/absent/late/excused),
  visitor registration, live counters, duplicate-scan protection, CSV export
- **Recurring schedules** (weekly/monthly) with automatic occurrence expansion
  and one-click event generation
- **Ministries & departments** with rosters and leaders
- **Reports** — daily/weekly/monthly attendance, CSV export
- **Automation jobs** — event reminders, absentee flagging, schedule→event
  generation, all logged to `job_logs`
- **Roles**: system_admin, church_admin, pastor, secretary,
  attendance_checker, ministry_leader, member
- **User profile pictures** — upload or remove a personal picture from Account settings

## Project layout

```
backend/    FastAPI app (app/), tests/, requirements.txt
frontend/   React + Vite + TypeScript SPA
```

## Quick start (local development)

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux
pip install -r requirements.txt
copy .env.example .env          # then edit SECRET_KEY etc.
uvicorn app.main:app --reload --port 8000
```

API docs (Swagger): http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev                     # http://localhost:5173 (proxies /api → :8000)
```

### Database

- **Dev/tests:** SQLite — set `DATABASE_URL=sqlite:///./church.db` (default).
- **Production:** MySQL — `DATABASE_URL=mysql+pymysql://user:pass@host:3306/dbname`.
  Tables are created automatically on startup (`Base.metadata.create_all`).

### First run

1. Open http://localhost:5173 → you'll be redirected to **Church Setup**.
2. Fill in church details + church administrator account.
3. Log in and start adding members, events, and schedules.

## Desktop app (Windows and macOS)

The public download page is at `/download`. Churchgate is currently available
in the browser; desktop installers stay marked **Coming soon** until the hosted
API is deployed and a release is published. Desktop builds connect to that API
over HTTPS and require an internet connection.

For local desktop development, start the backend, then run:

```bash
cd frontend
npm run tauri:dev
```

This requires Rust and the native build prerequisites for Tauri on your
operating system. For a production build, set `VITE_API_BASE_URL` to the
absolute HTTPS API base URL ending in `/api`, then run `npm run tauri:build`.
HTTP is accepted only for localhost development.

The Desktop release GitHub Actions workflow builds Windows and macOS installers
when a `desktop-v*` tag is pushed (or when manually dispatched). Before
releasing:

1. Add the deployed API URL as the repository Actions variable
   `VITE_API_BASE_URL`, for example `https://your-domain.example/api`.
2. Ensure the backend `CORS_ORIGINS` setting includes
   `tauri://localhost` and `http://tauri.localhost` as well as any web origins.
3. Update the Tauri version in `frontend/src-tauri/tauri.conf.json`, then push
   a matching tag such as `desktop-v0.1.0`.
4. Review the generated draft release and publish it when the installers are
   ready. Signing and notarization are not configured yet; set those up before
   broad public distribution to reduce operating-system security warnings.

### Multi-church administration

- Create a platform-wide System Admin from the backend using the interactive
  bootstrap command: `python -m app.create_system_admin`.
- Sign in as System Admin and use **System Console → Churches** to create and
  review church accounts. Each new church is created with its own Church Admin.
- Choose **Manage** to open that church's isolated workspace. System Admin
  requests are scoped to the selected church; Church Admins can only access
  their own church.
- Members choose their church when creating a portal account.
- The initial Church Setup flow remains available for a standalone,
  single-church deployment.

## Automation jobs

Jobs live in `backend/app/tasks/jobs.py` and log to the `job_logs` table.
Run them on a schedule (cron / Task Scheduler / APScheduler), e.g. daily:

```bash
cd backend
.venv/Scripts/python -m app.tasks.jobs
```

Jobs included:
- `event_reminders_job` — logs reminders for events starting within 24h
- `absentee_flag_job` — flags members absent from the last 3 events
- `generate_schedule_events_job` — materializes recurring schedules into events

## Testing

```bash
cd backend
.venv/Scripts/python -m pytest tests -q
```

Tests run against an in-memory SQLite database; no external services needed.

## Docker

```bash
docker compose up --build
```

This starts MySQL, the FastAPI backend (:8000) and the built React frontend
(served by nginx on :8080). Set `SECRET_KEY` and DB credentials via `.env`.

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/login`, `GET /api/auth/me` |
| Church | `GET/PUT /api/church`, `POST /api/church/setup`, `GET /api/church/status` |
| Users | `GET/POST /api/users` (church admin within selected church) |
| System | `GET/POST /api/system/churches`, `PUT /api/system/churches/{id}` (system admin) |
| Members | `GET/POST /api/members`, `GET/PUT/DELETE /api/members/{id}` |
| Ministries | `GET/POST /api/ministries`, member roster endpoints |
| Events | `GET/POST /api/events`, `PUT/DELETE /api/events/{id}` |
| Schedules | `GET/POST /api/schedules`, `GET /api/schedules/occurrences`, `POST /api/schedules/generate-events` |
| Attendance | `POST /api/attendance/mark`, `/qr-scan`, `/visitor`, `GET /api/attendance/report` |
| Dashboard | `GET /api/dashboard/stats`, `/attendance-trend`, `/membership-growth`, `/event-attendance` |

Full interactive docs: `/docs` (Swagger UI) and `/redoc`.

## Roles & permissions

| Capability | system_admin | church_admin | pastor | secretary | attendance_checker | ministry_leader | member |
|---|---|---|---|---|---|---|---|
| Platform-wide church directory | ✅ | | | | | | |
| Church setup / users (own church) | | ✅ | | | | | |
| Dashboard & reports | selected church | ✅ | ✅ | ✅ | view | view | own portal |
| Members CRUD | selected church | ✅ | ✅ | ✅ | | view | own profile |
| Events CRUD | selected church | ✅ | ✅ | ✅ | | | view |
| Schedules CRUD | selected church | ✅ | ✅ | ✅ | | | |
| Attendance mark / QR / visitors | selected church | ✅ | ✅ | ✅ | ✅ | ✅ | own records |
| Ministries (own church) | selected church | ✅ | ✅ | ✅ | | ✅ | view |

## Google sign-in (desktop app)

The desktop app can offer **Continue with Google** on the sign-in and sign-up pages.
It opens the system browser, so it uses an OAuth client of type **Desktop app**.

1. Google Cloud Console → APIs & Services → OAuth consent screen: set it up (External), add your email as a test user while in testing.
2. Credentials → Create credentials → OAuth client ID → Application type **Desktop app**. Copy the Client ID and Client secret.
3. Backend environment (e.g. Railway): `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. GitHub repository variable `VITE_GOOGLE_CLIENT_ID` (Settings → Secrets and variables → Actions → Variables) = the same Client ID, then tag a new `desktop-v*` release. Without it the Google button is hidden.

An email that already has an account signs in to it. A new email is offered member sign-up (the person picks their church).

