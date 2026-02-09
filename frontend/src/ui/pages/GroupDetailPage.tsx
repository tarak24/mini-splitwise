import React, { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, Group, Member, Expense, Balances } from '../../lib/api'
import MembersCard from '../parts/MembersCard'
import ExpensesCard from '../parts/ExpensesCard'
import BalancesCard from '../parts/BalancesCard'

type Tab = 'members' | 'expenses' | 'balances'

export default function GroupDetailPage() {
  const { groupId } = useParams()
  const id = Number(groupId)

  const [group, setGroup] = useState<Group | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [balances, setBalances] = useState<Balances | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('expenses')

  async function loadAll() {
    setLoading(true)
    setError(null)
    try {
      const [g, m, e, b] = await Promise.all([
        api.getGroup(id),
        api.listMembers(id),
        api.listExpenses(id),
        api.getBalances(id),
      ])
      setGroup(g)
      setMembers(m)
      setExpenses(e)
      setBalances(b)
    } catch (e: any) {
      setError(e.message || 'Failed to load group')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (Number.isFinite(id)) loadAll()
  }, [id])

  const canAddExpense = members.length >= 2

  if (loading) return <div className="muted">Loading…</div>

  if (error) return (
    <div>
      <div style={{ marginBottom: 10 }}><Link className="link" to="/">← Back</Link></div>
      <div className="error">{error} <button className="secondary" style={{ marginLeft: 8 }} onClick={loadAll}>Retry</button></div>
    </div>
  )

  if (!group) return <div className="muted">Group not found.</div>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
        <div>
          <Link className="link" to="/">← Back</Link>
          <h2 style={{ margin: '6px 0 0' }}>{group.name}</h2>
          <div className="muted">Group ID: {group.id}</div>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'expenses' ? 'tabActive' : ''}`} onClick={() => setTab('expenses')}>Expenses</button>
        <button className={`tab ${tab === 'members' ? 'tabActive' : ''}`} onClick={() => setTab('members')}>Members</button>
        <button className={`tab ${tab === 'balances' ? 'tabActive' : ''}`} onClick={() => setTab('balances')}>Balances</button>
      </div>

      {tab === 'members' && (
        <MembersCard
          groupId={group.id}
          members={members}
          onMembersChanged={async () => {
            const m = await api.listMembers(group.id)
            setMembers(m)
            const b = await api.getBalances(group.id)
            setBalances(b)
          }}
        />
      )}

      {tab === 'expenses' && (
        <ExpensesCard
          groupId={group.id}
          members={members}
          expenses={expenses}
          canAddExpense={canAddExpense}
          onExpensesChanged={async () => {
            const e = await api.listExpenses(group.id)
            setExpenses(e)
            const b = await api.getBalances(group.id)
            setBalances(b)
          }}
        />
      )}

      {tab === 'balances' && (
        <BalancesCard balances={balances} />
      )}
    </div>
  )
}
