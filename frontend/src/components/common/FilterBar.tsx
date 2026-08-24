import type { FormEvent, ReactNode } from 'react'

interface FilterBarProps {
  onSubmit?: (e: FormEvent) => void
  children: ReactNode
  action?: ReactNode
}

export function FilterBar({ onSubmit, children, action }: FilterBarProps) {
  const content = (
    <div className="flex flex-wrap items-end gap-4">
      {children}
      {action && <div className="ml-auto flex items-center gap-2 pt-4 sm:pt-0">{action}</div>}
    </div>
  )

  if (onSubmit) {
    return (
      <form
        onSubmit={onSubmit}
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        {content}
      </form>
    )
  }

  return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">{content}</div>
}

export function FilterField({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <label className="text-xs font-medium text-slate-500">{label}</label>
      {children}
    </div>
  )
}
