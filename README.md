# Kho-Kho Scoring App (Expo + Django)

This repository is structured with clearly separated frontend and backend projects.

## Project Structure

- `frontend/` (React Native + Expo)
  - `App.tsx`
  - `src/`
  - `package.json`
- `backend/` (Django + DRF + PostgreSQL)
  - `manage.py`
  - `khokho_backend/settings.py`
  - `apps/matches/`
    - `models.py` (model layer)
    - `controllers.py` (business logic layer)
    - `views.py` (API layer)
    - `serializers.py`
    - `urls.py`
  - `requirements.txt`

## Backend Setup

1. Install Python 3.11+.
2. Open terminal and go to backend:

```bash
cd backend
python -m venv .venv
```

3. Activate virtual environment:

```bash
# Windows PowerShell
.venv\Scripts\Activate.ps1
```

```bash
# Windows CMD
.venv\Scripts\activate.bat
```

```bash
# macOS/Linux
source .venv/bin/activate
```

4. Install dependencies:

```bash
pip install -r requirements.txt
```

5. Run migrations and start server:

```bash
python manage.py migrate
python manage.py runserver
```

Backend URL (same machine): `http://localhost:8000`

For testing from a real phone on the same Wi‑Fi, bind to all interfaces:

```bash
python manage.py runserver 0.0.0.0:8000
```

## Frontend Setup

1. Install Node.js (LTS).
2. Open terminal and go to frontend:

```bash
cd frontend
npm install
npx expo start
```

3. Run on:
- Android/iOS via Expo Go (QR scan)
- Web by pressing `w`

## Frontend API Configuration

API base is defined in [`frontend/src/config/api.js`](./frontend/src/config/api.js):

- `expo.extra.apiBaseUrl` from `frontend/app.json` (recommended), or
- `EXPO_PUBLIC_API_URL`, otherwise falls back to:
  - Android emulator: `http://10.0.2.2:8000/api`
  - Web/iOS simulator: `http://localhost:8000/api`

For real device testing on same Wi-Fi:

```bash
EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:8000/api
```

## Quick Start

Backend:

```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Frontend:

```bash
cd frontend
npm install
npx expo start
```
