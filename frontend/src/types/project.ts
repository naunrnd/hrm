export type ProjectStatus = 'RECRUITING' | 'IN_PROGRESS' | 'COMPLETED'

export interface Project {
  id: number
  title: string
  description: string | null
  startDate: string | null
  endDate: string | null
  budget: number | null
  requiredHeadcount: number | null
  status: ProjectStatus
  clientName: string
  industryType: string | null
  role: string
  mainTask: string | null
}

export interface ProjectFormRequest {
  title: string
  description?: string
  startDate?: string
  endDate?: string
  budget?: number
  requiredHeadcount?: number
  clientName: string
  industryType?: string
  role: string
  mainTask?: string
}
