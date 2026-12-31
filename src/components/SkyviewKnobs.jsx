import { useRef } from 'react'
import { mod360 } from '../sim/flight.js'
import { stepTo } from '../input/rotary.js'
import RotaryKnob from './RotaryKnob.jsx'
import '../styles/skyview.css'

// The Dynon SkyView knob panel: turn HDG/TRK to set the heading bug and ALT to
// set the altitude bug; a press syncs the bug to the current value. A fast spin
// takes bigger steps (as the real encoders do); pushing in while turning keeps
// to single steps. BARO has no meaning in this sim, so it is shown but inert.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

// knob centres as a percentage of the photo (594 × 304)
const KNOBS = [
  { id: 'hdg', cx: 15.5, cy: 54, dx: -2, step: 1, fastStep: 5 },
  { id: 'alt', cx: 84, cy: 54, step: 100, fastStep: 500 },
]

export default function SkyviewKnobs({ state, actions }) {
  const { svHeadingBug, svAltBug, curTrack, curAlt } = state
  // Several detents can land before the next render, so step from a live copy.
  const live = useRef({})
  live.current = { hdg: svHeadingBug, alt: svAltBug }

  const apply = (id, val) => {
    if (id === 'hdg') {
      live.current.hdg = Math.round(mod360(val))
      actions.setConfig({ svHeadingBug: live.current.hdg })
    } else {
      live.current.alt = clamp(val, 0, 17500)
      actions.setConfig({ svAltBug: live.current.alt, svAltBugSet: true })
    }
  }
  const sync = (id) => apply(id, id === 'hdg' ? curTrack : Math.round(curAlt / 100) * 100)

  return (
    <div className="cfg-group skv-card">
      <div className="skv-panel">
        <img
          className="skv-img"
          src={`${import.meta.env.BASE_URL}skyview-knobs.webp`}
          alt="Dynon SkyView HDG/TRK, BARO and ALT knobs"
          draggable={false}
        />
        {KNOBS.map((k) => (
          <RotaryKnob
            key={k.id}
            className={'skv-knob skv-' + k.id}
            data-ctl={k.id === 'hdg' ? 'svHdgKnob' : 'svAltKnob'}
            style={{ left: `calc(${k.cx}% + ${k.dx || 0}px)`, top: `calc(${k.cy}% + 6px)` }}
            title={(k.id === 'hdg' ? 'HDG/TRK — heading bug' : 'ALT — altitude bug') + ': spin or scroll to set, click to sync'}
            aria-label={k.id === 'hdg' ? 'Heading bug knob' : 'Altitude bug knob'}
            onTurn={(dir, { fast }) => apply(k.id, stepTo(live.current[k.id], dir, fast ? k.fastStep : k.step))}
            onPress={() => sync(k.id)}
          />
        ))}
      </div>
    </div>
  )
}
