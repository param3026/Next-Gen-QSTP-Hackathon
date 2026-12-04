export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/hisn-logo.jpg"
      alt="HISN | حصن — Gulf Food Resilience Platform"
      height={size}
      className={className}
      style={{ display: 'block', height: size, width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
    />
  )
}
