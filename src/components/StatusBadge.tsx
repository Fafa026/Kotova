import type { Shift } from '../domain/types'

interface StatusBadgeProps {
  status: Shift['status']
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const content = {
    normal: 'Suunniteltu',
    missing: 'Ei tekijää',
    resolved: 'Ratkaistu',
    unhandled: 'Hoitamaton',
  }[status]

  const icon = {
    normal: '○',
    missing: '!',
    resolved: '✓',
    unhandled: '⚠',
  }[status]

  const className = {
    normal: 'bg-slate-100 text-slate-700',
    missing: 'bg-red-100 text-red-700',
    resolved: 'bg-emerald-100 text-emerald-700',
    unhandled: 'bg-amber-100 text-amber-800',
  }[status]

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${className}`}>
      <span aria-hidden="true">{icon}</span>
      {content}
    </span>
  )
}
