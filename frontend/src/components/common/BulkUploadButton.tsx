import { useRef, useState, type ChangeEvent } from 'react'
import type { BulkUploadResult } from '../../types/bulkUpload'
import { extractErrorMessage } from '../../lib/apiError'

interface BulkUploadButtonProps {
  label?: string
  columnsHint: string
  onUpload: (file: File) => Promise<BulkUploadResult>
  onDone?: () => void
}

export function BulkUploadButton({
  label = '엑셀 일괄등록',
  columnsHint,
  onUpload,
  onDone,
}: BulkUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BulkUploadResult | null>(null)

  const columns = columnsHint
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    setError(null)
    setResult(null)
    try {
      const uploadResult = await onUpload(file)
      setResult(uploadResult)
      if (uploadResult.successCount > 0) {
        onDone?.()
      }
    } catch (err) {
      setError(extractErrorMessage(err, '엑셀 업로드에 실패했습니다.'))
    } finally {
      setIsUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setIsOpen((v) => !v)
            setIsHelpOpen(false)
          }}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {isOpen ? '닫기' : label}
        </button>

        {isOpen && (
          <div className="absolute right-0 z-10 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
            <p className="mb-2 text-xs text-slate-500">
              첫 번째 행은 컬럼명이어야 합니다. 필요한 컬럼:{' '}
              <span className="font-medium text-slate-700">{columnsHint}</span>
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              disabled={isUploading}
              className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
            />
            {isUploading && <p className="mt-2 text-xs text-slate-400">업로드 중...</p>}
            {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
            {result && (
              <div className="mt-2 text-xs">
                <p className={result.failCount > 0 ? 'font-medium text-amber-600' : 'font-medium text-emerald-600'}>
                  총 {result.totalRows}건 중 {result.successCount}건 성공, {result.failCount}건 실패
                </p>
                {result.errors.length > 0 && (
                  <ul className="mt-1 max-h-32 space-y-0.5 overflow-y-auto text-rose-600">
                    {result.errors.map((rowError) => (
                      <li key={rowError.rowNumber}>
                        {rowError.rowNumber}행: {rowError.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setIsHelpOpen((v) => !v)
            setIsOpen(false)
          }}
          aria-label="엑셀 양식 도움말"
          title="엑셀 양식 도움말"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-indigo-600"
        >
          ?
        </button>

        {isHelpOpen && (
          <div className="absolute right-0 z-10 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
            <p className="mb-2 text-sm font-semibold text-slate-900">엑셀 업로드 양식 안내</p>
            <p className="mb-2 text-xs text-slate-500">
              엑셀 파일의 첫 번째 행은 아래 컬럼명이어야 하며, 두 번째 행부터 데이터를 입력하세요.
            </p>
            <ol className="max-h-48 list-decimal space-y-1 overflow-y-auto rounded-lg bg-slate-50 p-3 pl-7 text-xs text-slate-700">
              {columns.map((col) => (
                <li key={col}>{col}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  )
}
