import RotaryKnob from './RotaryKnob.jsx'

// The autopilot's knob: turn, press, push-and-turn for fine steps (§5.3.1), and
// long-press to disengage. Every detent is one fixed step, as on the unit.
export default function Knob({ onRotate, onPress, onHold }) {
  return (
    <RotaryKnob
      className="knob-hit"
      onTurn={(dir, { fine }) => onRotate?.(dir, fine)}
      onPress={onPress}
      onHold={onHold}
      holdLabel="hold to disengage"
      aria-label="Autopilot knob — spin or scroll to turn, click to press, push in and turn for fine steps, hold to disengage"
    >
      {({ angle }) => <div className="knob-mark" style={{ transform: `rotate(${angle}deg)` }} />}
    </RotaryKnob>
  )
}
