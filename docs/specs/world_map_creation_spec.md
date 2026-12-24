# World map creation spec

How the "choose a world" map was made, and how to remake or extend it when expansion worlds arrive. Written so that somebody with no history of the project can start from this file alone.

- **What it is:** the first screen after the splash. One painted picture of a single land in which every playable world has its own place. The player taps a place, reads one sentence and presses Play. There are no cards, tiles or scrolling.
- **Where it came from:** Release 15, issues #218 (choosing) and #219 (the picture), December 2026.

## 1. Quick start: adding one world

1. Read sections 2 to 5 of this file.
2. Decide where the new land goes (section 6) in **both** pictures, landscape and portrait.
3. Write the world's sheet: five things that make it recognisable without text, its palette, its never-list (section 4).
4. Run the refinement loop (section 8) with a painter for each picture and one reviewer. The other worlds stay as they are, except where they must move.
5. Export, set the positions, run the checks (sections 9 and 10).
6. Show the user both pictures in the real screen at phone, tablet and desktop size, and get a yes before release.

One world added to the existing painting takes one or two rounds. A whole new style takes a competition of designs first (section 7).

## 2. What the user decided

These are decisions, not suggestions. Change them only when the user says so.

| Decision | Reason |
|---|---|
| One unified land, no tiles or cards | "Something where they feel like part of the same world" |
| A painted **2D** map, not a render of the game's 3D models | A 3D render was made and rejected: buildings too large and ugly at that angle. "It needs to feel a bit more 2d than 2.5 / iso" |
| The **autumn map** style (section 3) | Chosen from ten finished designs |
| No border or frame, and no round window round the planet | Both were disliked in the runner-up, a travel map |
| Not cut paper, felt or another craft material | "Would only make sense if the whole game had that style" |
| Kelp Hollow must be seen **under** the water surface | The first version looked as if it stood above the sea |
| A separate portrait picture; no scrolling in any direction | A landscape picture does not work on an upright phone |
| Quality of at least 9 out of 10 from a very critical reviewer | The user's bar for this screen |
| One readable sentence per world, no corner icon, no "Free" badge | Earlier card texts were cut off |

The user's own reference picture is in issue #219. It gives the spirit (one land, many towns, planet in a starry corner). Never trace it, paste it or copy its layout exactly.

## 3. The style

**In one sentence:** a hand-painted autumn picture map of one island, seen the way old picture maps are: the land from above, every building and tree from the front.

- **Point of view.** Ground is a plane tipped towards the viewer. Houses, trees, people and animals stand upright and show their front only. A roof may show its slope. No side walls, no isometric blocks, no perspective vanishing point.
- **Scale.** A cottage is 40 to 60 px wide in the 1920x1080 landscape picture, a landmark (keep, pagoda, lighthouse, windmill) about twice as tall as a cottage. People are 14 to 18 px. In portrait everything is about 1.5 times larger and each town has fewer houses.
- **Towns.** 7 to 14 small buildings in two or three tight groups along a lane or round a square. Roofs overlap. At least five different houses per town. Open, quiet land between towns.
- **Light.** One soft light from the upper left. Soft shadows fall to the lower right, on land only.
- **Colour.** Warm olive and straw land, rust, orange and gold trees, teal sea with pale foam, cream walls, deep violet night in the planet's corner, green aurora over the snow. Each world has its own accent (section 4), but all share the same warm glaze.
- **Surface.** Painterly: broken colour patches, dry-brush grass, fine grain. No flat vector fills larger than a house, no visible texture tiles, no airbrushed glow round coasts.
- **Transitions.** Lands melt into each other: snow breaks up into meadow, meadow dries into sand, meadow darkens into forest. Never a straight seam.
- **Water.** Rivers start narrow in hills, meander, widen and open into the sea between two banks. Coast has one crisp foam line and a softer second one.
- **Calm.** Every world keeps one empty place of about 230x60 px for its name label. A third of the picture is calm.
- **No text in the picture.** Names are drawn by the game, so they can be translated and read aloud.

### Under water

A cutaway, not a view from above:

1. A strip of normal sea surface with a boat and a snorkelling diver.
2. **One** clear waterline across the whole bay: bright, wavy, with a thin glassy lip. The boat's hull and the diver's legs are visible below it.
3. Below it the colour falls from light turquoise to deep blue. Light shafts, caustics, bubbles that gather under the surface, distant rocks fading to blue.
4. Fish and a turtle swim in front of the glass habitats. Everything takes the water's tint; only the windows are warm.
5. Nothing pokes through the waterline.

Test: show only this part for one second. The answer must be "that is under water".

### Up in the sky and in space

Floating islands hang in the clouds in front of the far sea, with rock and roots below, waterfalls that end in mist, rope bridges between them. The red planet is a real ball in the starry corner, with shading on its lower right side. Its base stands firmly on the surface along the curve.

## 4. World sheets

Each world must be recognised without its name. Draw **all** the "must show" items and none of the "never" items.

| World (id) | Must show | Palette | Never |
|---|---|---|---|
| Frostfjord (`frostfjord`) | Snowy peaks, narrow fjord, bowed timber longhouses with crossed gables, turf roofs, longships with striped sails, spruces, drying racks | Snow white, slate, dark timber, red and blue sails | Glass, brick, modern boats, houses that look like round huts |
| Cloudrest (`cloudrest`) | Four or five floating islands, rope bridges, windmill, waterfalls, airship, balloons | Sky blue, cream, meadow green, terracotta | Legs or posts down to the ground, islands like flat plates |
| Red Dust Outpost (`reddust`) | Round red planet, silver domes and modules, solar panels, rover, astronauts, rocket | Rust red, silver, cobalt | Round frame, people without suits, a flat disc |
| Lantern Valley (`lantern`) | Curved dark tile roofs, pagoda, rice terraces built into a hill, canal with arched red bridge, blossom, paper lanterns | Charcoal, cream, blossom pink, jade | Torii gates, terraces like stacked plates |
| Hearthmoor (`hearthmoor`) | Golden thatch, one stone keep with battlements and flag, strip fields, sheep in wattle fences, village pond, cart | Straw, stone grey, olive | Glass windows, paved roads, second keep |
| Palm Oasis (`oasis`) | Pale mudbrick with flat roofs, turquoise pool, palms, dunes, camels, market awnings, water channel | Sand, turquoise, white, faded red | Minarets, mosques, snake charmers |
| Porchlight Bay (`bay`) | Coloured gabled cottages, stone quay with piers, sailing boats, red and white lighthouse | Pastels, warm brick, teal | Factories, cars at this scale |
| Kelp Hollow (`kelp`) | Under the waterline: glass habitats of different shapes with people inside, tubes, coral, kelp, turtle, fish, yellow submarine | Turquoise to navy, coral pink, warm windows | Anything above the surface, five equal snow globes in an X |
| Wildwood (`wildwood`) | Giant old trees in layers, clearing with falling light, stream, deer, bear, fox, owl on a branch, badger | Deep green, rust, gold | People, houses, ruins, animals as big as houses |

**For a new world, fill in the same four columns first.** Take the facts from `docs/visual-guide.md` (world sheets), `docs/specs/world-references.md` and the world's theme in `src/theme/<id>/`. If the world has no real-world reference yet, collect one before drawing.

## 5. The pictures

| | Landscape | Portrait |
|---|---|---|
| Core (all worlds inside) | 1920x1080 | 1080x2160 |
| Painted canvas with bleed | 2340x1440, core at (210, 180) | 1620x2160, core at (270, 0) |
| Used for | Desktop, phones and tablets held sideways, 4:3 | Phones and tablets held upright |
| Kept free for the game | Logo top left; panel at the bottom centre | Logo top left (90 px); worlds only between y 230 and y 1760, panel below |
| Smallest area per world | 200 px wide | 330x250 px |

**Bleed** is real painting past the edges (more sky, sea, cliff, seabed), so that no screen shape shows blurred or empty bands. Nothing important lives in it. All positions are in core pixels. The screen covers the window with the core and scales it down only as far as needed to show every name and the top of every land above the panel; on the wide picture also until the core's bottom edge is in the window, so the lands beside the panel are whole (phones held sideways). The bleed fills the rest, and the scale never goes so far that the painting stops covering the window.

Both pictures show the same land with the same drawings, light and colours. The portrait picture is composed again, not cropped.

### Files

| What | Where |
|---|---|
| Painting code | `scripts/worldmap/landscape/` and `scripts/worldmap/portrait/` (the next table) |
| Painted pictures | `node scripts/worldmap/render.mjs <folder>` writes `landscape.png` and `portrait.png` there (set `CHROME_PATH` as for `e2e/`; about a minute) |
| Pictures the game loads | `public/art/map.webp`, `public/art/map-portrait.webp` (only the needed one is loaded; aim under 700 kB each) |
| New pictures into the game | `node scripts/worldmap/export.mjs <folder with landscape.png and portrait.png>` (WebP under 700 kB each) |
| Positions of names, and a polygon round each land | `src/ui/worldmap.ts` |
| The screen itself | `src/ui/picker.ts` |
| Names and sentences | the world registry in `src/theme/registry.ts` |
| Screen checks | `e2e/r15-picker.mjs` |

