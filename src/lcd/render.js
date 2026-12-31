// render(model, blinkOn) -> a 122×32 frame of dots for a deriveDisplay() model.
// Pure, so every screen can be asserted dot-for-dot (render.test.js).
//
// Coordinates are LCD dots. They come from the handbook figures and agree with
// photos of the real unit wherever both show the same element.

import { LABEL, HEAD, WORD, VERT, SYMBOLS } from './fonts.js'

export const COLS = 122
export const ROWS = 32

const RIGHT = 66 // left edge of the right-hand labels (SEL / ALT / SVS / GS)
const HEADING_X = 25
const WORD_R = 85 // HOLD / ARM / CPLD / FLG

export function textWidth(font, str) {
  let w = 0
  for (let i = 0; i < str.length; i++) {
    if (str[i] === ' ') w += font.space
    else w += font.glyphs[str[i]][0].length + font.gap + (font.kern?.[str.slice(i, i + 2)] ?? 0)
  }
  return w - font.gap
}

class Frame {
  dots = new Uint8Array(COLS * ROWS)

  set(x, y) {
    if (x >= 0 && x < COLS && y >= 0 && y < ROWS) this.dots[y * COLS + x] = 1
  }
  blit(rows, x, y) {
    rows.forEach((r, dy) => {
      for (let dx = 0; dx < r.length; dx++) if (r[dx] === '#') this.set(x + dx, y + dy)
    })
  }
  text(font, str, x, y) {
    for (let i = 0; i < str.length; i++) {
      if (str[i] === ' ') {
        x += font.space
        continue
      }
      const g = font.glyphs[str[i]]
      this.blit(g, x, y)
      x += g[0].length + font.gap + (font.kern?.[str.slice(i, i + 2)] ?? 0)
    }
  }
  // `right` is the last dot column the text may occupy
  textRight(font, str, right, y) {
    this.text(font, str, right - textWidth(font, str) + 1, y)
  }
  rule(x0, x1, y) {
    for (let x = x0; x <= x1; x++) this.set(x, y)
  }
  fill() {
    this.dots.fill(1)
  }
}

// Flashing GPS-quality character under the header, with an optional A/E prefix.
function quality(f, qual) {
  if (!qual) return
  const sym = qual.trim().slice(-1)
  f.blit(SYMBOLS[sym], 12, sym === '.' ? 11 : 10)
  if (/^[AE]/.test(qual)) f.text(LABEL, qual[0], 2, 10)
}

function trim(f, dir) {
  if (dir === 'up') {
    f.blit(SYMBOLS.trimUp, 58, 0)
    f.text(VERT, 'U', 57, 13)
    f.text(VERT, 'P', 57, 23)
  } else if (dir === 'dn') {
    f.text(VERT, 'D', 56, 1)
    f.text(VERT, 'N', 56, 11)
    f.blit(SYMBOLS.trimDn, 57, 21)
  }
}

// Large thousands with small raised hundreds. The thousands digit always shows
// (the unit reads "0" + raised "700" at 700 ft).
function altitude(f, alt, underline) {
  const v = Math.max(0, Math.round(alt))
  f.textRight(HEAD, String(Math.floor(v / 1000)), 102, 2)
  f.text(LABEL, String(v % 1000).padStart(3, '0'), 104, 0)
  if (underline) f.rule(84, 121, 15)
}

// A zero vertical speed is one tall 0; anything else is small bold digits with
// an arrow for the direction.
function vsValue(f, value, arrow, underline) {
  if (value === '0') f.text(WORD, '0', 108, 20)
  else f.textRight(LABEL, value, 114, 22)
  if (arrow) f.blit(SYMBOLS[arrow], 117, 22)
  if (underline) f.rule(87, 114, 31)
}

function vertical(f, z, focus) {
  if (!z) return
  if (z.stacked) {
    f.text(LABEL, z.stacked[0], RIGHT, 17)
    f.text(WORD, z.stacked[1], WORD_R, 21)
    return
  }
  if (z.label) f.text(LABEL, z.label, RIGHT, 24)
  vsValue(f, z.value, z.arrow, z.underline || focus)
}

function bottomLeft(f, bl, cursor, home, blinkOn) {
  if (!bl || (bl.flashing && !blinkOn)) return
  if (bl.apOff) {
    const y = home ? 0 : 1 // the figures sit one dot lower under a TRK heading
    f.text(LABEL, 'AEP', 1, 18 + y)
    f.text(WORD, bl.aep, 23, 21 + y)
    f.text(WORD, 'AP', 65, 21 + y)
    f.text(WORD, 'OFF', 88, 21 + y)
  } else if (bl.text === 'GPS NAV') {
    f.text(LABEL, 'GPS', 0, 24)
    f.text(WORD, 'NAV', HEADING_X, 20)
  } else if (bl.text === 'GPS') {
    f.text(LABEL, 'GPS', 0, 24)
  } else if (bl.text === 'HDG') {
    f.text(WORD, 'HDG', 13, 18)
  } else if (bl.text) {
    f.text(WORD, bl.text, 9, 21)
  } else if (bl.header) {
    f.text(LABEL, bl.header, 0, 24)
  } else {
    f.text(LABEL, bl.label, 0, 24)
    f.text(HEAD, bl.value, HEADING_X, 18)
    if (cursor === 'track') f.rule(24, 55, 31)
  }
}

