import { apiClient } from './axiosClient'
import type {
  Contract,
  ContractCreateRequest,
  ContractStatus,
  ContractUpdateRequest,
} from '../types/contract'
import type { PageResponse } from '../types/page'
import type { BulkUploadResult } from '../types/bulkUpload'

export interface ContractListParams {
  freelancerName?: string
  projectTitle?: string
  page?: number
  size?: number
}

export async function fetchContracts(params: ContractListParams = {}): Promise<PageResponse<Contract>> {
  const { data } = await apiClient.get<PageResponse<Contract>>('/contracts', { params })
  return data
}

export async function fetchContractById(id: number): Promise<Contract> {
  const { data } = await apiClient.get<Contract>(`/contracts/${id}`)
  return data
}

export async function fetchMyContracts(): Promise<Contract[]> {
  const { data } = await apiClient.get<Contract[]>('/contracts/me')
  return data
}

export async function createContract(request: ContractCreateRequest): Promise<Contract> {
  const { data } = await apiClient.post<Contract>('/contracts', request)
  return data
}

export async function updateContract(id: number, request: ContractUpdateRequest): Promise<Contract> {
  const { data } = await apiClient.put<Contract>(`/contracts/${id}`, request)
  return data
}

export async function updateContractStatus(
  contractId: number,
  status: ContractStatus,
): Promise<Contract> {
  const { data } = await apiClient.patch<Contract>(`/contracts/${contractId}/status`, { status })
  return data
}

export async function bulkUploadContracts(file: File): Promise<BulkUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<BulkUploadResult>('/contracts/bulk-upload', formData, {
    headers: { 'Content-Type': undefined },
  })
  return data
}

// 목록 화면에 걸린 검색 조건 그대로 전체 결과를 엑셀(.xlsx)로 내려받는다.
export async function exportContractsExcel(
  params: Pick<ContractListParams, 'freelancerName' | 'projectTitle'>,
): Promise<Blob> {
  const { data } = await apiClient.get<Blob>('/contracts/export', {
    params: {
      freelancerName: params.freelancerName || undefined,
      projectTitle: params.projectTitle || undefined,
    },
    responseType: 'blob',
  })
  return data
}
