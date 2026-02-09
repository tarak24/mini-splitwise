from __future__ import annotations

from collections import defaultdict

def compute_net_and_settlements(members: list[dict], expenses: list[dict]) -> tuple[list[dict], list[dict]]:
    """
    members: [{id, name}]
    expenses: [{
        amount_cents, paid_by_member_id,
        splits: [{member_id, share_cents}]
    }]

    Net balance per member:
      net = paid - owed
      net > 0 => should receive money
      net < 0 => owes money
    """
    member_by_id = {m["id"]: m for m in members}
    net = defaultdict(int)

    for e in expenses:
        net[e["paid_by_member_id"]] += e["amount_cents"]
        for s in e["splits"]:
            net[s["member_id"]] -= s["share_cents"]

    net_list = []
    for m in members:
        net_list.append({
            "member_id": m["id"],
            "member_name": m["name"],
            "net_cents": int(net[m["id"]]),
        })

    # Settlements: greedy matching debtors -> creditors
    creditors = [(m["id"], net[m["id"]]) for m in members if net[m["id"]] > 0]
    debtors = [(m["id"], -net[m["id"]]) for m in members if net[m["id"]] < 0]  # store positive owed amount

    creditors.sort(key=lambda x: x[1], reverse=True)
    debtors.sort(key=lambda x: x[1], reverse=True)

    i = j = 0
    settlements = []
    while i < len(debtors) and j < len(creditors):
        debtor_id, debtor_amt = debtors[i]
        cred_id, cred_amt = creditors[j]
        pay = min(debtor_amt, cred_amt)
        if pay > 0:
            settlements.append({
                "from_member_id": debtor_id,
                "from_member_name": member_by_id[debtor_id]["name"],
                "to_member_id": cred_id,
                "to_member_name": member_by_id[cred_id]["name"],
                "amount_cents": int(pay),
            })
        debtor_amt -= pay
        cred_amt -= pay
        debtors[i] = (debtor_id, debtor_amt)
        creditors[j] = (cred_id, cred_amt)
        if debtor_amt == 0:
            i += 1
        if cred_amt == 0:
            j += 1

    return net_list, settlements
