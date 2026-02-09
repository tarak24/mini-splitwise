from __future__ import annotations

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select

from app.config import settings
from app.db import get_db
from app import models, schemas
from app.services import compute_net_and_settlements

app = FastAPI(title="Expense Splitter API")

# Parse CORS origins
cors_origins_list = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
print(f"🔧 Configured CORS origins: {cors_origins_list}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"ok": True}

# ---- Groups ----
@app.post("/groups", response_model=schemas.GroupOut)
def create_group(payload: schemas.GroupCreate, db: Session = Depends(get_db)):
    g = models.Group(name=payload.name.strip())
    db.add(g)
    db.commit()
    db.refresh(g)
    return g

@app.get("/groups", response_model=list[schemas.GroupOut])
def list_groups(db: Session = Depends(get_db)):
    return db.scalars(select(models.Group).order_by(models.Group.created_at.desc())).all()

@app.get("/groups/{group_id}", response_model=schemas.GroupOut)
def get_group(group_id: int, db: Session = Depends(get_db)):
    g = db.get(models.Group, group_id)
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")
    return g

# ---- Members ----
@app.post("/groups/{group_id}/members", response_model=schemas.MemberOut)
def add_member(group_id: int, payload: schemas.MemberCreate, db: Session = Depends(get_db)):
    g = db.get(models.Group, group_id)
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")

    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Member name required")

    m = models.Member(group_id=group_id, name=name)
    db.add(m)
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(status_code=400, detail="Member name must be unique within the group")
    db.refresh(m)
    return m

@app.get("/groups/{group_id}/members", response_model=list[schemas.MemberOut])
def list_members(group_id: int, db: Session = Depends(get_db)):
    g = db.get(models.Group, group_id)
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")
    return db.scalars(select(models.Member).where(models.Member.group_id == group_id).order_by(models.Member.created_at.asc())).all()

# ---- Expenses ----
@app.post("/groups/{group_id}/expenses", response_model=schemas.ExpenseOut)
def add_expense(group_id: int, payload: schemas.ExpenseCreate, db: Session = Depends(get_db)):
    # Validate group exists
    g = db.get(models.Group, group_id)
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")

    # Validate payer is in group
    payer = db.get(models.Member, payload.paid_by_member_id)
    if not payer or payer.group_id != group_id:
        raise HTTPException(status_code=400, detail="Payer must be a member of this group")

    # Validate splits: members belong to group, sum equals amount
    if len(payload.splits) == 0:
        raise HTTPException(status_code=400, detail="At least one split is required")

    member_ids = set(db.scalars(select(models.Member.id).where(models.Member.group_id == group_id)).all())
    split_member_ids = [s.member_id for s in payload.splits]
    if any(mid not in member_ids for mid in split_member_ids):
        raise HTTPException(status_code=400, detail="All splits must reference members in this group")

    total = sum(s.share_cents for s in payload.splits)
    if total != payload.amount_cents:
        raise HTTPException(status_code=400, detail=f"Split total ({total}) must equal amount ({payload.amount_cents})")

    e = models.Expense(
        group_id=group_id,
        description=payload.description.strip(),
        amount_cents=payload.amount_cents,
        paid_by_member_id=payload.paid_by_member_id,
    )
    db.add(e)
    db.flush()  # obtain e.id before commit

    for s in payload.splits:
        db.add(models.ExpenseSplit(expense_id=e.id, member_id=s.member_id, share_cents=s.share_cents))

    db.commit()
    db.refresh(e)

    # Reload with splits
    e2 = db.execute(
        select(models.Expense).options(selectinload(models.Expense.splits)).where(models.Expense.id == e.id)
    ).scalar_one()
    return {
        "id": e2.id,
        "group_id": e2.group_id,
        "description": e2.description,
        "amount_cents": e2.amount_cents,
        "paid_by_member_id": e2.paid_by_member_id,
        "created_at": e2.created_at,
        "splits": [{"member_id": s.member_id, "share_cents": s.share_cents} for s in e2.splits],
    }

@app.get("/groups/{group_id}/expenses", response_model=list[schemas.ExpenseOut])
def list_expenses(group_id: int, db: Session = Depends(get_db)):
    g = db.get(models.Group, group_id)
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")

    expenses = db.execute(
        select(models.Expense).options(selectinload(models.Expense.splits))
        .where(models.Expense.group_id == group_id)
        .order_by(models.Expense.created_at.desc())
    ).scalars().all()

    return [{
        "id": e.id,
        "group_id": e.group_id,
        "description": e.description,
        "amount_cents": e.amount_cents,
        "paid_by_member_id": e.paid_by_member_id,
        "created_at": e.created_at,
        "splits": [{"member_id": s.member_id, "share_cents": s.share_cents} for s in e.splits],
    } for e in expenses]

# ---- Balances ----
@app.get("/groups/{group_id}/balances", response_model=schemas.BalancesOut)
def get_balances(group_id: int, db: Session = Depends(get_db)):
    g = db.get(models.Group, group_id)
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")

    members = db.scalars(select(models.Member).where(models.Member.group_id == group_id)).all()
    expenses = db.execute(
        select(models.Expense).options(selectinload(models.Expense.splits)).where(models.Expense.group_id == group_id)
    ).scalars().all()

    members_payload = [{"id": m.id, "name": m.name} for m in members]
    expenses_payload = [{
        "amount_cents": e.amount_cents,
        "paid_by_member_id": e.paid_by_member_id,
        "splits": [{"member_id": s.member_id, "share_cents": s.share_cents} for s in e.splits],
    } for e in expenses]

    net, settlements = compute_net_and_settlements(members_payload, expenses_payload)
    return {"net": net, "settlements": settlements}
