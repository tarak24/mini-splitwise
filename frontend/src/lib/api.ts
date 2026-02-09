const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export type Group = { id: number; name: string; created_at: string }
export type Member = { id: number; group_id: number; name: string; created_at: string }
export type ExpenseSplit = { member_id: number; share_cents: number }
export type Expense = {
  id: number; group_id: number; description: string; amount_cents: number;
  paid_by_member_id: number; created_at: string; splits: ExpenseSplit[]
}

export type Balances = {
  net: { member_id: number; member_name: string; net_cents: number }[]
  settlements: { from_member_id: number; from_member_name: string; to_member_id: number; to_member_name: string; amount_cents: number }[]
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  })
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try {
      const data = await res.json()
      msg = data?.detail || msg
    } catch {}
    throw new Error(msg)
  }
  return res.json() as Promise<T>
}

export const api = {
  health: () => request<{ ok: boolean }>('/health'),
  listGroups: () => request<Group[]>('/groups'),
  createGroup: (name: string) => request<Group>('/groups', { method: 'POST', body: JSON.stringify({ name }) }),
  getGroup: (id: number) => request<Group>(`/groups/${id}`),

  listMembers: (groupId: number) => request<Member[]>(`/groups/${groupId}/members`),
  addMember: (groupId: number, name: string) => request<Member>(`/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify({ name }) }),

  listExpenses: (groupId: number) => request<Expense[]>(`/groups/${groupId}/expenses`),
  addExpense: (groupId: number, payload: { description: string; amount_cents: number; paid_by_member_id: number; splits: ExpenseSplit[] }) =>
    request<Expense>(`/groups/${groupId}/expenses`, { method: 'POST', body: JSON.stringify(payload) }),

  getBalances: (groupId: number) => request<Balances>(`/groups/${groupId}/balances`),
}
