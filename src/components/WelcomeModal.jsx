import { useState, useEffect } from 'react'
import RotaryKnob from './RotaryKnob.jsx'
import '../styles/welcome.css'

// Bump this when the modal's content changes — a user who chose "don't show
// again" at an older version will see it once more after an update.
export const WELCOME_VERSION = 2
const STORE_KEY = 'aerocruze.welcomeVersion'

// Show the modal unless the user has dismissed a version >= the current one.
export function shouldShowWelcome() {
  try {
    const seen = parseInt(localStorage.getItem(STORE_KEY), 10)
    return !(seen >= WELCOME_VERSION)
  } catch {
    return true
  }
}

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const MIN = -500
const MAX = 500

// A practice knob with the same gestures as the real ones: turn (±10), push and
// turn (±1), press to reset; arrow keys / Shift / Enter too. The cyan pointer
// maps the −500…500 value to ±150°.
function DemoKnob() {
  const [value, setValue] = useState(0)
  const [fine, setFine] = useState(false)
  const bump = (fn) => setValue((v) => clamp(fn(v), MIN, MAX))

  // Keyboard equivalents, focus-free, but yield to focused buttons/inputs.
  useEffect(() => {
    const onKey = (e) => {
      if (/^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
      const s = e.shiftKey ? 1 : 10
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        bump((v) => v + s)
        setFine(e.shiftKey)
        e.preventDefault()
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        bump((v) => v - s)
        setFine(e.shiftKey)
        e.preventDefault()
      } else if (e.key === 'Enter' || e.key === ' ') {
        bump(() => 0)
        e.preventDefault()
      }
    }
    const onKeyUp = (e) => {
      if (!e.shiftKey) setFine(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  const deg = (value / MAX) * 150
  return (
    <div className="welc-demo">
      <RotaryKnob
        className="welc-knob"
        role="slider"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={value}
        aria-label="Practice knob"
        onTurn={(dir, how) => {
          setFine(how.fine)
          bump((v) => v + dir * (how.fine ? 1 : 10))
        }}
        onPress={() => bump(() => 0)}
      >
        <div className="welc-pointer" style={{ transform: `translateX(-50%) rotate(${deg}deg)` }} />
        <div className="welc-hub" />
      </RotaryKnob>
      <div className="welc-readout">
        <div className="welc-val">{value}</div>
        <div className="welc-metaline">
          <span className={fine ? 'welc-live' : undefined}>{fine ? 'fine' : 'normal'}</span> ·{' '}
          {fine ? '±1' : '±10'} · range −500…500
        </div>
        <div className="welc-tap">press the knob to reset to 0</div>
      </div>
    </div>
  )
}

export default function WelcomeModal({ onClose }) {
  const [dontShow, setDontShow] = useState(false)
  const close = () => {
    if (dontShow) {
      try {
        localStorage.setItem(STORE_KEY, String(WELCOME_VERSION))
      } catch {
        /* ignore storage failures */
      }
    }
    onClose()
  }

  return (
    <div className="welc-overlay">
      <div className="welc-modal" role="dialog" aria-modal="true" aria-labelledby="welc-ttl">
        <div className="welc-head">
          <span className="welc-mark">AC100</span>
          <div className="welc-ttl">
            <b id="welc-ttl">AeroCruze 100 Autopilot Simulator</b>
            <span>Familiarization &amp; buttonology trainer</span>
          </div>
          <button className="welc-close" aria-label="Close" onClick={close}>
            ✕
          </button>
        </div>

        <div className="welc-body">
          <p className="welc-lede">
            This is an <b>interpretation</b> of how the AeroCruze 100 / TruTrak Vizion autopilot
            should function, based on the published manuals. It is a familiarization and buttonology
            trainer — <span className="welc-danger">not for flight use</span>. The display is
            reconstructed from photos and the handbook, and may differ from your unit in detail.
          </p>

          <p className="welc-legal">
            Looking For Traffic is <b>not affiliated with, endorsed by, or sponsored by</b> BendixKing
            or Honeywell. All product names, trademarks, and registered trademarks are the property of
            their respective owners.
          </p>

          <div className="welc-seclabel">Turning the knobs</div>
          <ul className="welc-steps">
            <li>
              <b>Turn:</b> <b>scroll</b> over a knob, or grab it and <b>spin around it</b> like a real
              dial. Clockwise increases.
            </li>
            <li>
              <b>Press:</b> click or tap it.
            </li>
            <li>
              <b>Push and turn</b> for <b>fine</b> steps: hold the knob until the ring turns{' '}
              <b>amber</b>, then spin. With a mouse, scroll while holding the button; or just add{' '}
              <kbd>⇧ Shift</kbd>.
            </li>
            <li>
              <b>Long press:</b> keep holding without turning to disengage. The ring fills red as a
              warning.
            </li>
          </ul>

          <p className="welc-keyline">
            Keyboard equivalents: <kbd>←</kbd> / <kbd>→</kbd> twist · <kbd>⇧ Shift</kbd> for fine ·{' '}
            <kbd>Enter</kbd> press
          </p>

          <div className="welc-tryit">
            <div className="welc-seclabel">Try it</div>
            <p className="welc-hint">Scroll over it or spin it, then try it pushed in.</p>
            <DemoKnob />
          </div>
        </div>

        <div className="welc-foot">
          <label className="welc-dontshow">
            <input
              type="checkbox"
              checked={dontShow}
              onChange={(e) => setDontShow(e.target.checked)}
            />
            <span className="welc-box"></span>
            <span>Don't show this again</span>
          </label>
          <button className="welc-cta" onClick={close}>
            Get started
          </button>
        </div>
      </div>
    </div>
  )
}
