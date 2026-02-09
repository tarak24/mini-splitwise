import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, Group } from '../../lib/api'

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await api.listGroups()
      setGroups(data)
    } catch (e: any) {
      setError(e.message || 'Failed to load groups')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function onCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreateError(null)
    const trimmed = name.trim()
    if (!trimmed) {
      setCreateError('Group name is required')
      return
    }
    setCreating(true)
    try {
      const g = await api.createGroup(trimmed)
      setName('')
      setGroups([g, ...groups])
    } catch (e: any) {
      setCreateError(e.message || 'Failed to create group')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="grid2">
      <div className="card">
        <div className="cardTitle">Groups</div>
        {loading && <div className="muted">Loading…</div>}
        {error && <div className="error">{error} <button className="secondary" style={{ marginLeft: 8 }} onClick={load}>Retry</button></div>}
        {!loading && !error && groups.length === 0 && <div className="muted">No groups yet. Create one.</div>}
        <ul className="list">
          {groups.map(g => (
            <li key={g.id}>
              <Link className="link" to={`/groups/${g.id}`}>{g.name}</Link>
              <div className="muted">Created: {new Date(g.created_at).toLocaleString()}</div>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <div className="cardTitle">Create a group</div>
        <form onSubmit={onCreate} className="row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Weekend Trip"
            style={{ flex: 1, minWidth: 220 }}
          />
          <button disabled={creating}>{creating ? 'Creating…' : 'Create'}</button>
        </form>
        {createError && <div className="error" style={{ marginTop: 10 }}>{createError}</div>}
        <div className="muted" style={{ marginTop: 10 }}>
          Tip: If you ran the seed script, you should already see <b>Weekend Trip</b>.
        </div>
      </div>
    </div>
  )
}
