#!/usr/bin/env node
'use strict';

// Builds one exploration guide per zone from the Forever client's map
// overlays. Coordinates are game facts; the route order is this pack's own.

const fs = require('node:fs');
const path = require('node:path');

const PACK = path.resolve(__dirname, '..');
const POLESTAR = process.env.POLESTAR_ROOT || path.resolve(PACK, '..', 'polestar');
const OUT = path.join(PACK, 'guides');

const { loadAreas } = require(path.join(POLESTAR, 'tools/lib/exploration/areas'));

const ZONES = JSON.parse(fs.readFileSync(path.join(POLESTAR, 'data/forever/zones.json'), 'utf8'));

const CONTINENT = { 1415: 'Eastern Kingdoms', 1414: 'Kalimdor', 2521: 'Zephras Isle' };

// After a zone is done, hand over to the next zone on this exploration circuit.
// Starter zones join the same circuit; a zone already explored finishes at once
// and passes the player on. Zephras Isle stays on its own: Explore Azeroth is
// the two continents.
const NEXT = {
	'Dun Morogh': 'Loch Modan',
	'Loch Modan': 'Wetlands',
	'Elwynn Forest': 'Westfall',
	Westfall: 'Redridge Mountains',
	'Redridge Mountains': 'Duskwood',
	Duskwood: 'Stranglethorn Vale',
	Wetlands: 'Arathi Highlands',
	'Tirisfal Glades': 'Silverpine Forest',
	'Silverpine Forest': 'Hillsbrad Foothills',
	'Hillsbrad Foothills': 'Alterac Mountains',
	'Alterac Mountains': 'Arathi Highlands',
	'Arathi Highlands': 'The Hinterlands',
	'The Hinterlands': 'Stranglethorn Vale',
	'Stranglethorn Vale': 'Swamp of Sorrows',
	'Swamp of Sorrows': 'Riverglades',
	Riverglades: 'Badlands',
	Badlands: 'Searing Gorge',
	'Searing Gorge': 'Blasted Lands',
	'Blasted Lands': 'Burning Steppes',
	'Burning Steppes': 'Western Plaguelands',
	'Western Plaguelands': 'Eastern Plaguelands',
	'Eastern Plaguelands': 'Deadwind Pass',
	'Deadwind Pass': 'Durotar',
	Teldrassil: 'Darkshore',
	Darkshore: 'Ashenvale',
	Durotar: 'The Barrens',
	Mulgore: 'The Barrens',
	'The Barrens': 'Stonetalon Mountains',
	'Stonetalon Mountains': 'Ashenvale',
	Ashenvale: 'Thousand Needles',
	'Thousand Needles': 'Desolace',
	Desolace: 'Dustwallow Marsh',
	'Dustwallow Marsh': 'Feralas',
	Feralas: 'Tanaris',
	Tanaris: "Un'Goro Crater",
	"Un'Goro Crater": 'Felwood',
	Felwood: 'Moonglade',
	Moonglade: 'Azshara',
	Azshara: 'Winterspring',
	Winterspring: 'Silithus',
	Silithus: 'Mount Hyjal',
	'Mount Hyjal': "Shen'dralas",
};

const ALLIANCE_TOWNS = new Set([
	'Northshire Valley', 'Goldshire', 'Stormwind City', 'Coldridge Valley', 'Kharanos',
	'Gates of Ironforge', 'Ironforge', 'Thelsamar', 'Sentinel Hill', 'Lakeshire', 'Darkshire',
	'Menethil Harbor', 'Southshore', 'Refuge Pointe', 'Aerie Peak', 'Nethergarde Keep',
	"Morgan's Vigil", 'Shadowglen', 'Dolanaar', 'Darnassus', "Rut'theran Village", 'Auberdine',
	'Astranaar', 'Theramore Isle', "Nijel's Point", 'Stonetalon Peak', 'Talonbranch Glade',
	'Farholde Keep',
]);

