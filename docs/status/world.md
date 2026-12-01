# World: trees (#16) and wildlife (#15)

- 2026-12-01 00:25 Part 1 code done: Tree tool (key 6) plants round, conifer, blossom in turn on free meadow (`canPlant` in town/props.ts); planted trees live in `World.planted` (a Map vertex to kind), feed `placeProps`, are forgotten when their vertex is built on, removed by Demolish or right-click, cleared by Reset map (new world). Tests green (164). Next: browser check of the tool, commit, then Part 2.
- 2026-12-01 00:55 Part 1 verified in browser (e2e/world-shots.mjs tree, docs/screenshots/world-tree-tool.png), build clean, 164+ tests green. Committing. Part 2 next.
