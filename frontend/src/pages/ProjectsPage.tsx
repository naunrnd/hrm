import { Fragment, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  bulkUploadProjects,
  createProject,
  exportProjectsExcel,
  fetchProjectApplicants,
  fetchProjects,
  updateProject,
  updateProjectStatus,
} from '../api/projectApi'
import { fetchMyContracts } from '../api/contractApi'
import { useAuth } from '../context/AuthContext'
import type { Project, ProjectFormRequest, ProjectStatus } from '../types/project'
import type { Contract } from '../types/contract'
import { StatusBadge } from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { Pagination } from '../components/common/Pagination'
import { BulkUploadButton } from '../components/common/BulkUploadButton'
import { PageHeader } from '../components/common/PageHeader'
import { FilterBar, FilterField } from '../components/common/FilterBar'
import { IconSearch } from '../components/common/icons'
import { contractStatusColor, contractStatusLabel, projectStatusColor, projectStatusLabel } from '../lib/statusStyles'
import { formatCurrency } from '../lib/format'
import { extractErrorMessage } from '../lib/apiError'
import { DEFAULT_PAGE_SIZE } from '../lib/pagination'
import { saveBlobAsFile } from '../lib/download'

const PROJECT_STATUS_OPTIONS: ProjectStatus[] = ['RECRUITING', 'IN_PROGRESS', 'COMPLETED']

const EMPTY_FORM: ProjectFormRequest = {
  title: '',
  description: '',
  startDate: '',
  endDate: '',
  budget: undefined,
  requiredHeadcount: undefined,
  clientName: '',
  industryType: '',
  role: '',
  mainTask: '',
}

