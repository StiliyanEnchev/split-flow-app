# SplitFlow

SplitFlow is a full-stack expense-sharing application built with Django REST Framework and React. It supports bills, shared expenses, member balances, and settlement suggestions.

## Screenshots

### Welcome page

<img width="900" alt="SplitFlow welcome page with login and sign-up options" src="https://github.com/user-attachments/assets/dc471304-f8cf-4e04-aabe-3ffe48b7c6b5" />

| Edit expense | Login |
|:---:|:---:|
| **Edit expense**<br><img width="320" alt="Edit expense form with description, amount, and split participants" src="https://github.com/user-attachments/assets/d1249103-2bad-46a5-be8c-a5245f9737e9" /> | **Login**<br><img width="320" alt="SplitFlow login form" src="https://github.com/user-attachments/assets/db48c2d2-9ad1-4f06-978b-2b7658135b96" /> |

| Deleted bills | Bills dashboard |
|:---:|:---:|
| **Deleted bills**<br><img width="320" alt="Deleted bills with a restore option" src="https://github.com/user-attachments/assets/e177b92f-a5b8-4807-be15-e3d72c3412ee" /> | **Bills dashboard**<br><img width="320" alt="SplitFlow bills dashboard screenshot" src="https://github.com/user-attachments/assets/7156d8b9-b808-44e3-9b8f-3ac3bae4fdba" /> |

| Dashboard | Bill details |
|:---:|:---:|
| **Dashboard**<br><img width="320" alt="SplitFlow dashboard screenshot" src="https://github.com/user-attachments/assets/347b5972-b16c-424e-bdc1-065ee14acb0a" /> | **Bill details**<br><img width="320" alt="SplitFlow bill details screen" src="https://github.com/user-attachments/assets/97e75221-c9c8-4231-91e4-2facce6c7216" /> |

| Expense editor | Restore bill |
|:---:|:---:|
| **Expense editor**<br><img width="320" alt="Expense form for updating a shared expense" src="https://github.com/user-attachments/assets/619795ff-c3b9-4971-ae2d-7ea434bb7529" /> | **Restore bill**<br><img width="320" alt="Deleted bill card with restore action" src="https://github.com/user-attachments/assets/c42de11a-3ec0-47df-bf52-c51a843015ec" /> |

| Bill interface | Expense and bill view |
|:---:|:---:|
| **Bill interface**<br><img width="320" alt="SplitFlow expense and bill interface" src="https://github.com/user-attachments/assets/56331f71-ec8d-43e0-ae57-239013e55af5" /> | **Expense and bill view**<br><img width="320" alt="SplitFlow expense and bill interface" src="https://github.com/user-attachments/assets/619795ff-c3b9-4971-ae2d-7ea434bb7529" /> |

## Tech stack

- React 19, Vite, TypeScript, Redux Toolkit, TanStack Query, Tailwind CSS
- Django 5 and Django REST Framework
- SQLite for local development
- Docker Compose

## Features

- Account signup and login
- Create, edit, close/reopen, delete, and restore bills
- Add and manage bill members
- Add, edit, and delete expenses
- Select which members participate in an expense
- Equal-cent splitting with deterministic remainder distribution
- Bill balances and simplified settlement suggestions
- Dashboard totals and bill search

## Prerequisites

### Local setup

- Python 3.12 or newer
- Node.js 20 or newer
- npm

### Docker setup

- Docker
- Docker Compose

## Project structure

```text
backend/   Django REST API and SQLite database
frontend/  React and Vite application
```

## Environment configuration

The backend loads `backend/.env` when it is present.

For local development, this file is optional. To override the defaults, create `backend/.env`:

```dotenv
DEBUG=True
SECRET_KEY=replace-with-a-long-random-secret
```

Django uses a development-only fallback secret while `DEBUG=True`. Set a real `SECRET_KEY` before deploying.

## Run locally

Open two terminals from the repository root.

### 1. Start the backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

```bash
# macOS/Linux
source .venv/bin/activate

# Windows PowerShell
.venv\Scripts\Activate.ps1

# Windows Command Prompt
.venv\Scripts\activate.bat
```

Install dependencies and migrate the database:

```bash
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

The API will run at `http://127.0.0.1:8000`.

Useful backend commands:

```bash
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py createsuperuser
```

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend will run at `http://localhost:5000`.

Keep the backend running at `http://127.0.0.1:8000`, since the frontend API requests use that address.

## Run with Docker Compose

From the repository root:

```bash
docker compose up --build
```

In a second terminal, apply migrations:

```bash
docker compose exec backend python manage.py migrate
```

Stop the containers:

```bash
docker compose down
```

Open:

- Frontend: `http://localhost:5000`
- API: `http://localhost:8000`
- Django admin: `http://localhost:8000/admin/`

## First use

1. Open `http://localhost:5000`.
2. Create an account or log in.
3. Create a bill.
4. Open the bill and add members if needed.
5. Add expenses and choose who shares each expense.
6. Review balances and settlement suggestions.

## Database migrations

Whenever you pull Django model changes:

```bash
cd backend
python manage.py migrate
```

Verify whether model changes need migrations:

```bash
python manage.py makemigrations --check --dry-run
```

## Frontend build

```bash
cd frontend
npm run build
npm run preview
```

## Troubleshooting

### Migration error

```bash
cd backend
python manage.py migrate
python manage.py check
```

### Frontend cannot reach the API

Confirm that:

- Django is running at `http://127.0.0.1:8000`
- Vite is running at `http://localhost:5000`
- CORS allows `http://localhost:5000` and `http://127.0.0.1:5000`

### Port already in use

Stop the process using that port, or update the frontend port in `frontend/vite.config.ts`.

### Changes do not appear after pulling

```bash
cd backend
python manage.py migrate

cd ../frontend
npm install
npm run dev
```

## Main API routes

- `POST /splitflow/create-bill`
- `GET /splitflow/<account_id>/bills-by-user`
- `GET /splitflow/<bill_id>/bill-details`
- `PATCH /splitflow/<bill_id>/bill-edit`
- `POST /splitflow/<account_id>/bill-leave`
- `GET /splitflow/<account_id>/bills-deleted`
- `POST /splitflow/<account_id>/<bill_id>/bill-restore`
- `POST /splitflow/<bill_id>/bills/entries`
- `GET /splitflow/<bill_id>/settlement`
