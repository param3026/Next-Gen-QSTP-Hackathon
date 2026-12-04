// Minimal SVG icon system — 20×20 viewBox, stroke-based, inherits currentColor.
// Usage: <TruckIcon size={16} className="text-primary" />

type IconProps = { size?: number; className?: string; style?: React.CSSProperties }

function Icon({ size = 16, children, className, style }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {children}
    </svg>
  )
}

export function TruckIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="1" y="5" width="12" height="9" rx="1" />
      <path d="M13 8h4l2 3v3h-6V8Z" />
      <circle cx="5" cy="16" r="1.5" />
      <circle cx="15.5" cy="16" r="1.5" />
    </Icon>
  )
}

export function VesselIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M2 14l2-6h12l2 6" />
      <path d="M4 8V4h12v4" />
      <path d="M1 14h18" />
      <path d="M3 17c2 1 4 1 7 1s5 0 7-1" />
    </Icon>
  )
}

export function GridIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="2" y="2" width="7" height="7" rx="1" />
      <rect x="11" y="2" width="7" height="7" rx="1" />
      <rect x="2" y="11" width="7" height="7" rx="1" />
      <rect x="11" y="11" width="7" height="7" rx="1" />
    </Icon>
  )
}

export function BoltIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M11 2L4 11h7l-2 7 9-10h-7l2-6Z" />
    </Icon>
  )
}

export function BarChartIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="2" y="12" width="4" height="6" rx="0.5" />
      <rect x="8" y="7"  width="4" height="11" rx="0.5" />
      <rect x="14" y="3" width="4" height="15" rx="0.5" />
    </Icon>
  )
}

export function AlertTriangleIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M9.17 3.17a1 1 0 0 1 1.66 0l7 11.5A1 1 0 0 1 17 16H3a1 1 0 0 1-.83-1.33l7-11.5Z" />
      <line x1="10" y1="8" x2="10" y2="11" />
      <circle cx="10" cy="13.5" r="0.5" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function CheckIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M4 10l4 4 8-8" />
    </Icon>
  )
}

export function CloseIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <line x1="4" y1="4" x2="16" y2="16" />
      <line x1="16" y1="4" x2="4" y2="16" />
    </Icon>
  )
}

export function ChevronRightIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M7 4l6 6-6 6" />
    </Icon>
  )
}

export function ArrowLeftIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M15 10H5M9 5l-5 5 5 5" />
    </Icon>
  )
}

export function ThermometerIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M12 13V4a2 2 0 0 0-4 0v9a4 4 0 1 0 4 0Z" />
      <line x1="8" y1="8" x2="10" y2="8" />
      <line x1="8" y1="11" x2="10" y2="11" />
    </Icon>
  )
}

export function DropletIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M10 2.5C10 2.5 4 8 4 12.5a6 6 0 0 0 12 0C16 8 10 2.5 10 2.5Z" />
    </Icon>
  )
}

export function SpeedIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M3 10a7 7 0 0 1 14 0" />
      <path d="M10 10l3-5" />
      <circle cx="10" cy="10" r="1.2" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function DoorIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="4" y="2" width="12" height="17" rx="1" />
      <circle cx="13" cy="10.5" r="0.8" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function AnchorIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="10" cy="5" r="2.5" />
      <line x1="10" y1="7.5" x2="10" y2="17" />
      <path d="M5 10.5Q10 15 15 10.5" />
      <line x1="5" y1="10.5" x2="3" y2="10.5" />
      <line x1="15" y1="10.5" x2="17" y2="10.5" />
    </Icon>
  )
}

export function WarehouseIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M2 10L10 3l8 7" />
      <rect x="4" y="10" width="12" height="8" />
      <rect x="8" y="13" width="4" height="5" />
    </Icon>
  )
}

export function ShieldCheckIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M10 2L4 5v6c0 4 3 6.5 6 7.5 3-1 6-3.5 6-7.5V5L10 2Z" />
      <path d="M7 10l2 2 4-4" />
    </Icon>
  )
}

export function RefrigeratorIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="4" y="2" width="12" height="17" rx="1.5" />
      <line x1="4" y1="8" x2="16" y2="8" />
      <line x1="8" y1="5" x2="8" y2="7" />
      <line x1="8" y1="11" x2="8" y2="14" />
    </Icon>
  )
}

export function ActivityIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <polyline points="2,12 6,8 10,14 14,6 18,10" />
    </Icon>
  )
}

export function SearchIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="9" cy="9" r="5.5" />
      <line x1="13.5" y1="13.5" x2="17" y2="17" />
    </Icon>
  )
}

export function MoonIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M15 10a6 6 0 1 1-8.5-8.5A8 8 0 1 0 15 10Z" />
    </Icon>
  )
}

export function SunIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="10" cy="10" r="3.5" />
      <line x1="10" y1="2" x2="10" y2="4" />
      <line x1="10" y1="16" x2="10" y2="18" />
      <line x1="2" y1="10" x2="4" y2="10" />
      <line x1="16" y1="10" x2="18" y2="10" />
      <line x1="4.5" y1="4.5" x2="6" y2="6" />
      <line x1="14" y1="14" x2="15.5" y2="15.5" />
      <line x1="15.5" y1="4.5" x2="14" y2="6" />
      <line x1="6" y1="14" x2="4.5" y2="15.5" />
    </Icon>
  )
}

export function LeafIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M5 17C5 17 4 10 10 7c5-2.5 8-1 8-1s.5 4-3 7c-2.5 2.2-5 3-10 4Z" />
      <path d="M5 17l4-5" />
    </Icon>
  )
}