export function ProjectsPage() {
  const { role } = useAuth()
  const isAdmin = role === 'ADMIN'

  const [projects, setProjects] = useState<Project[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [titleQuery, setTitleQuery] = useState('')
  const [titleFilter, setTitleFilter] = useState('')
  const [statusQuery, setStatusQuery] = useState<ProjectStatus | ''>('')
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | ''>('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<ProjectFormRequest>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // ADMIN 전용: 지원자 목록 펼침
  const [expandedProjectId, setExpandedProjectId] = useState<number | null>(null)
  const [applicants, setApplicants] = useState<Contract[]>([])
  const [applicantsLoading, setApplicantsLoading] = useState(false)

  // FREELANCER 전용: 목록에 본인 지원상태를 표시하기 위한 계약 조회 결과 (projectId -> 계약)
  const [myContractByProjectId, setMyContractByProjectId] = useState<Map<number, Contract>>(new Map())

  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  useEffect(() => {
    if (isAdmin) return
    fetchMyContracts()
      .then((contracts) => setMyContractByProjectId(new Map(contracts.map((c) => [c.projectId, c]))))
      .catch(() => setMyContractByProjectId(new Map()))
  }, [isAdmin])

  function load() {
    setIsLoading(true)
    setError(null)
    fetchProjects({ title: titleFilter || undefined, status: statusFilter || undefined, page, size: pageSize })
      .then((data) => {
        setProjects(data.content)
        setTotalPages(data.totalPages)
      })
      .catch(() => setError('프로젝트 목록을 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
      .finally(() => setIsLoading(false))
  }

  useEffect(load, [page, pageSize, titleFilter, statusFilter])

  function handlePageSizeChange(size: number) {
    setPageSize(size)
    setPage(0)
  }

  function handleTitleSearch(e: FormEvent) {
    e.preventDefault()
    setPage(0)
    setTitleFilter(titleQuery.trim())
    setStatusFilter(statusQuery)
  }

  function openCreateForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setShowForm(true)
  }

  function openEditForm(project: Project) {
    setEditingId(project.id)
    setForm({
      title: project.title,
      description: project.description ?? '',
      startDate: project.startDate ?? '',
      endDate: project.endDate ?? '',
      budget: project.budget ?? undefined,
      requiredHeadcount: project.requiredHeadcount ?? undefined,
      clientName: project.clientName,
      industryType: project.industryType ?? '',
      role: project.role,
      mainTask: project.mainTask ?? '',
    })
    setFormError(null)
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)
    setFormError(null)
    try {
      const payload: ProjectFormRequest = {
        title: form.title,
        description: form.description || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        budget: form.budget || undefined,
        requiredHeadcount: form.requiredHeadcount || undefined,
        clientName: form.clientName,
        industryType: form.industryType || undefined,
        role: form.role,
        mainTask: form.mainTask || undefined,
      }
      if (editingId) {
        await updateProject(editingId, payload)
      } else {
        await createProject(payload)
      }
      setShowForm(false)
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, '프로젝트 저장에 실패했습니다.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleStatusChange(project: Project, status: ProjectStatus) {
    if (status === project.status) return
    try {
      await updateProjectStatus(project.id, status)
      load()
    } catch {
      setError('프로젝트 상태 변경에 실패했습니다.')
    }
  }

  async function handleExportExcel() {
    setIsExporting(true)
    setExportError(null)
    try {
      const blob = await exportProjectsExcel({ title: titleFilter || undefined, status: statusFilter || undefined })
      const today = new Date().toISOString().slice(0, 10)
      saveBlobAsFile(blob, `프로젝트_목록_${today}.xlsx`)
    } catch (err) {
      setExportError(extractErrorMessage(err, '엑셀 다운로드에 실패했습니다.'))
    } finally {
      setIsExporting(false)
    }
  }

  async function toggleApplicants(project: Project) {
    if (expandedProjectId === project.id) {
      setExpandedProjectId(null)
      return
    }
    setExpandedProjectId(project.id)
    setApplicantsLoading(true)
    try {
      const data = await fetchProjectApplicants(project.id)
      setApplicants(data)
    } catch {
      setApplicants([])
    } finally {
      setApplicantsLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="프로젝트 관리"
        breadcrumb={['프로젝트 관리']}
        action={
          isAdmin ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={isExporting}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isExporting ? '다운로드 중...' : '엑셀 다운로드'}
              </button>
              <BulkUploadButton
                columnsHint="제목, 발주처, 역할, 산업군, 담당업무, 내용, 시작일, 종료일, 예산, 필요인원수"
                onUpload={bulkUploadProjects}
                onDone={load}
              />
              <button
                type="button"
                onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                {showForm ? '취소' : '새 프로젝트'}
              </button>
            </div>
          ) : undefined
        }
      />

      <FilterBar
        onSubmit={handleTitleSearch}
        action={
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900"
          >
            <IconSearch className="h-4 w-4" />
            조회
          </button>
        }
      >
        <FilterField label="프로젝트명" className="min-w-[220px]">
          <input
            value={titleQuery}
            onChange={(e) => setTitleQuery(e.target.value)}
            placeholder="제목으로 검색"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </FilterField>
        <FilterField label="상태" className="min-w-[140px]">
          <select
            value={statusQuery}
            onChange={(e) => setStatusQuery(e.target.value as ProjectStatus | '')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">전체</option>
            {PROJECT_STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {projectStatusLabel[option]}
              </option>
            ))}
          </select>
        </FilterField>
      </FilterBar>

      {exportError && <ErrorMessage message={exportError} />}

      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">제목</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">내용</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">발주처/고객사</label>
              <input
                required
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                placeholder="예: LG CNS, 삼성SDS"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">산업군</label>
              <input
                value={form.industryType}
                onChange={(e) => setForm({ ...form, industryType: e.target.value })}
                placeholder="예: 금융, 공공, 제조, 유통"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">수행 역할</label>
              <input
                required
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="예: 개발자, PL, AA, TA, PM"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">담당 업무</label>
            <textarea
              value={form.mainTask}
              onChange={(e) => setForm({ ...form, mainTask: e.target.value })}
              rows={2}
              placeholder="예: 회원 관리 API 개발"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">시작일</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">종료일</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">예산</label>
              <input
                type="number"
                value={form.budget ?? ''}
                onChange={(e) => setForm({ ...form, budget: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">필요 인원수</label>
              <input
                type="number"
                value={form.requiredHeadcount ?? ''}
                onChange={(e) =>
                  setForm({ ...form, requiredHeadcount: e.target.value ? Number(e.target.value) : undefined })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {formError && <ErrorMessage message={formError} />}

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? '저장 중...' : editingId ? '수정 저장' : '등록'}
          </button>
        </form>
      )}

      {isLoading ? (
        <Spinner label="프로젝트 목록을 불러오는 중..." />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-400">
          등록된 프로젝트가 없습니다.
        </div>
      ) : (
        <>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-medium">제목</th>
                <th className="px-4 py-3 font-medium">발주처</th>
                <th className="px-4 py-3 font-medium">역할</th>
                <th className="px-4 py-3 font-medium">기간</th>
                {isAdmin && <th className="px-4 py-3 font-medium">예산</th>}
                {isAdmin && <th className="px-4 py-3 font-medium">필요 인원</th>}
                <th className="px-4 py-3 font-medium">상태</th>
                {!isAdmin && <th className="px-4 py-3 font-medium">지원상태</th>}
                {isAdmin && <th className="px-4 py-3 font-medium">관리</th>}
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => {
                const columnCount = 5 + (isAdmin ? 3 : 0)
                return (
                  <Fragment key={project.id}>
                    <tr className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <Link to={`/projects/${project.id}`} className="hover:text-indigo-600">
                          {project.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{project.clientName}</td>
                      <td className="px-4 py-3 text-slate-500">{project.role}</td>
                      <td className="px-4 py-3 text-slate-500">
                        {project.startDate ?? '-'} ~ {project.endDate ?? '-'}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-slate-900">{formatCurrency(project.budget)}</td>
                      )}
                      {isAdmin && (
                        <td className="px-4 py-3 text-slate-500">{project.requiredHeadcount ?? '-'}</td>
                      )}
                      <td className="px-4 py-3">
                        {isAdmin ? (
                          <select
                            value={project.status}
                            onChange={(e) => handleStatusChange(project, e.target.value as ProjectStatus)}
                            className="rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          >
                            {PROJECT_STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {projectStatusLabel[s]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <StatusBadge
                            status={project.status}
                            colorMap={projectStatusColor}
                            labelMap={projectStatusLabel}
                          />
                        )}
                      </td>
                      {!isAdmin && (
                        <td className="px-4 py-3">
                          {myContractByProjectId.has(project.id) ? (
                            <StatusBadge
                              status={myContractByProjectId.get(project.id)!.status}
                              colorMap={contractStatusColor}
                              labelMap={contractStatusLabel}
                            />
                          ) : (
                            <span className="text-xs text-slate-300">미지원</span>
                          )}
                        </td>
                      )}
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(project)}
                              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                            >
                              수정
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleApplicants(project)}
                              className="text-xs font-medium text-slate-500 hover:text-slate-800"
                            >
                              {expandedProjectId === project.id ? '지원자 닫기' : '지원자 보기'}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                    {isAdmin && expandedProjectId === project.id && (
                      <tr className="border-b border-slate-100 bg-slate-50">
                        <td colSpan={columnCount} className="px-4 py-3">
                          {applicantsLoading ? (
                            <Spinner label="지원자 목록을 불러오는 중..." />
                          ) : applicants.length === 0 ? (
                            <p className="text-xs text-slate-400">지원한 프리랜서가 없습니다.</p>
                          ) : (
                            <ul className="space-y-1">
                              {applicants.map((c) => (
                                <li key={c.id} className="flex items-center gap-2 text-xs text-slate-700">
                                  <span className="font-medium">{c.freelancerName}</span>
                                  <span className="text-slate-400">· {contractStatusLabel[c.status]}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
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
  )
}
