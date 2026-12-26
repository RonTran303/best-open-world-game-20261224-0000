// LANTERNVALE — static content tables. Every count the HUD, title and map
// screens print is measured from these arrays at runtime, never typed twice.

export const WORLD = { w: 3400, h: 2550, tile: 50 };

export const HOOK =
  'Your lantern light is the map — roads only exist where you have carried light.';

// Eight regions, each with its own ground palette, tree kind and weather bias.
// cx/cy is the region heart; a point belongs to its nearest heart.
export const REGIONS = [
  { name: 'Emberfall Vale', cx: 760, cy: 1460, ground: ['#7fae56', '#74a24e', '#8ab863'], tree: 'oak', accent: '#ffb347', blurb: 'Lantern-lit meadows where every road begins.' },
  { name: 'Mistwood', cx: 640, cy: 620, ground: ['#4e7d52', '#456f49', '#59895c'], tree: 'pine', accent: '#bfe3c8', blurb: 'Fog hangs between the pines until noon.' },
  { name: 'Sunspire Steppe', cx: 1780, cy: 560, ground: ['#c2a95e', '#b69c52', '#cdb36c'], tree: 'acacia', accent: '#ffe08a', blurb: 'Golden grass under a hammering sun.' },
  { name: 'Frostmere', cx: 2820, cy: 520, ground: ['#eef4f8', '#d7e7f2', '#f8fcfe'], tree: 'snowpine', accent: '#9fd4e8', blurb: 'A white silence broken only by bells.' },
  { name: 'Glassdune', cx: 2860, cy: 1420, ground: ['#eec27f', '#e0a95c', '#f5d296'], tree: 'cactus', accent: '#ff9d5c', blurb: 'Dunes that ring faintly at dusk.' },
  { name: 'Coralmarsh', cx: 1780, cy: 2080, ground: ['#6f9a6a', '#63905f', '#7ba576'], tree: 'willow', accent: '#ffb3a0', blurb: 'Reeds, slow water and heron shrines.' },
  { name: 'Ashen Hollow', cx: 680, cy: 2180, ground: ['#5d4c46', '#4e3f3a', '#6c5951'], tree: 'dead', accent: '#ff7a4d', blurb: 'Old ash, warm stones, ember vents.' },
  { name: 'Starfall Highlands', cx: 2860, cy: 2180, ground: ['#8a7fc0', '#786db0', '#9d92d4'], tree: 'crystal', accent: '#c9b8ff', blurb: 'Violet grass where meteors once fell.' },
];

// 24 named landmarks, three per region. The first in each region carries a
// Great Lantern: light all eight and the vale's roads join into one map.
export const LANDMARKS = [
  // Emberfall Vale
  { name: 'Lanternford', region: 0, kind: 'town', x: 820, y: 1420, great: true },
  { name: 'Old Mill of Brann', region: 0, kind: 'windmill', x: 480, y: 1180 },
  { name: 'Pilgrim Bridge', region: 0, kind: 'bridge', x: 1330, y: 1560 },
  // Mistwood
  { name: 'Mistwood Beacon', region: 1, kind: 'tower', x: 640, y: 560, great: true },
  { name: 'Hollowroot Shrine', region: 1, kind: 'shrine', x: 360, y: 860 },
  { name: 'Fogbell Ruins', region: 1, kind: 'ruins', x: 980, y: 380 },
  // Sunspire Steppe
  { name: 'Sunspire Gate', region: 2, kind: 'gate', x: 1780, y: 520, great: true },
  { name: 'Kite Market', region: 2, kind: 'town', x: 2080, y: 820 },
  { name: 'Windharp Stones', region: 2, kind: 'stones', x: 1460, y: 300 },
  // Frostmere
  { name: 'Frostmere Light', region: 3, kind: 'lighthouse', x: 2820, y: 460, great: true },
  { name: 'Bellfrost Village', region: 3, kind: 'town', x: 2520, y: 760 },
  { name: 'Aurora Observatory', region: 3, kind: 'observatory', x: 3120, y: 300 },
  // Glassdune
  { name: 'Glassdune Spire', region: 4, kind: 'tower', x: 2860, y: 1360, great: true },
  { name: 'Sirocco Bazaar', region: 4, kind: 'town', x: 2560, y: 1660 },
  { name: 'Singing Dune Arch', region: 4, kind: 'arch', x: 3160, y: 1080 },
  // Coralmarsh
  { name: 'Heronlight Dock', region: 5, kind: 'dock', x: 1760, y: 1960, great: true },
  { name: 'Reedwater Hamlet', region: 5, kind: 'town', x: 1420, y: 2240 },
  { name: 'Sunken Bell Chapel', region: 5, kind: 'chapel', x: 2140, y: 2280 },
  // Ashen Hollow
  { name: 'Emberheart Forge', region: 6, kind: 'forge', x: 680, y: 2120, great: true },
  { name: 'Cinderwatch Post', region: 6, kind: 'tower', x: 1020, y: 2320 },
  { name: 'Obsidian Stair', region: 6, kind: 'ruins', x: 380, y: 1920 },
  // Starfall Highlands
  { name: 'Starfall Crown', region: 7, kind: 'observatory', x: 2860, y: 2120, great: true },
  { name: 'Meteorite Garden', region: 7, kind: 'stones', x: 2500, y: 2380 },
  { name: 'Violet Lantern Row', region: 7, kind: 'town', x: 3180, y: 1880 },
];

