import type { LoginResponse } from '../types/auth'

const STORAGE_KEY = 'rms_auth'

export function saveAuth(auth: LoginResponse): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(auth))
}

export function loadAuth(): LoginResponse | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as LoginResponse
  } catch {
    return null
  }
}

export function clearAuth(): void {
  localStorage.removeItem(STORAGE_KEY)
}