const HORDE_TOWNS = new Set([
	'Valley of Trials', "Sen'jin Village", 'Razor Hill', 'Orgrimmar', 'Bloodhoof Village',
	'Thunder Bluff', 'The Crossroads', 'Camp Taurajo', 'Deathknell', 'Brill',
	'Ruins of Lordaeron', 'The Sepulcher', 'Tarren Mill', 'Hammerfall', 'Kargath',
	"Grom'gol Base Camp", 'Stonard', 'Sun Rock Retreat', "Malaka'jin", 'Freewind Post',
	'Shadowprey Village', 'Camp Mojache', 'Brackenwall Village', 'Valormok', 'Bloodvenom Post',
	"Revantusk Village", "Rog'mar",
]);

const HAZARDS = {
	'Stromgarde Keep': 'Elite Syndicate and ogres hold the walls. The discovery counts at the gate.',
	"Mosh'Ogg Ogre Mound": 'Elite ogres live here. Discover the mound from its edge.',
	'Gurubashi Arena': 'The arena ring is free-for-all PvP.',
	"Jintha'Alor": 'Elite trolls hold the upper terraces. Discover it from the bottom.',
	'Blackrock Stronghold': 'Elite Blackrock orcs. Discover it from the edge.',
	'Grim Batol': 'The discovery counts at the Dragonmaw Gates. Stay out of Grim Batol itself.',
	Karazhan: 'High-level undead surround the tower. Discover it from the road.',
	'The Dark Portal': 'This is a level 63 area. Come back when you can survive the approach.',
};

