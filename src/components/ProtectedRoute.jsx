import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthProvider'

export default function ProtectedRoute({ children }) {
  const { session, loading } = useAuth()

  if (loading) return <p className="p-8">Φόρτωση...</p>
  if (!session) return <Navigate to="/login" replace />

  return children
}