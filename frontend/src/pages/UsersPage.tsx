import { useEffect, useState, type FormEvent } from 'react'
import {
  bulkUploadUsers,
  createUser,
  exportUsersExcel,
  fetchUsers,
  updateUserRole,
  updateUserStatus,
} from '../api/userApi'
import type { User, UserStatus } from '../types/user'
import type { Role } from '../types/auth'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { Pagination } from '../components/common/Pagination'
import { BulkUploadButton } from '../components/common/BulkUploadButton'
import { PageHeader } from '../components/common/PageHeader'
import { FilterBar, FilterField } from '../components/common/FilterBar'
import { IconSearch } from '../components/common/icons'
import { extractErrorMessage } from '../lib/apiError'
import { DEFAULT_PAGE_SIZE } from '../lib/pagination'
import { saveBlobAsFile } from '../lib/download'

const statusLabel: Record<UserStatus, string> = {
  ACTIVE: '정상',
  INACTIVE: '비활성',
}

interface FormState {
  email: string
  password: string
  role: Role
  name: string
}

const EMPTY_FORM: FormState = { email: '', password: '', role: 'FREELANCER', name: '' }

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [nameQuery, setNameQuery] = useState('')
  const [nameFilter, setNameFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | ''>('')
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('')

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  function load() {
    setIsLoading(true)
    setError(null)
    fetchUsers({
      name: nameFilter || undefined,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
      page,
      size: pageSize,
    })
      .then((data) => {
        setUsers(data.content)
        setTotalPages(data.totalPages)
      })
      .catch(() => setError('사용자 목록을 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
      .finally(() => setIsLoading(false))
  }

  useEffect(load, [page, pageSize, nameFilter, roleFilter, statusFilter])

  function handlePageSizeChange(size: number) {
    setPageSize(size)
    setPage(0)
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    setPage(0)
    setNameFilter(nameQuery.trim())
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)
    setFormError(null)
    try {
      await createUser(form)
      setForm(EMPTY_FORM)
      setShowForm(false)
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, '사용자 생성에 실패했습니다.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleExportExcel() {
    setIsExporting(true)
    setExportError(null)
    try {
      const blob = await exportUsersExcel({
        name: nameFilter || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      })
      const today = new Date().toISOString().slice(0, 10)
      saveBlobAsFile(blob, `사용자_목록_${today}.xlsx`)
    } catch (err) {
      setExportError(extractErrorMessage(err, '엑셀 다운로드에 실패했습니다.'))
    } finally {
      setIsExporting(false)
    }
  }

  async function handleRoleChange(user: User, role: Role) {
    try {
      await updateUserRole(user.id, role)
      load()
    } catch {
      setError('역할 변경에 실패했습니다.')
    }
  }

  async function handleStatusChange(user: User, status: UserStatus) {
    try {
      await updateUserStatus(user.id, status)
      load()
    } catch {
      setError('상태 변경에 실패했습니다.')
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="사용자 관리"
        breadcrumb={['시스템 관리', '사용자 관리']}
        action={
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
              columnsHint="이름, 이메일, 비밀번호, 역할(관리자/프리랜서)"
              onUpload={bulkUploadUsers}
              onDone={load}
            />
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              {showForm ? '취소' : '새 사용자'}
            </button>
          </div>
        }
      />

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
        <FilterField label="이름" className="min-w-[220px]">
          <input
            value={nameQuery}
            onChange={(e) => setNameQuery(e.target.value)}
            placeholder="이름으로 검색"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </FilterField>
        <FilterField label="사용자구분">
          <select
            value={roleFilter}
            onChange={(e) => {
              setPage(0)
              setRoleFilter(e.target.value as Role | '')
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">전체</option>
            <option value="ADMIN">관리자</option>
            <option value="FREELANCER">프리랜서</option>
          </select>
        </FilterField>
        <FilterField label="상태">
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(0)
              setStatusFilter(e.target.value as UserStatus | '')
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">전체</option>
            <option value="ACTIVE">정상</option>
            <option value="INACTIVE">비활성</option>
          </select>
        </FilterField>
      </FilterBar>

      {exportError && <ErrorMessage message={exportError} />}

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">이름</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">이메일</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">비밀번호</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">역할</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="FREELANCER">프리랜서</option>
                <option value="ADMIN">관리자</option>
              </select>
            </div>
          </div>

          {formError && <ErrorMessage message={formError} />}

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? '생성 중...' : '생성'}
          </button>
        </form>
      )}

      {isLoading ? (
        <Spinner label="사용자 목록을 불러오는 중..." />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : (
        <>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-medium">이름</th>
                <th className="px-4 py-3 font-medium">이메일</th>
                <th className="px-4 py-3 font-medium">가입일</th>
                <th className="px-4 py-3 font-medium">사용자구분</th>
                <th className="px-4 py-3 font-medium">상태</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{user.name}</td>
                  <td className="px-4 py-3 text-slate-500">{user.email}</td>
                  <td className="px-4 py-3 text-slate-500">{user.createdAt.slice(0, 10)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user, e.target.value as Role)}
                      className="cursor-pointer rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="FREELANCER">프리랜서</option>
                      <option value="ADMIN">관리자</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={user.status}
                      onChange={(e) => handleStatusChange(user, e.target.value as UserStatus)}
                      className={
                        'cursor-pointer rounded-md border px-2 py-1 text-xs focus:outline-none focus:ring-1 ' +
                        (user.status === 'ACTIVE'
                          ? 'border-emerald-300 text-emerald-700 focus:border-emerald-500 focus:ring-emerald-500'
                          : 'border-rose-300 text-rose-700 focus:border-rose-500 focus:ring-rose-500')
                      }
                    >
                      <option value="ACTIVE">{statusLabel.ACTIVE}</option>
                      <option value="INACTIVE">{statusLabel.INACTIVE}</option>
                    </select>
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
  )
}
