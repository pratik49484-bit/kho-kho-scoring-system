# Django Backend (Kho-Kho API)

## 1. Install dependencies

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
# source .venv/bin/activate
pip install -r requirements.txt
```

## 2. Configure PostgreSQL

Use PostgreSQL credentials configured in `khokho_backend/settings.py` or environment variables (see `.env.example`):

- `POSTGRES_DB`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD (set to Mahakal123)`
- `POSTGRES_HOST`
- `POSTGRES_PORT`

## 3. Run migrations

```bash
python manage.py migrate
```

## 4. Start server

```bash
python manage.py runserver 0.0.0.0:8000
```

## 5. API endpoints

- `POST /api/umpire/signup/`
- `POST /api/umpire/login/`
- `GET /api/umpire-matches/{umpire_id}/`
- `POST /api/matches/`
- `POST /api/matches/{id}/start_match/`
- `POST /api/matches/{id}/submit_result/`
- `GET /api/matches/{id}/state/`
- `GET /api/export-match-excel/{id}/?umpire_id={umpire_id}`

Additional:

- `POST /api/matches/{id}/mark_incomplete/`
- `GET /api/matches/?umpire_id={umpire_id}` (filtered list)

## 6. PostgreSQL verification queries

```sql
SELECT * FROM matches_match;
SELECT * FROM matches_matchresult;
SELECT * FROM matches_umpire;
```

