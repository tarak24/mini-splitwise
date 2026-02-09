import React from 'react'
import { Balances } from '../../lib/api'
import { centsToDollars } from '../../lib/money'

export default function BalancesCard(props: { balances: Balances | null }) {
  const b = props.balances

  if (!b) return <div className="muted">No balance data.</div>

  return (
    <div className="grid2">
      <div className="card">
        <div className="cardTitle">Net Balances</div>
        <div className="muted" style={{ marginBottom: 8 }}>
          Positive = should receive • Negative = owes
        </div>
        <ul className="list">
          {b.net.map(n => (
            <li key={n.member_id}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <b>{n.member_name}</b>
                <span>{centsToDollars(n.net_cents)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <div className="cardTitle">Suggested Settle‑Up</div>
        {b.settlements.length === 0 && <div className="muted">Nothing to settle.</div>}
        <ul className="list">
          {b.settlements.map((s, idx) => (
            <li key={idx}>
              <b>{s.from_member_name}</b> owes <b>{s.to_member_name}</b> {centsToDollars(s.amount_cents)}
            </li>
          ))}
        </ul>
        <div className="muted" style={{ marginTop: 8 }}>
          Uses a simple greedy matching algorithm (debtors → creditors).
        </div>
      </div>
    </div>
  )
}
