# Forma · 49 m² apartment

Open `dist/Apartment-49.html` in a modern browser with WebGL 2 to use the bundled tour offline. Click Walk, drag to look around and use WASD, the arrow keys or the touch pad to move. Select a room to jump there. In the overhead views, scroll or pinch to zoom, drag to orbit and Shift-drag to pan. Click the compass to orient the drawing like the original photo. The compass needle points north, using the east-facing Zimmer 2 window as the reference. On the original drawing, east is down and north is right.

## Saving furniture

Inventory autosaves placed and stored pieces after each edit. The status at the top of Inventory shows where the layout was saved.

- With `npm run dev` on localhost, changes also save to `.forma/layout.json` in this project. Reopening the project loads the newer of the project and browser copies. The file stays out of Git and production builds. Use one editor at a time because simultaneous changes are not merged.
- The standalone HTML and static site save in the current browser. Reopen the same file or site in the same browser profile. Use **Inventory → Export** and **Import** to move furniture to another device or between offline files.
- Layouts saved before the video survey are converted once. Your own furniture and stored items stay, scaled into the measured rooms. The assumed kitchen, bathroom fittings and the two spare cabinets are replaced with the real ones. The old browser data stays under its previous key, and an older `.forma/layout.json` is kept as `.forma/layout.v6.json`. Check your furniture for tight clearances afterwards.

## Lighting

Open **Rooms** in 3D View or Walk to switch between morning, afternoon, overcast and evening. Morning sunlight enters through the east-facing Zimmer 2 and bathroom windows. Afternoon light comes from the west, on the Zimmer 1 and kitchen side. The floor plan uses even lighting for layout work.

The windows look onto painted versions of the streets seen in the video: the apricot building with its red mansard roof in the east, pale and yellow buildings on the kitchen side, parked cars and a fence in front. From the parallax in the window shots the facade in the east is about 19 m away, the parked cars about 9 m, and the street about 2 m below the apartment floor. The bathroom window has obscured glass. Number and position of the outside windows, trees and cars are illustrative.

Overcast gives diffuse daylight without a direct sunbeam. Light from the windows reflects off the floor, walls and ceiling and reaches the hall through open doorways. The tour estimates these reflections once per daylight setting using the fixed room surfaces. Movable furniture receives the reflected light and casts direct shadows.

The tour starts in morning mode with one warm-white 420-lumen bulb per room, at the filmed lamp positions. Switch **420 lm bulbs** off to compare the daylight alone. The tour remembers these settings locally. The lamps use inverse-square falloff and shadows from the full walls and furniture, even in the cutaway view. The camera exposure, reflected light and sun angles are illustrative. Use these settings as a visual preview. Actual brightness and sun angles depend on the fixtures, weather, location and season.

## Arrange the apartment

Click or tap a piece in 3D View or Floor Plan to edit it. Drag to move directly, or select Move and tap a free floor spot. The room dropdown tries to place the item on a clear patch of floor in another room. Inventory shows a 5 cm grid by default. Change it to 10 cm or Off. Dragging, tapping Move and using arrow keys snap the center to the grid, with room edges taking priority. Turn snapping off for 1 cm arrow steps. Shift moves 10 cm and R rotates. Type coordinates for exact positions. Restoring a stored piece tries its previous position first. Manual placement allows overlap and gives a warning. The depths for opening doors and drawers are typical values, so check the product sheet when it is tight.

- **Placed** lists the current pieces by room. Copy creates a separate piece in an available spot. Store takes a piece off the floor and keeps its dimensions. Delete removes the item from the inventory.
- **Stored** lets you choose a destination and place an item again. It starts empty.
- **Catalog** adds a new item from the model library. The washing machine and dishwasher also have a swap command when both are placed.
- The menu at the top of Inventory holds up to 12 named layouts. The plus button saves the current arrangement as a new layout and opens it. The open layout autosaves, so switching never loses edits. Undo history starts fresh after a switch.
- A green floor area shows the space that the doors, flap or drawers of the selected piece need. It turns orange with a warning if a wall, radiator or other furniture is in the way. Chairs and room doors are ignored because they move. New pieces prefer spots that keep these areas free.
- Undo and redo are available at the top of Inventory, including after deletion. Use Export to keep a JSON copy of all layouts and measurements. Import adds them next to your own layouts. Local browser storage depends on the browser and the location of the HTML file.

## Measure and open doors

Press the ruler or **M** and click two points in any view. Points stick to walls, windows, doors and furniture edges, and nearly straight lines become straight. The label splits a slanted line into east–west, north–south and height. Escape ends measuring.

Click a room door to close or open it, or press **E** next to it while walking. A closed door blocks the way and keeps daylight out of the hall. The glazed kitchen and Zimmer 1 doors let some through. Doors start in the filmed position on every visit.

## Interior details

