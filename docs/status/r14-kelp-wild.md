# R14 Kelp Hollow and Wildwood polish (#200, branch r14-wild-1)

## Kelp
- Star shading on deck tops: Kelp only (`under` in render/scene.ts) uses a 3.2x shadow normalBias and bias -0.0009 (Bay stays 1.5x / -0.0004; parity 30/30).
- Bubbles (render/domes.ts): domes 0.8 of the cell width high, rim is a circle (square-to-disc map, no corner flares), pods and big bubbles larger (0.5 / 0.42 of the cell), brighter fresnel rim and more opaque edge. Floor was wound facing down (lit from below, dark): fixed, now a round fan lifted 7 cm over the deck.
- Portholes (bay/kit/walls.ts): glass and rim 2 to 3x lower, so no sliver edge-on.
- Subs, scooters, divers (kelp/mobility.ts, residents.ts): more segments, orange scooter diver with yellow tank and fins, blue canopy crew (no inner figures), lighter canopy dome.
- Perf kelp QUICK: max 138 calls, 957k tris.

## Wildwood
- Tris: berries, acorns and pool stones are half domes (not full balls), fewer in the mid tier; far-tier ferns lighter. Frames far 850k/889k, mid 928k/931k (was 995k). Mid at the street camera is ~960k in my sample.
- Reeds: soft clumps of 9-12 varied, bent blades with a cattail (bank dressing in bay/kit/ground.ts, `reedClump` in wildwood/kit/mound.ts for holts and fishing pools).
- Owl: folded wings are three layered tapered leaves (flight feathers, wing, coverts) instead of blobs.
- Beehive tree: trade weight 0.6 -> 1.5 and a green affinity; it now appears on seed 7 (shot w-home-hive-day).
- Animal audit (e2e/r14-animals.mjs, one game day seed 7, headless sim): no stuck animals (30 s still), no tree hits, no water steps, no height jumps; the only teleport is a badger leaving by a drive handoff at 18.90 (33 m jump, one event, not fixed). Heights vs vertex ground vary because slopes are sampled at the nearest vertex (float up to 0.27, sink to -0.98 are vertex distances, not visible).

## Zoom check
6 distances (1.6, 3.5, 8, 18, 40, 90) x day/night x landscape/portrait: all 48 shots read (e2e/r14-zoom.mjs). No holes or z-fighting seen. Notes: Kelp night close view shows a faint dome seam, kelp far view fog fades to dark blue; Wildwood terrain still shows faceted hill silhouettes (shared TERRAIN_SEG).
