# FeetMusic

A lightweight, single-file web tool for notating footwork against a musical timeline. Built with dancers in mind — especially for charting West Coast Swing syncopations — but useful for any partner or solo dance form where you need to map weight changes to counts.

## What it does

`FeetMusic.html` renders an 8-beat timeline subdivided into 16th notes (`1 e & a 2 e & a …`) with one row per foot. Click and drag across the grid to paint where weight lives on each foot, beat by beat.

## Usage

Open `FeetMusic.html` in any modern browser. No build step, no server, no dependencies.

There are no paint modes. Every interaction is either a click or a drag on a single foot row:

- **Click an empty cell** to put weight on that foot at that tick (solid color).
- **Click again** to change it to a tap (hollow ring) — the foot is there but no weight.
- **Click a third time** to clear it.
- **Click and drag across a row** to step *into* the final cell. Cells you pass through become taps (foot moving, no weight). Only the cell where you release the mouse stays solid — that's where the foot **lands** and takes weight.
- **Clear Grid** wipes everything.

## Visual language

| Mark | Meaning |
|---|---|
| Solid blue / red block | The foot is bearing **weight** at that tick. |
| Hollow blue / red ring | The foot is **present** at that tick but takes no weight (tap, touch, brush, slide-through). |
| Yellow bar on a cell's left edge | The foot **just landed** here — a tap, or the start of a weighted hold. |
| White, glowing bar | The **most recent** landing on the entire grid. A status line above the grid names the foot, the count, and whether it landed with weight or as a tap. |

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
