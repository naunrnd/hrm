import type { Skill } from '../../types/skill'
import type { FreelancerStatus } from '../../types/freelancer'
import { freelancerStatusLabel } from '../../lib/statusStyles'

const STATUS_OPTIONS: FreelancerStatus[] = ['AVAILABLE', 'WORKING', 'RESTING']

// freelancers.kosa_grade의 CHECK 제약과 동일한 값 집합(backend/sql/004_alter_freelancers_master_columns.sql).
const KOSA_GRADE_OPTIONS = ['초급', '중급', '고급', '특급']

interface FreelancerFiltersProps {
  name: string
  onNameChange: (name: string) => void
  skills: Skill[]
  selectedSkillIds: number[]
  onToggleSkill: (skillId: number) => void
  status: FreelancerStatus | ''
  onStatusChange: (status: FreelancerStatus | '') => void
  kosaGrade: string
  onKosaGradeChange: (kosaGrade: string) => void
  onReset: () => void
  onSearch: () => void
}

export function FreelancerFilters({
  name,
  onNameChange,
  skills,
  selectedSkillIds,
  onToggleSkill,
  status,
  onStatusChange,
  kosaGrade,
  onKosaGradeChange,
  onReset,
  onSearch,
}: FreelancerFiltersProps) {
  return (
    <aside className="h-fit w-full shrink-0 space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:w-64">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">검색 필터</h2>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
        >
          초기화
        </button>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">이름</p>
        <input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSearch()}
          placeholder="이름으로 검색"
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">가용 상태</p>
        <div className="space-y-1.5">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="radio"
              name="status"
              checked={status === ''}
              onChange={() => onStatusChange('')}
              className="h-3.5 w-3.5 accent-indigo-600"
            />
            전체
          </label>
          {STATUS_OPTIONS.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="status"
                checked={status === option}
                onChange={() => onStatusChange(option)}
                className="h-3.5 w-3.5 accent-indigo-600"
              />
              {freelancerStatusLabel[option]}
            </label>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">KOSA등급</p>
        <select
          value={kosaGrade}
          onChange={(e) => onKosaGradeChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">전체</option>
          {KOSA_GRADE_OPTIONS.map((grade) => (
            <option key={grade} value={grade}>
              {grade}
            </option>
          ))}
        </select>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">기술 스택</p>
        {skills.length === 0 ? (
          <p className="text-xs text-slate-400">등록된 기술이 없습니다.</p>
        ) : (
          <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
            {skills.map((skill) => (
              <label key={skill.id} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={selectedSkillIds.includes(skill.id)}
                  onChange={() => onToggleSkill(skill.id)}
                  className="h-3.5 w-3.5 rounded accent-indigo-600"
                />
                {skill.name}
              </label>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onSearch}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
      >
        조회
      </button>
    </aside>
  )
}
