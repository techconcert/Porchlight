# World references: what each world really looks like and what its people do

User direction (2026-12-09): every world must look correct for its real place and era, with none of Porchlight Bay's technology or construction where it would not exist. Palm Oasis looks North African; Hearthmoor is truly medieval; Frostfjord is Viking. Residents need real work beyond walking to shops (tending the farm, hauling water, digging canals). The art style stays: cel-shaded, low-poly, procedural models, rounded edges, within the frame budget.

Real history and real engineering are the reference; designs are original, never copied from another game. Hex values are art-direction picks, not sourced facts. Facts marked (check) were not confirmed on a page we opened and must be verified before a build leans on them.

## Shared rules for every world

- Jobs need places. Each world defines work sites (fields, wells, canals, racks, farms) that the engine places on open land around the town; residents with a job spend their working hours there doing a visible act with a prop, instead of only walking into a shop.
- It's a game, not a museum (user, 2026-12-09). Accuracy matters most for what the world is built from and how it is built: materials, building forms, roofs, windows, streets and technology (no terraced concrete houses in a medieval village, no glass in a Viking hall). Fun flavour that is only loosely historical is fine: vehicles, trades and resident acts can bend (dog sleds in Frostfjord are fine). Each world's "never" list names the things that would break its look; a reviewer checks it on every screenshot round.
- Religious buildings stay out (no churches as landmarks, mosques, minarets, temples, shrines, torii; pagodas are allowed in Lantern Valley only, user 2026-12-16) unless the user decides otherwise. A bell or a call is fine as a sound. Tall landmark pieces are civic or defensive: towers, keeps, granaries, masts.
- Performance: new props are instanced and share materials; every new building keeps the three distance tiers; the budget of 160 draw calls and 1.0M triangles (`e2e/budget.mjs`) holds.

## Porchlight Bay

