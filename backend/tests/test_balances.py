from app.services import compute_net_and_settlements

def test_compute_net_simple():
    members = [{"id": 1, "name": "A"}, {"id": 2, "name": "B"}]
    expenses = [{
        "amount_cents": 1000,
        "paid_by_member_id": 1,
        "splits": [{"member_id": 1, "share_cents": 500}, {"member_id": 2, "share_cents": 500}],
    }]
    net, settlements = compute_net_and_settlements(members, expenses)
    # A paid 1000, owes 500 => net +500
    # B paid 0, owes 500 => net -500
    assert {n["member_name"]: n["net_cents"] for n in net} == {"A": 500, "B": -500}
    assert settlements == [{
        "from_member_id": 2, "from_member_name": "B",
        "to_member_id": 1, "to_member_name": "A",
        "amount_cents": 500
    }]
