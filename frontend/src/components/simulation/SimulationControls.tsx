import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { startSimulation, stopSimulation, triggerScenario } from '../../api/simulation'
import type { SimulationScenario, TruckSummary } from '../../types'

const SCENARIOS: { value: SimulationScenario; label: string }[] = [
  { value: 'NORMAL', label: 'Normal operation' },
  { value: 'TEMPERATURE_EXCURSION', label: 'Temperature excursion' },
  { value: 'DOOR_LEFT_OPEN', label: 'Door left open' },
  { value: 'REFRIGERATION_FAILURE', label: 'Refrigeration failure' },
  { value: 'TRAFFIC_DELAY', label: 'Traffic delay' },
  { value: 'COMBINED_FAILURE', label: 'Combined failure' },
]

interface Props {
  trucks: TruckSummary[]
}

type SimulationStatus = { kind: 'success' | 'error'; message: string }

function errorMessage(error: unknown, action: string) {
  const reason = error instanceof Error ? error.message : 'An unexpected error occurred.'
  return `Could not ${action}: ${reason}`
}

export function SimulationControls({ trucks }: Props) {
  const queryClient = useQueryClient()
  const [pickedTruck, setSelectedTruck] = useState('')
  // Trucks arrive after the first render, so fall back to the first one.
  const selectedTruck = pickedTruck || trucks[0]?.id || ''
  const [selectedScenario, setSelectedScenario] = useState<SimulationScenario>('TEMPERATURE_EXCURSION')
  const [status, setStatus] = useState<SimulationStatus | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleTrigger() {
    if (!selectedTruck) {
      setStatus({ kind: 'error', message: 'No vehicles are available to run a scenario.' })
      return
    }
    setLoading(true)
    setStatus(null)
    try {
      await triggerScenario(selectedTruck, selectedScenario)
      setStatus({ kind: 'success', message: `Scenario triggered on ${selectedTruck}.` })
    } catch (error) {
      setStatus({ kind: 'error', message: errorMessage(error, 'trigger the scenario') })
    } finally {
      setLoading(false)
    }
  }

  async function handleStart() {
    if (!selectedTruck) {
      setStatus({ kind: 'error', message: 'Select a vehicle before starting the simulation.' })
      return
    }
    setLoading(true)
    setStatus(null)
    try {
      await startSimulation(selectedTruck)
      setStatus({ kind: 'success', message: `Simulation started on ${selectedTruck}.` })
    } catch (error) {
      setStatus({ kind: 'error', message: errorMessage(error, 'start the simulation') })
    } finally {
      setLoading(false)
    }
  }

  async function handleStop() {
    if (!selectedTruck) {
      setStatus({ kind: 'error', message: 'Select a vehicle before stopping the simulation.' })
      return
    }
    setLoading(true)
    setStatus(null)
    try {
      await stopSimulation(selectedTruck)
      setStatus({ kind: 'success', message: `Simulation stopped on ${selectedTruck}.` })
    } catch (error) {
      setStatus({ kind: 'error', message: errorMessage(error, 'stop the simulation') })
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="simulation-panel" aria-labelledby="simulation-title">
      <header className="panel-heading">
        <div>
          <h2 id="simulation-title">Scenario testing</h2>
          <p>Test how the cold chain responds to an event.</p>
        </div>
      </header>

      <div className="simulation-panel-body">
        <div className="simulation-form-row">
          <label className="simulation-field">
            <span>Vehicle</span>
            <select
              value={selectedTruck}
              onChange={(e) => setSelectedTruck(e.target.value)}
              className="form-select"
              disabled={loading || trucks.length === 0}
            >
              {trucks.length === 0
                ? <option value="">No vehicles available</option>
                : trucks.map((truck) => <option key={truck.id} value={truck.id}>{truck.id}</option>)}
            </select>
          </label>

          <label className="simulation-field">
            <span>Scenario</span>
            <select
              value={selectedScenario}
              onChange={(e) => setSelectedScenario(e.target.value as SimulationScenario)}
              className="form-select"
              disabled={loading}
            >
              {SCENARIOS.map((scenario) => (
                <option key={scenario.value} value={scenario.value}>{scenario.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="button-row">
          <button
            type="button"
            onClick={handleTrigger}
            disabled={loading || !selectedTruck}
            className="app-button app-button-danger"
          >
            Trigger scenario
          </button>
          <button
            type="button"
            onClick={handleStart}
            disabled={loading || !selectedTruck}
            className="app-button app-button-primary"
          >
            Start simulation
          </button>
          <button
            type="button"
            onClick={handleStop}
            disabled={loading || !selectedTruck}
            className="app-button"
          >
            Stop simulation
          </button>
        </div>

        {status && (
          <p className="simulation-status" data-error={status.kind === 'error'} role="status" aria-live="polite">
            {status.message}
          </p>
        )}
      </div>
    </section>
  )
}
