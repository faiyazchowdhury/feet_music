# FeetMusic

A lightweight, single-file web tool for notating footwork against a musical timeline. Built with dancers in mind — especially for charting West Coast Swing syncopations — but useful for any partner or solo dance form where you need to map weight changes to counts.

## What it does

`FeetMusic.html` renders an 8-beat (per measure) timeline in West Coast Swing's swing 8ths — counts of `1 n 2 n 3 n …` where `n` is the swung off-beat (a triplet-leaning `a`, not a straight `&`). It gives you:

- Two foot rows (left, right) where every tick can be marked as **weight**, **tap**, or part of a **slide / dragged step**.
- An **Annotations** row above the feet for free-form labels spanning a range of ticks — name moves, drop in lyrics, mark song sections.
- A clickable starting-weight indicator on each foot row.
- Variable-length charts: add more measures as the choreography grows.
- Import / export to a JSON file, browser print (great for save-as-PDF).
- One-key undo for every interaction.

Open `FeetMusic.html` in any modern browser. No build step, no server, no dependencies.

## Usage

### Footwork (Left Foot / Right Foot rows)

- **Click an empty cell** to put weight on that foot at that tick (solid color).
- **Click again** to convert it to a tap — a discrete touch with no weight (hollow ring).
- **Click a third time** to clear it.
- **Click and drag across a row** to mark a continuous foot motion like a rond de jambe or a slide. Cells you pass through render as a connected horizontal bar (no weight); only the cell where you release stays solid — the landing.
- **Click a slide cell** to clear it, or **drag from a slide cell** to wipe a whole slide (every cell you touch is cleared).

### Starting weight

- **Click the `Left Foot` or `Right Foot` row label** to mark that foot as having weight before count 1. A colored left stripe and a `START` badge appear on the active label. Both feet can be marked at once for a split-weight ready position; click again to toggle off.

### Annotations row

- **Click and drag across the `Annotations` row** to label a range of ticks. A prompt asks for the text (e.g. *"Sugar Push"*, *"Verse 1"*, *"break in the music"*). Leave blank or cancel to skip.
- **Click an existing annotation pill** to edit it. Clear the text and confirm to delete.

### Measures

- **`+ Measure`** appends another 8-beat bar to the right. Counts restart at `1` and a thicker measure-line separates the bars.
- **`− Measure`** removes the last bar. Annotations entirely in the removed range are dropped; annotations that span into the removed range are truncated.

### Save / load / print

- **Export** downloads a JSON file describing the current chart (cells, starting weight, annotations, number of measures). The filename is timestamped.
- **Import** opens a file picker and loads a previously-exported JSON file back in. Incompatible files (different beats / subdivisions, malformed data) are rejected with a message.
- **Print** opens the browser's print dialog. The stylesheet hides controls and instructions, switches to a light theme that prints cleanly, and scales the grid to fit the page. Use the system "Save as PDF" option here too.

### Undo

- `⌘Z` on macOS or `Ctrl+Z` elsewhere. Each click, drag, annotation, label toggle, measure change, import, or Clear Grid is one undo step (up to 200 levels deep).

## Visual language

| Mark | Meaning |
|---|---|
| Solid blue / red block | The foot is bearing **weight** at that tick. |
| Hollow blue / red ring | A **tap** — discrete touch at that tick, no weight. |
| Horizontal blue / red bar (connects across adjacent cells) | A **slide / dragged step** — the foot is moving through, no weight. Use for ronds de jambe, sweeps, slides. |
| Yellow pill in the Annotations row | An **annotation** spanning a tick range — a move name, lyric, song section, etc. |
| Colored left stripe + `START` on a foot label | That foot is **carrying weight before count 1**. |
| Thicker vertical line every 8 beats | A **measure boundary**. |
| Blue | Left foot |
| Red | Right foot |

## File format (Export / Import)

```json
{
  "version": 1,
  "beatsPerMeasure": 8,
  "subdivisions": 2,
  "numMeasures": 2,
  "startWeight": { "left": true, "right": false },
  "cells": {
    "left":  ["weight", null, "tap", null, "slide", "weight", ...],
    "right": [null, "weight", null, null, ...]
  },
  "annotations": [
    { "id": 1, "startTick": 0,  "endTick": 7,  "text": "Sugar Push" },
    { "id": 2, "startTick": 16, "endTick": 23, "text": "Verse 1"    }
  ]
}
```

`cells.left` / `cells.right` are length `numMeasures * beatsPerMeasure * subdivisions`. Each entry is one of `null`, `"weight"`, `"tap"`, `"slide"`. Annotation `startTick` and `endTick` are inclusive, zero-based tick indices.

## Why

Standard sheet music doesn't encode where the dancer's weight is, and Labanotation is overkill when all you need is *"on count 3 my weight transfers to the left foot, and my right foot taps on 4n while we hit the lyric 'midnight'."* This tool gives you a swung-8th canvas, intuitive click-and-drag input for weighted steps, taps and ronds de jambe, free-form annotations for context, and persistence so you can build a library of patterns.

## Roadmap

- Audio metronome / playback of the notated pattern.
- Configurable time signature (currently fixed at 8-beat measures with swing-8th subdivisions).
- Touch / mobile support.
- Multi-pattern library and sharable URLs.
