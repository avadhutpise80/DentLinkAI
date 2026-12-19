import { Routes, Route, Navigate } from 'react-router-dom'

import Login from '../pages/auth/Login'
import Register from '../pages/auth/Register'
import ForgotPassword from '../pages/auth/ForgotPassword'
import ResetPassword from '../pages/auth/ResetPassword'
import ProtectedRoute from '../components/ProtectedRoute'
import SubscriptionPlans from '../pages/subscriptions/SubscriptionPlans'

import DentistDashboard from '../pages/dashboards/DentistDashboard'
import LabDashboard from '../pages/dashboards/LabDashboard'
import AdminDashboard from '../pages/dashboards/AdminDashboard'

import DentistLayout from '../layouts/DentistLayout'
import LabLayout from '../layouts/LabLayout'

import LabOrders from '../pages/dashboards/LabOrders'
import LabMaterials from '../pages/dashboards/LabMaterials'
import DentistPatients from '../pages/dashboards/DentistPatients'
import DentistBrowseLabs from '../pages/dashboards/DentistBrowseLabs'
import DentistOrders from '../pages/dashboards/DentistOrders'
import Billing from '../pages/dashboards/Billing'
import AccountProfile from '../pages/dashboards/AccountProfile'
import OrderChat from '../pages/dashboards/OrderChat'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Accessible to signed-in Dentists and Labs even when their quota is exhausted. */}
      <Route element={<ProtectedRoute allowedRoles={['DENTIST', 'LAB']} requireSubscription={false} />}>
        <Route path="/subscription" element={<SubscriptionPlans />} />
        <Route path="/subscriptions" element={<SubscriptionPlans />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['DENTIST']} />}>
        <Route path="/dentist" element={<DentistLayout />}>
          <Route path="dashboard" element={<DentistDashboard />} />
          <Route path="patients" element={<DentistPatients />} />
          <Route path="labs" element={<DentistBrowseLabs />} />
          <Route path="orders" element={<DentistOrders />} />
          <Route path="billing" element={<Billing />} />
          <Route path="profile" element={<AccountProfile />} />
          <Route path="chat" element={<OrderChat />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['LAB']} />}>
        <Route path="/lab" element={<LabLayout />}>
          <Route path="dashboard" element={<LabDashboard />} />
          <Route path="orders" element={<LabOrders />} />
          <Route path="materials" element={<LabMaterials />} />
          <Route path="billing" element={<Billing />} />
          <Route path="profile" element={<AccountProfile />} />
          <Route path="chat" element={<OrderChat />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} requireSubscription={false} />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Route>

      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRoutes
