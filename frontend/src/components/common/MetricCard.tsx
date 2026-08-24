import type { ComponentType, SVGProps } from 'react'
import { Link } from 'react-router-dom'

interface MetricCardProps {
  label: string
  value: string
  hint?: string
  to?: string
  icon?: ComponentType<SVGProps<SVGSVGElement>>
  accent?: 'indigo' | 'emerald' | 'amber' | 'sky'
}

const ACCENT_STYLES: Record<NonNullable<MetricCardProps['accent']>, string> = {
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  sky: 'bg-sky-50 text-sky-600',
}

export function MetricCard({ label, value, hint, to, icon: Icon, accent = 'indigo' }: MetricCardProps) {
  const content = (
    <div className="flex items-start gap-4">
      {Icon && (
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${ACCENT_STYLES[accent]}`}>
          <Icon className="h-5 w-5" />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  )

  if (to) {
    return (
      <Link
        to={to}
        className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
      >
        {content}
      </Link>
    )
  }

  return <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">{content}</div>
}
