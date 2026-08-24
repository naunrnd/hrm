import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

export interface SearchableSelectOption {
  id: number
  label: string
  sublabel?: string
}

interface SearchableSelectProps {
  // 현재 선택된 항목의 id/표시 텍스트. id가 null이면 아직 선택되지 않은 상태.
  value: number | null
  displayLabel: string
  onSelect: (option: SearchableSelectOption) => void
  fetchOptions: (query: string) => Promise<SearchableSelectOption[]>
  placeholder?: string
  disabled?: boolean
  noResultsMessage?: string
  inputId?: string
}

// 항목이 많아 <select>로는 찾기 힘든 경우(예: 프리랜서 목록)를 위한 검색형 선택 입력.
// 값을 직접 들고 있지 않고 fetchOptions로 서버 검색 결과를 그때그때 보여준다.
export function SearchableSelect({
  value,
  displayLabel,
  onSelect,
  fetchOptions,
  placeholder = '검색어를 입력하세요',
  disabled = false,
  noResultsMessage = '검색 결과가 없습니다.',
  inputId,
}: SearchableSelectProps) {
  const [query, setQuery] = useState(displayLabel)
  const [isOpen, setIsOpen] = useState(false)
  const [options, setOptions] = useState<SearchableSelectOption[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [highlightIndex, setHighlightIndex] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)

  // 부모가 선택값을 바꾸면(폼 초기화, 수정 대상 전환 등) 입력창 표시 텍스트도 맞춘다.
  useEffect(() => {
    setQuery(displayLabel)
  }, [value, displayLabel])

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    setIsSearching(true)
    const timer = setTimeout(() => {
      fetchOptions(query.trim())
        .then((result) => {
          if (cancelled) return
          setOptions(result)
          setHighlightIndex(-1)
        })
        .finally(() => {
          if (!cancelled) setIsSearching(false)
        })
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, isOpen])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
        // 검색만 하고 실제로 항목을 고르지 않은 채 밖을 클릭하면 마지막으로
        // 선택된 값의 표시 텍스트로 되돌린다(선택되지 않은 텍스트가 남지 않도록).
        setQuery(displayLabel)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [displayLabel])

  function handleSelect(option: SearchableSelectOption) {
    onSelect(option)
    setQuery(option.label)
    setIsOpen(false)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIndex((i) => Math.min(i + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      if (highlightIndex >= 0 && options[highlightIndex]) {
        e.preventDefault()
        handleSelect(options[highlightIndex])
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      setQuery(displayLabel)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <input
        id={inputId}
        type="text"
        disabled={disabled}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setIsOpen(true)
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => {
          // 옵션 클릭은 onMouseDown에서 preventDefault로 막아 blur가 나지 않는다.
          // 여기까지 오는 blur는 Tab 등으로 진짜 포커스를 벗어난 경우이므로 닫고
          // 선택되지 않은 검색어는 마지막 선택값으로 되돌린다.
          setIsOpen(false)
          setQuery(displayLabel)
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50"
      />
      {isOpen && !disabled && (
        <div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {isSearching ? (
            <p className="px-3 py-2 text-sm text-slate-400">검색 중...</p>
          ) : options.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-400">{noResultsMessage}</p>
          ) : (
            options.map((option, index) => (
              <button
                key={option.id}
                type="button"
                // input의 onBlur/click-outside보다 먼저 실행되어야 클릭이 선택으로
                // 처리된다(그렇지 않으면 blur가 먼저 발생해 목록이 닫혀버린다).
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(option)}
                className={`flex w-full flex-col px-3 py-2 text-left text-sm ${
                  index === highlightIndex ? 'bg-indigo-50' : 'hover:bg-slate-50'
                }`}
              >
                <span className="text-slate-900">{option.label}</span>
                {option.sublabel && <span className="text-xs text-slate-400">{option.sublabel}</span>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
