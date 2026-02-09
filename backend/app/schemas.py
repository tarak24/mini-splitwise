from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, Field, conint

# ---- Groups ----
class GroupCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)

class GroupOut(BaseModel):
    id: int
    name: str
    created_at: datetime

    class Config:
        from_attributes = True

# ---- Members ----
class MemberCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)

class MemberOut(BaseModel):
    id: int
    group_id: int
    name: str
    created_at: datetime

    class Config:
        from_attributes = True

# ---- Expenses ----
class SplitIn(BaseModel):
    member_id: int
    share_cents: conint(gt=0)  # must be positive

class ExpenseCreate(BaseModel):
    description: str = Field(min_length=1, max_length=240)
    amount_cents: conint(gt=0)
    paid_by_member_id: int
    splits: list[SplitIn] = Field(min_length=1)

class ExpenseSplitOut(BaseModel):
    member_id: int
    share_cents: int

class ExpenseOut(BaseModel):
    id: int
    group_id: int
    description: str
    amount_cents: int
    paid_by_member_id: int
    created_at: datetime
    splits: list[ExpenseSplitOut]

    class Config:
        from_attributes = True

# ---- Balances ----
class NetBalanceOut(BaseModel):
    member_id: int
    member_name: str
    net_cents: int  # positive => is owed money, negative => owes money

class SettlementOut(BaseModel):
    from_member_id: int
    from_member_name: str
    to_member_id: int
    to_member_name: str
    amount_cents: int

class BalancesOut(BaseModel):
    net: list[NetBalanceOut]
    settlements: list[SettlementOut]
