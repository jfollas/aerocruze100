import LcdDisplay from './LcdDisplay.jsx'
import Knob from './Knob.jsx'
import { COLS, ROWS } from '../lcd/render.js'
import '../styles/device.css'

// Per-variant geometry, as percentages of the (square) photo. Tuned to the two
// product photos in /public. Each region is {left, top, width, height}.
export const VARIANTS = {
  flat: {
    label: 'Flat panel',
    img: 'aerocruze100-flata.webp', // chrome with a transparent display cut-out
    crop: { left: 1, top: 31.5, width: 98, height: 37 }, // the unit within the square photo
    // slightly larger than the transparent cut-out so the bezel masks the edges
    glass: { left: 11.5, top: 42, width: 44.5, height: 16 },
    dots: { left: 13.27, top: 44.0, width: 40.76 }, // the 122×32 dot field
    mode: { left: 83.8, top: 41, width: 9.5, height: 5.5 },
    alt: { left: 83.8, top: 52.4, width: 9.5, height: 5.7 },
    knob: { left: 65.0, top: 44.5, width: 12, height: 12 }, // nudged center down ~4px, right ~2px
  },
  round: {
    label: '2-inch round',
    img: 'aerocruze100-2incha.webp',
    crop: { left: 2, top: 3.5, width: 95, height: 95 },
    // slightly larger than the transparent cut-out so the bezel masks the edges
    glass: { left: 13, top: 33, width: 73.5, height: 26 },
    dots: { left: 15.5, top: 36.3, width: 67.97 },
    mode: { left: 16, top: 65, width: 21, height: 14 },
    alt: { left: 63, top: 65, width: 21, height: 14 },
    knob: { left: 40.5, top: 69.2, width: 17, height: 17 }, // centred on the photo knob (~49%, 77.7%)
  },
}

const box = (r) => ({ left: `${r.left}%`, top: `${r.top}%`, width: `${r.width}%`, height: `${r.height}%` })

// The dot field's box as custom properties, relative to the glass that holds it.
const dotsVars = ({ glass, dots }) => ({
  '--dots-left': `${((dots.left - glass.left) / glass.width) * 100}%`,
  '--dots-top': `${((dots.top - glass.top) / glass.height) * 100}%`,
  '--dots-width': `${(dots.width / glass.width) * 100}%`,
  '--dots-height': `${((dots.width * ROWS) / COLS / glass.height) * 100}%`,
})

// The frame shows only the cropped part of the photo; everything positioned as a
// percentage of the photo lives in .device, which overhangs the frame.
const frameVars = ({ crop }) => ({
  '--frame-ratio': crop.width / crop.height,
  '--photo-width': `${10000 / crop.width}%`,
  '--photo-left': `${(-crop.left / crop.width) * 100}%`,
  '--photo-top': `${(-crop.top / crop.height) * 100}%`,
})

export default function Device({ variant, state, actions }) {
  const v = VARIANTS[variant]
  return (
    <div className="device-stage">
      <div className="device-frame" style={frameVars(v)}>
        <div className="device">
          {/* simulated LCD sits underneath... */}
          <div className="glass-wrap" style={{ ...box(v.glass), ...dotsVars(v) }}>
            <LcdDisplay state={state} />
          </div>

          {/* ...and the photo's chrome (with a transparent display cut-out) on top */}
          <img className="device-chrome" src={`${import.meta.env.BASE_URL}${v.img}`} alt="" draggable="false" />

          <button
            className="hit btn-hit"
            data-ctl="mode"
            style={box(v.mode)}
            onClick={actions.mode}
            aria-label="MODE button"
            title="MODE"
          />
          <button
            className="hit btn-hit"
            data-ctl="alt"
            style={box(v.alt)}
            onClick={actions.alt}
            aria-label="ALT button"
            title="ALT"
          />

          <div className="hit knob-wrap" data-ctl="knob" style={box(v.knob)}>
            <Knob
              onRotate={actions.rotate}
              onPress={actions.knobPress}
              onHold={actions.knobHold}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
