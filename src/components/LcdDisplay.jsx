import { useEffect, useMemo, useRef, useState } from 'react'
import { deriveDisplay } from '../sim/screens.js'
import { COLS, ROWS, describe, render } from '../lcd/render.js'
import '../styles/lcd.css'

// Colours sampled from photos of the lit unit.
const LIT = '#82f4ff'
const UNLIT = 'rgba(70, 140, 255, 0.13)' // the faint mesh of the unlit dots
const GLOW = 'rgba(70, 200, 255, 0.75)'

const BLINK_MS = 500 // 0.5 s on, 0.5 s off

// Flashing elements share one phase, as they would from one firmware timer.
function useBlink() {
  const [on, setOn] = useState(true)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const id = setInterval(() => setOn((v) => !v), BLINK_MS)
    return () => clearInterval(id)
  }, [])
  return on
}

function paint(canvas, dots) {
  const ctx = canvas.getContext('2d')
  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)

  // Whole device pixels per dot keep the mesh even; when that would shrink the
  // picture noticeably (small screens) use the exact fraction instead.
  const exact = Math.min(width / COLS, height / ROWS)
  const whole = Math.floor(exact)
  const pitch = whole / exact > 0.92 ? whole : exact
  const gap = pitch < 2.5 ? 0 : Math.max(pitch * 0.12, pitch === whole ? 1 : 0)
  const x0 = Math.round((width - pitch * COLS) / 2)
  const y0 = Math.round((height - pitch * ROWS) / 2)

  const lit = new Path2D()
  const unlit = new Path2D()
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const p = dots[y * COLS + x] ? lit : unlit
      p.rect(x0 + x * pitch, y0 + y * pitch, pitch - gap, pitch - gap)
    }
  }
  ctx.fillStyle = UNLIT
  ctx.fill(unlit)
  ctx.save()
  ctx.shadowColor = GLOW
  ctx.shadowBlur = pitch * 1.2
  ctx.fillStyle = LIT
  ctx.fill(lit)
  ctx.restore()
}

export default function LcdDisplay({ state }) {
  const blinkOn = useBlink()
  const model = deriveDisplay(state)
  // The flight model ticks many times a second; repaint only when a dot changes.
  const key = render(model, blinkOn).join('')
  const dots = useMemo(() => Uint8Array.from(key, Number), [key])

  const ref = useRef(null)
  const latest = useRef(dots)

  useEffect(() => {
    latest.current = dots
    if (ref.current?.width) paint(ref.current, dots)
  }, [dots])

  useEffect(() => {
    const canvas = ref.current
    const fit = () => {
      const { width, height } = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      paint(canvas, latest.current)
    }
    const ro = new ResizeObserver(fit)
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [])

  return (
    <div className={'lcd' + (model.off ? ' lcd-off' : '')}>
      <canvas ref={ref} className="lcd-dots" role="img" aria-label={describe(model)} />
    </div>
  )
}
