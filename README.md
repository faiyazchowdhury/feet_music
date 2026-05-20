# FeetMusic

A lightweight, single-file web tool for notating footwork against a musical timeline. Built with dancers in mind — especially for charting West Coast Swing syncopations — but useful for any partner or solo dance form where you need to map weight changes to counts.

## What it does

`FeetMusic.html` renders an 8-beat timeline subdivided into 16th notes (`1 e & a 2 e & a …`) with one row per foot. Click and drag across the grid to paint where weight lives on each foot, beat by beat.

## Usage

1. Open `FeetMusic.html` in any modern browser. No build step, no server, no dependencies.
2. Pick a paint mode:
   - **Weight** *(default)* — click and drag to paint a continuous block where the foot is bearing weight. Solid color = weight on that foot.
   - **Tap / Touch** — click (or drag) to mark ticks where the foot moves but takes no weight: taps, touches, brushes, kicks. Drawn as a hollow ring.
   - **Erase** — click and drag to clear cells.
3. Click an existing block (in any mode) to remove it without switching to Erase.
4. **Clear Grid** wipes everything.

## Visual language

| Mark | Meaning |
|---|---|
| Solid blue / red block | The corresponding foot is bearing **weight** for that duration. |
| Hollow blue / red ring | The foot **moved** there (tap / touch / brush) but did not take weight. |
| Yellow bar on a cell's left edge | A **step started here** — i.e. that's the moment the foot just moved. |
| White, glowing bar | The **most recent** foot movement on the entire grid. A status line above the grid names the foot and count. |

## Layout

- **Columns:** 8 beats × 4 subdivisions = 32 ticks (`1 e & a 2 e & a …`). Whole-beat boundaries are drawn thicker so you can scan the bar at a glance.
- **Rows:** one for the left foot, one for the right foot.
- **Colors:** blue = left foot, red = right foot.

## Why

Standard sheet music doesn't encode where the dancer's weight is, and Labanotation is overkill when all you need is *"on count 3& my weight is on my left foot, and my right foot just tapped on 4a."* This tool gives you a 32-tick canvas per bar and three intuitive paint modes, and it auto-marks every step boundary so you can see the rhythm of the footwork at a glance.

## Roadmap

- Configurable number of bars and time signature.
- Audio metronome / playback of the notated pattern.
- Save / load patterns (URL hash or JSON export).
- Touch / mobile support.
