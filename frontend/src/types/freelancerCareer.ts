export interface FreelancerCareer {
  id: number
  freelancerId: number
  projectName: string
  startDate: string
  endDate: string | null
  clientName: string | null
  workCompany: string | null
  role: string | null
  industryType: string | null
  mainTask: string | null
  language: string | null
  dbms: string | null
  tool: string | null
  frontendFramework: string | null
  backendFramework: string | null
  os: string | null
  etcEnvironment: string | null
}

export interface FreelancerCareerRequest {
  projectName: string
  startDate: string
  endDate?: string
  clientName?: string
  workCompany?: string
  role?: string
  industryType?: string
  mainTask?: string
  language?: string
  dbms?: string
  tool?: string
  frontendFramework?: string
  backendFramework?: string
  os?: string
  etcEnvironment?: string
}