The source files, under `scripts/worldmap/`. The portrait picture imports the drawing functions of `landscape/`, so a change there shows in both.

| File | What it draws |
|---|---|
| `landscape/main.ts` | Entry: the canvas with its bleed |
| `landscape/worlds.ts` | The wide layout: all nine places, Cloudrest's islands, the red planet, the bleed |
| `landscape/paint.ts` | Brush primitives, coast, rivers, land, sea, sky, trees' ground cover and clouds |
| `landscape/flat.ts` | Cottages, Lantern Valley houses and pagoda, trees, people, animals on farms, boats, vehicles, lighthouse, windmill, airship, fish |
| `landscape/houses2d.ts` | Thatched cottages, stone keep, Viking longhouses and longships, mudbrick houses, smoke |
| `landscape/beasts.ts` | Wildwood's wild animals |
| `landscape/kelp.ts` | Kelp Hollow under water (wide picture), glass habitats and coral |
| `landscape/terraces.ts` | Rice terraces |
| `landscape/range.ts` | The snow mountain range |
| `landscape/sprites.ts` | Cut-outs rendered from the game's own models |
| `portrait/main.ts` | Entry: the upright canvas |
| `portrait/scene.ts` | The order the upright picture is painted in |
| `portrait/land.ts` | Upright coast, rivers, land, sea and sky |
| `portrait/north.ts` | Frostfjord, Cloudrest and the placing of Red Dust |
| `portrait/planet.ts` | The red planet with its base |
| `portrait/mid.ts` | Lantern Valley, Palm Oasis, Hearthmoor, Porchlight Bay, Wildwood |
| `portrait/deep.ts` | Kelp Hollow under water |
| `portrait/kit.ts` | Draw queue, woods, fences, fields, footbridge, birds |
| `portrait/bleed.ts` | Scenery beside the core for wider screens |

The pictures are **drawn with code** (canvas 2D in Chromium, seeded random, no downloaded images or fonts). This keeps them original, free of licence questions and repeatable, and it lets a later world reuse the same trees, houses and water. Change the code and render again; never paint over the PNG.

## 6. Making room for more worlds

The land was composed for nine worlds. Do not squeeze the others evenly to fit a tenth; look for a place with its own character:

| New worlds | Suggestion |
|---|---|
| 1 | Use open space first: an island in the landscape sea on the right, or the north coast between Cloudrest and Red Dust. Something with its own medium (sky, space, sea, underground) needs no land at all. |
| 2 to 3 | One new island beside the main land, joined by a ferry route or bridge, plus one place in the sky or sea. |
| 4 or more | A second picture ("the other shore") with the same style and a clear way to move between the two. Ask the user first: more than about 12 places on one phone screen breaks the 44 px touch targets and the readable names. |

After placing it, check that names do not overlap at 360x640, that arrow keys still follow what the eye sees, and that a world which cannot be entered yet can be shown with light mist and a label.

## 7. Starting again with a new style: the competition

Use this only when the user wants a different look. It was run once for the current map.

1. **Brief.** One shared brief with the content list (section 4), the quality bar (section 8) and the technical rules (section 5).
2. **Ten designers**, each with one clearly different idea. The ten used: loose watercolour, painted autumn map, cut-paper diorama, old travel map, mid-century gouache, archipelago, blue hour with lit windows, sunrise panorama with cutaway sea, felt quilt, round world in space.
3. **A very critical reviewer** scores all of them and returns weak work with located fixes.
4. **At most five rounds** for each designer. If nothing passes after five, stop and show the user what there is.
5. **The user sees all ten**, on one sheet and one by one, with scores and one recommendation.

What it taught:

- Round 1 scores were 4.9 to 7.3, round 3 scores 7.7 to 8.8. The largest gains came from specific, located faults, not from new ideas.
- The user did not choose the reviewer's favourite. Always show all of them; the score measures finish, not taste.
- Judge at the size and shape of a real phone early. The need for a portrait picture was found late.

## 8. The refinement loop

### Who does what

