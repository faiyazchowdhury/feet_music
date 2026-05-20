/* =============================================================================
   FeetMusic — embeddable widget logic.

   Everything lives inside an IIFE so nothing leaks to the global scope. All
   DOM lookups are scoped to the `.feetmusic-app` container, and the keyboard
   shortcut for undo only fires when focus is inside the widget — so dropping
   this file into a larger site cannot hijack the host page's keystrokes or
   collide with its globals.
============================================================================= */

(function () {
    'use strict';

    const app = document.querySelector('.feetmusic-app');
    if (!app) return;

    const root = app.querySelector('#fm-timeline-root');
    if (!root) return;

    function $(sel) { return app.querySelector(sel); }

    // ===================== Config =====================
    const BEATS_PER_MEASURE = 8;
    const SUBDIVISIONS      = 2;            // swing 8ths: 1, n
    // Partner-dance footwork: lead and follow each have a left and right foot.
    // Track keys are "${role}-${side}". Visual styling keys off side only
    // (left = blue, right = red); role only affects layout and labelling.
    const ROLES = ['lead', 'follow'];
    const SIDES = ['left', 'right'];
    const TRACKS = [];
    ROLES.forEach(r => SIDES.forEach(s => TRACKS.push(`${r}-${s}`)));

    function sideOf(track) { return track.endsWith('left') ? 'left' : 'right'; }
    function roleOf(track) { return track.startsWith('lead') ? 'lead' : 'follow'; }

    // ===================== State ======================
    let numMeasures = 1;
    let nextAnnotationId = 1;

    function ticksPerMeasure() { return BEATS_PER_MEASURE * SUBDIVISIONS; }
    function measureTicks()    { return numMeasures * ticksPerMeasure(); }

    const cellState   = {};
    const startWeight = {};
    TRACKS.forEach(t => {
        cellState[t]   = new Array(measureTicks()).fill(null);
        startWeight[t] = false;
    });
    const annotations = []; // [{ id, startTick, endTick, text }]

    // ===================== Cell helpers ===============
    function getCell(track, tick) {
        return root.querySelector(`.cell[data-track="${track}"][data-tick="${tick}"]`);
    }

    function applyState(track, tick, state) {
        cellState[track][tick] = state;
        const cell = getCell(track, tick);
        if (!cell) return;
        const side = sideOf(track);
        cell.classList.remove(
            'weight-left', 'weight-right',
            'tap-left',    'tap-right',
            'slide-left',  'slide-right'
        );
        if (state === 'weight')     cell.classList.add('weight-' + side);
        else if (state === 'tap')   cell.classList.add('tap-'    + side);
        else if (state === 'slide') cell.classList.add('slide-'  + side);
    }

    function setStartWeight(track, value) {
        startWeight[track] = value;
        // "Starting weight" is the foot's state before count 1 of the whole
        // chart — show the indicator only on the first measure's label.
        const firstGrid = root.querySelector('.timeline-grid[data-measure="0"]');
        if (!firstGrid) return;
        const label = firstGrid.querySelector(`.track-label.track-${track}`);
        if (label) label.classList.toggle('starts-with-weight', value);
    }

    function toggleStartWeight(track) {
        pushUndo();
        setStartWeight(track, !startWeight[track]);
    }

    function nextClickState(current) {
        if (current === null)     return 'weight';
        if (current === 'weight') return 'tap';
        return null; // tap or slide -> empty
    }

    // ===================== Undo =======================
    const undoStack = [];
    const MAX_UNDO  = 200;

    function snapshotState() {
        const snap = {
            numMeasures,
            cells: {},
            startWeight: {},
            annotations: annotations.map(a => ({ ...a })),
        };
        TRACKS.forEach(t => {
            snap.cells[t]       = cellState[t].slice();
            snap.startWeight[t] = startWeight[t];
        });
        return snap;
    }

    function statesEqual(a, b) {
        if (a.numMeasures !== b.numMeasures) return false;
        for (const t of TRACKS) {
            if (a.startWeight[t] !== b.startWeight[t]) return false;
            const al = a.cells[t], bl = b.cells[t];
            if (al.length !== bl.length) return false;
            for (let i = 0; i < al.length; i++) {
                if (al[i] !== bl[i]) return false;
            }
        }
        if (a.annotations.length !== b.annotations.length) return false;
        for (let i = 0; i < a.annotations.length; i++) {
            const x = a.annotations[i], y = b.annotations[i];
            if (x.id !== y.id || x.startTick !== y.startTick
                || x.endTick !== y.endTick || x.text !== y.text) return false;
        }
        return true;
    }

    function pushUndo() {
        const snap = snapshotState();
        const top  = undoStack[undoStack.length - 1];
        if (top && statesEqual(top, snap)) return;
        undoStack.push(snap);
        if (undoStack.length > MAX_UNDO) undoStack.shift();
    }

    function restoreState(snap) {
        numMeasures = snap.numMeasures;
        TRACKS.forEach(t => {
            cellState[t]   = snap.cells[t].slice();
            startWeight[t] = snap.startWeight[t];
        });
        annotations.length = 0;
        snap.annotations.forEach(a => annotations.push({ ...a }));
        rebuildGrid();
    }

    function undo() {
        if (undoStack.length === 0) return;
        restoreState(undoStack.pop());
    }

    // ===================== Cell drag/click ============
    // One gesture: mousedown stores intent; mouseup either cycles the cell
    // (pure click) or finalizes whatever the drag built. A drag that starts
    // on a 'slide' cell becomes an erase-drag.
    let pressStart    = null;
    let preClickState = null;
    let dragTip       = null;
    let isDragging    = false;
    // True when the cursor has left the drag's row (e.g. dragged past the end
    // of a measure, off the side of the grid, or onto a different foot row)
    // and hasn't re-entered a same-row cell since. If still true at mouseup,
    // we treat the gesture as "foot kept moving" — the dragTip stays a slide
    // instead of being committed as the landing (weight).
    let dragExitedRow = false;

    function onCellMouseDown(e, track, tick) {
        e.preventDefault();
        pushUndo();
        pressStart    = { track, tick };
        preClickState = cellState[track][tick];
        dragTip       = null;
        isDragging    = false;
        dragExitedRow = false;
    }

    function onCellMouseEnter(track, tick) {
        if (!pressStart) return;
        if (pressStart.track !== track) return;          // only drag along one foot row
        if (!isDragging && tick === pressStart.tick) return;

        const eraseMode = preClickState === 'slide';
        // Re-entering a same-row cell cancels any pending "exited" state.
        dragExitedRow = false;

        if (!isDragging) {
            isDragging = true;
            if (eraseMode) {
                applyState(pressStart.track, pressStart.tick, null);
            } else {
                applyState(pressStart.track, pressStart.tick, 'slide');
                dragTip = { track: pressStart.track, tick: pressStart.tick };
            }
        }

        if (eraseMode) {
            applyState(track, tick, null);
            return;
        }

        if (dragTip.track === track && dragTip.tick === tick) return;
        applyState(dragTip.track, dragTip.tick, 'slide');
        applyState(track, tick, 'weight');
        dragTip = { track, tick };
    }

    // Fires when the cursor leaves a cell mid-drag. If it's leaving the
    // active drag row (to a gap between measures, off the right edge of the
    // measure, onto a header, onto a different foot row, off the page, etc.)
    // we flag the drag as "exited". The flag is cleared again the moment the
    // cursor re-enters a cell on the same row.
    function onCellMouseLeave(e, track) {
        if (!isDragging || !pressStart || pressStart.track !== track) return;
        const rt = e.relatedTarget;
        const stayedInRow =
            rt &&
            rt.classList &&
            rt.classList.contains('cell') &&
            rt.dataset && rt.dataset.track === track;
        if (!stayedInRow) dragExitedRow = true;
    }

    function onCellMouseUp() {
        if (pressStart && !isDragging) {
            applyState(pressStart.track, pressStart.tick, nextClickState(preClickState));
        } else if (isDragging && !eraseModeFromPre(preClickState) && dragTip && dragExitedRow) {
            // Drag was released outside the row — the foot was still moving,
            // so the final cell stays a slide instead of being forced to weight.
            applyState(dragTip.track, dragTip.tick, 'slide');
        }
        pressStart = null; preClickState = null; dragTip = null;
        isDragging = false; dragExitedRow = false;
    }

    function eraseModeFromPre(pre) { return pre === 'slide'; }

    // ===================== Annotations ================
    let annPressStart = null;   // first tick on annotation row mousedown
    let annDragEnd    = null;
    let annIsActive   = false;  // true while between mousedown and mouseup

    function clearAnnPreviews() {
        root.querySelectorAll('.annotation-trigger.annotation-preview')
            .forEach(c => c.classList.remove('annotation-preview'));
    }

    function paintAnnPreview(start, end) {
        clearAnnPreviews();
        const lo = Math.min(start, end), hi = Math.max(start, end);
        for (let i = lo; i <= hi; i++) {
            const c = root.querySelector(`.annotation-trigger[data-tick="${i}"]`);
            if (c) c.classList.add('annotation-preview');
        }
    }

    function onAnnMouseDown(e, tick) {
        e.preventDefault();
        annPressStart = tick;
        annDragEnd    = tick;
        annIsActive   = true;
        paintAnnPreview(tick, tick);
    }

    function onAnnMouseEnter(tick) {
        if (!annIsActive) return;
        annDragEnd = tick;
        paintAnnPreview(annPressStart, annDragEnd);
    }

    function onAnnMouseUp() {
        if (!annIsActive) return;
        const lo = Math.min(annPressStart, annDragEnd);
        const hi = Math.max(annPressStart, annDragEnd);
        clearAnnPreviews();
        annPressStart = null;
        annDragEnd    = null;
        annIsActive   = false;

        const text = prompt('Annotation (move name, lyric, section, etc.):');
        if (text && text.trim()) {
            pushUndo();
            annotations.push({
                id: nextAnnotationId++,
                startTick: lo,
                endTick:   hi,
                text:      text.trim(),
            });
            renderAnnotations();
        }
    }

    function editAnnotation(id) {
        const ann = annotations.find(a => a.id === id);
        if (!ann) return;
        const text = prompt('Edit annotation (clear and OK to delete):', ann.text);
        if (text === null) return; // user pressed Cancel
        pushUndo();
        if (text.trim() === '') {
            const idx = annotations.findIndex(a => a.id === id);
            annotations.splice(idx, 1);
        } else {
            ann.text = text.trim();
        }
        renderAnnotations();
    }

    function renderAnnotations() {
        root.querySelectorAll('.annotation-pill').forEach(el => el.remove());
        const TPM = ticksPerMeasure();
        annotations.forEach(a => {
            // For each measure the annotation overlaps, render a clipped copy.
            // Cross-measure annotations show the same text in every measure
            // they span — clicking any copy edits the single underlying record.
            for (let m = 0; m < numMeasures; m++) {
                const mStart = m * TPM;
                const mEnd   = mStart + TPM - 1;
                if (a.endTick < mStart || a.startTick > mEnd) continue;
                const lo = Math.max(a.startTick, mStart) - mStart;
                const hi = Math.min(a.endTick,   mEnd)   - mStart;
                const grid = root.querySelector(`.timeline-grid[data-measure="${m}"]`);
                if (!grid) continue;
                const pill = document.createElement('div');
                pill.className     = 'annotation-pill';
                pill.style.gridRow = '2';
                pill.style.gridColumn = `${lo + 2} / ${hi + 3}`;
                pill.textContent = a.text;
                pill.title       = a.text + '  —  click to edit';
                pill.addEventListener('mousedown', e => e.stopPropagation());
                pill.addEventListener('click', e => {
                    e.stopPropagation();
                    editAnnotation(a.id);
                });
                grid.appendChild(pill);
            }
        });
    }

    // ===================== Build / rebuild grid =======
    // The chart is N measure blocks stacked vertically. Each block is its
    // own 6-row CSS Grid (counts, annotations, lead-L, lead-R, follow-L,
    // follow-R) covering ticksPerMeasure() columns. The underlying cellState
    // stays a flat array — only rendering changes.
    function rebuildGrid() {
        root.innerHTML = '';
        for (let m = 0; m < numMeasures; m++) {
            root.appendChild(buildMeasureBlock(m));
        }
        renderAnnotations();
        updateButtonStates();
    }

    function buildMeasureBlock(measureIndex) {
        const TPM       = ticksPerMeasure();
        const startTick = measureIndex * TPM;
        const isFirst   = measureIndex === 0;

        const block = document.createElement('div');
        block.className = 'measure-block';

        const header = document.createElement('div');
        header.className   = 'measure-header';
        header.textContent = `Measure ${measureIndex + 1}`;
        block.appendChild(header);

        const grid = document.createElement('div');
        grid.className          = 'timeline-grid';
        grid.dataset.measure    = measureIndex;
        grid.style.setProperty('--ticks-per-measure', TPM);
        block.appendChild(grid);

        buildMeasureRows(grid, startTick, TPM, isFirst);
        return block;
    }

    function buildMeasureRows(grid, startTick, TPM, isFirstMeasure) {
        // --- Row 1: Counts header
        const corner = document.createElement('div');
        corner.className        = 'header-cell corner-label';
        corner.textContent      = 'Counts';
        corner.style.gridRow    = '1';
        corner.style.gridColumn = '1';
        grid.appendChild(corner);

        for (let i = 0; i < TPM; i++) {
            const subIndex = i % SUBDIVISIONS;
            const beatNum  = Math.floor(i / SUBDIVISIONS) + 1;

            const hc = document.createElement('div');
            hc.className        = 'header-cell';
            hc.style.gridRow    = '1';
            hc.style.gridColumn = (i + 2);

            if (subIndex === 0) {
                hc.textContent = beatNum;
            } else {
                const main = document.createElement('span');
                main.textContent = 'n';
                const sub = document.createElement('span');
                sub.className   = 'sub-label';
                sub.textContent = '(a swung)';
                hc.appendChild(main);
                hc.appendChild(sub);
            }
            if (subIndex === SUBDIVISIONS - 1) hc.classList.add('beat-line');
            grid.appendChild(hc);
        }

        // --- Row 2: Annotations
        const annLabel = document.createElement('div');
        annLabel.className        = 'annotation-label';
        annLabel.style.gridRow    = '2';
        annLabel.style.gridColumn = '1';
        annLabel.textContent      = 'Annotations';
        annLabel.title            = 'Drag across this row to label a range (a move, a lyric, a section…).';
        grid.appendChild(annLabel);

        for (let i = 0; i < TPM; i++) {
            const globalTick = startTick + i;
            const trig = document.createElement('div');
            trig.className        = 'annotation-trigger';
            trig.dataset.tick     = globalTick;
            trig.style.gridRow    = '2';
            trig.style.gridColumn = (i + 2);
            const subIndex = i % SUBDIVISIONS;
            if (subIndex === SUBDIVISIONS - 1) trig.classList.add('beat-line');
            trig.addEventListener('mousedown', e => onAnnMouseDown(e, globalTick));
            trig.addEventListener('mouseenter', () => onAnnMouseEnter(globalTick));
            grid.appendChild(trig);
        }

        // --- Rows 3-6: Foot rows (lead-left, lead-right, follow-left, follow-right)
        TRACKS.forEach((track, ti) => {
            const rowNum     = 3 + ti;
            const role       = roleOf(track);
            const side       = sideOf(track);
            const isLastLead = track === 'lead-right';

            const label = document.createElement('div');
            label.className        = `track-label track-${track}`;
            if (isLastLead) label.classList.add('role-divider-bottom');
            label.title            = 'Click to toggle whether this foot has weight at the start of the bar';
            label.style.gridRow    = rowNum;
            label.style.gridColumn = '1';

            const name = document.createElement('span');
            name.className = 'foot-name';
            const roleEl = document.createElement('span');
            roleEl.className   = 'foot-role';
            roleEl.textContent = role === 'lead' ? 'Lead' : 'Follow';
            const sideEl = document.createElement('span');
            sideEl.className   = 'foot-side';
            sideEl.textContent = side === 'left' ? 'Left' : 'Right';
            name.appendChild(roleEl);
            name.appendChild(sideEl);

            const tag = document.createElement('span');
            tag.className   = 'start-tag';
            tag.textContent = 'start';

            label.appendChild(name);
            label.appendChild(tag);
            label.addEventListener('click', () => toggleStartWeight(track));
            // Only the first measure's label shows the START indicator,
            // because "starting weight" describes the state before count 1
            // of the whole chart. Any measure's label can still toggle it.
            if (isFirstMeasure && startWeight[track]) label.classList.add('starts-with-weight');
            grid.appendChild(label);

            for (let i = 0; i < TPM; i++) {
                const globalTick = startTick + i;
                const cell = document.createElement('div');
                cell.className        = 'cell';
                if (isLastLead) cell.classList.add('role-divider-bottom');
                cell.dataset.tick     = globalTick;
                cell.dataset.track    = track;
                cell.style.gridRow    = rowNum;
                cell.style.gridColumn = (i + 2);

                const subIndex = i % SUBDIVISIONS;
                if (subIndex === SUBDIVISIONS - 1) cell.classList.add('beat-line');

                cell.addEventListener('mousedown',  e => onCellMouseDown(e, track, globalTick));
                cell.addEventListener('mouseenter', () => onCellMouseEnter(track, globalTick));
                cell.addEventListener('mouseleave', e => onCellMouseLeave(e, track));

                grid.appendChild(cell);

                const s = cellState[track][globalTick];
                if (s) applyState(track, globalTick, s);
            }
        });
    }

    function updateButtonStates() {
        const btn = $('#fm-remove-measure-btn');
        if (btn) btn.disabled = numMeasures <= 1;
    }

    // ===================== Hide Lead / Follow =========
    // View-only toggles — these do NOT touch cellState, undo history, or
    // exported data. They just collapse the matching rows visually.
    let leadHidden   = false;
    let followHidden = false;

    function toggleHideLead() {
        leadHidden = !leadHidden;
        updateVisibility();
    }

    function toggleHideFollow() {
        followHidden = !followHidden;
        updateVisibility();
    }

    function updateVisibility() {
        root.classList.toggle('hide-lead',   leadHidden);
        root.classList.toggle('hide-follow', followHidden);

        const lBtn = $('#fm-hide-lead-btn');
        const fBtn = $('#fm-hide-follow-btn');
        if (lBtn) {
            lBtn.textContent = leadHidden   ? 'Show Lead'   : 'Hide Lead';
            lBtn.disabled    = !leadHidden   && followHidden;
        }
        if (fBtn) {
            fBtn.textContent = followHidden ? 'Show Follow' : 'Hide Follow';
            fBtn.disabled    = !followHidden && leadHidden;
        }
    }

    // ===================== Measures ===================
    function addMeasure() {
        pushUndo();
        numMeasures++;
        const extra = ticksPerMeasure();
        TRACKS.forEach(t => {
            cellState[t] = cellState[t].concat(new Array(extra).fill(null));
        });
        rebuildGrid();
    }

    function removeMeasure() {
        if (numMeasures <= 1) return;
        pushUndo();
        numMeasures--;
        const T = measureTicks();
        TRACKS.forEach(t => {
            cellState[t] = cellState[t].slice(0, T);
        });
        // Truncate annotations that extend into the removed range; drop those entirely outside.
        for (let i = annotations.length - 1; i >= 0; i--) {
            if (annotations[i].startTick >= T) {
                annotations.splice(i, 1);
            } else if (annotations[i].endTick >= T) {
                annotations[i].endTick = T - 1;
            }
        }
        rebuildGrid();
    }

    // ===================== Clear ======================
    function clearGrid() {
        pushUndo();
        const T = measureTicks();
        TRACKS.forEach(t => {
            for (let i = 0; i < T; i++) cellState[t][i] = null;
            setStartWeight(t, false);
        });
        annotations.length = 0;
        rebuildGrid();
    }

    // ===================== Import / Export ============
    function exportFile() {
        const data = {
            version:         2,
            beatsPerMeasure: BEATS_PER_MEASURE,
            subdivisions:    SUBDIVISIONS,
            roles:           ROLES,
            sides:           SIDES,
            numMeasures,
            startWeight:     {},
            cells:           {},
            annotations:     annotations.map(a => ({ ...a })),
        };
        TRACKS.forEach(t => {
            data.cells[t]       = cellState[t].slice();
            data.startWeight[t] = startWeight[t];
        });
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url  = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        a.download = `feet-music-${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function triggerImport() {
        const input = $('#fm-import-input');
        if (input) input.click();
    }

    function handleImportSelection(input) {
        const file = input.files && input.files[0];
        if (file) importFile(file);
        input.value = ''; // allow re-importing the same file
    }

    function importFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const raw = JSON.parse(e.target.result);
                const data = migrateImportedData(raw);
                if (typeof data.numMeasures !== 'number' || data.numMeasures < 1) {
                    throw new Error('Missing or invalid numMeasures.');
                }
                if (data.beatsPerMeasure !== BEATS_PER_MEASURE || data.subdivisions !== SUBDIVISIONS) {
                    throw new Error('File uses a different beats/subdivisions configuration.');
                }
                if (!data.cells) throw new Error('Missing cell data.');
                const T = data.numMeasures * ticksPerMeasure();
                for (const t of TRACKS) {
                    if (!Array.isArray(data.cells[t])) {
                        throw new Error(`Missing cell data for "${t}".`);
                    }
                    if (data.cells[t].length !== T) {
                        throw new Error(`Cell array length for "${t}" does not match numMeasures.`);
                    }
                }
                const validStates = new Set([null, 'weight', 'tap', 'slide']);
                TRACKS.forEach(t => {
                    for (let i = 0; i < T; i++) {
                        if (!validStates.has(data.cells[t][i])) data.cells[t][i] = null;
                    }
                });

                const incomingAnns = (data.annotations || []).filter(a =>
                    typeof a === 'object' && a !== null
                    && typeof a.text === 'string'
                    && Number.isInteger(a.startTick) && Number.isInteger(a.endTick)
                    && a.startTick >= 0 && a.endTick < T && a.startTick <= a.endTick
                ).map(a => ({
                    id:        Number.isInteger(a.id) ? a.id : (nextAnnotationId++),
                    startTick: a.startTick,
                    endTick:   a.endTick,
                    text:      a.text,
                }));
                incomingAnns.forEach(a => {
                    if (a.id >= nextAnnotationId) nextAnnotationId = a.id + 1;
                });

                const newCells = {}, newStart = {};
                TRACKS.forEach(t => {
                    newCells[t] = data.cells[t].slice();
                    newStart[t] = !!(data.startWeight && data.startWeight[t]);
                });

                pushUndo();
                restoreState({
                    numMeasures: data.numMeasures,
                    cells:       newCells,
                    startWeight: newStart,
                    annotations: incomingAnns,
                });
            } catch (err) {
                alert('Could not import file: ' + err.message);
            }
        };
        reader.onerror = () => alert('Could not read file.');
        reader.readAsText(file);
    }

    // v1 files had a single dancer with cells.left / cells.right and
    // startWeight.left / startWeight.right. Migrate them onto the lead so the
    // chart is preserved; follow rows come in empty.
    function migrateImportedData(data) {
        const isV1 = (data.version === 1 || data.version === undefined)
            && data.cells && Array.isArray(data.cells.left) && Array.isArray(data.cells.right);
        if (!isV1) return data;
        const T = (data.numMeasures || 1) * ticksPerMeasure();
        return {
            ...data,
            version: 2,
            cells: {
                'lead-left':    data.cells.left.slice(),
                'lead-right':   data.cells.right.slice(),
                'follow-left':  new Array(T).fill(null),
                'follow-right': new Array(T).fill(null),
            },
            startWeight: {
                'lead-left':    !!(data.startWeight && data.startWeight.left),
                'lead-right':   !!(data.startWeight && data.startWeight.right),
                'follow-left':  false,
                'follow-right': false,
            },
        };
    }

    // ===================== Wire up UI controls ========
    function bind(id, evt, handler) {
        const el = $(id);
        if (el) el.addEventListener(evt, handler);
    }
    bind('#fm-add-measure-btn',    'click',  addMeasure);
    bind('#fm-remove-measure-btn', 'click',  removeMeasure);
    bind('#fm-hide-lead-btn',      'click',  toggleHideLead);
    bind('#fm-hide-follow-btn',    'click',  toggleHideFollow);
    bind('#fm-export-btn',         'click',  exportFile);
    bind('#fm-import-btn',         'click',  triggerImport);
    bind('#fm-print-btn',          'click',  () => window.print());
    bind('#fm-clear-btn',          'click',  clearGrid);
    bind('#fm-import-input',       'change', (e) => handleImportSelection(e.target));

    // ===================== Keyboard (scoped) ==========
    // The widget claims keyboard focus when clicked, and the undo shortcut
    // only fires while focus is inside it. That keeps the host site's ⌘Z
    // (e.g. text editing) unaffected.
    app.tabIndex = -1;
    app.addEventListener('mousedown', () => {
        // Refocus the widget for any click inside it that isn't already
        // landing on a focusable element. This is what lets ⌘Z reach us
        // after the user interacts with cells, drags, etc.
        if (!app.contains(document.activeElement) || document.activeElement === document.body) {
            app.focus({ preventScroll: true });
        }
    });
    document.addEventListener('keydown', (e) => {
        const within = app.contains(e.target) || app.contains(document.activeElement);
        if (!within) return;
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        const mod = e.metaKey || e.ctrlKey;
        if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            undo();
        }
    });

    // Mouseup is global — the user might release the mouse outside the grid
    // (e.g. drag past the end of a measure). Handlers themselves no-op when
    // there's no active gesture, so this is safe alongside host listeners.
    document.addEventListener('mouseup', () => {
        onCellMouseUp();
        onAnnMouseUp();
    });

    // ===================== Init =======================
    rebuildGrid();
    updateVisibility();
})();
