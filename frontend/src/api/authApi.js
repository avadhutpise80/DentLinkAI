
import api from './axios'

export const registerUser = async (userData) => {
  const response = await api.post('/auth/register/', userData)
  return response.data
}

export const loginUser = async (credentials) => {
  const response = await api.post('/auth/login/', credentials)
  return response.data
}

export const getProfile = async (token, role) => {
  let profileEndpoint

  if (role === 'ADMIN') {
    profileEndpoint = '/auth/admin/profile/'
  } else if (role === 'LAB') {
    profileEndpoint = '/auth/lab-profile/'
  } else {
    profileEndpoint = '/auth/profile/'
  }

  const response = await api.get(profileEndpoint, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}
