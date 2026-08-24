import { apiClient } from './axiosClient'
import type { FreelancerCareer, FreelancerCareerRequest } from '../types/freelancerCareer'
import type { BulkUploadResult } from '../types/bulkUpload'

export async function fetchFreelancerCareers(freelancerId: number): Promise<FreelancerCareer[]> {
  const { data } = await apiClient.get<FreelancerCareer[]>(`/freelancers/${freelancerId}/careers`)
  return data
}

export async function createFreelancerCareer(
  freelancerId: number,
  request: FreelancerCareerRequest,
): Promise<FreelancerCareer> {
  const { data } = await apiClient.post<FreelancerCareer>(`/freelancers/${freelancerId}/careers`, request)
  return data
}

export async function updateFreelancerCareer(
  freelancerId: number,
  careerId: number,
  request: FreelancerCareerRequest,
): Promise<FreelancerCareer> {
  const { data } = await apiClient.put<FreelancerCareer>(
    `/freelancers/${freelancerId}/careers/${careerId}`,
    request,
  )
  return data
}

export async function deleteFreelancerCareer(freelancerId: number, careerId: number): Promise<void> {
  await apiClient.delete(`/freelancers/${freelancerId}/careers/${careerId}`)
}

export async function bulkUploadFreelancerCareers(
  freelancerId: number,
  file: File,
): Promise<BulkUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<BulkUploadResult>(
    `/freelancers/${freelancerId}/careers/bulk-upload`,
    formData,
    { headers: { 'Content-Type': undefined } },
  )
  return data
}
