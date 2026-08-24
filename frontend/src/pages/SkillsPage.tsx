import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { createSkill, exportSkillsExcel, fetchSkills, searchSkills, updateSkill } from '../api/skillApi'
import type { Skill } from '../types/skill'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { PageHeader } from '../components/common/PageHeader'
import { Pagination } from '../components/common/Pagination'
import { extractErrorMessage } from '../lib/apiError'
import { ALL_ITEMS_PAGE_SIZE, DEFAULT_PAGE_SIZE } from '../lib/pagination'
import { saveBlobAsFile } from '../lib/download'

// 기술관리 화면에서만 "전체" 선택지를 노출한다 - 등록된 기술 전체를 한 화면에 표시할 수 있도록.
const SKILL_PAGE_SIZE_OPTIONS = [10, 20, 50, 100, ALL_ITEMS_PAGE_SIZE]

interface FormState {
  name: string
  category: string
}

const EMPTY_FORM: FormState = { name: '', category: '' }

export function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  // 분류 필터 드롭다운 선택지는 전체 기술 목록(페이징 없는 fetchSkills)에서 뽑아온다.
  const [categoryOptions, setCategoryOptions] = useState<string[]>([])

  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [searchTrigger, setSearchTrigger] = useState(0)

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  useEffect(() => {
    fetchSkills()
      .then((all) => {
        const categories = [...new Set(all.map((s) => s.category?.trim()).filter((c): c is string => !!c))]
        setCategoryOptions(categories.sort((a, b) => a.localeCompare(b)))
      })
      .catch(() => setCategoryOptions([]))
  }, [])

  function load() {
    setIsLoading(true)
    setError(null)
    searchSkills({
      name: name || undefined,
      category: category || undefined,
      page,
      size: pageSize,
      sort: ['category,desc', 'name,asc'],
    })
      .then((data) => {
        setSkills(data.content)
        setTotalElements(data.totalElements)
        setTotalPages(data.totalPages)
      })
      .catch(() => setError('기술 목록을 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
      .finally(() => setIsLoading(false))
  }

  // page/size 변경이나 searchTrigger 증가(검색/초기화 버튼 클릭) 둘 중 하나가 일어날 때만
  // 실제 조회를 실행한다. name/category 값 자체는 의존성에 넣지 않는다 - 입력할 때마다
  // 바로 조회되지 않고 "검색" 버튼을 눌러야 반영되는 다른 목록 화면과 동일한 UX를 따른다.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [page, pageSize, searchTrigger])

  function handleSearch() {
    setPage(0)
    setSearchTrigger((t) => t + 1)
  }

  function resetFilters() {
    setName('')
    setCategory('')
    setPage(0)
    setSearchTrigger((t) => t + 1)
  }

  function handlePageSizeChange(size: number) {
    setPageSize(size)
    setPage(0)
  }

  async function handleExportExcel() {
    setIsExporting(true)
    setExportError(null)
    try {
      const blob = await exportSkillsExcel({ name: name || undefined, category: category || undefined })
      const today = new Date().toISOString().slice(0, 10)
      saveBlobAsFile(blob, `기술_목록_${today}.xlsx`)
    } catch (err) {
      setExportError(extractErrorMessage(err, '엑셀 다운로드에 실패했습니다.'))
    } finally {
      setIsExporting(false)
    }
  }

  const resultCountLabel = useMemo(() => `총 ${totalElements}건`, [totalElements])

  function openCreateForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setShowForm(true)
  }

  function openEditForm(skill: Skill) {
    setEditingId(skill.id)
    setForm({ name: skill.name, category: skill.category ?? '' })
    setFormError(null)
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)
    setFormError(null)
    try {
      const request = { name: form.name, category: form.category || undefined }
      if (editingId) {
        await updateSkill(editingId, request)
      } else {
        await createSkill(request)
      }
      setShowForm(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, '기술 저장에 실패했습니다.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="기술 관리"
        breadcrumb={['시스템 관리', '기술 관리']}
        action={
          <button
            type="button"
            onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {showForm ? '취소' : '새 기술 등록'}
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">기술명</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">분류</label>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="예: 언어, 백엔드 프레임워크, DBMS, OS, 개발도구"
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

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">기술명 검색</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="예: Java, Spring"
            className="w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">분류</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-48 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">전체 분류</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleSearch}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          검색
        </button>
        <button
          type="button"
          onClick={resetFilters}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          초기화
        </button>
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={isExporting}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isExporting ? '다운로드 중...' : '엑셀 다운로드'}
        </button>
        {!isLoading && !error && <span className="ml-auto text-sm text-slate-400">{resultCountLabel}</span>}
      </div>

      {exportError && <ErrorMessage message={exportError} />}

      {isLoading ? (
        <Spinner label="기술 목록을 불러오는 중..." />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : skills.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-400">
          조건에 맞는 기술이 없습니다.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="px-4 py-3 font-medium">기술명</th>
                  <th className="px-4 py-3 font-medium">분류</th>
                  <th className="px-4 py-3 font-medium">관리</th>
                </tr>
              </thead>
              <tbody>
                {skills.map((skill) => (
                  <tr key={skill.id} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{skill.name}</td>
                    <td className="px-4 py-3 text-slate-500">{skill.category ?? '-'}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(skill)}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                      >
                        수정
                      </button>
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
            pageSizeOptions={SKILL_PAGE_SIZE_OPTIONS}
          />
        </>
      )}
    </div>
  )
}