function slug(name) {
	return name
		.toLowerCase()
		.replace(/'/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

function quote(name) {
	return `"${String(name).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function label(overlay) {
	const names = [...new Set(overlay.areas.map((a) => a.name))];
	return names.join(' / ');
}

function levelOf(overlay) {
	return Math.max(...overlay.areas.map((a) => a.level || 0));
}

function pointOf(overlay) {
	return overlay.discoveryPoint || { x: overlay.x, y: overlay.y };
}

function dist(a, b) {
	const dx = a.x - b.x;
	const dy = a.y - b.y;
	return dx * dx + dy * dy;
}

function tour(overlays) {
	const left = overlays.slice().sort((a, b) => levelOf(a) - levelOf(b) || pointOf(a).x - pointOf(b).x);
	if (!left.length) return [];
	const route = [left.shift()];
	while (left.length) {
		const last = pointOf(route[route.length - 1]);
		let best = 0;
		let bestD = Infinity;
		for (let i = 0; i < left.length; i++) {
			const d = dist(last, pointOf(left[i]));
			if (d < bestD) {
				bestD = d;
				best = i;
			}
		}
		route.push(left.splice(best, 1)[0]);
	}
	return route;
}

function townNote(overlay) {
	const names = overlay.areas.map((a) => a.name);
	const alliance = names.some((n) => ALLIANCE_TOWNS.has(n));
	const horde = names.some((n) => HORDE_TOWNS.has(n));
	if (alliance && !horde) return 'Alliance town: Horde characters only need to touch its edge';
	if (horde && !alliance) return 'Horde town: Alliance characters only need to touch its edge';
	return null;
}

function hazardNote(overlay) {
	for (const area of overlay.areas) {
		if (HAZARDS[area.name]) return HAZARDS[area.name];
	}
	return null;
}

function chunks(list, size) {
	const out = [];
	for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
	return out;
}

function knownLevels(overlays) {
	return overlays.map(levelOf).filter((n) => n > 0);
}

function exploreLine(overlay) {
	const p = pointOf(overlay);
	const names = [...new Set(overlay.areas.map((a) => a.name))];
	const notes = [];
	if (names.length > 1) notes.push('any one of these names counts');
	const town = townNote(overlay);
	if (town) notes.push(town);
	const hazard = hazardNote(overlay);
	if (hazard) notes.push(hazard);
	const comment = notes.length ? ` -- ${notes.join('; ')}` : '';
	return `  explore ${p.x},${p.y} ${quote(label(overlay))}${comment}`;
}

function writeGuide(zone, overlays) {
	const id = `azeroth-explorer/${slug(zone.name)}`;
	const nextName = NEXT[zone.name];
	const nextId = nextName ? `azeroth-explorer/${slug(nextName)}` : null;
	const levels = knownLevels(overlays);
	const lo = levels.length ? Math.max(1, Math.min(...levels)) : 0;
	const hi = levels.length ? Math.min(60, Math.max(...levels)) : 0;
	const later = overlays.filter((o) => levelOf(o) >= 60);
	const main = overlays.filter((o) => levelOf(o) < 60);
	const route = tour(main.length ? main : overlays);
	const continent = CONTINENT[zone.parent] || CONTINENT[zone.id] || zone.name;

	const lines = [
		`# ${zone.name}: every discoverable map area, nearest neighbour from the lowest-level area.`,
		`# Coordinates are the Forever client's overlay centres (live map frame).`,
		`guide ${id}`,
		`title ${zone.name}`,
		`category Exploration`,
		`folder Explore Azeroth · ${continent}`,
		`levels 1-60`,
		`coords live`,
		`zone ${zone.name === "Shen'dralas" || zone.name === 'Mount Hyjal' || zone.name === 'Zephras Isle' || zone.name === 'Riverglades' ? `map ${zone.id}` : zone.name}`,
		`keywords Explorer, Legacy, Explore Azeroth, ${continent}, discovery`,
		`why Uncover every area of ${zone.name} toward Explore Azeroth and the Explorer Legacy Point.`,
	];
	if (nextId) lines.push(`next ${nextId}`);
	lines.push('');

	const steps = chunks(route, 6);
	steps.forEach((group, index) => {
		const part = steps.length > 1 ? ` (${index + 1}/${steps.length})` : '';
		lines.push(`step ${zone.name}${part}`);
		if (index === 0) {
			const extra =
				zone.id === 2521
					? ' Zephras Isle is the Skyborne start; Explore Azeroth is the Eastern Kingdoms and Kalimdor, so this island is extra.'
					: ' Open this guide while you quest here: Explore Azeroth needs every area of every zone map on one character.';
			const levelText = !levels.length
				? 'with no exploration level in the client tables'
				: lo === hi
					? `around level ${lo}`
					: `around levels ${lo}-${hi}`;
			lines.push(
				`  tip ${overlays.length} area${overlays.length === 1 ? '' : 's'} to discover here, ${levelText}. Areas you already found tick themselves off.${extra}`,
			);
		}
		for (const overlay of group) lines.push(exploreLine(overlay));
		lines.push('');
	});

	if (later.length && main.length) {
		lines.push(`step ${zone.name}: later areas`);
		lines.push(
			`  tip These areas sit at level 60 or above. Skip this step and come back when the zone is safe.`,
		);
		for (const overlay of tour(later)) lines.push(exploreLine(overlay));
		lines.push('');
	}

	const file = path.join(OUT, `${slug(zone.name)}.guide`);
	fs.writeFileSync(file, `${lines.join('\n').trim()}\n`);
	return { id, file };
}

async function main() {
	const loaded = await loadAreas({
		sourcesDir: path.join(POLESTAR, 'data/sources'),
		offline: true,
		build: '1.60.1.71542',
		islands: [2521],
	});

	fs.mkdirSync(OUT, { recursive: true });
	for (const file of fs.readdirSync(OUT)) {
		if (file.endsWith('.guide')) fs.unlinkSync(path.join(OUT, file));
	}

	const zones = Object.keys(loaded.areas)
		.map((id) => ZONES[id])
		.filter(Boolean);

	const names = new Set(zones.map((zone) => zone.name));
	for (const [from, to] of Object.entries(NEXT)) {
		if (!names.has(from) || !names.has(to)) {
			throw new Error(`next ${from} -> ${to} names a zone this pack does not write`);
		}
	}
	for (const zone of zones) {
		if (zone.name === 'Zephras Isle' || zone.name === "Shen'dralas") continue;
		if (!NEXT[zone.name]) throw new Error(`no next zone after ${zone.name}`);
	}
	for (const start of Object.keys(NEXT)) {
		const seen = new Set();
		let cur = start;
		while (cur) {
			if (seen.has(cur)) throw new Error(`next circuit loops at ${cur}`);
			seen.add(cur);
			cur = NEXT[cur];
		}
	}

	const written = [];
	for (const zone of zones.sort((a, b) => a.name.localeCompare(b.name))) {
		written.push(writeGuide(zone, loaded.areas[zone.id]));
	}

	const areas = Object.values(loaded.areas).reduce((n, list) => n + list.length, 0);
	console.log(`wrote ${written.length} guides, ${areas} areas`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
