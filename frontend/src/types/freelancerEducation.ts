export interface FreelancerEducation {
  id: number
  freelancerId: number
  schoolName: string
  major: string | null
  degree: string
  graduationDate: string | null
  remark: string | null
}

export interface FreelancerEducationRequest {
  schoolName: string
  major?: string
  degree: string
  graduationDate?: string
  remark?: string
}
