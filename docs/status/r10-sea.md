# R10 sea: open sea, ferry and piers for Hearthmoor and Frostfjord

Branch r10-sea. Defects HM-D02, FF-D02, HM-D15, FF-D11 (docs/qa/r10-design-review.md).

## Built

| Defect | What |
|---|---|
| HM-D02 | `src/theme/hearthmoor/sea.ts`: stone beacon tower (courses of dressed stone, corbelled parapet with merlons, iron fire basket, no glass or beam), clinker rowing boat, clinker sailing boat with one square sail, the cog (round hull, castles fore and aft, one mast, red-striped sail, pennon), broad timber ferry barge (square sail, oars, cargo), thatched wattle-and-daub islet huts, grey-green North Sea (`surround.water` and the sky keys' water tint, `halo` colour). |
| FF-D02 | `src/theme/frostfjord/sea.ts`: beacon fire on a dry-stone cairn (timber mast, ladder, iron basket, woodpile), longships (clinker, curled dragon prow, shields along the rail, red and white striped square sail, oars), faering rowing boat, knarr ferry (broad hull, curled posts, striped sail, cargo), turf longhouses (gable horns), dark spruce-green islet trees. Sea was already steel (palette.sea). |
| HM-D15, FF-D11 | `Theme.piers?: PierLook` (`plain`, `crane`, `racks`, `boats`), read by `bay/kit/pier.ts`: no rails, heavy round piles with irregular slanted tops, rough planks with a butt seam in every board, thick mooring post at pier ends. HM: timber jib crane with rope, hook, hanging crate, a crate and a barrel at the foot. FF: fish-drying racks with split cod, a faering moored alongside. Ferry jetties use the same heavy piles (`theme/seashared.ts`). |

Engine side (all gated on optional fields, Bay output unchanged):
- `OpenSeaKit` gains optional `beacon` (`BeaconKit`: build, lampY, `fire`), `boat`, `cottage`, `halo`, `leaves`. `render/opensea.ts` calls them, falling back to the Bay builders.
- A beacon `fire` replaces glass lantern and sweeping beam with a flickering flame mesh (own material, scales on incommensurate sines, no allocation) and a soft additive glow sprite that fades in toward dusk. Draw calls: 6 (budget 6); the Bay stays 5.
- Boat, geometry and sail helpers moved to `render/seageo.ts` (`hull` gained optional clinker strakes, plus `sail`, `tube`, `rod`); opensea.ts re-exports `bake`, `tf`, `ball`, `sstep`.

## Not done
- Naust (boathouse) at the shore joint (FF-D11 "if feasible"): not built, the shore-joint cell has no free footprint without colliding with the road and sidewalk.
- Hearthmoor treadwheel (jib crane only). Boat LODs: the Bay's boats have none either.
- Islet hut roofs still read heavy from a low camera (rounded diamond roof, end faces visible).

## Shots
/mnt/project-files/r10/sea-fix/ (hm-*, ff-*): sea-beacon, sea-beacon-far, sea-beacon-night(-far), sea-islet, sea-boat0..3, sea-wide, island, pier, pier-low, pier-mid, pier-night, ferry. Harness: `e2e/r10-sea.mjs <world> [port] [seed] [sea,pier,ferry]`.
