interface StatusBadgeProps {
  status: string
  colorMap: Record<string, string>
  labelMap?: Record<string, string>
}

const DEFAULT_COLOR = 'bg-slate-100 text-slate-700 ring-slate-300'

export function StatusBadge({ status, colorMap, labelMap }: StatusBadgeProps) {
  const color = colorMap[status] ?? DEFAULT_COLOR
  const label = labelMap?.[status] ?? status

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${color}`}
    >
      {label}
    </span>
  )
}
