# Expense Splitter (Mini Splitwise) — Full Stack Assessment

A small but complete full‑stack app to split expenses among group members and compute "who owes whom".

**Stack**
- Frontend: React + TypeScript (Vite)
- Backend: Python (FastAPI)
- DB: PostgreSQL
- ORM + migrations: SQLAlchemy + Alembic

## Features / Workflows
- Create a group
- Add members to a group
- Add an expense with **selective member splitting** (choose which members to include)
- Equal split helper with validation (splits must sum to exact amount)
- View balances (net) and a suggested **settle‑up** list ("who owes whom")
- Loading states, error states, comprehensive form validation

---

## Quick Start (Local)

### 0) Prereqs
- Docker + Docker Compose
- Node.js 18+
- Python 3.11+

### 1) Clone & set env
Copy env examples:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2) Start Postgres
```bash
docker compose up -d db
```

### 3) Backend setup
```bash
cd backend
python -m venv .venv
# mac/linux
source .venv/bin/activate
# windows (powershell)
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
alembic upgrade head
python -m app.seed  # optional but recommended
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend runs at: http://localhost:8000  
API docs: http://localhost:8000/docs

### 4) Frontend setup
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:5173

---

## Environment Variables

### backend/.env
See `backend/.env.example` for defaults. The main variable:
- `DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5433/splitwise`

### frontend/.env
- `VITE_API_URL=http://localhost:8000`

---

## Tests (optional)
Backend (very small sanity tests):
```bash
cd backend
pytest -q
```

---

## Happy Path (Evaluator)
1. Start db (docker compose)
2. Run backend migrations + seed:
   - `alembic upgrade head`
   - `python -m app.seed`
3. Start backend + frontend
4. In UI:
   - Open **Groups**, click the seeded group
   - Add an expense with payer + splits
   - Go to **Balances** to see “who owes whom”

---

## Notes to Evaluator
**Tradeoffs**
- No authentication (timeboxed). Groups are treated as the “unit of access.”
- UI is intentionally minimal but usable with validation + loading states.
- Settle‑up uses a standard greedy matching algorithm (debtors → creditors). It produces a valid minimal-ish set of transfers but not necessarily globally optimal in every case.

**Known limitations**
- No currency support beyond a single currency per group.
- No edit/delete flows for expenses (easy extension).
- No invitations / share links / multi-user accounts.

**What I’d build next**
- Auth + invites (magic links)
- Expense editing + audit trail
- Multi-currency with FX rates
- “Activity feed” & better filtering/search