function bankScreen(f, e, blinkOn) {
  f.text(LABEL, 'BANK', 9, 0)
  if (blinkOn) quality(f, e.qual)
  f.textRight(HEAD, e.bank.replace('°', ''), 29, 18)
  f.blit(SYMBOLS.deg, 33, 18)
  if (e.side) f.text(WORD, e.side, 41, 20)
  if (e.cursor === 'track') f.rule(9, 41, 31)
  vertical(f, e.vert, e.cursor === 'vs')
}

function fullScreen(f, d, blinkOn) {
  if (d.flashing && !blinkOn) return f.fill() // SENSOR ERROR flashes inverse (Fig 8.4a)
  if (d.header) f.text(LABEL, d.header, 5, 0)
  if (d.full.length === 1) {
    f.text(LABEL, d.full[0], Math.round((COLS - textWidth(LABEL, d.full[0])) / 2), 18)
  } else {
    const x = d.flashing ? 36 : 1
    f.text(WORD, d.full[0], x, 3)
    f.text(WORD, d.full[1], x, 21)
  }
}

export function render(d, blinkOn = true) {
  const f = new Frame()
  if (d.off) return f.dots

  if (d.full) {
    fullScreen(f, d, blinkOn)
    return f.dots
  }
  if (d.elvl) {
    bankScreen(f, d.elvl, blinkOn)
    return f.dots
  }
  if (d.setting) {
    f.text(WORD, d.setting.label, 0, 3)
    if (d.setting.value !== '') {
      f.textRight(WORD, String(d.setting.value), 102, 3)
      f.rule(87, 105, 14)
    }
    return f.dots
  }
  if (d.bigValue) {
    // gyro trim (Fig 8.3c)
    f.text(LABEL, 'TRIM', 9, 0)
    if (blinkOn) quality(f, d.topLeft.qual)
    f.textRight(LABEL, d.bigValue.split('°')[0], 19, 22)
    f.blit(SYMBOLS.box, 20, 17)
    f.text(LABEL, '/MIN', 24, 18)
    f.rule(0, 21, 31)
    vertical(f, d.bottomRight)
    return f.dots
  }

  const home = d.klass === 'lcd-home'
  const { topLeft: tl, topRight: tr } = d

  if (tl.word) f.text(WORD, tl.header, tl.header === 'EXT' ? 14 : 5, 0)
  else f.text(LABEL, tl.header, home ? 5 : 0, 0)
  if (tl.value != null) f.text(HEAD, tl.value, HEADING_X, 1)
  if (blinkOn) {
    quality(f, tl.qual)
    trim(f, tl.trim)
  }
  if (d.vertSet) [...'SET'].forEach((c, i) => f.text(VERT, c, 57, i * 9))

  bottomLeft(f, d.bottomLeft, d.cursor, home, blinkOn)

  if (tr?.plain) {
    if (blinkOn || !tr.flashing) f.text(WORD, tr.value, 69, 0)
  } else if (tr) {
    if (tr.label) f.text(LABEL, tr.label, RIGHT, 0)
    if (tr.alt != null) altitude(f, tr.alt, tr.underline)
    else {
      f.textRight(LABEL, tr.value, 117, 4)
      if (tr.underline) f.rule(85, 119, 13)
    }
  }
  vertical(f, d.bottomRight, d.cursor === 'vs')
  return f.dots
}

// Plain-text reading of the screen, for assistive tech.
export function describe(d) {
  if (d.off) return 'Display off'
  const zone = (z) =>
    !z ? [] : z.apOff ? ['AEP', z.aep, 'AP OFF'] : (z.stacked ?? [z.header ?? z.label, z.text, z.value ?? z.alt, z.arrow && (z.arrow === '↑' ? 'up' : 'down')])
  const trimText = { up: 'trim up', dn: 'trim down' }[d.topLeft?.trim]
  const parts = d.full
    ? [d.header, ...d.full]
    : d.elvl
      ? ['BANK', d.elvl.bank, d.elvl.side, ...zone(d.elvl.vert)]
      : d.setting
        ? [d.setting.label, d.setting.value]
        : [...zone(d.topLeft), trimText, ...zone(d.topRight), d.bigValue, ...zone(d.bottomLeft), ...zone(d.bottomRight)]
  return parts.filter((p) => p != null && p !== '').join(' ')
}
