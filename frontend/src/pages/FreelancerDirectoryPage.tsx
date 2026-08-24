import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  bulkUploadFreelancers,
  createFreelancer,
  exportFreelancersExcel,
  searchFreelancers,
} from '../api/freelancerApi'
import { fetchSkills } from '../api/skillApi'
import type { Freelancer, FreelancerStatus } from '../types/freelancer'
import type { Skill } from '../types/skill'
import { FreelancerFilters } from '../components/freelancer/FreelancerFilters'
import {
  FreelancerProfileForm,
  registrationTypeLabel,
  type ProfileFormState,
} from '../components/freelancer/FreelancerProfileForm'
import { BulkUploadButton } from '../components/common/BulkUploadButton'
import { StatusBadge } from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { Pagination } from '../components/common/Pagination'
import { PageHeader } from '../components/common/PageHeader'
import { freelancerStatusColor, freelancerStatusLabel, skillLevelLabel } from '../lib/statusStyles'
import { extractErrorMessage } from '../lib/apiError'
import { DEFAULT_PAGE_SIZE } from '../lib/pagination'
import { saveBlobAsFile } from '../lib/download'

type SortOption = 'name' | 'recent'

// Spring Data 정렬 파라미터 형식으로 변환한다.
// "최근등록일순"은 등록일(createdAt)이 아닌 수정일(updatedAt) 기준으로 정렬한다.
// updatedAt은 최초 등록 시 createdAt과 같은 값으로 채워지고 이후 수정될 때마다 갱신되므로,
// 신규 등록뿐 아니라 등록일 변경 없이 프로필만 수정된 경우도 "최근" 순위에 반영된다.
const SORT_PARAM: Record<SortOption, string> = {
  name: 'name,asc',
  recent: 'updatedAt,desc',
}

const SORT_OPTION_LABEL: Record<SortOption, string> = {
  name: '이름순',
  recent: '최근등록일순',
}

const EMPTY_PROFILE_FORM: ProfileFormState = {
  name: '',
  phone: '',
  landlinePhone: '',
  status: 'AVAILABLE',
  availableDate: '',
  birthDate: '',
  gender: '',
  kosaGrade: '',
  desiredCost: '',
  workRegion: '',
  remark: '',
  email: '',
  finalEducation: '',
  partnerCompany: '',
  registrationType: 'POOL',
  ratingComment: '',
}

