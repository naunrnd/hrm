import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { login as loginApi, logout as logoutApi } from '../api/authApi'
import { clearAuth, loadAuth, saveAuth } from '../lib/authStorage'
import type { LoginRequest, LoginResponse, Role } from '../types/auth'

interface AuthContextValue {
  email: string | null
  role: Role | null
  isAuthenticated: boolean
  login: (request: LoginRequest) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<LoginResponse | null>(() => loadAuth())

  const login = useCallback(async (request: LoginRequest) => {
    const response = await loginApi(request)
    saveAuth(response)
    setAuth(response)
  }, [])

  const logout = useCallback(() => {
    // 서버 쪽 refresh token도 폐기해 재사용을 막는다. 실패해도(네트워크 끊김 등)
    // 로컬 로그아웃 자체는 즉시 진행한다 - best-effort.
    if (auth?.refreshToken) {
      logoutApi(auth.refreshToken).catch(() => {})
    }
    clearAuth()
    setAuth(null)
  }, [auth])

  const value = useMemo<AuthContextValue>(
    () => ({
      email: auth?.email ?? null,
      role: auth?.role ?? null,
      isAuthenticated: auth !== null,
      login,
      logout,
    }),
    [auth, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
