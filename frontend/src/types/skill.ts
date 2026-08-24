export interface Skill {
  id: number
  name: string
  category: string | null
}

export interface SkillRequest {
  name: string
  category?: string
}

export interface SkillSearchParams {
  name?: string
  category?: string
  page?: number
  size?: number
  // Spring Data 정렬 파라미터 형식. 예: "name,asc". 여러 기준으로 정렬하려면 배열로
  // 전달한다(예: ["category,desc", "name,asc"]).
  sort?: string | string[]
}
