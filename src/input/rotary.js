// Gesture logic for a push-and-turn rotary encoder. No DOM: callers feed it
// pointer positions / wheel deltas and it reports detents, presses and holds.
//
//   turn          move around the knob's centre, or scroll over it
//   push and turn hold still until it clicks in, then turn; or scroll with the
//                 button held; or hold Shift with either
//   press         release without having turned
//   long press    keep it held in without turning

export const DETENT_DEG = 15 // 24 clicks per turn, like the real encoder
export const PUSH_MS = 300 // held still this long => clicked in
export const HOLD_MS = 1500 // held in this long without turning => long press
const START_DEG = 6 // rotation before a turn begins (ignores jitter)
const STRAY_PX = 12 // moving this far means "not a press", even if not turning yet
const HUB_PX = 8 // too close to the centre for angles to mean anything
const FAST_MS = 70 // detents closer together than this are a fast spin
const WHEEL_PX = 36 // scroll distance per detent
const WHEEL_GAP_MS = 150 // a pause this long starts a new scroll
const COAST_EVENTS = 6 // this many shrinking deltas in a row => trackpad momentum

const angleOf = (dx, dy) => (Math.atan2(dy, dx) * 180) / Math.PI
const wrap = (d) => ((d + 540) % 360) - 180

export function createRotary({ onTurn, onPress, onHold, onChange }) {
  let g = null // the pointer gesture in progress
  let lastDetent = -Infinity
  let w = { at: -Infinity, acc: 0, prev: 0, shrinking: 0 }

  const emit = (dir, fine, t) => {
    const fast = !fine && t - lastDetent < FAST_MS
    lastDetent = t
    onTurn?.(dir, { fine, fast })
  }
  const stopTimers = () => {
    clearTimeout(g?.pushTimer)
    clearTimeout(g?.holdTimer)
  }
  const report = () => onChange?.({ active: !!g, pushed: !!g?.pushed, turning: !!g?.turning })
  const startTurning = () => {
    g.turning = true
    stopTimers()
    report()
  }

  return {
    down(dx, dy) {
      stopTimers()
      g = { x0: dx, y0: dy, angle: angleOf(dx, dy), acc: 0, pushed: false, turning: false, strayed: false, held: false }
      g.pushTimer = setTimeout(() => {
        g.pushed = true
        report()
      }, PUSH_MS)
      if (onHold) {
        g.holdTimer = setTimeout(() => {
          g.held = true
          onHold()
        }, HOLD_MS)
      }
      report()
    },

    // dx, dy: pointer position relative to the knob's centre.
    // Returns the degrees turned, for the knob's own rotation.
    move(dx, dy, t, shift = false) {
      if (!g || g.held) return 0
      const angle = angleOf(dx, dy)
      const d = wrap(angle - g.angle)
      g.angle = angle
      if (!g.strayed && Math.hypot(dx - g.x0, dy - g.y0) > STRAY_PX) {
        g.strayed = true
        stopTimers()
      }
      // over the hub (or jumping across it) the angle is meaningless
      if (Math.hypot(dx, dy) < HUB_PX || Math.abs(d) > 90) return 0
      g.acc += d
      if (!g.turning) {
        if (Math.abs(g.acc) < START_DEG) return 0
        startTurning()
      }
      while (Math.abs(g.acc) >= DETENT_DEG) {
        const dir = Math.sign(g.acc)
        g.acc -= dir * DETENT_DEG
        emit(dir, g.pushed || shift, t)
      }
      return d
    },

    up() {
      if (!g) return
      const press = !g.turning && !g.strayed && !g.held
      stopTimers()
      g = null
      report()
      if (press) onPress?.()
    },

    cancel() {
      if (!g) return
      stopTimers()
      g = null
      report()
    },

    // delta: scroll distance in px, positive = clockwise. Returns degrees turned.
    wheel(delta, t, shift = false) {
      if (!delta || g?.held) return 0
      const size = Math.abs(delta)
      const fresh = t - w.at > WHEEL_GAP_MS || Math.sign(delta) !== Math.sign(w.prev)
      if (fresh) w = { acc: 0, shrinking: 0 }
      else if (size > Math.abs(w.prev)) w.shrinking = 0
      else if (size < Math.abs(w.prev)) w.shrinking++
      w.at = t
      w.prev = delta
      if (w.shrinking >= COAST_EVENTS) return 0 // fingers are off: don't overshoot

      if (g) {
        g.pushed = true // scrolling with the button held in
        startTurning()
      }
      // the first movement always clicks, so one wheel notch is one detent
      let dir = 0
      if (fresh) dir = Math.sign(delta)
      else {
        w.acc += Math.sign(delta) * Math.min(size, WHEEL_PX)
        if (Math.abs(w.acc) >= WHEEL_PX) {
          dir = Math.sign(w.acc)
          w.acc -= dir * WHEEL_PX
        }
      }
      if (dir) emit(dir, shift || !!g, t)
      return dir * DETENT_DEG
    },
  }
}

// Step a value to the next multiple of `step` in the turn's direction.
export function stepTo(value, dir, step) {
  return dir > 0 ? (Math.floor(value / step) + 1) * step : (Math.ceil(value / step) - 1) * step
}
