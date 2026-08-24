import { useEffect, useState } from 'react'
import { IconChevronLeft, IconChevronRight } from './icons'
import { ALL_ITEMS_PAGE_SIZE } from '../../lib/pagination'

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100]
const MIN_PAGE_SIZE = 1
const MAX_PAGE_SIZE = 500
const MAX_VISIBLE_PAGES = 7

interface PaginationProps {
  page: number
  totalPages: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  pageSizeOptions?: number[]
}

export function Pagination({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
}: PaginationProps) {
  const [customSize, setCustomSize] = useState(String(pageSize))

  useEffect(() => {
    setCustomSize(String(pageSize))
  }, [pageSize])

  function applyCustomSize() {
    const parsed = Math.trunc(Number(customSize))
    if (!Number.isFinite(parsed) || customSize.trim() === '' || parsed < MIN_PAGE_SIZE) {
      setCustomSize(String(pageSize))
      return
    }
    const clamped = Math.min(parsed, MAX_PAGE_SIZE)
    setCustomSize(String(clamped))
    if (clamped !== pageSize) {
      onPageSizeChange(clamped)
    }
  }

  const half = Math.floor(MAX_VISIBLE_PAGES / 2)
  let start = Math.max(0, page - half)
  const end = Math.min(totalPages, start + MAX_VISIBLE_PAGES)
  start = Math.max(0, end - MAX_VISIBLE_PAGES)
  const visiblePages = Array.from({ length: end - start }, (_, i) => start + i)

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
        <label className="flex items-center gap-1.5">
          페이지당
          <select
            value={pageSizeOptions.includes(pageSize) ? pageSize : ''}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {!pageSizeOptions.includes(pageSize) && <option value="">직접입력</option>}
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size === ALL_ITEMS_PAGE_SIZE ? '전체' : `${size}개`}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-1.5">
          직접입력
          <input
            type="number"
            min={MIN_PAGE_SIZE}
            max={MAX_PAGE_SIZE}
            value={customSize}
            onChange={(e) => setCustomSize(e.target.value)}
            onBlur={applyCustomSize}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyCustomSize()
              }
            }}
            className="w-16 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          개
        </label>
      </div>

      {totalPages > 1 && (
        <div className="mx-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(0, page - 1))}
            disabled={page === 0}
            aria-label="이전 페이지"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <IconChevronLeft className="h-4 w-4" />
          </button>
          {start > 0 && (
            <>
              <button
                type="button"
                onClick={() => onPageChange(0)}
                className="h-8 w-8 rounded-full text-sm font-medium text-slate-500 hover:bg-slate-100"
              >
                1
              </button>
              <span className="px-0.5 text-slate-300">…</span>
            </>
          )}
          {visiblePages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`h-8 w-8 rounded-full text-sm font-medium transition-colors ${
                p === page ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {p + 1}
            </button>
          ))}
          {end < totalPages && (
            <>
              <span className="px-0.5 text-slate-300">…</span>
              <button
                type="button"
                onClick={() => onPageChange(totalPages - 1)}
                className="h-8 w-8 rounded-full text-sm font-medium text-slate-500 hover:bg-slate-100"
              >
                {totalPages}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
            disabled={page === totalPages - 1}
            aria-label="다음 페이지"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <IconChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
