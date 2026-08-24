import { apiClient } from './axiosClient'
import type { User, UserCreateRequest, UserStatus } from '../types/user'
import type { Role } from '../types/auth'
import type { PageResponse } from '../types/page'
import type { BulkUploadResult } from '../types/bulkUpload'

export interface UserListParams {
  name?: string
  role?: Role
  status?: UserStatus
  page?: number
  size?: number
}

export async function fetchUsers(params: UserListParams = {}): Promise<PageResponse<User>> {
  const { data } = await apiClient.get<PageResponse<User>>('/users', { params })
  return data
}

export async function createUser(request: UserCreateRequest): Promise<User> {
  const { data } = await apiClient.post<User>('/users', request)
  return data
}

export async function updateUserRole(id: number, role: Role): Promise<User> {
  const { data } = await apiClient.patch<User>(`/users/${id}/role`, { role })
  return data
}

export async function updateUserStatus(id: number, status: UserStatus): Promise<User> {
  const { data } = await apiClient.patch<User>(`/users/${id}/status`, { status })
  return data
}

export async function bulkUploadUsers(file: File): Promise<BulkUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<BulkUploadResult>('/users/bulk-upload', formData, {
    headers: { 'Content-Type': undefined },
  })
  return data
}

// 목록 화면에 걸린 검색 조건 그대로 전체 결과를 엑셀(.xlsx)로 내려받는다.
export async function exportUsersExcel(params: Pick<UserListParams, 'name' | 'role' | 'status'>): Promise<Blob> {
  const { data } = await apiClient.get<Blob>('/users/export', {
    params: {
      name: params.name || undefined,
      role: params.role || undefined,
      status: params.status || undefined,
    },
    responseType: 'blob',
  })
  return data
}
