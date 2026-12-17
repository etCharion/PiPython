import { useRef } from 'react'

const minimum = 84

export function TerminalDivider({height, resize}: {height?: number; resize: (height: number) => void}) {
  const drag = useRef<{ id: number; y: number; height: number } | null>(null)
  const maximum = () => Math.max(minimum, Math.floor(window.innerHeight * 0.6))
  const setHeight = (value: number) => resize(Math.min(maximum(), Math.max(minimum, Math.round(value))))

  return <div
    className="terminalDivider"
    role="separator"
    tabIndex={0}
    aria-label="Výška terminálu"
    aria-orientation="horizontal"
    aria-controls="terminal-pane"
    aria-valuemin={minimum}
    aria-valuemax={maximum()}
    aria-valuenow={height === undefined ? undefined : Math.min(height, maximum())}
    aria-valuetext={height === undefined ? 'Výchozí výška' : undefined}
    title="Tažením změň výšku terminálu"
    onPointerDown={e => {
      if (e.button !== 0 || !e.isPrimary) return
      const handle = e.currentTarget
      handle.setPointerCapture(e.pointerId)
      drag.current = {id:e.pointerId, y:e.clientY, height:handle.parentElement!.getBoundingClientRect().height}
    }}
    onPointerMove={e => {
      const start = drag.current
      if (start?.id === e.pointerId) setHeight(start.height + start.y - e.clientY)
    }}
    onLostPointerCapture={() => { drag.current = null }}
    onKeyDown={e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
      e.preventDefault()
      const current = e.currentTarget.parentElement!.getBoundingClientRect().height
      setHeight(current + (e.key === 'ArrowUp' ? 16 : -16))
    }}
  />
}
