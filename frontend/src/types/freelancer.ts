export type FreelancerStatus = 'AVAILABLE' | 'WORKING' | 'RESTING'
export type RegistrationType = 'MEMBER' | 'POOL'
export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'

export interface FreelancerSkill {
  skillId: number
  skillName: string
  category: string | null
  level: SkillLevel
  experienceMonths: number | null
}

export type Gender = 'M' | 'F'

export interface Freelancer {
  id: number
  name: string
  phone: string | null
  landlinePhone: string | null
  status: FreelancerStatus
  availableDate: string | null
  ratingGrade: string | null
  ratingComment: string | null
  registrationType: RegistrationType
  birthDate: string | null
  gender: Gender | null
  kosaGrade: string | null
  desiredCost: number | null
  workRegion: string | null
  remark: string | null
  email: string | null
  finalEducation: string | null
  partnerCompany: string | null
  skills: FreelancerSkill[]
}

export interface FreelancerSearchParams {
  name?: string
  skillIds?: number[]
  status?: FreelancerStatus
  kosaGrade?: string
  page?: number
  size?: number
  // Spring Data 정렬 파라미터 형식. 예: "name,asc", "createdAt,desc"
  sort?: string
}

export interface FreelancerUpdateRequest {
  name: string
  phone?: string
  landlinePhone?: string
  status: FreelancerStatus
  availableDate?: string
  birthDate?: string
  gender?: Gender
  kosaGrade?: string
  desiredCost?: number
  workRegion?: string
  remark?: string
  email?: string
  finalEducation?: string
  partnerCompany?: string
  registrationType: RegistrationType
  ratingComment?: string
}

export type FreelancerCreateRequest = FreelancerUpdateRequest

export interface FreelancerSkillCreateRequest {
  skillId: number
  level: SkillLevel
  experienceMonths?: number
}

export interface FreelancerSkillUpdateRequest {
  level: SkillLevel
  experienceMonths?: number
}

export interface FreelancerSkillBatchCreateRequest {
  skills: FreelancerSkillCreateRequest[]
}
