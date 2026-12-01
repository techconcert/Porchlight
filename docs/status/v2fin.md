# v2fin status log (#32, #30, #31)
- 2026-12-01 12:07 started; read code and issues. Beginning #32 toolbar.
- 12:09 #32 done (icons, order, picker visibility, README, e2e/v2-toolbar.mjs); tests 217 green; committing. Next #30.
- 14:04 resumed; #30 geometry exists (appendStilts works), debugging why posts not in meshes; new feedback: closed rounded soffit with coping, timber frame (posts, perimeter beam, knee braces), bridge case, terrace bleed fix as separate commit, e2e shots into docs/qa/, push after commits.
- 14:09 #30 stilts: soffit with coping, dark timber posts/beams/knee braces (bridge case hangs beam on neighbour wall), tiers T1/T2 simplified; tests 220 green; committing. Next: terrace bleed (own commit), then #31.
- 14:16 terrace bleed fixed (mortar bed runs under the tall wall; the hairline to the meadow was the cause), shots docs/qa/v2-stilts-*.png, e2e/v2-stilts.mjs; tests 221 green; committed. Push was denied by the permission classifier, so nothing is pushed. Next #31 generate.
- 14:25 stilts round 2: posts at every outline cell centre, continuous dark girder under the coping band, knee braces on every arm, no post through a wall; shots house/house-low/house-wide/house-far/bridge in docs/qa; committing. Next #31.
- 14:29 #31 done: generator, Generate button, tests (226 green), shots docs/screenshots/v2-generate-{a,b}.png; frames far 9.9 ms / mid 11.4 / street 11.5 (software GL, DSF 2), 64 calls, 284k tris street. Committing.
- 14:39 stilts cap: a storey with a gap above gets corner state 1 and a terrace deck (reuses terraceCorner), posts stand on it on a stone foot; tests 228; shots house/house-far/bridge re-shot; committing, not pushing.