In 3D View or while editing Floor Plan, select a kitchen wall cupboard, extractor cupboard, mirror, glass shelf, coat rack, Durchlauferhitzer or shower assembly. Drag toward any room wall, or choose Room and Wall in the inspector. Left and right move along the wall. Up and down change mounting height. The Bottom field measures from the floor. Along wall measures to the center from the corner with the smaller X or Z coordinate. Use Inventory → Placed if another item obscures a piece. Wall tiles, radiators, boxed pipes, sockets, the entry phone, fuse box, towel rail, niche shelf and doors belong to the building and stay in place.

Only things that belong to the apartment are placed: the fitted kitchen with fridge, dishwasher, washing machine and stove, the bathroom fittings and the coat rack screwed to the hall wall. The boxes, air purifier, doormat, hangers and other loose things in the video are left out. The table with red legs and the two folding chairs are in the Catalog in case they stay. The JUMMICO desk is the planned desk from the earlier version.

Fridge, dishwasher and kitchen window were open in the video and are shown closed. The fronts of the fridge doors were not visible and are assumed to match the brown casing. The washing machine and dishwasher use generic models.

## Products ready to place

Choose Inventory → Catalog and select the destination room. Dimensions below are width × depth × height.

- [SONGMICS OBN61BKV1 office chair](https://www.bueromarkt-ag.de/buerostuhl_songmics_obn61bkv1_mit_fussstuetze%2Cp-obn61bk.html) · 70 × 68.5 × 116–133 cm, using the [Galaxus footprint](https://www.galaxus.be/de/s14/product/songmics-office-buerostuhl-15865306). The 50 × 50 cm seat adjusts from 45 to 55 cm. The model assigns the remaining 7 cm of height adjustment to the headrest. The padded footrest slides out 42 cm from beneath the seat. The estimated extended depth is 102.25 cm. The chair stays upright and armrests are shown at a fixed height.
- [SONGMICS RYG83H](https://www.amazon.de/dp/B00PD8ONT8) · 75 × 45 × 160 cm. Black fabric wardrobe with a rolled opening, hanging rail and lower shelves. [Manufacturer listing](https://www.songmics.de/products/songmics-stoffschrank-mit-kleiderstange-ryg83).
- [Yicensen YiE14-1220M](https://www.amazon.de/dp/B0DPHCH8Z1) · 120 × 200 × 36 cm for the frame. The tour adds a 20 cm quilted mattress for a total height of 56 cm. [Frame specifications](https://www.netzshopping.de/p/B0DPHCH8Z1).

The frame and wardrobe dimensions match the listings. The mattress thickness, smaller parts, fabric details, slat count and support spacing are estimates.

## PC and monitor placement

The [Lian Li & DAN Cases A3-mATX](https://lian-li.com/product/a3-matx/) uses the black mesh version's listed dimensions of 194 × 443 × 321.5 mm including feet. Small panel details are illustrative.

Add a monitor, case, desk or table from Inventory → Catalog. Use **Place on** to pick a surface or the floor, or use **Move** and tap the destination. Drag equipment to adjust its position. The case starts on the floor. New monitors try a desk or table in the chosen room. Attached items follow their support during movement, rotation and height changes. Storing or deleting a support sends its equipment to Stored.

The generic monitor defaults to a 27-inch horizontal screen with 16:9 proportions and 12 cm below the bezel. Set the diagonal (10–85 inches), aspect ratio (16:9, 21:9 or 32:9), horizontal or vertical orientation and screen bottom height above the surface. The 7 mm bezel and stand are estimates. The stand must fit on the surface, and the screen can overhang the edge.

## Rebuild

Use Node.js 22.12+ and run `npm ci`, then `npm run dev`. Use `npm test` to check room areas, placement, connectivity, inventory migration and model dimensions. Run `npm run bundle` to create the production site, standalone HTML and dimensioned SVG in dist. To publish a site, serve the contents of dist from the web root.

For live updates, leave `npm run dev` running and use the local URL printed by Vite. Saved CSS updates in place. JavaScript changes automatically reload the page. The Windows watcher polls every 350 ms. Rebuild the offline HTML with `npm run bundle` after source edits.

## Measurements

**Measurements → Enter my measurements** replaces the estimates with what you measured on site. Entered sizes are used exactly. The other lengths adjust within their error so that both rows of rooms still end at the same facade, and the form reports lengths that cannot fit together. Fitted kitchen and bathroom pieces return to their place. Your own furniture keeps its distance to the nearest walls and moves to Stored if a room became too small. The sizes are saved in the browser and travel with exported layouts.

The rooms were measured from a 58 second walkthrough video (576 × 1024 pixels, about 450 pixels focal length). For each room, fixed points such as corners, tile joints, cabinet edges and window frames were marked in several frames. Camera positions, lens and room dimensions were then solved together, so that all points line up. The scale comes from parts with standard sizes: 15 cm wall tiles, 60 cm kitchen units and 198.5 cm door leaves.

| Room | Video alone | Used | Before |
| --- | --- | --- | --- |
| Zimmer 1 | 5.16 ± 0.18 × 3.25 ± 0.12 m | 5.11 × 3.18 m | 5.09 × 3.26 m |
| Zimmer 2 | 4.52 ± 0.15 × 3.11 ± 0.06 m | 4.49 × 3.18 m | 4.25 × 3.26 m |
| Küche | 3.75 ± 0.05 × 2.78 ± 0.03 m | 3.75 × 2.79 m | 3.77 × 2.81 m |
| Bad | 2.29 ± 0.07 × 1.38 ± 0.03 m | 2.33 × 1.40 m | 2.39 × 1.46 m |
| Flur | 3.36 ± 0.09 m long | 3.39 × 1.40 m | 3.07 × 1.46 m |

The used values balance the video, the proportions of the floor plan and the advertised 49 m². The total includes the hall and excludes walls and stairwell. The ceiling came out at 2.41, 2.39 and 2.35 m in three rooms. The model uses 2.38 m everywhere.

These parts are less certain:

- The Zimmer 1 window was only visible as a narrow strip. Its size is copied from Zimmer 2, its position fits that strip.
- The Zimmer 2 door position differs by up to 25 cm between frames.
- The washbasin rim came out at 66 cm, which is unusually low. It may really be higher.
- The opening angle of the kitchen door (66°) follows from the leaf resting against the end of the worktop.
- Wall thicknesses come from the floor plan.

The tour assumes a 1.58 m eye level and a level floor. Interior doors stay open as filmed. Wall heights are reduced in the overview. Measure on site before ordering anything that has to fit exactly.

## Make changes

- src/survey.js holds the room sizes with their error and fits on-site measurements. src/apartment.js derives the rooms, walls, windows, doors with their hinges, radiators, boxed pipes, lamp positions and collision logic, all in metres. X runs east, Z runs south, Y is height.
- src/drawing.js generates the matching dimensioned plan. Update label offsets if the apartment changes.
- src/layout.js holds the catalog dimensions and initial placements. src/furniture.js holds the catalog, with the models in src/kitchen.js, src/bathroom.js, src/appliances.js and src/loose.js. Edit the initial layout, then use Inventory → Restore original layout to load it over a previously saved arrangement. Export any edits you need to keep first.
- src/viewer.js owns rendering, walking and camera presets. src/building.js builds the overview and full-height versions, src/doors.js the doors, src/fixtures.js the small fixed details and src/tiles.js the wall tiles. src/materials.js controls finishes, src/outside.js the window views. src/merge.js joins parts that share a material after they are built, so mark anything that moves later with `userData.live`. src/measure.js holds the ruler logic.
- The inventory panel supports adding, moving, rotating and resizing items. Exports use a version 7 JSON object with an items array for the open layout, its name, the other layouts and the survey. Each entry has type, x, z, w, h, d, rotation in degrees and an optional stored flag. Mounted items include wall and y. Versions 4 to 6 are converted when loaded. Earlier Yicensen frames gain the mattress. Surface IDs link devices to furniture and monitor settings are saved per device. Changes save locally when the browser permits storage. Layout files reference model keys, so keep the matching catalog with a saved layout.
- To add a product, add its unique key in sizes in src/layout.js with [width, height, depth] in metres. In the catalog in src/furniture.js add the same key with the display name, size and either build(group) or url. For example, use `oakDesk: {name:'Oak desk',size:sizes.oakDesk,url:'/models/oak-desk.glb'}` with the corresponding file in public/models. GLBs should face +Z with +Y up. The loader centers the footprint, fits the stated dimensions and puts the bottom on the floor. Use a self-contained GLB with embedded textures. External GLBs require the served site. To keep standalone support, use a procedural builder or embed the GLB as a data URL.
- For a procedural product use the shape helpers in src/shapes.js. Center geometry horizontally at the origin and use y=0 for floor contact. Exact dimensions should come from product specifications. Photographs alone do not establish hidden details.

## Zimmer 1 desk

The [Amazon link](https://www.amazon.de/dp/B0BMG8XJ4W) identifies the white JUMMICO electric desk. The [Geizhals listing](https://geizhals.de/?fs=B0BMG8XJ4W) and [idealo product title](https://www.idealo.de/preisvergleich/OffersOfProduct/203324824_-hoehenverstellbarer-schreibtisch-120x60cm-weiss-b0bmg8xj4w-jummico.html) both indicate 120 × 60 cm. One idealo detail field says 110 cm wide. This model uses 120 cm and the listed 73–118 cm lift range. The profile, seams, cable grommets, handset and accessories are approximated from the idealo photo. Staging electronics are excluded.

Select Zimmer 1 and Walk to face the desk. In 3D View, open Inventory and select JUMMICO desk to change its height. The initial layout leaves 22 cm between the desk and window wall, with a 4 cm cable gap behind it. The radiator under the window projects about 13 cm, copied from Zimmer 2. The layout editor can move the desk. Verify the radiator projection in person before relying on that clearance.