export function FreelancerDirectoryPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [freelancers, setFreelancers] = useState<Freelancer[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  const [name, setName] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([])
  const [status, setStatus] = useState<FreelancerStatus | ''>('')
  const [kosaGrade, setKosaGrade] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('name')

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [createForm, setCreateForm] = useState<ProfileFormState>(EMPTY_PROFILE_FORM)
  const [createError, setCreateError] = useState<string | null>(null)

  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  useEffect(() => {
    fetchSkills()
      .then(setSkills)
      .catch(() => setSkills([]))
  }, [])

  function runSearch(params: {
    name: string
    skillIds: number[]
    status: FreelancerStatus | ''
    kosaGrade: string
    page: number
    size: number
    sort: SortOption
  }) {
    setIsLoading(true)
    setError(null)
    searchFreelancers({
      name: params.name || undefined,
      skillIds: params.skillIds.length ? params.skillIds : undefined,
      status: params.status || undefined,
      kosaGrade: params.kosaGrade || undefined,
      page: params.page,
      size: params.size,
      sort: SORT_PARAM[params.sort],
    })
      .then((data) => {
        setFreelancers(data.content)
        setTotalElements(data.totalElements)
        setTotalPages(data.totalPages)
      })
      .catch(() => setError('프리랜서 목록을 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
      .finally(() => setIsLoading(false))
  }

  // page/size 변경(페이지네이션 조작)이나 searchTrigger 증가(검색/초기화 버튼 클릭)
  // 둘 중 하나가 일어날 때만 실제 조회를 실행한다. 필터 값 자체는 의존성에 넣지
  // 않는다 - 체크박스를 클릭할 때마다 바로 조회되지 않고 "검색" 버튼을 눌러야
  // 반영되는 기존 UX를 유지하기 위함이다.
  const [searchTrigger, setSearchTrigger] = useState(0)

  useEffect(() => {
    runSearch({ name, skillIds: selectedSkillIds, status, kosaGrade, page, size: pageSize, sort: sortBy })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, searchTrigger, sortBy])

  function handleSearch() {
    setPage(0)
    setSearchTrigger((t) => t + 1)
  }

  function handlePageSizeChange(size: number) {
    setPageSize(size)
    setPage(0)
  }

  function handleSortChange(next: SortOption) {
    setSortBy(next)
    setPage(0)
  }

  const resultCountLabel = useMemo(() => `${totalElements}명의 프리랜서`, [totalElements])

  function toggleSkill(skillId: number) {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId],
    )
  }

  function resetFilters() {
    setName('')
    setSelectedSkillIds([])
    setStatus('')
    setKosaGrade('')
    setPage(0)
    setSearchTrigger((t) => t + 1)
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault()
    setCreateError(null)
    try {
      await createFreelancer({
        name: createForm.name,
        phone: createForm.phone || undefined,
        landlinePhone: createForm.landlinePhone || undefined,
        status: createForm.status,
        availableDate: createForm.availableDate || undefined,
        birthDate: createForm.birthDate || undefined,
        gender: createForm.gender || undefined,
        kosaGrade: createForm.kosaGrade || undefined,
        desiredCost: createForm.desiredCost ? Number(createForm.desiredCost) : undefined,
        workRegion: createForm.workRegion || undefined,
        remark: createForm.remark || undefined,
        email: createForm.email || undefined,
        finalEducation: createForm.finalEducation || undefined,
        partnerCompany: createForm.partnerCompany || undefined,
        registrationType: createForm.registrationType,
        ratingComment: createForm.ratingComment || undefined,
      })
      setCreateForm(EMPTY_PROFILE_FORM)
      setShowCreateForm(false)
      handleSearch()
    } catch (err) {
      setCreateError(extractErrorMessage(err, '프리랜서 등록에 실패했습니다.'))
    }
  }

  async function handleExportExcel() {
    setIsExporting(true)
    setExportError(null)
    try {
      const blob = await exportFreelancersExcel({
        name: name || undefined,
        skillIds: selectedSkillIds.length ? selectedSkillIds : undefined,
        status: status || undefined,
        kosaGrade: kosaGrade || undefined,
      })
      const today = new Date().toISOString().slice(0, 10)
      saveBlobAsFile(blob, `프리랜서_목록_${today}.xlsx`)
    } catch (err) {
      setExportError(extractErrorMessage(err, '엑셀 다운로드에 실패했습니다.'))
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="프리랜서 관리" breadcrumb={['프리랜서 관리']} />
      <div className="flex flex-col gap-6 lg:flex-row">
      <FreelancerFilters
        name={name}
        onNameChange={setName}
        skills={skills}
        selectedSkillIds={selectedSkillIds}
        onToggleSkill={toggleSkill}
        status={status}
        onStatusChange={setStatus}
        kosaGrade={kosaGrade}
        onKosaGradeChange={setKosaGrade}
        onReset={resetFilters}
        onSearch={handleSearch}
      />

      <div className="flex-1">
        <div className="mb-4 flex items-center justify-end">
          <div className="flex items-center gap-3">
            {!isLoading && !error && <span className="text-sm text-slate-400">{resultCountLabel}</span>}
            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {(Object.keys(SORT_OPTION_LABEL) as SortOption[]).map((option) => (
                <option key={option} value={option}>
                  {SORT_OPTION_LABEL[option]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExporting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExporting ? '다운로드 중...' : '엑셀 다운로드'}
            </button>
            <BulkUploadButton
              columnsHint="이름, 휴대폰번호, 유선전화번호, 가용상태(가용/투입중/휴식중), 투입가능일, 생년월일, 성별(남/여), KOSA등급, 월희망단가, 선호근무지역, 메모, 이메일, 최종학위, 협력사, 등록구분(회원가입/인력풀, 미입력 시 인력풀), 평가코멘트"
              onUpload={bulkUploadFreelancers}
              onDone={handleSearch}
            />
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              {showCreateForm ? '취소' : '새 프리랜서 등록'}
            </button>
          </div>
        </div>

        {exportError && (
          <div className="mb-4">
            <ErrorMessage message={exportError} />
          </div>
        )}

        {showCreateForm && (
          <div className="mb-4">
            <FreelancerProfileForm
              form={createForm}
              onChange={setCreateForm}
              onSubmit={handleCreateSubmit}
              error={createError}
              submitLabel="등록"
              isAdmin
            />
          </div>
        )}

        {isLoading ? (
          <Spinner label="프리랜서 목록을 불러오는 중..." />
        ) : error ? (
          <ErrorMessage message={error} />
        ) : freelancers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-400">
            조건에 맞는 프리랜서가 없습니다.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="px-4 py-3 font-medium">이름</th>
                    <th className="px-4 py-3 font-medium">상태</th>
                    <th className="px-4 py-3 font-medium">등록구분</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">KOSA등급</th>
                    <th className="px-4 py-3 font-medium">기술 스택</th>
                  </tr>
                </thead>
                <tbody>
                  {freelancers.map((freelancer) => (
                    <tr key={freelancer.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                        <Link to={`/freelancers/${freelancer.id}`} className="hover:text-indigo-600">
                          {freelancer.name}
                        </Link>
                        {freelancer.ratingGrade && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            평가등급 {freelancer.ratingGrade}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge
                          status={freelancer.status}
                          colorMap={freelancerStatusColor}
                          labelMap={freelancerStatusLabel}
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {registrationTypeLabel[freelancer.registrationType]}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {freelancer.kosaGrade ?? '-'}
                      </td>
                      <td className="px-4 py-3">
                        {freelancer.skills.length === 0 ? (
                          <span className="text-xs text-slate-400">등록된 기술 스택 없음</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {freelancer.skills.map((skill) => (
                              <span
                                key={skill.skillId}
                                className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
                                title={skillLevelLabel[skill.level]}
                              >
                                {skill.skillName}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={handlePageSizeChange}
            />
          </>
        )}
      </div>
      </div>
    </div>
  )
}
