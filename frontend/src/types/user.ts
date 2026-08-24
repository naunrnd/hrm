import type { Role } from './auth'

export type UserStatus = 'ACTIVE' | 'INACTIVE'

export interface User {
  id: number
  email: string
  role: Role
  name: string
  status: UserStatus
  createdAt: string
}

export interface UserCreateRequest {
  email: string
  password: string
  role: Role
  name: string
}
