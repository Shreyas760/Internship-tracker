# Internship Tracker

A full-stack MERN application for tracking internship applications through every stage of the process, with a status history timeline, search and filters, and a dashboard that surfaces upcoming and overdue deadlines.

**Demo videos:** [App walkthrough](https://drive.google.com/file/d/16G3T-UmMiSOZVaBz0Gzl4x613T2jlthJ/view?usp=sharing) · [Tests, dropdowns and Code0 log](https://drive.google.com/file/d/1FZ6JEu7FHq_N9L4VYtF_6PpmQ53crO6g/view?usp=sharing)

## The problem

Applying to many internships at once means juggling companies, roles, deadlines and stages (applied, online assessment, interview, offer) across spreadsheets and email. It's easy to miss a deadline or forget where you stand. This app keeps everything in one place and warns you about what's due.

## Features

- **Accounts:** register and log in with JWT authentication; passwords are hashed with bcrypt.
- **Applications:** create, view, edit and delete applications (company, role, job link, deadline, notes).
- **Status workflow:** Applied → Online Assessment → Interview → Offer / Rejected, with an optional note on each change.
- **Status history timeline:** every status change is recorded with a timestamp and shown on the detail page.
- **Search, filter and pagination:** search by company or role, filter by status, page through results.
- **Dashboard:** counts per status, applications due in the next 7 days, and overdue ones, all from one MongoDB aggregation.
- **Data isolation:** every query is scoped to the logged-in user, so users can only see their own applications.
- **Validation and error handling:** server-side validation with clear error messages, a central error handler, and loading, error and empty states in the UI.
- **Kanban board:** drag cards between status columns; the move shows instantly, is saved through the existing status endpoint, and is rolled back with an error message if the request fails.

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB (Atlas), Mongoose |
| Backend | Node.js, Express |
| Frontend | React (Vite), React Router, Axios |
| Auth and security | JWT, bcryptjs, helmet, CORS, express-rate-limit |
| Validation | Zod (server), HTML5 validation (client) |
| Testing | Jest, Supertest, mongodb-memory-server |
| AI tool | Code0 VS Code extension |

## Architecture

```
Internship-tracker/
├── client/                    React app (Vite)
│   └── src/
│       ├── api/               Axios instance + API functions
│       ├── components/        Layout, ProtectedRoute, forms, badges, pagination
│       ├── context/           AuthContext (login state, token handling)
│       ├── pages/             Login, Register, Dashboard, list, detail, new/edit
│       ├── hooks/ utils/ constants/
├── server/
│   └── src/
│       ├── app.js             Express app (no listen, so tests can import it)
│       ├── server.js          Env check, DB connection, listen
│       ├── routes/            URL → controller mapping
│       ├── controllers/       HTTP layer (req/res)
│       ├── services/          Business logic
│       ├── models/            Mongoose schemas (User, Application)
│       ├── validators/        Zod schemas
│       ├── middleware/        auth (JWT), validate, errorHandler
│       └── tests/             Jest + Supertest suites
└── docs/                      Code0 log, bugs and limitations, screenshots
```

**Request flow:** `route → protect (JWT) → validate (Zod) → controller → service → Mongoose model → MongoDB`. Errors thrown anywhere reach one central error handler that returns `{ success: false, message }`.

### API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/auth/me` | Current user (protected) |
| GET | `/api/applications?status=&q=&page=&limit=` | List with filter, search, pagination |
| POST | `/api/applications` | Create |
| GET | `/api/applications/stats` | Dashboard stats (counts, upcoming, overdue) |
| GET / PUT / DELETE | `/api/applications/:id` | Read, update, delete |
| PATCH | `/api/applications/:id/status` | Change status and append history |

## Setup and installation

**Prerequisites:** Node.js 18 or newer, Git, and a MongoDB database (a free MongoDB Atlas cluster works, or a local MongoDB).

```bash
git clone https://github.com/Shreyas760/Internship-tracker.git
cd Internship-tracker
```

**1. Backend**

```bash
cd server
npm install
```

Create `server/.env` from the example (Windows: `copy .env.example .env`, macOS/Linux: `cp .env.example .env`) and fill in:

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `PORT` | API port (default `5000`) |
| `CLIENT_ORIGIN` | Frontend URL (`http://localhost:5173`) |

**2. Frontend**

```bash
cd ../client
npm install
```

No `.env` is needed locally because Vite proxies `/api` to the backend. For a deployment, set `VITE_API_URL` (see `client/.env.example`).

## Running the application

Use two terminals:

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev

# Terminal 2: React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173, register an account and add your first application.

## Testing

```bash
cd server
npm test
```

The suites use Jest and Supertest against an in-memory MongoDB (`mongodb-memory-server`), so your real database is never touched. The first run downloads a MongoDB binary, so it can take a few minutes. Test count: Result: 53 tests across 4 suites, all passing.

Covered workflows: registration and login (including hashing, duplicate emails and bad or expired tokens), application CRUD, validation errors, ownership isolation between users, search/filter/pagination, status changes with history, the stats aggregation, body-size limits, and malformed JSON handling. The frontend was tested manually with a checklist (auth flow, CRUD, filters, errors with the server stopped, and cross-user access).

## Screenshots

| | |
|---|---|
| ![Dashboard](docs/screenshots/Dashboard.png) | ![Applications list](docs/screenshots/applications-list.png) |
| ![Detail with timeline](docs/screenshots/detail-timeline.png) | ![Kanban board](docs/screenshots/Kanban.png) | ![Another user's record is hidden](docs/screenshots/isolation-404.png) |

![Empty state](docs/screenshots/Dashboard-empty.png)

## AI development experience: Code0

I used the Code0 VS Code extension for focused, reviewable tasks. For each one I wrote a structured prompt (Context, Task, Constraints, Expected output, How I'll verify), reviewed the output against a checklist before accepting it, and tested it. The full log, with what I asked, what Code0 produced, and what I checked or changed, is in [`docs/CODE0_LOG.md`](docs/CODE0_LOG.md). Bugs found along the way are in [`docs/BUGS_AND_LIMITATIONS.md`](docs/BUGS_AND_LIMITATIONS.md).

### Specific tasks where I used Code0

1. **Express foundation (app, server, error handling).** Code0 generated the app/server split and the central error handler. *Verified:* `app.js` has no `listen()`, `dotenv` loads first, and unexpected errors never leak details. *Found and fixed:* Code0 detected malformed JSON using a multer error code that never fires with `express.json`, so I replaced it with the correct `entity.parse.failed` check and added a test.
2. **JWT auth middleware (`protect`).** Code0 wrote the middleware that reads the Bearer token, verifies it, loads the user and sets `req.user`. *Verified:* I checked it against my own checklist, then tested missing, tampered and expired tokens, all returning 401. The code was accepted without changes.
3. **Dashboard stats aggregation.** Code0 wrote one `$facet` pipeline for counts, upcoming and overdue deadlines. *Verified and fixed:* UI testing showed that both projections dropped `_id`, which broke dashboard links, and that the per-status counts came back as an array. I fixed the projections and added assertions. I also confirmed that Code0's overdue sort order was correct and my own reference had it backwards.
4. **Tests for the stats endpoint (Test Writer).** Code0 wrote 7 tests and a list of gaps in the existing suite. *Verified:* I read every test and ran a mutation check (breaking the code on purpose to confirm a test fails). About half of the gap list was valid and I added those tests by hand. The rest were auth cases already covered, so I rejected them.
5. **Security review.** Code0 reviewed the backend and returned 9 findings. *Verified:* I checked each against the real code and rejected the wrong ones (it claimed there was no rate limiting on auth routes and no body size limit, both of which existed). I accepted four: a startup check for required environment variables, always masking unexpected server errors, a general API rate limiter, and trust-proxy configuration for deployment.
6. **Kanban board.** Code0 (running through GitHub Copilot, because the free OpenRouter daily limit had run out) created the board page with `@dnd-kit/core`, the route, the nav link and the styles, reusing the existing status endpoint. *Verified:* I reviewed the code against my checklist (the optimistic update happens before the request, the rollback restores the original status captured before the update, same-column drops make no request, and a drag distance threshold keeps links clickable). I then tested dragging, persistence after refresh, the history timeline entry, and the rollback with the server stopped.

**What I learned:** AI output is a draft. The most valuable habits were reviewing against a checklist, checking the API from the UI's side, and proving tests can fail.

## Known limitations

- The JWT is stored in `localStorage`, which an XSS flaw could expose. httpOnly cookies are safer but need CSRF protection; I chose `localStorage` for simplicity and validate all input on the server.
- Tokens can't be revoked before they expire, and there are no refresh tokens, email verification or account lockout.
- Deadlines are stored as UTC-midnight dates, so an application counts as overdue from the early hours of its deadline day.
- Search uses a case-insensitive regex on company and role (not indexed, and doesn't search notes).
- Status updates aren't atomic across simultaneous requests (low risk for a single-user tool).
- The rate limiters are disabled in the test environment, so they were checked manually only.
- Frontend automated tests are limited; the UI was tested manually.
- The Kanban board shows the first 50 applications and is mouse-oriented (no keyboard or touch tuning).

## Future improvements

A "Saved / To apply" stage for roles not yet applied to, email reminders for deadlines, CSV export, httpOnly-cookie authentication with refresh tokens, and a text index for faster search.

## Author

Shreyas Kudale · [GitHub](https://github.com/Shreyas760)