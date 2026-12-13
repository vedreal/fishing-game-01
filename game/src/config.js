// config.js — the lake's cast of characters: species, spots, gear, quests.
// Every name, price and colour here is Lanternwater's own.
export const VIEW = { w: 1280, h: 720, waterY: 438, dockX: 318 };
export const DAY = { start: 330, end: 1230, minutesPerSecond: 1.15 };

// fight: darter = short fast runs, bulldog = slow heavy pulls,
// jumper = leaps and shakes, spinner = rolls and changes depth.
export const SPECIES = [
  { id: 'minnow', name: 'Reed Minnow', rarity: 0, spots: ['shallows', 'reeds'], hours: [5, 20], kg: [0.04, 0.22], price: 26, fight: 'darter', strength: 0.25, body: '#9fc6c9', belly: '#eef6ee', fin: '#5e8f96', mark: '#3d6b74', pattern: 'stripe', blurb: 'A silver flicker that lives between the reed stems.' },
  { id: 'sunperch', name: 'Sunperch', rarity: 0, spots: ['shallows', 'reeds'], hours: [6, 19], kg: [0.18, 0.85], price: 34, fight: 'darter', strength: 0.4, body: '#e8a13c', belly: '#f7dd9a', fin: '#b85c2e', mark: '#8a3b22', pattern: 'bars', blurb: 'Painted like a late afternoon and just as warm to hold.' },
  { id: 'mudpup', name: 'Mudpup Catfish', rarity: 0, spots: ['shallows', 'deep'], hours: [5, 21], kg: [0.5, 2.4], price: 30, fight: 'bulldog', strength: 0.65, body: '#6b7a6a', belly: '#c9cdb4', fin: '#46523f', mark: '#2f3a2c', pattern: 'mottle', blurb: 'Whiskers first, questions later. Smells faintly of rain.' },
  { id: 'ember', name: 'Ember Trout', rarity: 1, spots: ['reeds', 'deep'], hours: [5, 11], kg: [0.4, 1.9], price: 72, fight: 'jumper', strength: 0.75, body: '#c96f4a', belly: '#f2d5ae', fin: '#8a3b2e', mark: '#5e2418', pattern: 'spots', blurb: 'Only feeds while the mist is still on the water.' },
  { id: 'glass', name: 'Glass Eel', rarity: 1, spots: ['deep'], hours: [16, 21], kg: [0.3, 1.4], price: 84, fight: 'spinner', strength: 0.7, body: '#a8d8d2', belly: '#eefcf6', fin: '#6fa8a4', mark: '#ffffff', pattern: 'glow', blurb: 'You can see the lantern light straight through it.' },
  { id: 'bramble', name: 'Bramble Bass', rarity: 1, spots: ['reeds', 'shallows'], hours: [7, 18], kg: [0.6, 3.1], price: 58, fight: 'bulldog', strength: 0.85, body: '#5d7d4f', belly: '#d8e2b8', fin: '#39512f', mark: '#24361e', pattern: 'bars', blurb: 'Guards the sunken fence like it still owns the field.' },
  { id: 'copper', name: 'Copper Dace', rarity: 1, spots: ['shallows', 'deep'], hours: [8, 17], kg: [0.25, 1.1], price: 66, fight: 'darter', strength: 0.6, body: '#c97e4e', belly: '#f0d9b0', fin: '#96603a', mark: '#6e3d20', pattern: 'stripe', blurb: 'Flashes copper when it turns, then is gone.' },
  { id: 'willow', name: 'Willow Pike', rarity: 2, spots: ['reeds'], hours: [6, 10], kg: [1.2, 5.6], price: 96, fight: 'jumper', strength: 1.15, body: '#7d9b5e', belly: '#e6eec8', fin: '#4c6636', mark: '#f2f0c8', pattern: 'spots', blurb: 'Long as a willow branch, twice as patient.' },
  { id: 'stone', name: 'Stoneback Sturgeon', rarity: 2, spots: ['deep'], hours: [5, 21], kg: [2.5, 11], price: 110, fight: 'bulldog', strength: 1.45, body: '#7a7f8c', belly: '#d5d8de', fin: '#4c515e', mark: '#33373f', pattern: 'plates', blurb: 'Older than the dock. The dock knows it.' },
  { id: 'moon', name: 'Moon Koi', rarity: 3, spots: ['shallows', 'reeds'], hours: [17, 21], kg: [0.8, 3.4], price: 240, fight: 'spinner', strength: 1.0, body: '#f0e6da', belly: '#fffaf0', fin: '#d88a6a', mark: '#c94f38', pattern: 'patch', blurb: 'Surfaces only when the first lantern is lit.' },
  { id: 'aurora', name: 'Aurora Char', rarity: 3, spots: ['deep'], hours: [5, 8], kg: [0.9, 3.8], price: 265, fight: 'jumper', strength: 1.25, body: '#4a7d9b', belly: '#cfe8dd', fin: '#7d5aa8', mark: '#8fe3c0', pattern: 'glow', blurb: 'Its flank carries colours the sky only borrows.' },
  { id: 'lantern', name: 'The Lanternfish', rarity: 4, spots: ['deep', 'reeds'], hours: [18, 21], kg: [1.5, 4.6], price: 520, fight: 'spinner', strength: 1.6, body: '#2e4a6b', belly: '#b8d4e8', fin: '#e8a13c', mark: '#ffd97a', pattern: 'lantern', blurb: 'Old Mara swears it carries a lit lamp. Catch it and see.' },
];
export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOR = ['#b8c4cc', '#7fd08a', '#5ab0e8', '#c07fe8', '#ffd97a'];

