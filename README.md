# SplitFlow

SplitFlow is a Django REST and React application for sharing expenses. It supports bills, members, per-expense participant selection, equal-cent splitting, and a minimal list of settlements.

## Features

- Account signup and login
- Create and manage bills
- Add bill members
- Record expenses and choose who shares each expense
- Equal splitting, with remainder cents distributed deterministically
- Final balances and simplified one-to-one settlement suggestions
- Bill and entry editing/deletion

## Development

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5000` and the API at `http://localhost:8000`.

## Docker

```bash
docker compose up --build
```
