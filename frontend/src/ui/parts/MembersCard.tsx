import React, { useState } from 'react'
import { api, Member } from '../../lib/api'

export default function MembersCard(props: {
  groupId: number
  members: Member[]
  onMembersChanged: () => Promise<void>
}) {
  const { groupId, members, onMembersChanged } = props
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const trimmed = name.trim()
    if (!trimmed) { setError('Member name is required'); return }
    setSaving(true)
    try {
      await api.addMember(groupId, trimmed)
      setName('')
      await onMembersChanged()
    } catch (e: any) {
      setError(e.message || 'Failed to add member')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card">
      <div className="cardTitle">Members</div>
      <form onSubmit={add} className="row" style={{ marginBottom: 10 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Alice" />
        <button disabled={saving}>{saving ? 'Adding…' : 'Add member'}</button>
      </form>
      {error && <div className="error" style={{ marginBottom: 10 }}>{error}</div>}

      <ul className="list">
        {members.map(m => (
          <li key={m.id}>
            <b>{m.name}</b>
            <div className="muted">Member ID: {m.id}</div>
          </li>
        ))}
      </ul>
      {members.length === 0 && <div className="muted">No members yet.</div>}
    </div>
  )
}
