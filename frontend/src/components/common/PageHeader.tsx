import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  breadcrumb?: string[]
  description?: string
  action?: ReactNode
}

export function PageHeader({ title, breadcrumb = [], description, action }: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
      <div className="flex items-center gap-3">
        <span className="h-6 w-1 rounded-full bg-indigo-600" />
        <div>
          <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
          {description && <p className="mt-0.5 text-xs text-slate-400">{description}</p>}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <p className="text-xs text-slate-400">{['HOME', ...breadcrumb].join('  ›  ')}</p>
        {action}
      </div>
    </div>
  )
}
