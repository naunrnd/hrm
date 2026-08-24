import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  bulkUploadContracts,
  createContract,
  exportContractsExcel,
  fetchContracts,
  fetchMyContracts,
  updateContract,
  updateContractStatus,
} from '../api/contractApi'
import { fetchProjects } from '../api/projectApi'
import { searchFreelancers } from '../api/freelancerApi'
import { useAuth } from '../context/AuthContext'
import type { Contract, ContractStatus } from '../types/contract'
import type { Project } from '../types/project'
import { StatusBadge } from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { Pagination } from '../components/common/Pagination'
import { BulkUploadButton } from '../components/common/BulkUploadButton'
import { PageHeader } from '../components/common/PageHeader'
import { FilterBar, FilterField } from '../components/common/FilterBar'
import { IconSearch } from '../components/common/icons'
import { SearchableSelect, type SearchableSelectOption } from '../components/common/SearchableSelect'
import {
  contractStatusColor,
  contractStatusLabel,
  freelancerStatusLabel,
  settlementStatusLabel,
} from '../lib/statusStyles'
import { formatCurrency } from '../lib/format'
import { extractErrorMessage } from '../lib/apiError'
import { ALL_ITEMS_PAGE_SIZE, DEFAULT_PAGE_SIZE } from '../lib/pagination'
import { saveBlobAsFile } from '../lib/download'

const CONTRACT_STATUS_OPTIONS: ContractStatus[] = ['APPLIED', 'PROPOSED', 'INTERVIEW', 'SIGNED', 'REJECTED']
const FINALIZED_STATUSES: ContractStatus[] = ['SIGNED', 'REJECTED']

interface FormState {
  projectId: string
  freelancerId: string
  // SearchableSelect 입력창에 보여줄 표시용 텍스트(freelancerId만으로는 이름을 알 수 없어 별도 보관).
  freelancerName: string
  totalAmount: string
  startDate: string
  endDate: string
}

const EMPTY_FORM: FormState = {
  projectId: '',
  freelancerId: '',
  freelancerName: '',
  totalAmount: '',
  startDate: '',
  endDate: '',
}

// 검색창에 입력한 이름으로 프리랜서를 찾아 SearchableSelect 옵션 형태로 내려준다.
// 목록을 통째로 미리 불러오지 않고 그때그때 최대 20건만 검색하므로, 프리랜서가
// 많아도 선택 화면이 느려지지 않는다.
async function fetchFreelancerOptions(query: string): Promise<SearchableSelectOption[]> {
  const result = await searchFreelancers({ name: query || undefined, size: 20, sort: 'name,asc' })
  return result.content.map((f) => ({
    id: f.id,
    label: f.name,
    sublabel: [freelancerStatusLabel[f.status] ?? f.status, f.phone].filter(Boolean).join(' · '),
  }))
}

