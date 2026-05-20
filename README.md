# FeetMusic

A lightweight, dependency-free web tool for notating footwork against a musical timeline. Built with dancers in mind — especially for charting West Coast Swing syncopations — but useful for any partner or solo dance form where you need to map weight changes to counts.

## What it does

FeetMusic renders an 8-beat (per measure) timeline in West Coast Swing's swing 8ths — counts of `1 n 2 n 3 n …` where `n` is the swung off-beat (a triplet-leaning `a`, not a straight `&`). It gives you:

- **Four foot rows** — Lead Left, Lead Right, Follow Left, Follow Right — where every tick can be marked as **weight**, **tap**, or part of a **slide / dragged step**. The Lead and Follow groups are visually separated by a thick divider so each dancer's pattern reads independently.
- An **Annotations** row above the feet for free-form labels spanning a range of ticks — name moves, drop in lyrics, mark song sections.
- A clickable starting-weight indicator on each of the four feet.
- Variable-length charts: add more measures as the choreography grows. New measures stack downward in their own blocks, like sheet music wrapping to a new line.
- Import / export to a JSON file (with backwards-compatible loading of older single-dancer files), browser print (great for save-as-PDF).
- One-key undo for every interaction.

Open `FeetMusic.html` in any modern browser. No build step, no server, no dependencies.

## Files

The project is split into three deliberately isolated files:

| File | Role |
|---|---|
| `FeetMusic.html` | Standalone entry point. Markup, plus a few inline `<style>` rules that only style the page chrome (body backdrop and centering). Loads the other two files. |
| `feetmusic.css` | All widget styling. Every rule is scoped under the `.feetmusic-app` selector; CSS custom properties live on that container, not on `:root`. No `body`, `html`, or `*` rules. |
| `feetmusic.js`  | All widget logic, wrapped in an IIFE. No globals are created. All DOM lookups go through the `.feetmusic-app` root; the ⌘Z / Ctrl-Z undo shortcut only fires while keyboard focus is inside the widget. |

This split means the widget can be dropped into a larger site as a submodule without polluting global namespaces or hijacking the host page's styles or keystrokes — see [Embedding in another site](#embedding-in-another-site).

## Usage

### Footwork rows (Lead Left, Lead Right, Follow Left, Follow Right)

Each dancer gets two rows. The top two belong to the **Lead**, the bottom two to the **Follow**, with a thicker horizontal divider between them. Colors stay consistent for legibility: blue means "left foot", red means "right foot", regardless of role.

- **Click an empty cell** to put weight on that foot at that tick (solid color).
- **Click again** to convert it to a tap — a discrete touch with no weight (hollow ring).
- **Click a third time** to clear it.
- **Click and drag across a row** to mark a continuous foot motion like a rond de jambe or a slide. Cells you pass through render as a connected horizontal bar (no weight); only the cell where you release stays solid — the landing.
- **Drag past the end of the measure** (or release the mouse anywhere off the row — above it, below it, off the side, off the page) and the last cell stays a slide instead of being committed as a landing. The foot is still moving when the drag exits the row, so it hasn't landed yet. Re-enter the row before releasing if you do want a landing at the tip.
- **Click a slide cell** to clear it, or **drag from a slide cell** to wipe a whole slide (every cell you touch is cleared).
- Drags stay within a single row, so the lead's right foot can't accidentally paint into the follow's left foot, etc.

### Starting weight

- **Click any foot's row label** (e.g. `Lead Right`) to mark that foot as having weight before count 1. A colored left stripe and a `START` badge appear on the active label — only on Measure 1's label, since "starting weight" describes the state before the very first count of the chart. Any combination of the four feet can be marked simultaneously (split weight, ready positions, etc.); click again to toggle off. The toggle works from any measure's label.

### Hide Lead / Hide Follow

- **Hide Lead** / **Hide Follow** collapse one dancer's two rows out of view so you can focus on the other. The toggle is purely visual — cell data, starting weight, annotations, and the JSON export all still include the hidden role. You can't hide both at the same time; the second button disables itself in that case.
- Printing respects the toggle: a chart with one role hidden prints with just the visible role's rows.

### Annotations row

