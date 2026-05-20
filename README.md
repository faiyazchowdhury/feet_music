# FeetMusic

A lightweight, single-file web tool for notating footwork against a musical timeline. Built with dancers in mind — especially for charting West Coast Swing syncopations — but useful for any partner or solo dance form where you need to map weight changes to counts.

## What it does

`FeetMusic.html` renders an 8-beat timeline in West Coast Swing's swing 8ths — counts of `1 n 2 n 3 n …` where `n` is the swung off-beat (a triplet-leaning `a`, not a straight `&`). One row per foot. Click and drag across the grid to paint where weight lives on each foot, beat by beat.

## Usage

Open `FeetMusic.html` in any modern browser. No build step, no server, no dependencies.

There are no paint modes. Every interaction is either a click or a drag on a single foot row:

- **Click an empty cell** to put weight on that foot at that tick (solid color).
- **Click again** to convert it to a tap — a discrete touch with no weight (hollow ring).
- **Click a third time** to clear it.
- **Click and drag across a row** to mark a continuous foot motion like a rond de jambe or a slide. The cells you pass through render as a connected horizontal bar (foot is moving through, no weight). Only the cell where you release the mouse stays solid — that's where the foot lands and takes weight.
- **Click a slide cell** to clear it, or **drag from a slide cell** to wipe a whole slide — every cell the drag touches is cleared.
- **Click the `Left Foot` / `Right Foot` row label** to mark which foot has weight at the start of the bar. A colored left stripe and `start` badge appear on the active label. Both feet can be marked at once for a split-weight ready position; click again to toggle off.
- **Clear Grid** wipes everything (including the starting-weight marks).
- **Undo:** `⌘Z` on macOS, `Ctrl+Z` elsewhere. Each click, drag, label toggle, or Clear Grid is one undo step (up to 200 levels deep).

## Visual language

| Mark | Meaning |
|---|---|
| Solid blue / red block | The foot is bearing **weight** at that tick. |
| Hollow blue / red ring | A **tap** — discrete touch at that tick, no weight. |
| Horizontal blue / red bar (connects across adjacent cells) | A **slide / dragged step** — the foot is moving through this tick, no weight. Use this for ronds de jambe, sweeps, slides, etc. |
| Blue | Left foot |
| Red | Right foot |

## Layout

- **Columns:** 8 beats × 2 subdivisions = 16 ticks. The counts are `1 n 2 n 3 n …` where `n` is the swung off-beat — what would be the `a` in a straight-feel `1 e & a` 16th-note grid, played with West Coast Swing's characteristic swung feel. The label on each off-beat column reads `n (a swung)` as a reminder. Whole-beat boundaries are drawn thicker so you can scan the bar at a glance.
- **Rows:** one for the left foot, one for the right foot.
- **Colors:** blue = left foot, red = right foot.

## Why

Standard sheet music doesn't encode where the dancer's weight is, and Labanotation is overkill when all you need is *"on count 3 my weight transfers to the left foot, and my right foot taps on 4n."* This tool gives you a 16-tick canvas per bar tuned to West Coast Swing's swing 8ths, with click-and-drag input for weighted steps, taps, and ronds de jambe.

## Roadmap

- Configurable number of bars and time signature.
- Audio metronome / playback of the notated pattern.
- Save / load patterns (URL hash or JSON export).
- Touch / mobile support.
