from sqlalchemy import select
from app.db import SessionLocal
from app import models

def run_seed():
    db = SessionLocal()
    try:
        existing = db.scalar(select(models.Group).where(models.Group.name == "Weekend Trip"))
        if existing:
            print("Seed already exists.")
            return

        g = models.Group(name="Weekend Trip")
        db.add(g)
        db.flush()

        alice = models.Member(group_id=g.id, name="Alice")
        bob = models.Member(group_id=g.id, name="Bob")
        charlie = models.Member(group_id=g.id, name="Charlie")
        db.add_all([alice, bob, charlie])
        db.flush()

        # Expense 1: Dinner $60, paid by Alice, split equally
        e1 = models.Expense(group_id=g.id, description="Dinner", amount_cents=6000, paid_by_member_id=alice.id)
        db.add(e1)
        db.flush()
        db.add_all([
            models.ExpenseSplit(expense_id=e1.id, member_id=alice.id, share_cents=2000),
            models.ExpenseSplit(expense_id=e1.id, member_id=bob.id, share_cents=2000),
            models.ExpenseSplit(expense_id=e1.id, member_id=charlie.id, share_cents=2000),
        ])

        # Expense 2: Gas $30, paid by Bob, Alice+Bob split
        e2 = models.Expense(group_id=g.id, description="Gas", amount_cents=3000, paid_by_member_id=bob.id)
        db.add(e2)
        db.flush()
        db.add_all([
            models.ExpenseSplit(expense_id=e2.id, member_id=alice.id, share_cents=1500),
            models.ExpenseSplit(expense_id=e2.id, member_id=bob.id, share_cents=1500),
        ])

        db.commit()
        print("Seed inserted.")
    finally:
        db.close()

if __name__ == "__main__":
    run_seed()
