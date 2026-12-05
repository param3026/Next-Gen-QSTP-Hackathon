<<<<<<< Updated upstream
import { BrandMark } from '../../components/layout/BrandMark'

export default function Logo({ size = 28 }: { size?: number }) {
  return <BrandMark size={size} />
=======
import { brand } from '../content/copy'
import logoImage from '../../assets/hisn-logo.png'

export default function Logo({
  size = 28,
  wordmark = true,
  wordmarkSize = '1em',
}: {
  size?: number
  wordmark?: boolean
  wordmarkSize?: string
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src={logoImage} width={size} height={size} alt="" className="shrink-0 object-contain" />
      {wordmark && (
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: wordmarkSize, letterSpacing: '0.04em', color: 'var(--color-text-primary)' }}>
          {brand.name}
          <span style={{ marginLeft: '0.35em', fontWeight: 400, opacity: 0.7, fontSize: '0.9em' }}>{brand.nameAr}</span>
        </span>
      )}
    </span>
  )
>>>>>>> Stashed changes
}
