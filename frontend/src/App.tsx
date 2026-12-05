import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null }
  static getDerivedStateFromError(e: Error) { return { error: e } }
  componentDidCatch(error: Error) {
    if (error.message?.includes('Failed to fetch dynamically imported module') ||
        error.message?.includes('Loading chunk') ||
        error.message?.includes('Loading CSS chunk')) {
      window.location.reload()
    }
  }
  render() {
    if (this.state.error) {
      const e = this.state.error as Error
      return (
        <div style={{ padding: 32, fontFamily: 'var(--font-sans)', background: '#0D1A20', color: '#CCF0F3', minHeight: '100vh' }}>
          <h2 style={{ color: '#FB7185', marginBottom: 8 }}>Something went wrong</h2>
          <pre style={{ color: '#CCF0F3', fontFamily: 'var(--font-sans)', whiteSpace: 'pre-wrap', fontSize: 13 }}>{e.message}\n\n{e.stack}</pre>
        </div>
      )
    }
    return this.props.children
  }
}

import PageGrid from './components/layout/PageGrid'
import { PageHeader } from './components/layout/PageHeader'
import { Sidebar } from './components/layout/Sidebar'
import { WebSocketProvider } from './hooks/WebSocketProvider'
import './hooks/useTheme'

function lazyRetry<T extends Record<string, unknown>>(load: () => Promise<T>): Promise<T> {
  return load().catch(() => {
    window.location.reload()
    return new Promise(() => {})
  })
}

const CommandCenter = lazy(() => lazyRetry(() => import('./pages/CommandCenter')).then(m => ({ default: m.CommandCenter })))
const Disruptions = lazy(() => lazyRetry(() => import('./pages/Disruptions')).then(m => ({ default: m.Disruptions })))
const Fleet = lazy(() => lazyRetry(() => import('./pages/Fleet')).then(m => ({ default: m.Fleet })))
const Impact = lazy(() => lazyRetry(() => import('./pages/Impact')).then(m => ({ default: m.Impact })))
const TruckDetail = lazy(() => lazyRetry(() => import('./pages/TruckDetail')).then(m => ({ default: m.TruckDetail })))

const LandingPage = lazy(() => lazyRetry(() => import('./landing/LandingPage')))
const StyleGuideScreen = lazy(() => lazyRetry(() => import('./screens/styleguide/StyleGuideScreen')))
const isDev = import.meta.env.DEV

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 20_000, gcTime: 300_000, refetchOnWindowFocus: false } },
})

function IntelligencePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <PageHeader title={title} />
      <div className="flex-1 overflow-y-auto bg-base px-4 py-2">
        <PageGrid>
          <Suspense fallback={<div className="col-span-4 py-16 text-center text-sm text-muted">Loading…</div>}>
            {children}
          </Suspense>
        </PageGrid>
      </div>
    </div>
  )
}

// The shell shows the sidebar on all routes EXCEPT the home page.
// When at '/', we toggle html[data-page] so the landing page gets natural
// browser scroll (needed for Journey's window.scroll events and sticky pos).
function AppShell() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  useEffect(() => {
    document.documentElement.dataset.page = isHome ? 'landing' : 'app'
    return () => { document.documentElement.dataset.page = 'app' }
  }, [isHome])

  if (isHome) {
    return (
      <Suspense fallback={
        <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', background: '#0D1A20' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <svg viewBox="0 0 64 64" width={56} height={56} fill="none">
              <polygon points="32,4 54,16 54,48 32,60 10,48 10,16" stroke="#2FE4CA" strokeWidth="1" opacity="0.18" />
              <circle cx="32" cy="32" r="27" stroke="#2FE4CA" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="38 132" style={{ animation: 'hisn-spin 1.1s cubic-bezier(0.4,0,0.2,1) infinite' }} />
            </svg>
            <span style={{ fontFamily: 'Rubik, sans-serif', fontSize: 10, fontWeight: 600, letterSpacing: '0.14em', color: '#5CAAB5' }}>HISN</span>
          </div>
        </div>
      }>
        <LandingPage />
      </Suspense>
    )
  }

  return (
<<<<<<< Updated upstream
    <WebSocketProvider>
    <div style={{ display: 'flex', width: '100%', height: '100%', overflow: 'hidden', background: 'var(--color-base)', color: 'var(--color-text-primary)' }}>
      <Sidebar />
      <main style={{ flex: 1, minWidth: 0, height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <Suspense fallback={<p role="status">Loading dashboard…</p>}>
=======
    <div className="app-shell">
      <Sidebar />
      <main className="app-main">
>>>>>>> Stashed changes
        <Routes>
          <Route path="/ops"          element={<CommandCenter />} />
          <Route path="/disruptions"  element={<Disruptions />} />
          <Route path="/fleet"        element={<Fleet />} />
          <Route path="/trucks/:id"   element={<TruckDetail />} />
          <Route path="/impact"       element={<Impact />} />
          {isDev && <Route path="/styleguide" element={<IntelligencePage title="Style Guide"><StyleGuideScreen /></IntelligencePage>} />}
        </Routes>
        </Suspense>
      </main>
    </div>
    </WebSocketProvider>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/*" element={<AppShell />} />
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