- **Click and drag across the `Annotations` row** to label a range of ticks. A prompt asks for the text (e.g. *"Sugar Push"*, *"Verse 1"*, *"break in the music"*). Leave blank or cancel to skip.
- **Click an existing annotation pill** to edit it. Clear the text and confirm to delete.

### Measures

- **`+ Measure`** appends another 8-beat bar **below** the previous one. Each measure renders as its own self-contained block — its own counts header (`1 n 2 n 3 n …`), annotations row, and four foot rows — so the chart reads like sheet music wrapping downward rather than scrolling sideways.
- **`− Measure`** removes the last bar. Annotations entirely in the removed range are dropped; annotations that span into the removed range are truncated.
- Annotations that cross a measure boundary are clipped and rendered in each measure they touch, with the same text — editing or deleting any copy updates all of them.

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
| Colored left stripe + `START` on a foot label (Measure 1 only) | That foot is **carrying weight before count 1**. |
| A new `MEASURE N` header block | A **measure boundary** — each measure stacks vertically as its own grid. |
| Blue | Left foot |
| Red | Right foot |

## File format (Export / Import)

Current schema (version 2):

```json
{
  "version": 2,
  "beatsPerMeasure": 8,
  "subdivisions": 2,
  "roles": ["lead", "follow"],
  "sides": ["left", "right"],
  "numMeasures": 2,
  "startWeight": {
    "lead-left":    false,
    "lead-right":   true,
    "follow-left":  true,
    "follow-right": false
  },
  "cells": {
    "lead-left":    ["weight", null, "tap", null, "slide", "weight", ...],
    "lead-right":   [null, "weight", null, null, ...],
    "follow-left":  [...],
    "follow-right": [...]
  },
  "annotations": [
    { "id": 1, "startTick": 0,  "endTick": 7,  "text": "Sugar Push" },
    { "id": 2, "startTick": 16, "endTick": 23, "text": "Verse 1"    }
  ]
}
```

Each `cells.<role>-<side>` array has length `numMeasures * beatsPerMeasure * subdivisions`. Each entry is one of `null`, `"weight"`, `"tap"`, `"slide"`. Annotation `startTick` and `endTick` are inclusive, zero-based tick indices.

**Backwards compatibility:** version-1 files (single dancer, with `cells.left` / `cells.right` and `startWeight.left` / `startWeight.right`) still load — their footwork is migrated onto the Lead rows, and the Follow rows come in empty.

## Embedding in another site

To drop the widget into a larger website:

1. Copy `feetmusic.css` and `feetmusic.js` into your project (or pull them in via a build pipeline / CDN of your choice).
2. Include them on the page where you want the chart:

```html
<link rel="stylesheet" href="/path/to/feetmusic.css">
<div class="feetmusic-app">
    <!-- copy the contents of <div class="feetmusic-app"> from FeetMusic.html -->
</div>
<script src="/path/to/feetmusic.js" defer></script>
```

The widget brings its own panel chrome (background, padding, max-width, font, color) so it can sit inside any host layout. It will not modify your `body`, `html`, or `:root`; it will not register globals on `window`; and the ⌘Z / Ctrl-Z undo handler only fires while keyboard focus is inside the `.feetmusic-app` container (the widget claims focus on click). The Print button still calls `window.print()`, which prints the whole page — that is the only widget action whose effect leaves the container.

The static markup inside `.feetmusic-app` (controls bar, legend, instructions, hidden file input) is all the JS needs to bind to. Element IDs are all prefixed `fm-` to avoid colliding with host page IDs. If you want to host more than one chart on a single page, the current build supports one instance per page; multi-instance support would require dropping the IDs in favour of per-instance class lookups.

## Why

Standard sheet music doesn't encode where the dancer's weight is, and Labanotation is overkill when all you need is *"on count 3 my weight transfers to the left foot, and my right foot taps on 4n while we hit the lyric 'midnight'."* This tool gives you a swung-8th canvas, intuitive click-and-drag input for weighted steps, taps and ronds de jambe, free-form annotations for context, and persistence so you can build a library of patterns.

## Roadmap

- Audio metronome / playback of the notated pattern.
- Configurable time signature (currently fixed at 8-beat measures with swing-8th subdivisions).
- Touch / mobile support.
- Multi-pattern library and sharable URLs.
