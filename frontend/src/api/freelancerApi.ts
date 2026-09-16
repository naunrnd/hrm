import { apiClient } from './axiosClient'
import type {
  Freelancer,
  FreelancerCreateRequest,
  FreelancerSearchParams,
  FreelancerSkill,
  FreelancerSkillBatchCreateRequest,
  FreelancerSkillCreateRequest,
  FreelancerSkillUpdateRequest,
  FreelancerUpdateRequest,
} from '../types/freelancer'
import type { PageResponse } from '../types/page'
import type { BulkUploadResult } from '../types/bulkUpload'

export async function searchFreelancers(
  params: FreelancerSearchParams,
): Promise<PageResponse<Freelancer>> {
  const { data } = await apiClient.get<PageResponse<Freelancer>>('/freelancers', {
    params: {
      name: params.name || undefined,
      skillIds: params.skillIds?.length ? params.skillIds.join(',') : undefined,
      status: params.status,
      kosaGrade: params.kosaGrade || undefined,
      page: params.page,
      size: params.size,
      sort: params.sort,
    },
  })
  return data
}

export async function createFreelancer(request: FreelancerCreateRequest): Promise<Freelancer> {
  const { data } = await apiClient.post<Freelancer>('/freelancers', request)
  return data
}

export async function bulkUploadFreelancers(file: File): Promise<BulkUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<BulkUploadResult>('/freelancers/bulk-upload', formData, {
    headers: { 'Content-Type': undefined },
  })
  return data
}

// 목록 화면에 걸린 검색 조건 그대로 전체 결과를 엑셀(.xlsx)로 내려받는다.
export async function exportFreelancersExcel(
  params: Pick<FreelancerSearchParams, 'name' | 'skillIds' | 'status' | 'kosaGrade'>,
): Promise<Blob> {
  const { data } = await apiClient.get<Blob>('/freelancers/export', {
    params: {
      name: params.name || undefined,
      skillIds: params.skillIds?.length ? params.skillIds.join(',') : undefined,
      status: params.status || undefined,
      kosaGrade: params.kosaGrade || undefined,
    },
    responseType: 'blob',
  })
  return data
}

// 프리랜서 상세화면의 "경력소개서 다운로드(더나은양식)". 당사 사내양식(경력소개서) 워드 문서를 생성해 받는다.
export async function downloadFreelancerCareerProfile(id: number): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(`/freelancers/${id}/career-profile`, {
    responseType: 'blob',
  })
  return data
}

// 프리랜서 상세화면의 "경력소개서 다운로드(핑거양식)". 고객사(핑거) 제출용 투입인력 이력사항 PPTX 문서를 생성해 받는다.
export async function downloadFreelancerCareerProfilePptx(id: number): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(`/freelancers/${id}/career-profile-pptx`, {
    responseType: 'blob',
  })
  return data
}

export async function fetchFreelancerById(id: number): Promise<Freelancer> {
  const { data } = await apiClient.get<Freelancer>(`/freelancers/${id}`)
  return data
}

export async function fetchMyFreelancer(): Promise<Freelancer> {
  const { data } = await apiClient.get<Freelancer>('/freelancers/me')
  return data
}

export async function updateMyFreelancer(request: FreelancerUpdateRequest): Promise<Freelancer> {
  const { data } = await apiClient.put<Freelancer>('/freelancers/me', request)
  return data
}

export async function updateFreelancer(
  id: number,
  request: FreelancerUpdateRequest,
): Promise<Freelancer> {
  const { data } = await apiClient.put<Freelancer>(`/freelancers/${id}`, request)
  return data
}

export async function addFreelancerSkill(
  freelancerId: number,
  request: FreelancerSkillCreateRequest,
): Promise<FreelancerSkill> {
  const { data } = await apiClient.post<FreelancerSkill>(`/freelancers/${freelancerId}/skills`, request)
  return data
}

export async function addFreelancerSkillsBatch(
  freelancerId: number,
  request: FreelancerSkillBatchCreateRequest,
): Promise<FreelancerSkill[]> {
  const { data } = await apiClient.post<FreelancerSkill[]>(
    `/freelancers/${freelancerId}/skills/batch`,
    request,
  )
  return data
}

export async function updateFreelancerSkill(
  freelancerId: number,
  skillId: number,
  request: FreelancerSkillUpdateRequest,
): Promise<FreelancerSkill> {
  const { data } = await apiClient.put<FreelancerSkill>(
    `/freelancers/${freelancerId}/skills/${skillId}`,
    request,
  )
  return data
}

export async function removeFreelancerSkill(freelancerId: number, skillId: number): Promise<void> {
  await apiClient.delete(`/freelancers/${freelancerId}/skills/${skillId}`)
}

export async function bulkUploadFreelancerSkills(
  freelancerId: number,
  file: File,
): Promise<BulkUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<BulkUploadResult>(
    `/freelancers/${freelancerId}/skills/bulk-upload`,
    formData,
    { headers: { 'Content-Type': undefined } },
  )
  return data
}
