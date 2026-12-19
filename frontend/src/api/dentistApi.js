
import api from './axios'

const authConfig = () => ({
  headers: {
    Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`
  }
})

// Dashboard
export const getDentistDashboardStats = async () => {
  const response = await api.get(
    '/orders/dentist/dashboard-stats/',
    authConfig()
  )
  return response.data
}

// Patients
export const getPatients = async () => {
  const response = await api.get('/patients/', authConfig())
  return response.data
}

export const createPatient = async (patientData) => {
  const response = await api.post('/patients/', patientData, authConfig())
  return response.data
}

export const updatePatient = async (id, patientData) => {
  const response = await api.patch(
    `/patients/${id}/`,
    patientData,
    authConfig()
  )
  return response.data
}

export const deletePatient = async (id) => {
  const response = await api.delete(`/patients/${id}/`, authConfig())
  return response.data
}

// Dentist Orders
export const getDentistOrders = async () => {
  const response = await api.get('/orders/', authConfig())
  return response.data
}

export const createDentistOrder = async (orderData) => {
  const response = await api.post('/orders/', orderData, authConfig())
  return response.data
}

export const getDentistOrderDetails = async (id) => {
  const response = await api.get(`/orders/${id}/`, authConfig())
  return response.data
}

export const cancelDentistOrder = async (id, reason) => {
  const response = await api.patch(
    `/orders/${id}/cancel/`,
    { cancellation_reason: reason },
    authConfig()
  )
  return response.data
}

// Materials
export const getAvailableMaterials = async () => {
  const response = await api.get('/materials/', authConfig())
  return response.data
}

// Match labs by selected materials
export const matchLabsByMaterials = async (items) => {
  const response = await api.post(
    '/materials/match-labs/',
    { items },
    authConfig()
  )
  return response.data
}