// 48 named townsfolk. Roles decide their cloak colour and errand flavour;
// every one has a spoken line when you press E beside them.
export const NPC_NAMES = [
  'Mira the Lamplighter', 'Old Brann', 'Sister Wren', 'Tomas Reed', 'Pell the Carter',
  'Aunt Sable', 'Fenwick', 'Lio the Ferryman', 'Marla Vane', 'Cobb',
  'Yara of the Reeds', 'Brother Ansel', 'Nix', 'Petra Hollow', 'Samir the Kitewright',
  'Grandmother Rue', 'Hollis', 'Tilda Frost', 'Corin Bell', 'Vesna',
  'Odric the Smith', 'Lena Marsh', 'Fenn', 'Isolde', 'Rurik the Bellfounder',
  'Ana Glass', 'Moss', 'Elder Tam', 'Saffron', 'Borin Ash',
  'Willa Star', 'Hector Vale', 'Mina Quill', 'Dario', 'Fenna the Herbalist',
  'Osric', 'Luma', 'Tobias Crane', 'Ines Dune', 'Garrick',
  'Selma Snow', 'Piotr', 'Amara Lin', 'Joss the Shepherd', 'Vera Night',
  'Caspar', 'Odette', 'Renn the Cartographer',
];
export const NPC_ROLES = [
  'lamplighter', 'miller', 'shrinekeeper', 'fisher', 'carter', 'herbalist',
  'watcher', 'ferryman', 'merchant', 'shepherd', 'reedcutter', 'pilgrim',
];
export const NPC_LINES = [
  'Carry your light a little further each night, and the vale grows.',
  'The road was not there yesterday. You walked it, so now it is.',
  'Mind the mist — it borrows roads that nobody walks.',
  'Eight Great Lanterns, one map. That is the whole of the law.',
  'I saw your lantern from the ridge. The dark stepped aside.',
  'Ember shards sing when a storm is coming. Listen.',
  'A cart is fast, a boat is patient, feet remember best.',
  'When the last lantern wakes, we will all know the way home.',
  'Do not trust a road you have not lit yourself.',
  'The herons nest where the water keeps its promises.',
  'Every name on the map was once somebody walking at night.',
  'Bring me news of the far regions and I will feed you soup.',
];

// Four weathers rotate through the day; each changes light and particles.
export const WEATHERS = [
  { name: 'Clear', icon: '☀' },
  { name: 'Rain', icon: '☂' },
  { name: 'Mist', icon: '≋' },
  { name: 'Emberfall', icon: '✦' },
];

// Three ways to cross the vale. Speeds are world pixels per second.
export const MODES = {
  foot: { label: 'On foot', speed: 185 },
  cart: { label: 'Lantern cart', speed: 330 },
  boat: { label: 'Reed boat', speed: 285 },
};

// Quest errand shapes. world.js deals 36 of them across givers and targets.
export const QUEST_KINDS = ['visit', 'gather', 'talk', 'light'];
export const QUEST_VERBS = {
  visit: 'Carry light to',
  gather: 'Gather ember shards for',
  talk: 'Take word to',
  light: 'Wake the lantern at',
};

export const COUNTS = {
  regions: REGIONS.length,
  landmarks: LANDMARKS.length,
  greatLanterns: LANDMARKS.filter((l) => l.great).length,
  npcs: NPC_NAMES.length,
  quests: 36,
  shards: 120,
  modes: Object.keys(MODES).length,
  weathers: WEATHERS.length,
};
