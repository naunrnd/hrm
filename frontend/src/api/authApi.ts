import { apiClient } from './axiosClient'
import type { LoginRequest, LoginResponse, SignupRequest } from '../types/auth'

export async function login(request: LoginRequest): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>('/auth/login', request)
  return data
}

export async function signup(request: SignupRequest): Promise<void> {
  await apiClient.post('/auth/signup', request)
}

// 로그아웃 시 서버에 저장된 refresh token도 폐기해 재사용을 막는다. 실패해도
// (네트워크 끊김 등) 로컬 로그아웃 자체는 막지 않도록 호출부에서 best-effort로 다룬다.
export async function logout(refreshToken: string): Promise<void> {
  await apiClient.post('/auth/logout', { refreshToken })
}
