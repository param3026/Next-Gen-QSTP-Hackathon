import { createContext, useContext, type ReactNode } from 'react'
import { useWebSocket } from './useWebSocket'

interface WsStatus { connected: boolean; lastEventTime: string | null }
const Ctx = createContext<WsStatus>({ connected: false, lastEventTime: null })

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const ws = useWebSocket()
  return <Ctx.Provider value={ws}>{children}</Ctx.Provider>
}

export const useWsStatus = () => useContext(Ctx)
