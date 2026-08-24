export type Role = 'ADMIN' | 'FREELANCER'

export interface LoginRequest {
  email: string
  password: string
}

export interface SignupRequest {
  email: string
  password: string
  name: string
  phone?: string
}

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  email: string
  role: Role
  expiresInMillis: number
}
