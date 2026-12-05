interface Props {
  label: string
  value: string | number
  unit?: string
  highlight?: boolean
  dim?: boolean
}

export function StatCard({ label, value, unit, highlight, dim }: Props) {
  return (
    <div
      className={`bg-surface border rounded-md p-3 flex flex-col gap-1 transition-colors duration-200 ${
        highlight
          ? 'border-risk-critical'
          : 'border-border hover:border-primary/40'
      }`}
    >
      <span className="text-[11px] font-medium tracking-[0.06em] uppercase text-text-secondary">
        {label}
      </span>
      <div className="flex items-baseline gap-1.5">
        <span
          className={`font-sans tabular-nums text-[22px] font-semibold leading-none ${
            highlight ? 'text-risk-critical' : dim ? 'text-text-secondary' : 'text-text-primary'
          }`}
        >
          {value}
        </span>
        {unit && <span className="text-[11px] text-text-secondary font-sans">{unit}</span>}
      </div>
    </div>
  )
}
