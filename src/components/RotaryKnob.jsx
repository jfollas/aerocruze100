import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createRotary, HOLD_MS, PUSH_MS } from '../input/rotary.js'
import '../styles/rotary.css'

const IDLE = { active: false, pushed: false, turning: false }

// A push-and-turn knob (gestures: see input/rotary.js). While grabbed, a ring
// appears around it showing the turn, whether it's pushed in, and — if a long
// press does something — how close that is.
//   onTurn(dir, { fine, fast }) · onPress() · onHold()
// `children` may be a function of ({ angle, pushed }).
export default function RotaryKnob({ onTurn, onPress, onHold, holdLabel, className = '', children, ...rest }) {
  const ref = useRef(null)
  const [ui, setUi] = useState(IDLE)
  const [angle, setAngle] = useState(0)
  const [ring, setRing] = useState(null) // { x, y, r } of the grabbed knob
  const [shift, setShift] = useState(false)

  const cb = useRef({})
  cb.current = { onTurn, onPress, onHold }
  const rotary = useRef(null)
  if (!rotary.current) {
    rotary.current = createRotary({
      onTurn: (dir, how) => cb.current.onTurn?.(dir, how),
      onPress: () => cb.current.onPress?.(),
      onHold: onHold && (() => cb.current.onHold?.()),
      onChange: setUi,
    })
  }

  useEffect(() => {
    const el = ref.current
    const r = rotary.current
    // Attached directly because React's wheel listeners can't preventDefault.
    const wheel = (e) => {
      e.preventDefault()
      const unit = e.deltaMode === 1 ? 36 : 1 // lines (Firefox) -> px
      // up / right turns clockwise; Shift+scroll arrives as horizontal on macOS
      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      const turned = r.wheel(-raw * unit, e.timeStamp, e.shiftKey)
      if (turned) setAngle((a) => a + turned)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', wheel)
      r.cancel()
    }
  }, [])

  const centre = useRef({ x: 0, y: 0 })
  const down = (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    e.preventDefault()
    ref.current.setPointerCapture(e.pointerId)
    const b = ref.current.getBoundingClientRect()
    centre.current = { x: b.left + b.width / 2, y: b.top + b.height / 2 }
    setRing({ ...centre.current, r: Math.max(b.width / 2, 20) })
    setShift(e.shiftKey)
    rotary.current.down(e.clientX - centre.current.x, e.clientY - centre.current.y)
  }
  const move = (e) => {
    if (!e.isPrimary) return
    const { x, y } = centre.current
    const turned = rotary.current.move(e.clientX - x, e.clientY - y, e.timeStamp, e.shiftKey)
    if (turned) setAngle((a) => a + turned)
    if (ui.active) setShift(e.shiftKey)
  }

  const pushed = ui.active && (ui.pushed || shift)
  return (
    <>
      <div
        ref={ref}
        className={'rotary' + (pushed ? ' pushed' : '') + (className ? ' ' + className : '')}
        role="button"
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => e.isPrimary && rotary.current.up()}
        onPointerCancel={() => rotary.current.cancel()}
        onContextMenu={(e) => e.preventDefault()}
        {...rest}
      >
        {typeof children === 'function' ? children({ angle, pushed }) : children}
      </div>
      {ui.active && ring && createPortal(
        <Ring {...ring} angle={angle} pushed={pushed} holding={!!onHold && !ui.turning} holdLabel={holdLabel} />,
        document.body
      )}
    </>
  )
}

function Ring({ x, y, r, angle, pushed, holding, holdLabel }) {
  const mid = r + 13
  const size = 2 * (mid + 9)
  const round = 2 * Math.PI * mid
  return (
    <div className={'rotary-ring' + (pushed ? ' pushed' : '')} style={{ left: x, top: y, width: size, height: size }} aria-hidden="true">
      <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}>
        <circle className="rotary-track" r={mid} />
        <g transform={`rotate(${angle})`}>
          {Array.from({ length: 24 }, (_, i) => (
            <line key={i} className={i ? undefined : 'mark'} y1={-mid - 5} y2={-mid + 5} transform={`rotate(${i * 15})`} />
          ))}
        </g>
        {holding && (
          <circle
            className="rotary-hold"
            r={mid}
            transform="rotate(-90)"
            style={{ '--round': round, animationDelay: `${PUSH_MS}ms`, animationDuration: `${HOLD_MS - PUSH_MS}ms` }}
          />
        )}
      </svg>
      <span className="rotary-tag">{pushed ? (holding && holdLabel ? `PUSHED · turn, or ${holdLabel}` : 'PUSHED · fine') : 'TURN'}</span>
    </div>
  )
}
