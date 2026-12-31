# Aerocruze 100 Autopilot Simulator

An interactive web simulator for the **BendixKing Aerocruze 100** autopilot (the
rebranded TruTrak Vizion PMA). It lets pilots practice the *buttonology* — the
MODE/ALT buttons and the twist/press/hold knob — and see how the LCD responds in
every mode, before flying with the real unit.

> For familiarization training only. **Not** for navigation or flight use.

## Features

- Photo-realistic front panel for **both** physical variants (flat rectangular
  panel and the 2-inch round unit), switchable, sharing one simulation engine.
- LCD rendered dot for dot as the real 122×32 matrix, with bitmap fonts sampled
  from photos of the unit and the handbook's screen captures (`src/lcd/`).
- A simulated LCD overlaid on the photo's glass, rendering the display states
  described in the *TT-167 Vizion PMA Operating Handbook* (`assets/`):
  power-up, altimeter sync, engage/disengage, lateral modes (TRK / GPS NAV /
  GPSS / gyro-backup BANK), vertical modes (SVS / ALT HOLD / Altitude Select /
  Pre-Select / Vertical Approach GS ARM→CPLD→FLG), Aspen & G5 modes, CWS,
  contrast/backlight setup, and safety annunciations (Emergency Level, AEP,
  Sensor Error, Min/Max airspeed).
- **Dynon SkyView mode** (Installation Manual §10): MODE toggles SkyView mode,
  where the autopilot is slaved to the SkyView heading / altitude / VS bugs —
  `SKYVIEW` header, `SEL` heading or `GPS` flight plan, the `ALT` bug top-right,
  and `ALT HOLD` on capture.
- A **light flight model**: actual track and altitude animate toward selected
  targets, so climbs, ALT-HOLD capture, and glideslope sequencing feel real.
- A config panel with a **nav-source selector** that mirrors our aircraft's
  panel switch — it discretely picks one source feeding the autopilot (Garmin
  **GNS430W** → GPSS + LPV, or **Dynon SkyView**; Portable / Aspen / G5 are also
  available). Plus GPS signal, ground speed, LPV approach, SkyView bugs, and
  induced events (trim, airspeed limits, bank/AEP, sensor error).

## Controls

- **MODE / ALT** — click/tap the buttons on the device.
- **Knobs** — scroll over a knob, or grab it and spin around its center; click to
  press. Push and turn (fine steps): hold until the ring goes amber, then spin;
  or scroll with the button held; or add `Shift`. Hold the autopilot knob
  without turning to disengage.
- **Keyboard** — `M` mode · `A` alt · `←`/`→` twist (`Shift` = fine) ·
  `Enter` press · `Backspace` hold/disengage.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run test     # vitest — the state machine is unit-tested against the handbook
npm run build    # static production build in dist/
```

## Layout

- `src/sim/machine.js` — the autopilot state machine (pure reducer). The heart.
- `src/sim/flight.js` — the light flight model.
- `src/sim/screens.js` — derives the LCD display model from state.
- `src/lcd/` — bitmap fonts and the renderer that turns that model into dots.
- `src/input/rotary.js` — the push-and-turn knob gestures, shared by every knob.
- `src/components/` — `Device`, `LcdDisplay`, `RotaryKnob`, `ConfigPanel`.
- `assets/` — the operating handbook PDF and the two product photos.
