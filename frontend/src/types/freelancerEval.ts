export interface FreelancerEval {
  id: number
  freelancerId: number
  projectId: number | null
  projectTitle: string | null
  evalTitle: string
  evaluatorId: number
  evaluatorEmail: string
  techScore: number
  attitudeScore: number
  evalComment: string | null
  createdAt: string
}

export interface FreelancerEvalRequest {
  projectId?: number
  evalTitle: string
  techScore: number
  attitudeScore: number
  evalComment?: string
}