export const SPOTS = [
  { id: 'shallows', name: 'The Shallows', key: '1', depth: 0.35, cast: [430, 760], note: 'Warm, bright, forgiving. Sunperch gather here at noon.' },
  { id: 'reeds', name: 'Reed Bed', key: '2', depth: 0.6, cast: [560, 980], note: 'Cover and ambush. Dawn and dusk bite hardest.' },
  { id: 'deep', name: 'The Deep Drop', key: '3', depth: 0.92, cast: [720, 1180], note: 'Cold and dark. Heavy fish, heavy line recommended.' },
];

export const GEAR = {
  rod: [
    { name: 'Willow Switch', price: 0, cast: 1.0, tension: 1.0, note: 'Cut from the bank. Honest, if bendy.' },
    { name: 'Split-Cane Rod', price: 140, cast: 1.12, tension: 1.15, note: 'Longer casts, softer hands on a surge.' },
    { name: 'Emberglass Rod', price: 420, cast: 1.28, tension: 1.35, note: 'Feels a nibble through your boots.' },
    { name: 'Mara’s Master Rod', price: 1100, cast: 1.45, tension: 1.6, note: 'Built for the fish with the lamp.' },
  ],
  line: [
    { name: 'Twine Line', price: 0, snap: 1.0, note: 'Snaps if you bully a big fish.' },
    { name: 'Braided Line', price: 110, snap: 1.3, note: 'Forgives one hard surge.' },
    { name: 'Ghost Line', price: 360, snap: 1.65, note: 'Nearly invisible, nearly unbreakable.' },
  ],
  bait: [
    { name: 'Garden Worms', price: 0, bite: 1.0, rare: 0, note: 'Everything eats a worm. Eventually.' },
    { name: 'Honey Dough', price: 90, bite: 1.35, rare: 0.04, note: 'Sweet enough to hurry a shy fish.' },
    { name: 'Glow Grubs', price: 300, bite: 1.6, rare: 0.11, note: 'They shine. The deep notices.' },
    { name: 'Lantern Lure', price: 750, bite: 1.9, rare: 0.2, note: 'A tiny lamp on a hook. Dusk loves it.' },
  ],
  lantern: [
    { name: 'No Lantern', price: 0, dusk: 0, note: 'The dark keeps its secrets.' },
    { name: 'Dock Lantern', price: 160, dusk: 0.5, note: 'Draws evening fish to the light.' },
    { name: 'Twin Lanterns', price: 480, dusk: 1.0, note: 'The whole bay glows amber.' },
  ],
};
export const GEAR_LABEL = { rod: 'Rod', line: 'Line', bait: 'Bait', lantern: 'Lantern' };

export const WEATHERS = [
  { id: 'calm', name: 'Calm', bite: 1.0, wind: 0.15, note: 'Glass water. Fish see everything.' },
  { id: 'breeze', name: 'Breeze', bite: 1.2, wind: 0.7, note: 'A ripple hides your line. Bites come quicker.' },
  { id: 'rain', name: 'Soft Rain', bite: 1.45, wind: 0.35, note: 'Rain rings the surface and wakes the deep.' },
  { id: 'mist', name: 'Mist', bite: 1.3, wind: 0.05, note: 'Quiet water, bold fish, poor eyesight all round.' },
];

export const QUEST_POOL = [
  { id: 'q5', text: 'Land 5 fish today', goal: 5, metric: 'caught', reward: 60 },
  { id: 'qrare', text: 'Land a Rare or better fish', goal: 1, metric: 'rare', reward: 120 },
  { id: 'qheavy', text: 'Land a fish over 2.0 kg', goal: 1, metric: 'heavy', reward: 100 },
  { id: 'qspots', text: 'Catch fish at 2 different spots', goal: 2, metric: 'spots', reward: 90 },
  { id: 'qworth', text: 'Make the day worth 250 coins', goal: 250, metric: 'worth', reward: 110 },
  { id: 'qdusk', text: 'Catch a fish after 18:00', goal: 1, metric: 'dusk', reward: 90 },
  { id: 'qperfect', text: 'Hook 3 bites in the perfect window', goal: 3, metric: 'perfect', reward: 130 },
  { id: 'qspecies', text: 'Catch 4 different species', goal: 4, metric: 'species', reward: 140 },
];