Anchor: a timeless North Atlantic fishing town (Lofoten and Nordic fiskevær as the model: boathouses, fish racks, merchants' stores, harbour). Its look is final and does not change.

Real jobs to add: inshore fishing from the harbour (handline, nets, early morning); lobster and crab pots hauled off the pier (creels with buoys); net mending on the quay or in a boathouse (netting needle, winter evenings); fish drying racks and a smokehouse (autumn and winter); boat building and painting on a slip (spring); bakery at dawn; allotments behind cottages (cabbages, potatoes); laundry lines on dry days; kelp gathering on the beach at low tide; harbour master and lighthouse keeper at dusk.

Sources: https://www.visitnorway.com/places-to-go/fishing-villages/ · https://www.lifeinnorway.net/history-of-lofoten/ · https://www.fjordnorway.com/en/inspiration/bracing-coastal-culture

## Red Dust Outpost (Mars, about the 2040s)

Anchor: a small government research outpost on Mars built mostly from Martian regolith, grounded in NASA CHAPEA / Mars Dune Alpha (ICON 3D-printed "lavacrete" habitat), the Mars Desert Research Station (two-deck cylinder, airlocks, GreenHab greenhouse), MOXIE oxygen from air, and NASA Fission Surface Power.

Look:
- Habitats are low and bunkered: 3D-printed regolith walls (naturally rounded, layered print lines), domes and short cylinders, with regolith heaped over them for radiation shielding. Few small windows, deep airlock porches with suit ports.
- Tall pieces: a stacked two-deck cylinder hab, a comms mast and dish, a weather mast. Never a city skyline.
- Greenhouses are sealed, translucent and glow at night; solar arrays in rows; a fenced fission reactor far from homes with a buried cable.
- Ground: rusty regolith with rocks and craters; paths are sintered or bagged regolith edged with low berms; the landing pad is a sintered ring with a blast berm.
- Sky: butterscotch-tan by day, BLUE glow around the sun at sunset, near-black night with two tiny moons (Phobos fast, Deimos slow). The sun is small. Dust storms dim the light and coat panels.
- Palette: printed regolith #B8A58C, regolith #9C6B4E, dust red #7E3F2B, hab white #EDEBE6, aluminium #C9CED3, solar panel #2B3A55, safety orange #C0583A, greenhouse glow #D8E8E0, sky #C9A27E.

Never: a ringed planet (Mars has none), blue daytime sky, open water, rivers, outdoor trees or grass, big glass domes, people outside without suits.

Real jobs and work sites: EVA geology at the crater rim (rock hammer, sample bags, morning); brushing dust off solar arrays (blower cart, dawn and after storms); tending hydroponic racks in the greenhouse (day); running the oxygen and propellant plant (ISRU hall, wrench and tablet); mining water ice at the ice pit and hauling it to the plant; printing and bagging regolith on new buildings at the print yard; rover maintenance in the garage bay; comms at the mast during the evening relay window; reading the weather mast at dawn; clinic duty in the medical bay.

Sources: https://www.nasa.gov/chapea/habitat · https://en.wikipedia.org/wiki/Mars_Desert_Research_Station · https://svs.gsfc.nasa.gov/11875 · https://www.jpl.nasa.gov/images/pia00917-color-variations-in-the-sky-at-sunset/ · https://www.nasa.gov/missions/mars-2020-perseverance/nasas-oxygen-generating-experiment-moxie-completes-mars-mission/ · https://www.nasa.gov/exploration-systems-development-mission-directorate/fission-surface-power/ · https://science.nasa.gov/mars/moons/facts/ · https://www.esa.int/ESA_Multimedia/Images/2025/10/Building_on_Mars_sustainable_radiation_shielding

## Kelp Hollow (shallow reef habitat village)

Anchor: real saturation-diving habitats scaled up into a village: Aquarius Reef Base (Florida, about 19 m deep, wet porch with a moon pool, steel hull, small round viewports) and Cousteau's Conshelf II (1963, two-storey house at 10 m). The village sits on a shallow reef where sunlight still reaches, so it stays colourful.

Look:
- Homes are pressure hulls: short cylinders and spheres on legs or ballast pads, painted pale and teal, with small thick round acrylic viewports and a wet porch underneath (an open moon pool where divers enter). Reef life grows on everything: corals, sponges and kelp on old hulls (hulls act as artificial reefs) give the cosy, shell-like look the original spec wanted, without fantasy shell houses.
- Tall pieces: a stacked hull with an internal ladder, and a surface buoy mast with a light and dive flag.
- Tubes: pressurised walk-through corridors. Walkable undersea tunnels are a concept for habitats, but walk-through acrylic tunnels are a real aquarium build, so tubes are acrylic arches on steel ribs, rounded joints, with residents visible inside.
- Light: blue-green by day with caustics rippling on the sand; reds fade first with depth, so warm colours appear only near lamps. Night: habitat glow, divers' torches, bioluminescent plankton and jellyfish.
- Vents: shallow volcanic bubble vents ("Champagne Reef", Dominica) are real, so streams of rising bubbles are the River tool.
- Palette: hull pale #E8F4F6, hull teal #2E7D7A, steel #5F6B73, brass #B5893A, coral #E8837A, kelp #4E7D3A, sand #E8DCC0, deep #0B3C5D.

Never: one giant glass dome city, sunlight shafts in the deep trench, warm sunlight colours far from lamps, people walking on the open sea floor without dive gear.

Real jobs and work sites: kelp longline farming (lines 1-2 m below the surface buoys, harvest in spring); mussel and pearl-oyster nets on suspended frames; coral nursery trees on the reef (hanging fragments, replanting); culling urchins to protect the kelp forest; reef surveys along a transect tape with a slate; hull and viewport scrubbing; moon-pool dock handling of gear and cargo; tank refill station; fish counting at dawn and dusk.

Sources: https://en.wikipedia.org/wiki/Aquarius_Reef_Base · https://cousteau.org/legacy/technology/conshelf · https://www.oceanexplorer.noaa.gov/explorations/04deepscope/background/deeplight/deeplight.html · https://www.fisheries.noaa.gov/national/aquaculture/seaweed-aquaculture · https://sanctuaries.noaa.gov/science/assessment/florida-keys/coral-restoration.html · https://vents-data.interridge.org/node/683

## Lantern Valley (rural China and Japan, about 1600-1850)

Anchor: Ming and Qing Huizhou villages (Xidi and Hongcun, Anhui: white walls, black tiles, stepped "horse-head" gable walls, courtyard skywells, water channels along every lane, Moon Pond and South Lake), Jiangnan water towns (canals, stone arch bridges), Longji rice terraces, and Edo-period Japan (Shirakawa-go gassho-zukuri thatched farmhouses whose attics housed silkworms; Nakasendo post towns with wooden lattice fronts). Districts lean about 70:30 to one side; the palette ties them together.

Look:
- Chinese district: two-storey courtyard houses, white lime plaster, grey-black tile roofs with gently upturned eaves, stepped horse-head fire walls on the gables, small high windows with carved wood lattice, stone-framed gates.
- Japanese district: dark timber post towns with lattice fronts, paper shoji and noren curtains, tiled or shingle roofs weighted with stones; on the edge, steep thatched gassho farmhouses (3-4 floors inside the roof).
- Windows are paper and wooden lattice, never glass. Light at night is paper lanterns, andon lamps and stone garden lanterns.
- Lanes: stone flags with a water channel running alongside; stone arch bridges; stepping stones.
- Tall pieces: civic only: a Japanese castle-style keep on a stone base, a drum or gate tower, a tall gassho farmhouse, and pagodas (allowed in Lantern Valley by the user, 2026-12-16; a pagoda is a tall civic landmark with stacked curved eaves). No temples or torii.
- Palette: plaster #EFEBE0, black tile #2B2F33, grey tile #5C6266, timber #6B4A2E, thatch #C9A86A, lantern red #C84A2E, lacquer #7A2420, pine #3F6B4A, blossom #F4C3CF, water #6B8F94.

Never: rickshaws (invented about 1869, after this era), bicycles, glass windows, temple bells as a town landmark (a watchman's wooden clappers or the gate-tower drum keep the hour instead), pitched European roofs, brick chimneys.

Transport: palanquins (kago) carried by two bearers and porters with shoulder poles are the common traffic (wheeled traffic was rare in Edo Japan); ox carts and Chinese wheelbarrows rarely; sampans and punts on canals.

Real jobs and work sites: transplanting rice on flooded terraces (early summer, seedling bundles, straw hat); harvest and threshing in the village yard (autumn); a water wheel or treadle pump lifting water to the terraces; picking tea on hillside rows (spring, check); feeding silkworms on mulberry leaves in the attic and reeling silk; making paper at a riverside vat (winter, check); firing a hillside climbing kiln; washing and dyeing cloth at the stream steps; carrying water and goods on shoulder poles; ferrying across the canal; re-thatching a gassho roof as a whole-village work party (autumn).

Sources: https://whc.unesco.org/en/list/1002 · https://en.wikipedia.org/wiki/Hongcun · https://en.wikipedia.org/wiki/Hui_Style_architecture · https://en.wikipedia.org/wiki/Shirakawa-go · https://www.mlit.go.jp/tagengo-db/en/R1-01467.html · https://en.wikipedia.org/wiki/Longsheng_Rice_Terraces · https://en.wikipedia.org/wiki/Rickshaw · https://en.wikipedia.org/wiki/Tokaido_Road

## Hearthmoor (medieval English village, about 1200-1400)

Building (sources below):
- Houses are ONE storey: cruck-framed or box-framed timber, walls of wattle and daub (woven hazel rods plastered with clay, dung and straw, limewashed cream or left earth-ochre), on a low rubble-stone footing. 4-6 m wide, 10-15 m long (a longhouse with byre at one end is common).
- Roofs: thick thatch (straw or reed), steep (about 50 degrees), coming low over the walls, soft rounded eaves and ridge, with a smoke louvre (small hooded vent) or smoke hole on the ridge. NO chimneys on peasant houses: smoke rises from the ridge from a central hearth.
- Windows: NO glass (glass reached ordinary houses only around the 1500s). Small openings with wooden shutters (open or closed), sometimes wooden bars or oiled cloth. Doors are plank doors, sometimes in a small porch.
- Plots: each house sits in a toft (yard) with a croft (garden strip) behind, bounded by wattle hurdle fences, with a woodpile, a haystack or rick, a well or shared well, pigs and hens. Outbuildings: barn (thatched, wicker walls), bakehouse, smithy with open forge.
- Lanes: unpaved packed earth with cart ruts and puddles, grass verges, worn into hollow ways; the only paving is a cobbled market square near the church or market cross.
- Stone: church, a stone manor house, small keeps and a castle (motte and bailey, curtain wall). Anything above one storey is stone.
- Light at night: firelight leaking through shutters and smoke holes; torches or iron braziers in the square; no street lamps.
- Water: timber or stone-arch bridges, fords, a watermill with a wheel, timber quays.

Engine mapping:
- House tool, 1 floor: wattle-and-daub thatched cottage, shutters, plank door, smoke louvre, no chimney, no glass, no terrace or railing. Stacked floors (2+): the whole building becomes stone (tower house, small keep), castle keep for clusters.
- Exposed lower roofs next to taller stone parts get a pitched thatch or stone-slate lean-to, never a flat deck or terrace.
- Road tool: a packed-earth lane with ruts, no kerbs, no paint, no crossings; walkways are trodden grass/earth verges edged with low stones or a wattle edge (still a distinct walking strip so the sim rules hold). Junction squares may be cobbled. Parking bays are hitching posts and a trough, not painted lines.
- Props: torches on posts or braziers instead of lamps, log or plank benches, wattle hurdles instead of picket fences, a stone well instead of a fountain, haystacks, woodpiles, carts. No window boxes with pots of modern flowers, no awnings of striped canvas unless a market stall.
- Open sea: a beacon tower instead of the lighthouse, cogs/small clinker boats instead of the Bay sailboats and ferry, islet huts in the same cottage style.

Fields and land: open-field farming: long thin unfenced strips in two or three great fields (one lies fallow each year), ridge-and-furrow, a hay meadow, common grazing, woodland for pigs and timber, the lord's demesne and his watermill.

Transport: two-wheeled carts and ox carts, packhorses; four-wheeled wagons are rare; a mounted rider now and then.

Real jobs and work sites (by season): ploughing strips with a shared ox team (autumn and spring); sowing by hand from a seed sack; harrowing; haymaking in the meadow with scythe and rake (June); reaping with sickles (July-August); threshing with flails on the barn floor and winnowing (late summer into winter); shepherding and shearing (spring); driving pigs to the woods for acorns (autumn); drawing water at the well; baking at the shared oven; brewing ale at the alewife's house; milling at the manor mill; blacksmith and carpenter; hedging, ditching and making wattle hurdles (winter); re-thatching roofs; charcoal burning in the wood (check); bees in straw skeps; spinning with a drop spindle at the door.

Sources: https://en.wikipedia.org/wiki/Open_field_system · https://www.medievalists.net/2024/02/monthly-tasks-medieval-farms/ (calendar from an Italian manuscript: use for the rhythm of the year, not as English proof) · https://www.medievalists.net/2010/11/the-village-ale-wife-women-and-brewing-in-fourteenth-century-england/ · https://htt.herefordshire.gov.uk/herefordshires-past/the-medieval-period/villages/the-structure-of-a-village · https://www.wealddown.co.uk/museum-news/traditional-hedge-laying/ · https://htt.herefordshire.gov.uk/herefordshires-past/the-medieval-period/villages/how-were-village-houses-constructed · https://en.wikipedia.org/wiki/Peasant_homes_in_medieval_England · https://historicengland.org.uk/images-books/publications/iha-medieval-settlements/heag210-medieval-settlements · https://en.wikipedia.org/wiki/Hall-house

## Palm Oasis (North African Saharan oasis town, about 1200-1900)

Anchor: Ghadames (Libya: whitewashed mudbrick, covered lanes at ground level with linked rooftop walkways above), Siwa's Shali fortress (Egypt: kershef salt-mud walls, palm-trunk beams), the M'zab valley towns (Algeria), the ksour and kasbahs of the Draa and Aït Benhaddou (Morocco: rammed earth, crenellated corner towers, a fortified hilltop granary), and the foggara water systems of Touat (Algeria, UNESCO-listed water measurers).

Look:
- Houses: thick rounded mudbrick or rammed-earth walls, plastered and whitewashed in town cores or left earth-ochre in ksour; flat roofs of palm trunks and palm fronds under mud, used as living terraces with low parapets; small deep openings with wooden shutters or carved screens, never glass; heavy palm-wood doors. Houses are 2-4 storeys (real here, unlike Hearthmoor), stepped and joined into one block.
- Tall pieces: a kasbah with tapering crenellated corner towers, the town wall and its gates, and a fortified granary (agadir) on the hill. No minarets or mosques (religious).
- Lanes: narrow packed earth, often shaded or covered by the buildings above, with palm-frond awnings in the souk.
- Water and farming: date palms only where there is water; under them fruit trees (fig, pomegranate, citrus), under those vegetables and grain: the three layers of an oasis garden. Water arrives by foggara (an underground channel marked on the surface by a line of round shaft mounds) into open earth or stone channels (seguia) with little gates, plus wells with a shaduf.
- Light: hard white noon, long orange evening, deep indigo night with oil-lamp glows in doorways.
- Palette: whitewash #F2EBDD, mudbrick #C89A6A, earth shadow #8A5A3C, palm wood #B98A4E, palm frond #6F7B4A, salt crust #E4DED0, door blue-green #2F4A5A, sand #EBCF98, night #23264A.

Never: Persian wind towers (badgirs are Iranian and Gulf, not Saharan, so the old spec's wind towers go), glass windows, pitched tile roofs, wide paved roads, carts as normal traffic (wheels were rare in the Sahara), mosques or minarets as landmarks.

Transport: camels (strings in caravans) and donkeys with panniers; donkey carts only rarely, if at all.

Real jobs and work sites: digging and clearing foggara shafts and channels (a line of mounds, windlass and baskets); the water measurer opening and closing channel gates to give each garden its share; lifting water with a shaduf or a well rope drawn by a donkey; tending the three-layer gardens (hoe, sickle); climbing date palms to pollinate in spring and harvest in autumn; drying dates on mats on the roofs; carrying water jars by donkey; baking at the communal oven; keeping the hilltop granary; replastering mud walls after rare rain; loading caravans at the town gate; trading in the souk; weaving palm fronds into baskets and roof mats.

Sources: https://en.wikipedia.org/wiki/Old_town_of_Ghadames · https://iwh.icesco.org/shali-village-in-siwa-oasis/ · https://whc.unesco.org/en/list/188 · https://ich.unesco.org/en/RL/knowledge-and-skills-of-the-water-measurers-of-the-foggaras-or-water-bailiffs-of-touat-and-tidikelt-01274 · https://en.wikipedia.org/wiki/A%C3%AFt_Benhaddou · https://www.worldhistory.org/article/1344/the-camel-caravans-of-the-ancient-sahara · https://pmc.ncbi.nlm.nih.gov/articles/PMC10490980 · https://en.wikipedia.org/wiki/Badgir

## Frostfjord (Viking Age fjord settlement, about 800-1050)

- Longhouses: one storey, long (15-35 m) and 5-8 m wide, walls gently BOWED (widest in the middle, like a ship's hull). Walls of vertical oak planks or staves, wattle and daub, or thick turf (about 1-2 m) on a stone footing; turf may show a herringbone pattern. Roof carried on two rows of internal posts; outside, slanting buttress posts along the walls (Trelleborg style).
- Roofs: huge and dominant, coming down low, covered with wooden shingles, thatch or living turf (grass mound, flowers in summer, snow in winter). The ridge may sag gently. Smoke holes (wood-lined) instead of chimneys. Gables with crossed carved bargeboards ending in dragon or animal heads; carved door frames.
- Windows: almost none: a few small shuttered openings or membrane-covered holes high under the eaves. Light is the open door and the smoke hole; at night a warm glow leaks from the smoke hole and door.
- Settlement: a farmstead group (longhouse, smaller pit houses, a smithy, storehouses on posts, a byre) inside a wattle or plank fence; a hall for the chieftain; naust boathouses (long low turf-walled sheds half dug into the shore, open to the water) and longships on the beach; fish-drying racks; a trading harbour with plank walkways.
- Colours: natural and dark: tarred brown and weathered silver-grey timber, green turf, grey stone, golden thatch; colour comes from painted carvings (red ochre, black, yellow), round painted shields, woven textiles. Falu-red painted barns are 1700s+, not Viking: drop barn red as a wall family.
- Paths: plank walkways and trodden earth or snow; no paved streets.
- Light: hearth glow, torches, oil lamps; aurora overhead on clear nights.
- Tall buildings: no stone tradition; the tall piece is a timber great hall or a tiered stave hall with stacked roofs and carved dragon finials (stave churches are slightly later but read Norse), or a timber watchtower.

Engine mapping:
- House tool, 1 floor: longhouse cell: low plank or turf walls, buttress posts, big turf or shingle roof with snow cap, dragon-head crossed bargeboards at gable ends, smoke hole, a couple of tiny shuttered openings, carved door. No glass, no chimneys, no terraces, no white trim boards.
- Stacked floors: a stave hall (tiered roofs, each tier shingled, carved finials) or a timber watchtower; no stone keeps.
- Road tool: trodden snow or earth lanes with ruts; walkways as plank boardwalks (raised a little, which keeps the sidewalk rule). No kerbs, paint or crossings.
- Props: torches and braziers, shield racks, rune stones, wood stacks, fish racks, plank fences, storehouses on posts. Open sea: longships with striped sails instead of sailboats; a beacon fire on a headland instead of the lighthouse.

Transport: dog sleds and reindeer sledges stay as cosy game flavour (user, 2026-12-09), even though the Norse mostly used horse-drawn sledges (small horses with spiked shoes; the Oseberg sledges); horse sledges, hand sleds and skis are good additions.

Trades: smokehouse, sauna, weaver, smithy, boatwright, ski maker, net mender, bakery. Flavour trades may be loosely historical (sauna, knitting); the buildings that house them stay Viking.

Real jobs and work sites: haymaking in summer to feed cattle through the winter (scythe and rake, hay stacks); cattle in the byre end of the longhouse in winter; the summer shieling up the valley (dairy); fishing and hanging cod on drying racks for stockfish (late winter); tar burning in a forest pit (pine, summer); smelting bog iron and smithing; charcoal burning; building clinker boats on the beach (planks, rivets, tar); weaving wool sail cloth on an upright loom; boiling salt on the shore (check); ice fishing on frozen lakes and inner fjords; trading at the harbour in the summer sailing season.

Note: open Norwegian fjords rarely freeze because of the warm Atlantic current; the frozen shallow band is fine as a cosy stylisation, and ice fishing reads best on inner, sheltered water.

Sources: https://hurstwic.org/history/articles/manufacturing/text/land_travel.htm · https://www.cambridge.org/core/services/aop-cambridge-core/content/view/F5FBC37E7F0124DBD30D550E98C42AEB/S0003598X18000224a.pdf/viking-age-tar-production-and-outland-exploitation.pdf · https://www.cam.ac.uk/research/news/dna-from-viking-cod-bones-suggests-1000-years-of-european-fish-trade · https://www.medievalists.net/2019/02/farming-medieval-iceland/ · https://www.hurstwic.com/history/articles/manufacturing/text/bog_iron.htm · https://www.visitnorway.com/things-to-do/saunas/history/ · https://hurstwic.org/history/articles/daily_living/text/longhouse.htm · https://hurstwic.org/history/articles/daily_living/text/Turf_Houses.htm · https://www.ribevikingecenter.dk/en/explore/viking-farm-buildings · https://www.worldhistory.org/image/9281/reconstructed-viking-houses-at-hedeby/ · https://ringkobingfjordmuseer.dk/en/museer/bork-vikingehavn/om-bork-vikingehavn/bygninger/ · https://en.wikipedia.org/wiki/Norse_architecture

## Cloudrest (sky islands in the airship age, about 1890-1930)

Anchor: a fantasy setting given a single, consistent real tech era: rigid airships and their mooring masts (Cardington: a 61 m eight-sided riveted steel tower with a platform at the top; airships locked their nose cone into a rotating cup and swung with the wind), Alpine cliff villages and aerial ropeways, plank walks fixed to cliff faces, Inca-style woven grass rope bridges (Q'eswachaka, rebuilt by the community every year), fog nets that harvest drinking water (Chile, Morocco), and hot-air balloons (Montgolfier, 1783).

Look:
- Houses: Alpine-style timber chalets on stone bases, steep slate or shingle roofs, deep eaves, small shuttered windows with small-paned glass (glass is right for this era), canvas awnings, brass fittings, rope fillets at every edge; houses lean on rock and step down cliffs on timber stilts and brackets.
- Tall pieces: a riveted steel-girder mooring mast with a winch house at its foot, and a timber windmill or weather tower.
- Paths: stone stairs, switchbacks, plank walks on brackets along cliff edges, rope bridges over gaps; cable cars between islands.
- Light: crisp high-altitude sun and sharp shadows, a pink and gold cloud sea at sunset, starry cold nights with oil and gas lamps at the docks.
- Palette: canvas #E9DCC0, timber #7A5230, brass #B5893A, riveted steel #4E5A63, rope #C9A66B, slate #4A5561, cream plaster #F4EEDC, moss #6E8B4E, sky #9CC9E8.

Never: modern glass towers, steel-and-glass terminals, jets or propeller planes as traffic, plastic, neon, religious cliff monasteries as a building type (the cliff-hanging construction technique is fine).

Transport: small airships moored at masts, cargo gondolas on cables, hot-air balloons on festival days; people walk.

Real jobs and work sites: tending fog nets on the windward ridge at dawn (emptying the troughs); mooring crews hauling an airship's line to the mast winch; the yearly rope-bridge renewal (twisting grass ropes as a community work party); terrace farming on steep plots; reading the wind at the weather tower (anemometer, vane); beekeeping on the terraces; sewing canvas in the sail loft; balloon crews at the launch field; cable-car operators; keeping the rainwater cisterns.

Sources: https://en.wikipedia.org/wiki/Mooring_mast · https://ich.unesco.org/en/RL/knowledge-practices-and-rituals-associated-with-the-annual-renewal-of-the-q-eswachaka-bridge-00594 · https://news.mongabay.com/2026/07/can-fog-harvesting-help-solve-water-scarcity-in-chiles-atacama-desert/ · https://en.chateauversailles.fr/discover/history/key-dates/first-hot-air-balloon-flight

## Wildwood (temperate forest, animals only)

Anchor: a real northern temperate forest (Britain, Scandinavia, northern North America): each animal lives in the home its real species builds and keeps its real daily rhythm.

Homes and behaviour:
- Beaver: a lodge of sticks and mud in the deepest part of a pond, walls about 60 cm thick, two chambers; dams where a stream narrows over rocks; a winter food pile of branches stuck in the mud underwater. Active from dusk; fell aspen, willow and birch; repair dams at night. Work: cutting saplings, dragging branches, patching the dam.
- Badger: a sett in a slope with several entrances and big spoil heaps of earth below them; chambers lined with dry grass and bracken. Out at dusk, back at dawn. Work: digging, dragging bedding in.
- Fox: an earth (a single rounder hole, often taken over from badgers) or a rest under dense cover. Dusk and night.
- Red squirrel: a drey (a ball of twigs and leaves about 30 cm across) high in a tree, close to the trunk in winter; buries nuts in autumn. Day.
- Hedgehog: a leaf nest under a log pile; feeds hard in autumn, hibernates about October to April. Night.
- Deer: no fixed home; they bed down in sheltered thickets; red deer rut in October with roaring at dawn and dusk.
- Bear: dens in a hollow tree, rock crevice or under a root mass; eats non-stop in autumn, sleeps through winter, leaves the den when the snow melts.

Rules: no human doors, windows, fences, lamps or street decor. The House tool's levels map to real homes: burrow and sett (1), rock outcrop with crevice dens (2-3), cliff with ledges (4+), giant hollow tree as the tower piece. Shops become feeding spots that really exist: berry bushes, an oak dropping acorns, a stream pool for fishing, a beehive tree, a mushroom ring, a sunning rock.

Sources: https://www.nps.gov/glac/learn/education/leave-it-to-beavers-narrative.htm · https://en.wikipedia.org/wiki/Sett · https://treesforlife.org.uk/forest/forest-ecology/homes-refuges/ · https://woodlandtrust.org.uk/blog/2020/09/when-hedgehogs-hibernate/ · https://www.discoverwildlife.com/mammals/understand-the-british-deer-rut · https://www.nps.gov/articles/bears-winter.htm
