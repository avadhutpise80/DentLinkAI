import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function ProtectedRoute({
  allowedRoles,
  requireSubscription = false,
}) {
  const { user, token, authInitializing } = useAuth()

  if (authInitializing) {
    return <p className="p-6 text-slate-600">Checking authentication...</p>
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  // Subscription restrictions must be checked on order actions,
  // not used to block access to the entire dashboard.
  return <Outlet />
}

export default ProtectedRoute