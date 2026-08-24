import { apiClient } from './axiosClient'
import type { FreelancerEval, FreelancerEvalRequest } from '../types/freelancerEval'
import type { BulkUploadResult } from '../types/bulkUpload'

export async function fetchFreelancerEvals(freelancerId: number): Promise<FreelancerEval[]> {
  const { data } = await apiClient.get<FreelancerEval[]>(`/freelancers/${freelancerId}/evals`)
  return data
}

export async function createFreelancerEval(
  freelancerId: number,
  request: FreelancerEvalRequest,
): Promise<FreelancerEval> {
  const { data } = await apiClient.post<FreelancerEval>(`/freelancers/${freelancerId}/evals`, request)
  return data
}

export async function updateFreelancerEval(
  freelancerId: number,
  evalId: number,
  request: FreelancerEvalRequest,
): Promise<FreelancerEval> {
  const { data } = await apiClient.put<FreelancerEval>(
    `/freelancers/${freelancerId}/evals/${evalId}`,
    request,
  )
  return data
}

export async function deleteFreelancerEval(freelancerId: number, evalId: number): Promise<void> {
  await apiClient.delete(`/freelancers/${freelancerId}/evals/${evalId}`)
}

export async function bulkUploadFreelancerEvals(
  freelancerId: number,
  file: File,
): Promise<BulkUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<BulkUploadResult>(
    `/freelancers/${freelancerId}/evals/bulk-upload`,
    formData,
    { headers: { 'Content-Type': undefined } },
  )
  return data
}
