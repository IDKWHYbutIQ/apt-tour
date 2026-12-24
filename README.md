# Forma · 49 m² apartment

Open `dist/Apartment-49.html` in a modern browser with WebGL 2 to use the bundled tour offline. Click Walk, drag to look around and use WASD, the arrow keys or the touch pad to move. Select a room to jump there. In the overhead views, scroll or pinch to zoom, drag to orbit and Shift-drag to pan. Click the compass to orient the drawing like the original photo. The compass needle points north, using the east-facing Zimmer 2 window as the reference. On the original drawing, east is down and north is right.

## Saving furniture

Inventory autosaves placed and stored pieces after each edit. The status at the top of Inventory shows where the layout was saved.

- With `npm run dev` on localhost, changes also save to `.forma/layout.json` in this project. Reopening the project loads the newer of the project and browser copies. The file stays out of Git and production builds. Use one editor at a time because simultaneous changes are not merged.
- The standalone HTML and static site save in the current browser. Reopen the same file or site in the same browser profile. Use **Inventory → Export** and **Import** to move furniture to another device or between offline files.
- The tour converts older 54 m² layouts automatically when available in the same browser storage or imported from JSON. Check your custom furniture for tight clearances after resizing.

## Lighting

Open **Rooms** in 3D View or Walk to switch between morning, afternoon, overcast and evening. Morning sunlight enters through the east-facing Zimmer 2 and bathroom windows. Afternoon light comes from the west, on the Zimmer 1 and kitchen side. The floor plan uses even lighting for layout work.

The windows look onto an imagined residential street with trees, a garden path and nearby apartments. Walk past a window to see the trees move against the rooftops. The view assumes a floor about six metres above ground and is not based on a survey of the surroundings.

Overcast gives diffuse daylight without a direct sunbeam. Light from the windows reflects off the floor, walls and ceiling and reaches the hall through open doorways. The tour estimates these reflections once per daylight setting using the fixed room surfaces. Movable furniture receives the reflected light and casts direct shadows.

The tour starts in morning mode with one warm-white 420-lumen ceiling bulb per room. Switch **420 lm bulbs** off to compare the daylight alone. The tour remembers these settings locally. The lamps use inverse-square falloff and shadows from the full walls and furniture, even in the cutaway view. The camera exposure, reflected light and sun angles are illustrative. Use these settings as a visual preview. Actual brightness and sun angles depend on the fixtures, weather, location and season.

## Arrange the apartment

Click or tap a piece in 3D View or Floor Plan to edit it. Drag to move directly, or select Move and tap a free floor spot. The room dropdown tries to place the item on a clear patch of floor in another room. Inventory shows a 5 cm grid by default. Change it to 10 cm or Off. Dragging, tapping Move and using arrow keys snap the center to the grid, with room edges taking priority. Turn snapping off for 1 cm arrow steps. Shift moves 10 cm and R rotates. Type coordinates for exact positions. Restoring a stored piece tries its previous position first. Manual placement allows overlap and gives a warning. A warning does not measure clearances to the moving parts of appliances or a swinging door.

- **Placed** lists the current pieces by room. Copy creates a separate piece in an available spot. Store takes a piece off the floor and keeps its dimensions. Delete removes the item from the inventory.
- **Stored** lets you choose a destination and place an item again. It starts with two spare cabinets for the washer and dishwasher positions.
- **Catalog** adds a new item from the model library. The washing machine and dishwasher also have a swap command when both are placed.
- Undo and redo are available at the top of Inventory, including after deletion. Use Export to keep a JSON copy of placed and stored items. Import it in another copy of this version. Local browser storage depends on the browser and the location of the HTML file.

## Interior details

In 3D View or while editing Floor Plan, select a kitchen wall cupboard, extractor cupboard, mirror, Durchlauferhitzer or shower assembly. Drag toward any room wall, or choose Room and Wall in the inspector. Left and right move along the wall. Up and down change mounting height. The Bottom field measures from the floor. Along wall measures to the center from the corner with the smaller X or Z coordinate. Use Inventory → Placed if another item obscures a piece. The kitchen backsplash stays on the wall.

