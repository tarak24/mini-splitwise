import React, { useMemo, useState } from 'react'
import { api, Expense, Member } from '../../lib/api'
import { centsToDollars, dollarsToCents } from '../../lib/money'

type SplitDraft = { member_id: number; share: string }

export default function ExpensesCard(props: {
  groupId: number
  members: Member[]
  expenses: Expense[]
  canAddExpense: boolean
  onExpensesChanged: () => Promise<void>
}) {
  const { groupId, members, expenses, canAddExpense, onExpensesChanged } = props

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')

  const [paidBy, setPaidBy] = useState<number | null>(members[0]?.id ?? null)
  const [splits, setSplits] = useState<SplitDraft[]>(() => members.map(m => ({ member_id: m.id, share: '' })))
  const [selectedMembers, setSelectedMembers] = useState<Set<number>>(() => new Set(members.map(m => m.id)))

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Keep splits aligned when members list changes
  React.useEffect(() => {
    setPaidBy(members[0]?.id ?? null)
    setSplits(members.map(m => ({ member_id: m.id, share: '' })))
    setSelectedMembers(new Set(members.map(m => m.id)))
  }, [members.map(m => m.id).join(',')])

  function setSplit(memberId: number, value: string) {
    setSplits(prev => prev.map(s => s.member_id === memberId ? { ...s, share: value } : s))
  }

  function toggleMember(memberId: number) {
    setSelectedMembers(prev => {
      const next = new Set(prev)
      if (next.has(memberId)) {
        next.delete(memberId)
      } else {
        next.add(memberId)
      }
      return next
    })
  }

  function toggleAll() {
    if (selectedMembers.size === members.length) {
      setSelectedMembers(new Set())
    } else {
      setSelectedMembers(new Set(members.map(m => m.id)))
    }
  }

  function splitEqual() {
    setError(null)
    setSuccess(null)
    const cents = dollarsToCents(amount)
    if (cents <= 0) { setError('Enter a valid amount first'); return }
    
    const selectedMembersList = members.filter(m => selectedMembers.has(m.id))
    if (selectedMembersList.length === 0) { setError('Select at least one member to split with'); return }
    
    const n = selectedMembersList.length
    const base = Math.floor(cents / n)
    const remainder = cents - base * n
    
    const next = members.map(m => {
      if (!selectedMembers.has(m.id)) {
        return { member_id: m.id, share: '' }
      }
      const idx = selectedMembersList.findIndex(sm => sm.id === m.id)
      const share = base + (idx < remainder ? 1 : 0)
      return { member_id: m.id, share: (share / 100).toFixed(2) }
    })
    setSplits(next)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const desc = description.trim()
    const cents = dollarsToCents(amount)
    if (!canAddExpense) { setError('Add at least 2 members first'); return }
    if (!desc) { setError('Description is required'); return }
    if (cents <= 0) { setError('Enter a valid amount'); return }
    if (!paidBy) { setError('Select who paid'); return }

    const splitPayload = splits
      .map(s => ({ member_id: s.member_id, share_cents: dollarsToCents(s.share) }))
      .filter(s => s.share_cents > 0)

    if (splitPayload.length === 0) { setError('Enter at least one split amount'); return }

    const sum = splitPayload.reduce((a, b) => a + b.share_cents, 0)
    if (sum !== cents) {
      setError(`Split total (${centsToDollars(sum)}) must equal amount (${centsToDollars(cents)})`)
      return
    }

    setSaving(true)
    try {
      await api.addExpense(groupId, {
        description: desc,
        amount_cents: cents,
        paid_by_member_id: paidBy,
        splits: splitPayload
      })
      setDescription('')
      setAmount('')
      setSuccess('Expense added')
      await onExpensesChanged()
    } catch (e: any) {
      setError(e.message || 'Failed to add expense')
    } finally {
      setSaving(false)
    }
  }

  const payerName = useMemo(() => {
    const map = new Map(members.map(m => [m.id, m.name]))
    return (id: number) => map.get(id) || `Member ${id}`
  }, [members])

  return (
    <div className="grid2">
      <div className="card">
        <div className="cardTitle">Add Expense</div>

        {!canAddExpense && (
          <div className="error" style={{ marginBottom: 10 }}>
            Add at least <b>2 members</b> before adding expenses.
          </div>
        )}

        <form onSubmit={submit}>
          <div className="row" style={{ marginBottom: 10 }}>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g., Dinner" style={{ flex: 2, minWidth: 220 }} />
            <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (e.g., 60.00)" style={{ width: 200 }} />
          </div>

          <div className="row" style={{ marginBottom: 10 }}>
            <select value={paidBy ?? ''} onChange={(e) => setPaidBy(Number(e.target.value))}>
              {members.map(m => <option key={m.id} value={m.id}>Paid by: {m.name}</option>)}
            </select>
            <button type="button" className="secondary" onClick={toggleAll} disabled={!canAddExpense}>
              {selectedMembers.size === members.length ? 'Deselect all' : 'Select all'}
            </button>
            <button type="button" className="secondary" onClick={splitEqual} disabled={!canAddExpense}>Split equally</button>
          </div>

          <div className="card" style={{ background: '#fafafa', borderStyle: 'dashed' }}>
            <div className="cardTitle">Splits</div>
            {members.map(m => {
              const s = splits.find(x => x.member_id === m.id)
              const isSelected = selectedMembers.has(m.id)
              return (
                <div className="row" key={m.id} style={{ marginBottom: 8, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleMember(m.id)}
                    style={{ width: 18, height: 18, cursor: 'pointer', margin: 0 }}
                  />
                  <div style={{ width: 120 }}><b>{m.name}</b></div>
                  <input
                    value={s?.share ?? ''}
                    onChange={(e) => setSplit(m.id, e.target.value)}
                    placeholder="e.g., 20.00"
                    style={{ width: 180 }}
                  />
                </div>
              )
            })}
            <div className="muted">Check members to include, then click "Split equally" or enter amounts manually. Splits must add up exactly to the amount.</div>
          </div>

          <div className="row" style={{ marginTop: 10 }}>
            <button disabled={saving || !canAddExpense}>{saving ? 'Saving…' : 'Add expense'}</button>
          </div>
        </form>

        {error && <div className="error" style={{ marginTop: 10 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 10 }}>{success}</div>}
      </div>

      <div className="card">
        <div className="cardTitle">Recent Expenses</div>
        {expenses.length === 0 && <div className="muted">No expenses yet.</div>}
        <ul className="list">
          {expenses.map(e => (
            <li key={e.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <b>{e.description}</b>
                <b>{centsToDollars(e.amount_cents)}</b>
              </div>
              <div className="muted">Paid by: {payerName(e.paid_by_member_id)} • {new Date(e.created_at).toLocaleString()}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
