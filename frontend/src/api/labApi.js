
import api from './axios'

const authConfig = () => ({
  headers: {
    Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`
  }
})

// LAB DASHBOARD
export const getLabDashboardStats = async () => {
  const response = await api.get(
    '/orders/lab/dashboard-stats/',
    authConfig()
  )
  return response.data
}

// LAB ORDERS
export const getLabOrders = async () => {
  const response = await api.get('/orders/lab/', authConfig())
  return response.data
}

// MATERIAL CATALOGUE
export const getLabMaterials = async () => {
  const response = await api.get('/materials/', authConfig())
  return response.data
}

export const createLabMaterial = async (data) => {
  const response = await api.post('/materials/', data, authConfig())
  return response.data
}

export const updateLabMaterial = async (id, data) => {
  const response = await api.patch(
    `/materials/${id}/`,
    data,
    authConfig()
  )
  return response.data
}

export const deactivateLabMaterial = async (id) => {
  const response = await api.delete(
    `/materials/${id}/`,
    authConfig()
  )
  return response.data
}

// LAB-SPECIFIC PRICING
export const getLabPricing = async () => {
  const response = await api.get('/materials/pricing/', authConfig())
  return response.data
}

export const createLabPrice = async (data) => {
  const response = await api.post(
    '/materials/pricing/',
    data,
    authConfig()
  )
  return response.data
}

export const updateLabPrice = async (id, data) => {
  const response = await api.patch(
    `/materials/pricing/${id}/`,
    data,
    authConfig()
  )
  return response.data
}

export const deleteLabPrice = async (id) => {
  const response = await api.delete(
    `/materials/pricing/${id}/`,
    authConfig()
  )
  return response.data
}

// DENTIST: BROWSE LABORATORIES
export const getLabs = async () => {
  const response = await api.get(
    '/materials/labs/',
    authConfig()
  )
  return response.data
}

// DENTIST: VIEW SELECTED LAB'S MATERIAL PRICES
export const getLabPrices = async (labId) => {
  const response = await api.get(
    `/materials/pricing/?lab_id=${labId}`,
    authConfig()
  )
  return response.data
}

// LAB: ACCEPT, REJECT/CANCEL, AND MOVE AN ORDER THROUGH PRODUCTION
export const updateLabOrderStatus = async (orderId, payload) => {
  const response = await api.patch(
    `/orders/lab/${orderId}/status/`,
    payload,
    authConfig()
  )
  return response.data
}
