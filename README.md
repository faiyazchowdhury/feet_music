# FeetMusic

A lightweight, single-file web tool for notating footwork against a musical timeline. Built with dancers in mind — especially for charting West Coast Swing syncopations — but useful for any partner or solo dance form where you need to map weight changes to counts.

## What it does

`FeetMusic.html` renders an 8-beat timeline subdivided into 16th notes (`1 e & a 2 e & a …`) with one row per foot. Click and drag across the grid to paint where weight lives on each foot, beat by beat.

## Usage

1. Open `FeetMusic.html` in any modern browser. No build step, no server, no dependencies.
2. **Click and drag** across a row to paint a continuous block of weight on that foot.
3. **Click on a colored block** to erase it.
4. Use **Clear Grid** to start over.

## Layout

- **Columns:** 8 beats × 4 subdivisions = 32 ticks. Whole-beat boundaries are drawn thicker so you can scan the bar at a glance.
- **Rows:** one for the left foot, one for the right foot.
- **Colors:** blue = left foot, red = right foot.

## Why

Standard sheet music doesn't encode where the dancer's weight is. A simple block-painter is faster than dance notation systems like Labanotation when all you need is *"on count 3& my weight is on my left foot."*

## Roadmap

- Show which foot most recently moved.
- Distinguish weighted steps (solid) from taps/touches (hollow).
- Configurable number of bars and time signature.
- Save / load patterns.
