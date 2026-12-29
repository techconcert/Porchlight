# Release 17 results

Release 17 brought Generate Town in every world, My towns (saves on the device) and the zoom from the map into a town. It was then tested by a swarm of 50 scripted testers (#243). All 4500 sessions were played, and the bugs found on the way were fixed while the run went on.

## What the testers do

The testers are scripts, not people. They play the real game in a browser with real mouse, touch and key input. Their habits are data in `e2e/swarm-testers.mjs`. The checks are in `e2e/swarm.mjs`.

Each tester plays each of the nine worlds 10 times. That is 4500 sessions. The rounds differ in screen size, starting town, hour, weather and season.

| Group | Testers | Actions a session | What they do |
|---|---|---|---|
| casual | 12 | 9 | Tap about, move the view, follow residents, take photos, open menus, save a first town |
| builder | 10 | 18 | Dense blocks, towers, long streets, hills, rivers, bridges, story props, several saved towns |
| breaker | 10 | 16 | Very fast input, two fingers, damaged codes and saves, full or blocked storage, reloads, lost graphics, odd names, world hopping |
| inspector | 8 | 7 | Close and far views, zoom limits, every weather and season, text and panels at every size, night |
| perf | 6 | 7 | Packed towns, the same town again and again, 4x speed in rain, world changes |
| critic | 4 | 16 | First minute, town life, surprises, a calm evening. Their pictures are judged |

Some things are checked as they happen: errors in the console, a tap that does nothing, a camera move that builds, text that is cut off, panels off the screen, touch buttons that are too small, and a town that is lost.

Every session ends with more checks:

- The game still draws and the clock still moves.
- At most 160 draw calls and 1.0M triangles.
- The pointer on a roof picks that building.
- No broken numbers in the models, no floating parts, no open roofs.
- Residents and cars are on legal ground and are not stuck.
- The town's code loads the same town.
- The autosave brings the town back after a reload.
- Some perf testers also check that memory does not keep growing.

The game is not drawn while the testers play, except for pictures. A frame takes about a second without a graphics card.

## How to run it again

```
node e2e/swarm.mjs                                     # the whole run; it can be stopped and started again
TESTERS=1-50 WORLDS=bay,kelp ROUNDS=1-10 node e2e/swarm.mjs
TESTER=17 WORLD=kelp ROUND=3 node e2e/swarm.mjs        # replay one session (VERBOSE=1 prints each action)
node e2e/swarm.mjs selftest                            # break things on purpose and see that the checks notice
node e2e/swarm.mjs report                              # sum up a run
node e2e/swarm.mjs sheet world=kelp                    # contact sheets (also tester=17 or group=critic)
```

Results go to `/tmp/w/swarm` (`OUT=` changes it). `CHROME_PATH` picks the browser. A replay makes the same choices, but timing can differ on another machine.

## Bugs found and fixed

All of these GitHub issues are closed.

| Issue | What was wrong | What was done |
|---|---|---|
| #245 | The game did not start when the browser blocked storage | Storage is read and written safely. The game plays on |
| #246 | On touch, the tap that closed the menu also built | That tap only closes the menu |
| #247 | Dense and some ordinary towns drew more than 1.0M triangles | Less detail far away, set by a triangle budget. Towns packed to the edge by hand can still go over |
| #248 | The toolbar ran off the screen at 768 px wide | The toolbar fits |
| #249 | A glaring white and yellow patch hung over the Bay by day | The lighthouse beam follows the clock and is soft |
| #250 | A full Red Dust town drew up to 6 million triangles | Full towns draw their closest blocks in less detail |
| #251 | Cars seemed to stand off the road | The check was wrong: a car in its garage door is on legal ground |
| #252 | The autosave took very long in full towns | The save is written at once, and before the page closes. Full towns rebuild faster |
| #253 | Floating awnings, leaves and other parts in Wildwood and the Bay | The parts rest on what holds them |
| #254 | Night and fog were too dark | Brighter nights and a thin blue night fog |
| #255 | Editing a full Kelp Hollow or Red Dust town froze the game and used much memory | Buildings are built in pieces. An edit rebuilds only its surroundings |
| #256 | Some Kelp Hollow towns were lost after a reload | They load. A save that cannot be read is kept, not deleted |
| #257 | The game stopped when a car lost its parking spot while pulling in | The car fades out and takes another spot |
| #258 | Glaring hover box, visible rain box, white water, floating trees | A soft hover tint, a wider rain box, soft water at dawn and dusk, the island rock and leaves repaired |
| #259 | Pointing at a building picked the ground behind it in Kelp Hollow, Palm Oasis and Red Dust | The pointer hits these buildings |
| #260 | Cloudrest grass showed through the wall beside windows on twisted houses | The window trim is kept |
| #261 | A generated Cloudrest town could not be opened again after its islands were edited | New saves open, and so do the old broken ones. Some Release 16 codes open with small differences |
| #262 | On touch, the spot that glowed was not the spot built on when the view moved under the finger | The spot is picked once, as the finger lands. Not tried on a real phone |
| #263 | A Palm Oasis town lost a story prop (the camel race) when opened again | Where a prop stands no longer depends on the order they were put up. A town already opened and saved again has lost it |
| #264 | Hard-edged ground patches on snow, and a cloth-like pattern in winter ground | Soft worn ground, snow on site objects and props, snow drifts and dunes without the pattern |
| #265 | Story props could stand across a stream, road or building | A new prop keeps off them by all it covers. Older towns keep their props where they stand |
| #266 | A small spike poked out of Hearthmoor keep roofs | The hidden little roof is not drawn |
| #267 | Residents walked through houses on the way to some work spots | No walk out to a work spot goes through a house or a river |
| #268 | Black lane edges in Kelp Hollow and Red Dust, and a black band across low portholes | The kerb beside open ground is near the sidewalk's colour, and the hidden stilt frame is gone |
| #269 | On a phone held sideways, name labels covered the tools and the tool column was too wide on the smallest screens | Labels and notes go in the free space between the panels and cards, also when a card opens later. Not tried on a real phone |
| #270 | Opening a town code of another world could leave you where you were | The switch to the other world is no longer cut off |
| #271 | In large Red Dust and Palm Oasis towns, some windows were buried in the wall | Windows and doors stand on the wall as each detail level draws it |

Lessons:

- A town's code must load the same town after every edit, not only for towns as generated.
- The pictures found faults that the numeric checks missed.

## Results

`node e2e/swarm.mjs report` prints these numbers. A finding is not always a bug. A slow or busy machine can cause some of them.

| What | Result |
|---|---|
| Sessions run | 4500 of 4500: 50 testers, 9 worlds, 10 rounds. About 54,900 actions in 100 hours of play |
| Sessions per world | 500 |
| Sessions per group | casual 1080, builder 900, breaker 900, inspector 720, perf 540, critic 360 |
| Load time, median and worst | 3.6 to 4.2 s, worst 9.1 s (Cloudrest) |
| Unit tests, type check, build | 892 unit tests in 134 files pass, type check and build are clean, the testers' own self-test passes 30 of 30 |

The game changed during the run, so the early sessions tested older code than the late ones. 18 sessions that were cut off (a crashed or timed out browser) were played again.

| Findings | Whole run (4500) | Last 1000 sessions |
|---|---|---|
| Over the triangle or draw call limit | 114 | 12 |
| Pointer picks another cell than the building under it | 31 | 1, a berry bush beside the middle of its cell: no fault |
| Floating or broken parts | 25 | 0 |
| Panels over each other | 13 | 4, fixed after them (#269) |
| Autosave slow | 9 | 0 |
| Car or resident off the road | 7 | 0 |
| Action failed, or a tap did nothing | 10 | 1, the tap built on the dome in front: no fault |
| Town lost after a reload | 4 | 0 |
| Town code gave another town | 4 | 0 |
| Text cut off | 3 | 0 |
| A camera move built or removed something | 3 | 1, a second finger that arrived late on a slow machine: no fault |
| Memory growth, script fault, console error | 4 | 0 |

Most triangles in the last 1000 sessions (the limit is 1.0M):

| World | Towns packed full | Other towns |
|---|---|---|
| Porchlight Bay | 755k | 933k |
| Hearthmoor | 1,090k | 964k |
| Frostfjord | 1,071k | 849k |
| Lantern Valley | 838k | 973k |
| Palm Oasis | 826k | 941k |
| Cloudrest | 909k | 763k |
| Red Dust Outpost | 940k | 912k |
| Kelp Hollow | 1,065k | 913k |
| Wildwood | 1,132k | 934k |

Before the fixes the worst were 6.0M (a full Red Dust town) and 1.3M (an ordinary Wildwood). One Bay town drew 165 calls right after Generate Town, against a limit of 160.

Known:

- Generate Town has one long frame.
- Entering Kelp Hollow has one long frame.
- All times were measured on a busy machine without a graphics card. They say little about a real computer or phone.

## Fun review, Release 17

Claude's own judgement from the critics' pictures of all nine worlds (rounds 1 to 5, and a sample of rounds 9 and 10) and the session logs. No person played, so take the scores as a sorted list, not a measurement. 1 to 10.

| World | First minute | Building | Life to watch | Surprises | Calm | Come back | Best moment | Dullest moment |
|---|---|---|---|---|---|---|---|---|
| Porchlight Bay | 6 | 9 | 8 | 7 | 9 | 8 | Lit windows over a wet street at night | The first house is a speck on a wide island |
| Hearthmoor | 6 | 8 | 8 | 7 | 9 | 8 | A stone keep over thatched roofs in autumn | Mud and grass share one colour from far away |
| Frostfjord | 7 | 8 | 7 | 7 | 9 | 8 | Snowy firs round a turf roof at dusk | Few people outside in the large white areas |
| Lantern Valley | 7 | 9 | 8 | 7 | 10 | 9 | Ducks on the canal below curved roofs at sunset | Roofs hide the life from above |
| Palm Oasis | 6 | 8 | 8 | 7 | 8 | 7 | Torch light on mud walls in the evening | Empty sand, grey at night |
| Cloudrest | 8 | 9 | 8 | 9 | 9 | 9 | Rope bridges and balloon docks between islands | Far islands look alike |
| Red Dust Outpost | 5 | 7 | 7 | 7 | 7 | 7 | Rovers and a silver dome in low light | An empty start: dots on brown ground |
| Kelp Hollow | 6 | 9 | 9 | 9 | 9 | 9 | Looking into the glass domes at people at home | From far away the town sinks into the blue |
| Wildwood | 7 | 7 | 9 | 9 | 10 | 8 | Meeting a deer at its own height | Dens are hard to find under the trees |

The pattern is the same everywhere: the game is at its best close to the ground and at its weakest in the first minute, because the desktop camera starts far away. Phones start closer and do better.

### Ideas to choose from (not built)

1. Start closer on large screens, or glide in on the first house.
2. A street view button that puts the camera at eye level.
3. Big solid blocks open up into courtyards by themselves.
4. A gentle hint towards the first resident, animal or surprise in a new town.
5. A little more life outside in Frostfjord and on the open sand of Palm Oasis and Red Dust.

## Not checked

- A real graphics card.
- Real phones: speed, heat, battery, touch in the hand.
- Safari.
- The iPhone and Android app builds.
- A screen reader.
- Waterfalls at dawn.
- Whether it is fun. No person has played and judged it.

Known and left as they are:

- Kerbs in Kelp Hollow end square.
- At the closest zoom and lowest tilt the camera can end up inside a house. Nothing keeps it out, in this release or before.
- Blocks packed solid merge into one large plain roof.
- Older towns keep badly placed props where they stand.
- A town that lost a prop to the camel race bug (#263) and was saved again has still lost it.
- The Bay sandcastle and the Cloudrest cloud pier have no fitting spot in a few generated towns (1 and 4 of 20).

Older results: frame times and phone checks are in [r16-results.md](r16-results.md), visual scores in [baselines.md](baselines.md).
