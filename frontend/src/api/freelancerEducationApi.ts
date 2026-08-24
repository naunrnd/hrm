import { apiClient } from './axiosClient'
import type { FreelancerEducation, FreelancerEducationRequest } from '../types/freelancerEducation'
import type { BulkUploadResult } from '../types/bulkUpload'

export async function fetchFreelancerEducations(freelancerId: number): Promise<FreelancerEducation[]> {
  const { data } = await apiClient.get<FreelancerEducation[]>(`/freelancers/${freelancerId}/educations`)
  return data
}

export async function createFreelancerEducation(
  freelancerId: number,
  request: FreelancerEducationRequest,
): Promise<FreelancerEducation> {
  const { data } = await apiClient.post<FreelancerEducation>(
    `/freelancers/${freelancerId}/educations`,
    request,
  )
  return data
}

export async function updateFreelancerEducation(
  freelancerId: number,
  educationId: number,
  request: FreelancerEducationRequest,
): Promise<FreelancerEducation> {
  const { data } = await apiClient.put<FreelancerEducation>(
    `/freelancers/${freelancerId}/educations/${educationId}`,
    request,
  )
  return data
}

export async function deleteFreelancerEducation(freelancerId: number, educationId: number): Promise<void> {
  await apiClient.delete(`/freelancers/${freelancerId}/educations/${educationId}`)
}

export async function bulkUploadFreelancerEducations(
  freelancerId: number,
  file: File,
): Promise<BulkUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<BulkUploadResult>(
    `/freelancers/${freelancerId}/educations/bulk-upload`,
    formData,
    { headers: { 'Content-Type': undefined } },
  )
  return data
}
