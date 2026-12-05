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
        flexShrink: 0,
      }} />
      <span style={{
        fontFamily: 'var(--font-display)',
        fontSize: 11,
        fontWeight: 600,
        color: connected ? 'var(--color-risk-low)' : 'var(--color-text-secondary)',
      }}>
        {connected ? 'Live' : 'Offline'}
      </span>
      {lastEventTime && connected && (
        <span style={{
          fontFamily: 'var(--font-sans)',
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