The 50 × 70 cm mirror is centered over the basin. The heater sits about 53 cm to its right. Blue tiles run from the 60 cm tub rim to 160 cm above the floor on the long wall and around the window end, stopping at the sill. The rest of the bathroom has light plaster and neutral floor tiles. These are working assumptions.

The appliances under the kitchen window use estimated 60 × 60 × 85 cm dimensions. The last kitchen unit near the door is shallower to preserve the passage. The bathroom has a 50 cm basin and a window about 85 cm wide with a 119 cm sill. The fixture positions, colors, tile sizes and appliance styles are visual estimates.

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

The five approximate rectangular floor outlines come from the supplied photo. Small slants were straightened by eye. Shared walls are aligned. The scale in metres per drawing unit is `sqrt(49 / summed inside floor area in drawing units)`. The 49 m² includes the hall and excludes the stairwell and wall footprints. Room dimensions are estimates and are rounded only for display. The tour assumes a 2.60 m ceiling, a 1.58 m eye level and a level floor. Interior doors stay open for the walk. Wall heights are reduced in the overview. The light, floor finishes, window details, radiators, fitted kitchen and bathroom are illustrative. The only loose furniture in the initial layout is the JUMMICO desk in Zimmer 1.

## Make changes

- src/apartment.js holds the room outlines, walls, openings and collision logic. X increases down the original blueprint. Z increases to its left. Y is height. Three.js uses metres.
- src/drawing.js generates the matching dimensioned plan. Update label offsets and door swings if the apartment changes.
- src/layout.js holds the catalog dimensions and initial placements. src/furniture.js holds the model builders. Edit the initial layout, then use Inventory → Restore original layout to load it over a previously saved arrangement. Export any edits you need to keep first.
- src/viewer.js owns rendering, walking and camera presets. src/building.js builds the overview and full-height versions. src/materials.js controls finishes.
- The inventory panel supports adding, moving, rotating and resizing items. Exports use a version 6 JSON object with an items array. Each entry has type, x, z, w, h, d, rotation in degrees and an optional stored flag. Mounted items include wall and y. Version 4 arrays load with independent wall fittings. Earlier Yicensen frames gain the mattress when loaded. Surface IDs link devices to furniture and monitor settings are saved per device. Changes save locally when the browser permits storage. Layout files reference model keys, so keep the matching catalog with a saved layout.
- To add a product, add its unique key in sizes in src/layout.js with [width, height, depth] in metres. In the catalog in src/furniture.js add the same key with the display name, size and either build(group) or url. For example, use `oakDesk: {name:'Oak desk',size:sizes.oakDesk,url:'/models/oak-desk.glb'}` with the corresponding file in public/models. GLBs should face +Z with +Y up. The loader centers the footprint, fits the stated dimensions and puts the bottom on the floor. Use a self-contained GLB with embedded textures. External GLBs require the served site. To keep standalone support, use a procedural builder or embed the GLB as a data URL.
- For a procedural product use the shape helpers in src/shapes.js. Center geometry horizontally at the origin and use y=0 for floor contact. Exact dimensions should come from product specifications. Photographs alone do not establish hidden details.

## Zimmer 1 desk

The [Amazon link](https://www.amazon.de/dp/B0BMG8XJ4W) identifies the white JUMMICO electric desk. The [Geizhals listing](https://geizhals.de/?fs=B0BMG8XJ4W) and [idealo product title](https://www.idealo.de/preisvergleich/OffersOfProduct/203324824_-hoehenverstellbarer-schreibtisch-120x60cm-weiss-b0bmg8xj4w-jummico.html) both indicate 120 × 60 cm. One idealo detail field says 110 cm wide. This model uses 120 cm and the listed 73–118 cm lift range. The profile, seams, cable grommets, handset and accessories are approximated from the idealo photo. Staging electronics are excluded.

Select Zimmer 1 and Walk to face the desk. In 3D View, open Inventory and select JUMMICO desk to change its height. The initial layout leaves 22 cm between the desk and window wall, with a 4 cm cable gap behind it. The model radiator projects about 13 cm from the wall. The layout editor can move the desk. Verify the radiator projection in person before relying on that clearance.