| Role | Model | Job |
|---|---|---|
| Lead | Opus | Writes the brief, looks at every picture, decides, talks to the user. Does not write the painting code. |
| Painter, landscape | Sonnet | Owns the shared drawing functions and the landscape layout. |
| Painter, portrait | Sonnet | Owns the portrait layout, imports the shared drawings and does not edit them. |
| Reviewer | Opus, a fresh agent each round | Only judges. Never edits, never sees the painters' claims as proof. |

Practical rules: about 25 minutes per agent and round; at most two painters plus one reviewer at a time (rendering uses the processor heavily, and long parallel runs can reach the account's usage limit); painters do not use git, the lead commits after each round; every agent uses its own folder in `/tmp`, because shared names were overwritten.

### One round

1. Painters read the brief and the last review, and fix the points in order.
2. They look at their picture whole, at 200% in every world, and at phone size, at least two full loops.
3. The reviewer scores it and writes located fixes.
4. The lead looks at the picture too, adds or strikes points, and shows the user when something worth deciding has changed.

### Quality bar

Six scores from 1 to 10, each with evidence seen in the picture:

1. **Craft:** roofs, doors, windows, tree structure and animal anatomy are drawn properly. Nothing floats, is cut off, overlaps wrongly or repeats visibly.
2. **Scale:** small buildings, clear landmarks, generous land.
3. **Unity:** one light, one palette, one hand.
4. **Composition:** reads as a thumbnail, has calm places, every world is easy to find.
5. **Mood:** warm, cosy, full of small stories. Not stock art.
6. **2D feel:** a drawn map, everything seen from the front.

**Pass:** average 9 or more, nothing under 8, no fault visible at normal size.

### Faults that came back most often

Give this list to every painter. Each was found in several designs.

- Rivers that end in a flat cut, look like roads, or fold over themselves in tight bends.
- Paths that end in a rounded stub or run over house fronts.
- Rice terraces drawn as a stacked cake or floating stripes instead of steps in a hillside.
- Houses sprinkled evenly instead of standing in groups.
- Shadows of land trees falling on the sea.
- Objects without a foot on the ground: owls without a branch, piers beside the quay, boats on the beach, solar panels in the air.
- Pale ovals under animals that look like spotlights.
- The planet touching the desert. Leave a clear gap of sky.
- Glass habitats that repeat one room; people without heads or legs inside them.
- One house, tree or spring stamped many times.
- A soft blur halo round coasts and islands.
- Repair of one fault that quietly breaks a neighbour. Look at the whole picture again after each fix.

### What the five rounds taught

- Late rounds gain little (0.1 to 0.4 each). They pay off only as a short list of located repairs; a late rewrite of a whole area costs as much as it wins.
- End with a repair round that is proved by a difference image against the last picture: only the repaired places may differ.
- Paint the bleed as carefully as the core. Wide windows show it, and copied or stretched edges are seen at once.
- Rice terraces work when each step follows the hill's outline and has an earth edge and water. Mountains work as one range with light and shadow sides and a rocky foot, not as separate cones.
- Check names in the real screen, not in the painting: the screen moved four of the painters' name spots.

## 9. Prompts to reuse

Replace the parts in `<angle brackets>`. Give each agent the path of this file; do not paste it.

### Painter: add a world

```text
You are the painter of Porchlight's world map. Read docs/specs/world_map_creation_spec.md in full,
then open public/art/map.webp and public/art/map-portrait.webp and look at them closely. Section 5 lists the source files.
Task: add the world "<name>" (<id>) to the <landscape | portrait> picture at <place>, in exactly the
existing hand: same light, palette, line, scale and surface. Its sheet:
must show: <five items>; palette: <colours>; never: <items>.
Reuse the drawing functions in scripts/worldmap/; write new ones only for what this world alone needs,
with at least five different houses or dwellings. Give it a calm spot of 230x60 px for its name and
natural transitions to <neighbours>. Do not change other worlds except <list>.
Work loop: colour masses first, look; then objects; then light and transitions. Render and look at the
whole picture, at 200% crops of the new world and its neighbours, and at <390x844 | 844x390>, at least
two full loops. Fix the ugliest thing first. Check section 8's fault list before you finish.
Drawn with code only, deterministic, no text, no downloaded images. No git. About 25 minutes; always
keep a complete picture. Write to <output path>, and the world's area and name position in core
pixels to <json path>. Reply under 150 words: done, what you saw in the crops, weakest now.
```

### Painter: refinement round

```text
You are the painter of Porchlight's <landscape | portrait> world map, round <n> of at most <max>.
Read docs/specs/world_map_creation_spec.md sections 3, 4 and 8 and the review at <review path>.
Fix every point in order. A fix counts only when you have seen it in a 200% crop. Keep everything the
review calls good. Then look for faults of the same kind elsewhere in the picture before adding
anything new. No git. About 25 minutes. Write to <output path>.
Reply under 120 words: which points are fixed as seen in crops, which are not, weakest now.
```

### Reviewer

```text
You are the very critical art director of Porchlight's world map, the first screen of a paid game.
Read docs/specs/world_map_creation_spec.md (sections 2, 3, 4 and 8). Pictures: <paths>.
Previous round: <paths>. Previous review: <path>.
Look at each picture whole, at 200% crops of every world (make contact sheets with PIL in your own
folder), at 844x390, 390x844 and 768x1024 as the game crops them, and as a 480 px thumbnail.
First check each earlier fix: done, partly, not done. Then score the six criteria from 1 to 10 from
what you saw, not from what the painters say. PASS only at an average of 9 or more, nothing under 8,
no fault visible at normal size. Do not raise scores because it is a late round, and do not withhold
a pass that is earned. Check the user's decisions in section 2 one by one.
Write <review path>: scores, status of earlier fixes, what to keep, then at most 8 fixes ordered by
impact, each with a pixel area, what is wrong and what it should look like. You only judge: no edits,
no git. Final reply under 150 words.
```

### Designer in a competition of styles

```text
You are designer <nn> of ten for Porchlight's world map. Your idea: <style in one sentence>.
Read docs/specs/world_map_creation_spec.md sections 2, 4, 5 and 8 (ignore section 3, which describes
the current style). Make an option clearly different from the other nine: <the other nine in a line>.
The layout may be your own as long as each world is easy to tap. Work only in <folder>, write to
<output path>. Composition first, then objects, then light. About 30 minutes, at least six looks at
the picture. No git. Reply under 150 words: the idea, the strongest part, the weakest part.
```

### Putting a new picture in the game (Sonnet)

```text
Read docs/specs/world_map_creation_spec.md sections 5, 6 and 10. New pictures: <paths>, positions:
<json paths>. Export both to WebP (under about 700 kB each) into public/art/, update the positions in
src/ui/worldmap.ts (area and name spot of every world in both pictures, and the order for arrow keys),
add the world's sentence (60 characters at most) to the registry. Run the picker's unit tests and
e2e/r15-picker.mjs, look at every screenshot yourself and move names that cover a house or landmark.
```

## 10. Checks before release

- `e2e/r15-picker.mjs` passes at 360x640, 390x844, 667x375, 844x390, 932x430, 768x1024, 1024x768, 1400x880 and 2560x1080: every name visible in full, no overlaps, touch targets of at least 44 px, nothing scrolls, only one picture loaded.
- Names and the panel have a contrast of at least 4.5:1 over the picture.
- Selecting a world brightens exactly its land in both pictures.
- Mouse, touch, arrow keys with Enter, and a screen reader can each choose every world. Turning the phone keeps the selection.
- With reduced motion set, the zoom becomes a fade.
- No blurred or empty band on any of the sizes above.
- The user has seen the final pictures inside the real screen and said yes.

## 11. History

| Date | Step | Result |
|---|---|---|
| 2026-12-22 | Thumbnail tiles replaced by the idea of one land | Reference picture in #219 |
| 2026-12-23 | 3D render from the game's own models | Rejected: too large, wrong angle, too isometric |
| 2026-12-23 | Ten designs, three rounds, one reviewer | Sunrise panorama passed at 8.8; autumn map scored 7.8 |
| 2026-12-23 | User's choice | Autumn map, with the two changes in section 2 |
| 2026-12-23 | Refinement round 1 | Underwater cutaway and a portrait picture added. Scores (landscape / portrait) 8.1 / 7.8 |
| 2026-12-23 | Refinement rounds 2 to 5 | 8.4 / 8.1, then 8.5 / 8.5 in round 4 and 8.75 / 8.75 in round 5. The target of 9 was not reached within the five rounds the user allowed |
| 2026-12-24 | Last repairs | The faults in the final review repaired locally and checked with a difference image; not scored again |

Known weak spots, to repair first in the next round: the fjord in the portrait picture bends back sharply (the river needs redrawing), a few people are nearly as tall as doors, and on the smallest phones the name "Porchlight Bay" covers some cottages.

The nine designs that were not chosen are in git history on the branch `r15-map` (`scripts/worldmap/designs/`).