export function ContractsPage() {
  const { role } = useAuth()
  const isAdmin = role === 'ADMIN'

  const [contracts, setContracts] = useState<Contract[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [freelancerNameQuery, setFreelancerNameQuery] = useState('')
  const [projectTitleQuery, setProjectTitleQuery] = useState('')
  const [freelancerNameFilter, setFreelancerNameFilter] = useState('')
  const [projectTitleFilter, setProjectTitleFilter] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  function load() {
    setIsLoading(true)
    setError(null)
    if (isAdmin) {
      Promise.all([
        fetchContracts({
          freelancerName: freelancerNameFilter || undefined,
          projectTitle: projectTitleFilter || undefined,
          page,
          size: pageSize,
        }),
        fetchProjects({ size: ALL_ITEMS_PAGE_SIZE }),
      ])
        .then(([contractData, projectData]) => {
          setContracts(contractData.content)
          setTotalPages(contractData.totalPages)
          setProjects(projectData.content)
        })
        .catch(() => setError('계약 목록을 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
        .finally(() => setIsLoading(false))
    } else {
      fetchMyContracts()
        .then((data) => {
          setContracts(data)
          setTotalPages(1)
        })
        .catch(() => setError('계약 목록을 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
        .finally(() => setIsLoading(false))
    }
  }

  useEffect(load, [page, pageSize, freelancerNameFilter, projectTitleFilter, isAdmin])

  function handlePageSizeChange(size: number) {
    setPageSize(size)
    setPage(0)
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    setPage(0)
    setFreelancerNameFilter(freelancerNameQuery.trim())
    setProjectTitleFilter(projectTitleQuery.trim())
  }

  function openCreateForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setShowForm(true)
  }

  function openEditForm(contract: Contract) {
    setEditingId(contract.id)
    setForm({
      projectId: String(contract.projectId),
      freelancerId: String(contract.freelancerId),
      freelancerName: contract.freelancerName,
      totalAmount: String(contract.totalAmount),
      startDate: contract.startDate ?? '',
      endDate: contract.endDate ?? '',
    })
    setFormError(null)
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    // SearchableSelect는 검색어만 입력하고 목록에서 실제로 고르지 않으면
    // freelancerId가 비어있을 수 있으므로 별도로 확인한다.
    if (!editingId && !form.freelancerId) {
      setFormError('프리랜서를 검색해서 목록에서 선택해주세요.')
      return
    }
    setIsSubmitting(true)
    setFormError(null)
    try {
      if (editingId) {
        await updateContract(editingId, {
          totalAmount: Number(form.totalAmount),
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
        })
      } else {
        await createContract({
          projectId: Number(form.projectId),
          freelancerId: Number(form.freelancerId),
          totalAmount: Number(form.totalAmount),
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
        })
      }
      setShowForm(false)
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, '계약 저장에 실패했습니다.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleExportExcel() {
    setIsExporting(true)
    setExportError(null)
    try {
      const blob = await exportContractsExcel({
        freelancerName: freelancerNameFilter || undefined,
        projectTitle: projectTitleFilter || undefined,
      })
      const today = new Date().toISOString().slice(0, 10)
      saveBlobAsFile(blob, `계약_목록_${today}.xlsx`)
    } catch (err) {
      setExportError(extractErrorMessage(err, '엑셀 다운로드에 실패했습니다.'))
    } finally {
      setIsExporting(false)
    }
  }

  async function handleStatusChange(contract: Contract, status: ContractStatus) {
    if (status === contract.status) return
    try {
      await updateContractStatus(contract.id, status)
      load()
    } catch {
      setError('계약 상태 변경에 실패했습니다.')
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="계약 관리"
        breadcrumb={['계약 관리']}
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
                columnsHint="프로젝트명, 프리랜서명, 계약금액, 시작일, 종료일"
                onUpload={bulkUploadContracts}
                onDone={load}
              />
              <button
                type="button"
                onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                {showForm ? '취소' : '새 계약'}
              </button>
            </div>
          ) : undefined
        }
      />

      {isAdmin && (
        <FilterBar
          onSubmit={handleSearch}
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
          <FilterField label="프리랜서명">
            <input
              value={freelancerNameQuery}
              onChange={(e) => setFreelancerNameQuery(e.target.value)}
              placeholder="프리랜서명"
              className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </FilterField>
          <FilterField label="프로젝트명">
            <input
              value={projectTitleQuery}
              onChange={(e) => setProjectTitleQuery(e.target.value)}
              placeholder="프로젝트명"
              className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </FilterField>
        </FilterBar>
      )}

      {isAdmin && exportError && <ErrorMessage message={exportError} />}

      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">프로젝트</label>
              <select
                required
                disabled={editingId !== null}
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50"
              >
                <option value="">선택하세요</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">프리랜서</label>
              <SearchableSelect
                value={form.freelancerId ? Number(form.freelancerId) : null}
                displayLabel={form.freelancerName}
                disabled={editingId !== null}
                placeholder="이름으로 검색하세요"
                fetchOptions={fetchFreelancerOptions}
                onSelect={(option) =>
                  setForm({ ...form, freelancerId: String(option.id), freelancerName: option.label })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">계약 금액</label>
              <input
                type="number"
                required
                value={form.totalAmount}
                onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div />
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
        <Spinner label="계약 목록을 불러오는 중..." />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : contracts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-400">
          {isAdmin ? '등록된 계약이 없습니다.' : '지원한 프로젝트 계약이 없습니다.'}
        </div>
      ) : (
        <>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-medium">프로젝트</th>
                <th className="px-4 py-3 font-medium">프리랜서</th>
                <th className="px-4 py-3 font-medium">계약금액</th>
                <th className="px-4 py-3 font-medium">상태</th>
                <th className="px-4 py-3 font-medium">정산상태</th>
                {isAdmin && <th className="px-4 py-3 font-medium">관리</th>}
              </tr>
            </thead>
            <tbody>
              {contracts.map((contract) => {
                const finalized = FINALIZED_STATUSES.includes(contract.status)
                return (
                  <tr key={contract.id} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {isAdmin ? (
                        <Link to={`/contracts/${contract.id}`} className="text-indigo-600 hover:text-indigo-800">
                          {contract.projectTitle}
                        </Link>
                      ) : (
                        contract.projectTitle
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{contract.freelancerName}</td>
                    <td className="px-4 py-3 text-slate-900">{formatCurrency(contract.totalAmount)}</td>
                    <td className="px-4 py-3">
                      {isAdmin && !finalized ? (
                        <select
                          value={contract.status}
                          onChange={(e) => handleStatusChange(contract, e.target.value as ContractStatus)}
                          className="rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        >
                          {CONTRACT_STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {contractStatusLabel[s]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge
                          status={contract.status}
                          colorMap={contractStatusColor}
                          labelMap={contractStatusLabel}
                        />
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {settlementStatusLabel[contract.settlementStatus]}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        {!finalized && (
                          <button
                            type="button"
                            onClick={() => openEditForm(contract)}
                            className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                          >
                            수정
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {isAdmin && (
          <Pagination
            page={page}
            totalPages={totalPages}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
        </>
      )}
    </div>
  )
}
