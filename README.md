# Task Management System

A full-stack task management app with JWT authentication and role-based access (Admin / User).

- **Backend:** Django 5 + Django REST Framework + SimpleJWT + SQLite
- **Frontend:** React 18 + Vite + React Router + Axios
- **Deployment:** Dockerized with Docker Compose (nginx reverse proxy)

## Features

**Admin**
- Login
- Create users (admin or regular user)
- Create tasks
- Assign / re-assign tasks to users
- View, filter, and manage all tasks

**User**
- Login
- View tasks assigned to them
- Update task status (`Pending` → `In Progress` → `Completed`)

---

## Run with Docker (recommended)

The only thing you need installed is [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone <your-repo-url>
cd FSD
docker compose up --build
```

Open **http://localhost:8080** and log in:

- Email: `admin@example.com`
- Password: `admin123`

To stop:
```bash
docker compose down
```

To stop and wipe the database volume:
```bash
docker compose down -v
```

### What the compose stack does
- `backend` — Django + Gunicorn on internal port 8000, runs migrations and seeds the admin user on first start. Data persists in a named volume (`backend_data`).
- `frontend` — React build served by nginx on port `8080`. Nginx reverse-proxies `/api/`, `/admin/`, and `/static/` to the backend, so the React app uses relative URLs and no host info is baked into the bundle.

### Overriding defaults
Copy `.env.example` to `.env` at the project root and edit:
```env
SECRET_KEY=your-long-random-string
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=changeme
ADMIN_NAME=Your Name
```
Docker Compose will pick these up automatically.

---

## Local development (without Docker)

### Backend

```bash
cd backend
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1            # Windows PowerShell
# source venv/bin/activate              # macOS / Linux

pip install -r requirements.txt
python manage.py migrate
python manage.py seed_admin
python manage.py runserver
```

API at `http://localhost:8000/api/`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App at `http://localhost:5173/`.

---

## Project structure

```
FSD/
├── docker-compose.yml
├── .gitignore
├── .env.example
├── README.md
│
├── backend/                Django project
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── taskmanager/        project settings
│   └── core/               app (models, serializers, views, urls, permissions)
│
└── frontend/               React + Vite app
    ├── Dockerfile
    ├── .dockerignore
    ├── nginx.conf
    ├── package.json
    ├── .env                local dev (gitignored)
    ├── .env.production     used during Docker build
    └── src/
```

---

## API reference

All endpoints are prefixed with `/api/`. Protected endpoints require an `Authorization: Bearer <access_token>` header.

### Auth
| Method | URL              | Auth     | Description                                                |
|--------|------------------|----------|------------------------------------------------------------|
| POST   | `/auth/login/`   | Public   | Body: `{ email, password }`. Returns `access`, `refresh`, `user`. |
| POST   | `/auth/refresh/` | Public   | Body: `{ refresh }`. Returns new `access`.                 |
| GET    | `/auth/me/`      | Any user | Current user profile.                                      |

### Users (admin only)
| Method | URL                       | Description                                                       |
|--------|---------------------------|-------------------------------------------------------------------|
| GET    | `/users/`                 | List all users.                                                   |
| POST   | `/users/`                 | Create user. Body: `{ name, email, password, role }`.             |
| DELETE | `/users/{id}/`            | Delete user.                                                      |
| GET    | `/users/assignable/`      | List users with `role=user` for the task-assignment dropdown.     |

### Tasks
| Method | URL                          | Auth                   | Description                                                  |
|--------|------------------------------|------------------------|--------------------------------------------------------------|
| GET    | `/tasks/`                    | Any (filtered by role) | Admin sees all tasks; user sees only their assigned tasks.   |
| POST   | `/tasks/`                    | Admin                  | Body: `{ title, description, assigned_to, due_date }`.       |
| PATCH  | `/tasks/{id}/`               | Admin                  | Update any field.                                            |
| DELETE | `/tasks/{id}/`               | Admin                  | Delete task.                                                 |
| PATCH  | `/tasks/{id}/status/`        | Admin or assignee      | Body: `{ status }`.                                          |
| PATCH  | `/tasks/{id}/assign/`        | Admin                  | Body: `{ assigned_to }` (null to unassign).                  |

Query params on `GET /tasks/`:
- `status=Pending|In Progress|Completed`
- `assigned_to=<user_id>` (admin only)

---

## Roles & authorization

- `admin` — can manage users and all tasks.
- `user` — can only see and update status of their own assigned tasks.

Auth is enforced at three layers:
1. **Global default** — every API view requires a valid JWT (`IsAuthenticated`).
2. **Per-view permission** — admin-only endpoints add `IsAdmin`.
3. **Row-level filtering** — `get_queryset()` returns only the requesting user's tasks for non-admins.

JWT tokens embed `role`, `name`, and `email` so the frontend can route based on role without an extra round trip.

---

## Push this repo to GitHub

```bash
cd C:\FSD
git init
git add .
git commit -m "Task management system: Django + React + Docker"

# create an empty repo on github.com first, then:
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

The included `.gitignore` keeps these out of the repo:
- `.env` files (secrets)
- `venv/`, `node_modules/`, `dist/`, build artifacts
- `db.sqlite3`, `__pycache__/`, IDE folders, OS metadata

---

## Default flow to demo

1. Visit http://localhost:8080 and log in as `admin@example.com / admin123`.
2. Open the **Users** tab → **+ New User**, create a regular user.
3. Open the **Tasks** tab → **+ New Task**, assign it to that user.
4. Log out and log in as the new user — the assigned task appears.
5. Update the status; switch back to admin to see it reflected.
