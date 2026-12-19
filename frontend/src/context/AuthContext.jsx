
import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react'

import { loginUser, getProfile } from '../api/authApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(
    sessionStorage.getItem('accessToken')
  )

  const [loading, setLoading] = useState(false)
  const [authInitializing, setAuthInitializing] = useState(true)

  useEffect(() => {
    const restoreSession = async () => {
      const savedToken = sessionStorage.getItem('accessToken')
      const savedRole = sessionStorage.getItem('userRole')

      if (!savedToken || !savedRole) {
        sessionStorage.removeItem('accessToken')
        sessionStorage.removeItem('userRole')
        setAuthInitializing(false)
        return
      }

      try {
        const profile = await getProfile(savedToken, savedRole)
        setToken(savedToken)
        setUser(profile)
      } catch (error) {
        sessionStorage.removeItem('accessToken')
        sessionStorage.removeItem('userRole')
        setToken(null)
        setUser(null)
      } finally {
        setAuthInitializing(false)
      }
    }

    restoreSession()
  }, [])

  const login = async (credentials) => {
    setLoading(true)

    try {
      const data = await loginUser(credentials)
      const accessToken = data.access
      const role = data.user?.role

      if (!accessToken || !role) {
        throw new Error('Login response is missing token or user role.')
      }

      sessionStorage.setItem('accessToken', accessToken)
      sessionStorage.setItem('userRole', role)

      setToken(accessToken)

      const profile = await getProfile(accessToken, role)
      setUser(profile)

      return profile
    } catch (error) {
      sessionStorage.removeItem('accessToken')
      sessionStorage.removeItem('userRole')
      setToken(null)
      setUser(null)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    sessionStorage.removeItem('accessToken')
    sessionStorage.removeItem('userRole')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        authInitializing,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
