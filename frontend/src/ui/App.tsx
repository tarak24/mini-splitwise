import React from 'react'
import { Routes, Route, Link, Navigate } from 'react-router-dom'
import GroupsPage from './pages/GroupsPage'
import GroupDetailPage from './pages/GroupDetailPage'

export default function App() {
  return (
    <div className="container">
      <header className="header">
        <Link to="/" className="brand">Expense Splitter</Link>
      </header>

      <main className="main">
        <Routes>
          <Route path="/" element={<GroupsPage />} />
          <Route path="/groups/:groupId" element={<GroupDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="footer">
        <span>Mini Splitwise • React + FastAPI + Postgres</span>
      </footer>
    </div>
  )
}
