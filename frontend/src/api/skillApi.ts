import { apiClient } from './axiosClient'
import type { Skill, SkillRequest, SkillSearchParams } from '../types/skill'
import type { PageResponse } from '../types/page'

export async function fetchSkills(): Promise<Skill[]> {
  const { data } = await apiClient.get<Skill[]>('/skills')
  return data
}

// 기술관리 화면 전용 페이징+검색 조회. 기술 선택 체크박스 등에서 쓰는 위 fetchSkills()(전체 목록)와 별개다.
export async function searchSkills(params: SkillSearchParams): Promise<PageResponse<Skill>> {
  // Spring의 Pageable은 정렬 기준이 여러 개면 sort=category,desc&sort=name,asc처럼 같은 키를
  // 반복해야 한다. axios 기본 직렬화는 배열을 sort[]=...&sort[]=...로 보내 인식하지 못하므로,
  // sort가 배열이면 URLSearchParams로 직접 반복 키를 구성해 넘긴다.
  const query = new URLSearchParams()
  if (params.name) query.set('name', params.name)
  if (params.category) query.set('category', params.category)
  if (params.page != null) query.set('page', String(params.page))
  if (params.size != null) query.set('size', String(params.size))
  for (const s of Array.isArray(params.sort) ? params.sort : params.sort ? [params.sort] : []) {
    query.append('sort', s)
  }

  const { data } = await apiClient.get<PageResponse<Skill>>('/skills/search', { params: query })
  return data
}

export async function createSkill(request: SkillRequest): Promise<Skill> {
  const { data } = await apiClient.post<Skill>('/skills', request)
  return data
}

export async function updateSkill(id: number, request: SkillRequest): Promise<Skill> {
  const { data } = await apiClient.put<Skill>(`/skills/${id}`, request)
  return data
}

// 목록 화면에 걸린 검색 조건 그대로 전체 결과를 엑셀(.xlsx)로 내려받는다.
export async function exportSkillsExcel(params: Pick<SkillSearchParams, 'name' | 'category'>): Promise<Blob> {
  const { data } = await apiClient.get<Blob>('/skills/export', {
    params: {
      name: params.name || undefined,
      category: params.category || undefined,
    },
    responseType: 'blob',
  })
  return data
}
