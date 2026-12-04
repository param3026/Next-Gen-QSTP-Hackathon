import { useNavigate } from 'react-router-dom'
import { BrandMark } from '../components/layout/BrandMark'
import { useTrucks } from '../hooks/useTrucks'
import { useIncidents } from '../hooks/useIncidents'
import { useFoodLossAnalytics } from '../api/hooks/useAnalytics'
import { useWebSocket } from '../hooks/useWebSocket'

// Home page — always renders over the logo's dark palette regardless of theme.
// It IS the brand: dark hex face background, neon mint accents.

const NEON = '#2FE4CA'
const FACE = '#0D1A20'
const FACE_MID = '#0F2228'
const BORDER = '#1D3B45'
const TEXT = '#CCF0F3'
const MUTED = '#7BBEC9'

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
      padding: '16px 24px',
      border: `1px solid ${BORDER}`,
      borderRadius: 8,
      background: FACE_MID,
      minWidth: 130,
    }}>
      <span style={{
        fontFamily: 'var(--font-display)',
        fontSize: 28,
        fontWeight: 700,
        lineHeight: 1,
        color: NEON,
      }}>
        {value}
      </span>
      <span style={{
        fontFamily: 'var(--font-sans)',
        fontSize: 11,
        color: MUTED,
        textAlign: 'center',
        lineHeight: 1.4,
      }}>
        {label}
      </span>
    </div>
  )
}

function PipelineStep({ step, label }: { step: string; label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
      <div style={{
        width: 36, height: 36,
        borderRadius: '50%',
        border: `1.5px solid ${BORDER}`,
        background: FACE_MID,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-mono)',
        fontSize: 11,
        fontWeight: 600,
        color: NEON,
      }}>
        {step}
      </div>
      <span style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: MUTED, textAlign: 'center', maxWidth: 72 }}>
        {label}
      </span>
    </div>
  )
}

