import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRotary, stepTo, HOLD_MS, PUSH_MS } from './rotary.js'

let log, state, r, t
const at = (deg, radius = 40) => [radius * Math.cos((deg * Math.PI) / 180), radius * Math.sin((deg * Math.PI) / 180)]
const spin = (from, to, { ms = 100, shift = false } = {}) => {
  const s = Math.sign(to - from) * 5
  for (let a = from + s; s > 0 ? a <= to : a >= to; a += s) r.move(...at(a), (t += ms), shift)
}
beforeEach(() => {
  vi.useFakeTimers()
  log = []
  t = 1000
  r = createRotary({
    onTurn: (dir, { fine, fast }) => log.push((dir > 0 ? '+' : '-') + (fine ? 'fine' : fast ? 'fast' : '')),
    onPress: () => log.push('press'),
    onHold: () => log.push('hold'),
    onChange: (s) => (state = s),
  })
})
afterEach(() => vi.useRealTimers())

describe('rotary drag', () => {
  it.each([0, 90, 180, 270])('turns by angle around the centre, starting at %i°', (a) => {
    r.down(...at(a))
    spin(a, a + 60)
    r.up()
    expect(log).toEqual(['+', '+', '+', '+'])
  })
  it('turns counter-clockwise, and keeps going past a full turn', () => {
    r.down(...at(0))
    spin(0, -720)
    expect(log).toHaveLength(48)
    expect(new Set(log)).toEqual(new Set(['-']))
  })
  it('a drag across the hub does not turn or press', () => {
    r.down(-30, 0)
    for (let x = -28; x <= 30; x += 2) r.move(x, 1, (t += 10))
    r.up()
    expect(log).toEqual([])
  })
  it('flags a fast spin', () => {
    r.down(...at(0))
    spin(0, 45, { ms: 10 })
    expect(log).toEqual(['+', '+fast', '+fast'])
  })
})

describe('push', () => {
  it('tap presses; so does a slower press', () => {
    r.down(5, 5)
    r.up()
    r.down(5, 5)
    vi.advanceTimersByTime(900)
    r.up()
    expect(log).toEqual(['press', 'press'])
  })
  it('hold until it clicks in, then turn => fine, with no press or hold', () => {
    r.down(...at(0))
    vi.advanceTimersByTime(PUSH_MS)
    expect(state.pushed).toBe(true)
    spin(0, 30)
    vi.advanceTimersByTime(HOLD_MS)
    r.up()
    expect(log).toEqual(['+fine', '+fine'])
  })
  it('stays pushed when moving from the hub out to the rim first', () => {
    r.down(0, 0)
    vi.advanceTimersByTime(PUSH_MS)
    for (let x = 5; x <= 40; x += 5) r.move(x, 0, (t += 10))
    vi.advanceTimersByTime(HOLD_MS)
    spin(0, 30)
    r.up()
    expect(log).toEqual(['+fine', '+fine'])
  })
  it('Shift makes a turn fine immediately', () => {
    r.down(...at(0))
    spin(0, 30, { shift: true })
    expect(log).toEqual(['+fine', '+fine'])
  })
  it('long press fires once and swallows the rest of the gesture', () => {
    r.down(3, 3)
    vi.advanceTimersByTime(HOLD_MS)
    spin(0, 60)
    r.up()
    expect(log).toEqual(['hold'])
  })
  it('a cancelled gesture does nothing', () => {
    r.down(3, 3)
    r.cancel()
    vi.advanceTimersByTime(HOLD_MS)
    expect(log).toEqual([])
  })
})

describe('scroll', () => {
  it('one notch is one detent, whatever its size', () => {
    for (const d of [4, 100, -120]) r.wheel(d, (t += 400))
    expect(log).toEqual(['+', '+', '-'])
  })
  it('scrolling with the button held is push-and-turn, not a press', () => {
    r.down(2, 2)
    r.wheel(50, (t += 400))
    r.wheel(50, (t += 400))
    r.up()
    vi.advanceTimersByTime(HOLD_MS)
    expect(log).toEqual(['+fine', '+fine'])
  })
  it('a steady trackpad scroll keeps turning; momentum afterwards does not', () => {
    for (let i = 0; i < 30; i++) r.wheel(12, (t += 16))
    const steady = log.length
    expect(steady).toBeGreaterThan(8)
    for (let d = 11.5; d > 0.5; d *= 0.94) r.wheel(d, (t += 16))
    expect(log.length - steady).toBeLessThanOrEqual(2)
  })
})

it('stepTo snaps to multiples of the step', () => {
  expect([stepTo(63, 1, 5), stepTo(63, -1, 5), stepTo(65, 1, 5), stepTo(3450, 1, 100), stepTo(0, -1, 1)]).toEqual([65, 60, 70, 3500, -1])
})
