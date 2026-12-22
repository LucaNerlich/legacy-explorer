# Legacy Explorer

A community addon for [Polestar](https://polestar.guide), the leveling guide
addon for World of Warcraft: Forever. It is a separate addon with its own
guides; it is not made by Polestar.

Earn the Explorer Legacy Point. In Forever that point is given for **Explore
Azeroth**: uncover every area of every zone map in Eastern Kingdoms and
Kalimdor on one character, including Riverglades, Mount Hyjal and
Shen'dralas. This pack has one guide per zone. Open the zone you are in;
Polestar's arrow walks you to each map area, and areas you already found
tick themselves off. When that zone is done, the guide opens the next zone
on the circuit. A zone you already finished completes at once and passes
you on.

A community pack is plain `.guide` files. Polestar cannot run another addon's
Lua, so this pack does not recreate a live nearest-area overlay, a Legacy
window, perk trees or 16-point builds. Those stay with the original
[Legacy Explorer](https://www.curseforge.com/wow/addons/legacy-explorer) addon
if you want that UI. Polestar also ships its own exploration guides; this
pack is a zone-by-zone checklist for Explore Azeroth.

Towns of the other faction are marked: discovery counts at the edge. High
level areas (the Dark Portal, Karazhan, Alcaz Island and similar) sit on a
later step so you can come back. Zephras Isle is included as extra; Explore
Azeroth is the two continents.

## For players

1. Install Polestar first.
2. Download `PolestarPack_LegacyExplorer-<version>.zip` from this project's
   releases and unzip it into the game's `Interface/AddOns/` folder, next to
   `Polestar`.
3. Restart the game. Its guides appear in Polestar's guide menu
   (`/polestar guides`) under Community guides, in the folders
   **Explore Azeroth · Eastern Kingdoms**, **Explore Azeroth · Kalimdor** and
   **Explore Azeroth · Zephras Isle**. Options > Community guides
   (`/polestar packs`) turns the addon on or off.

Coordinates are the Forever client's map-overlay centres. Licence: CC-BY-4.0
(see `LICENSE`).

This addon is supported separately from Polestar: report its problems
at https://github.com/LucaNerlich/legacy-explorer.

## For authors

This addon is built from a pack: a folder with a `pack.json` and `.guide`
files. Rebuild the zone guides from the client tables with
`node tools/build-guides.js` (needs a Polestar clone beside this folder, or
`POLESTAR_ROOT`).

You need Node 24 or newer, Lua 5.1 and a Polestar clone with `npm link`
run in it (`polestar doctor` checks all of it), and `forge` built in the
clone (`cargo build --release -p forge` in its `rust/`) on your PATH. From
this folder:

- `forge guide lint`: check the guides (in VS Code: the default build task).
- `polestar playtest`: play every guide to the end in the real addon.
- `polestar install`: copy the pack into the game's AddOns folder.
- `forge release pack`: write the release zip to `dist/`.
