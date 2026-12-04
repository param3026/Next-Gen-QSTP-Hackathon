interface Props {
  connected: boolean
  lastEventTime: string | null
}

export function ConnectionStatus({ connected, lastEventTime }: Props) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{
        display: 'inline-block',
        width: 7, height: 7, borderRadius: '50%',
        background: connected ? 'var(--color-risk-low)' : 'var(--color-text-secondary)',
        animation: connected ? 'live-pulse 2s ease-in-out infinite' : 'none',
        flexShrink: 0,
      }} />
      <span style={{
        fontFamily: 'var(--font-display)',
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: '0.07em',
        textTransform: 'uppercase',
        color: connected ? 'var(--color-risk-low)' : 'var(--color-text-secondary)',
      }}>
        {connected ? 'LIVE' : 'OFFLINE'}
      </span>
      {lastEventTime && connected && (
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          color: 'var(--color-text-secondary)',
          opacity: 0.6,
        }}>
          {new Date(lastEventTime).toLocaleTimeString()}
        </span>
      )}
    </div>
  )
}
