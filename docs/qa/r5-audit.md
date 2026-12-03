# R5 visual audit (#64), Opus review

Harness: `node e2e/r5-audit.mjs <tag>` then `python3 e2e/contact-sheet.py <tag>`. Shots in docs/qa/r5-audit/<tag>/ (gitignored), contact sheets in its sheets/ folder.
Bar: Townscaper and similar cel-shaded cozy builders (Tiny Glade, Dorfromantik, Islanders), reference only; docs/style-reference/ for model quality.

## Baseline (2026-12-02, 372 shots, Release 4 main + nothing)
Scenes: empty island, dense town fixture, generated islands s3, s11, s12, s27. Zooms street, near, mid, far, roofs, plan, overview; noon for all, dusk and night for 12 subject/zoom pairs.

Findings, worst first:
1. Night and dusk turn sand, pale stone, banks and sidewalks pink to purple; night too dark and saturated. -> #87
2. Roofs: shingles read as blotchy noise up close; big merged roofs become lumpy mounds with spiky peaks at far zoom; red/brown oversaturated. -> #88
3. Plinth stones smear in patches at street zoom (user report confirmed in several shots). -> #63
4. River/coast banks: joints and off-palette pieces at close zoom (user report). -> #62
5. Flat terraces share the slate periwinkle, so towns read as a sea of flat pale-blue planes; light wells look like holes. -> #89
6. Faint triangle seam lines on open meadow. -> #90
7. Shallow sea band is a uniform halo around the island at overview. -> #91

What already holds up: generated towns at mid zoom (varied roofs, timber framing, crossings, kerbs), piers and stilt houses, river water, beach line at noon, trees.

Harness notes for the next run: plinth_closeup frames miss the plinth (camera lands on roofs); some street/near frames clip into roofs; no junction subject found; clock frozen, so no life in frame.

## Round 2 (r2, 372 shots on HEAD after #62 interim, #63, #87-#91)
Fixed and confirmed: no magenta at dusk/night, calm shingle courses, quiet terrace paving, no meadow lattice, organic shallow band, bank joints smooth at mid zoom, smooth asphalt.
New or remaining:
1. Curved shopfront plinths still show notched stones (dense_centre_street_h12). -> #63 reopened
2. Terrace edge rails read as black outline strokes at mid/far. -> #93
3. Very large merged roofs in the dense fixture still undulate slightly (residual of #88; generated towns fine).
4. Harness: plinth_closeup frames still land on roofs.

## Round 3 (r3, final, HEAD after #93 and the theme refactor)
372 shots, no script errors; tsc clean; vitest 55 files / 422 tests green. All round 1 and 2 findings hold fixed. Accepted residual: very large merged roofs in the dense fixture still undulate at far zoom (generated towns read clean); filed in docs/BACKLOG.md leftovers.
