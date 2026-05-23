import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import MainLayout from './layouts/MainLayout'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Warehouses from './pages/Warehouses'
import Receipts from './pages/Receipts'
import Issues from './pages/Issues'
import Transfers from './pages/Transfers'
import StockTakes from './pages/StockTakes'
import Transactions from './pages/Transactions'
import Partners from './pages/Partners'
import UsersPage from './pages/Users'
import Settings from './pages/Settings'
import { useAuthStore } from './lib/store'

function ProtectedRoute({ children }: { children: JSX.Element }): JSX.Element {
  const user = useAuthStore((state) => state.user)
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return children
}

function App(): JSX.Element {
  const user = useAuthStore((state) => state.user)

  return (
    <Router>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="warehouses" element={<Warehouses />} />
          <Route path="receipts" element={<Receipts />} />
          <Route path="issues" element={<Issues />} />
          <Route path="transfers" element={<Transfers />} />
          <Route path="takes" element={<StockTakes />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="partners" element={<Partners />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App