export function Home() {
  const navigate = useNavigate()
  const { data: trucks = [] } = useTrucks()
  const { data: incidents = [] } = useIncidents()
  const { data: foodLoss } = useFoodLossAnalytics()
  const { connected } = useWebSocket()

  const atRisk   = trucks.filter(t => t.riskLevel === 'HIGH' || t.riskLevel === 'CRITICAL').length
  const openInc  = incidents.filter(i => i.status === 'OPEN').length
  const saved    = foodLoss ? Math.round(foodLoss.savedKg) : 2400
  const prevented = foodLoss ? Math.round(foodLoss.estimatedFinancialLossPrevented / 1000) : 97

  return (
    <div style={{
      width: '100%',
      minHeight: '100%',
      background: FACE,
      color: TEXT,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '48px 24px',
      position: 'relative',
      overflow: 'hidden',
    }}>

      {/* Subtle radial glow behind the logo */}
      <div style={{
        position: 'absolute',
        top: '20%',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 480,
        height: 480,
        borderRadius: '50%',
        background: `radial-gradient(circle, rgba(47,228,202,0.07) 0%, transparent 70%)`,
        pointerEvents: 'none',
      }} />

      {/* Connection status — top right */}
      <div style={{
        position: 'absolute',
        top: 20,
        right: 24,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <span style={{
          display: 'inline-block',
          width: 7, height: 7, borderRadius: '50%',
          background: connected ? NEON : MUTED,
          animation: connected ? 'live-pulse 2s ease-in-out infinite' : 'none',
        }} />
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: '0.08em',
          color: connected ? NEON : MUTED,
        }}>
          {connected ? 'BACKEND LIVE' : 'BACKEND OFFLINE'}
        </span>
      </div>

      {/* Logo */}
      <div style={{ marginBottom: 24, position: 'relative', zIndex: 1 }}>
        <BrandMark size={72} />
      </div>

      {/* Product name */}
      <div style={{ textAlign: 'center', marginBottom: 12, position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginBottom: 6 }}>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 48,
            fontWeight: 800,
            letterSpacing: '0.06em',
            color: TEXT,
            margin: 0,
            lineHeight: 1,
          }}>
            HISN
          </h1>
          <span style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 42,
            fontWeight: 300,
            color: NEON,
            lineHeight: 1,
            opacity: 0.9,
          }}>
            حصن
          </span>
        </div>
        <p style={{
          fontFamily: 'var(--font-display)',
          fontSize: 13,
          fontWeight: 500,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: MUTED,
          margin: 0,
        }}>
          Gulf Food Resilience Platform
        </p>
      </div>

      {/* Headline */}
      <div style={{ maxWidth: 560, textAlign: 'center', marginBottom: 40, position: 'relative', zIndex: 1 }}>
        <p style={{
          fontFamily: 'var(--font-sans)',
          fontSize: 17,
          fontWeight: 400,
          lineHeight: 1.65,
          color: TEXT,
          opacity: 0.85,
          margin: 0,
        }}>
          Qatar imports <strong style={{ color: NEON, fontWeight: 700 }}>80%</strong> of its food.
          HISN monitors every cold-chain link in real time — measuring how much safe life a failure
          has cost, then choosing the response that saves the most food.
        </p>
      </div>

      {/* Live stats */}
      <div style={{
        display: 'flex',
        gap: 10,
        flexWrap: 'wrap',
        justifyContent: 'center',
        marginBottom: 40,
        position: 'relative',
        zIndex: 1,
      }}>
        <Stat value={trucks.length || 7}        label="vehicles monitored" />
        <Stat value={atRisk || 0}               label="at risk now" />
        <Stat value={openInc || 0}              label="open incidents" />
        <Stat value={`${saved.toLocaleString()} kg`} label="food saved" />
        <Stat value={`QAR ${prevented}k`}       label="loss prevented" />
      </div>

      {/* CTA */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 56, position: 'relative', zIndex: 1 }}>
        <button
          onClick={() => navigate('/ops')}
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: '0.05em',
            padding: '14px 32px',
            borderRadius: 8,
            border: 'none',
            background: NEON,
            color: FACE,
            cursor: 'pointer',
            transition: 'opacity 0.15s, transform 0.15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.88'; (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; (e.currentTarget as HTMLButtonElement).style.transform = 'none' }}
        >
          Enter Command Center →
        </button>
        <button
          onClick={() => window.open('http://localhost:5174', '_blank')}
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 13,
            fontWeight: 500,
            padding: '13px 24px',
            borderRadius: 8,
            border: `1px solid ${BORDER}`,
            background: 'transparent',
            color: MUTED,
            cursor: 'pointer',
            transition: 'border-color 0.15s, color 0.15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = NEON; (e.currentTarget as HTMLButtonElement).style.color = TEXT }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = BORDER; (e.currentTarget as HTMLButtonElement).style.color = MUTED }}
        >
          Full presentation →
        </button>
      </div>

      {/* Pipeline strip */}
      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: 10, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: MUTED, marginBottom: 16 }}>
          How it works
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, flexWrap: 'wrap', justifyContent: 'center' }}>
          {[
            ['S', 'Sensors'],
            ['M', 'Math'],
            ['P', 'Predict'],
            ['O', 'Optimize'],
            ['D', 'Decide'],
            ['F', 'Food\nLoss'],
          ].map(([step, label], i, arr) => (
            <div key={step} style={{ display: 'flex', alignItems: 'center' }}>
              <PipelineStep step={step} label={label} />
              {i < arr.length - 1 && (
                <div style={{ width: 24, height: 1, background: BORDER, margin: '0 2px', marginBottom: 20 }} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div style={{ position: 'absolute', bottom: 16, fontFamily: 'var(--font-mono)', fontSize: 9, color: MUTED, opacity: 0.5, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
        QSTP Hackathon · Next-Gen Edition · 2024 · Example figures are illustrative
      </div>
    </div>
  )
}
