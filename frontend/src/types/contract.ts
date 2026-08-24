export type ContractStatus = 'APPLIED' | 'PROPOSED' | 'INTERVIEW' | 'SIGNED' | 'REJECTED'
export type SettlementStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'

export interface Contract {
  id: number
  projectId: number
  projectTitle: string
  freelancerId: number
  freelancerName: string
  totalAmount: number
  startDate: string | null
  endDate: string | null
  status: ContractStatus
  settlementStatus: SettlementStatus
}

export interface ContractCreateRequest {
  projectId: number
  freelancerId: number
  totalAmount: number
  startDate?: string
  endDate?: string
}

export interface ContractUpdateRequest {
  totalAmount: number
  startDate?: string
  endDate?: string
}
