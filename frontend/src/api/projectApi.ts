import { apiClient } from './axiosClient'
import type { Project, ProjectFormRequest, ProjectStatus } from '../types/project'
import type { Contract } from '../types/contract'
import type { PageResponse } from '../types/page'
import type { BulkUploadResult } from '../types/bulkUpload'

export interface ProjectListParams {
  title?: string
  status?: ProjectStatus
  page?: number
  size?: number
}

export async function fetchProjects(params: ProjectListParams = {}): Promise<PageResponse<Project>> {
  const { data } = await apiClient.get<PageResponse<Project>>('/projects', { params })
  return data
}

export async function fetchProjectById(id: number): Promise<Project> {
  const { data } = await apiClient.get<Project>(`/projects/${id}`)
  return data
}

export async function createProject(request: ProjectFormRequest): Promise<Project> {
  const { data } = await apiClient.post<Project>('/projects', request)
  return data
}

export async function updateProject(id: number, request: ProjectFormRequest): Promise<Project> {
  const { data } = await apiClient.put<Project>(`/projects/${id}`, request)
  return data
}

export async function updateProjectStatus(id: number, status: ProjectStatus): Promise<Project> {
  const { data } = await apiClient.patch<Project>(`/projects/${id}/status`, { status })
  return data
}

export async function applyToProject(id: number): Promise<Contract> {
  const { data } = await apiClient.post<Contract>(`/projects/${id}/apply`)
  return data
}

export async function fetchProjectApplicants(id: number): Promise<Contract[]> {
  const { data } = await apiClient.get<Contract[]>(`/projects/${id}/applicants`)
  return data
}

export async function bulkUploadProjects(file: File): Promise<BulkUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<BulkUploadResult>('/projects/bulk-upload', formData, {
    headers: { 'Content-Type': undefined },
  })
  return data
}

// 목록 화면에 걸린 검색 조건 그대로 전체 결과를 엑셀(.xlsx)로 내려받는다.
export async function exportProjectsExcel(
  params: Pick<ProjectListParams, 'title' | 'status'>,
): Promise<Blob> {
  const { data } = await apiClient.get<Blob>('/projects/export', {
    params: { title: params.title || undefined, status: params.status || undefined },
    responseType: 'blob',
  })
  return data
}
