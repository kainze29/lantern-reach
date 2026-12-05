// The Lantern Reach itself: every planet and site worth reaching, where it sits,
// what a scan finds there, and what it pays. One clear job: the map's facts.
export const WORLD = { width: 3400, height: 2200 };
export const GOAL = { charted: 8, samples: 20 };

export const SITES = [
  { id: 'dock', kind: 'dock', name: 'Lantern Dock', short: 'Lantern Dock', x: 500, y: 1620, r: 44,
    desc: 'Home. Dock here with 8 wonders charted and 20 samples to finish the survey.',
    yieldText: 'home', samples: 0, log: '' },
  { id: 'veyra', kind: 'ocean', name: 'Veyra, the Glass Ocean', short: 'Veyra', x: 980, y: 1240, r: 76,
    desc: 'A world-wide sea under a permanent dawn, clear to 400 metres down.',
    yieldText: '3 samples', samples: 3, hue: ['#7fe7ff', '#1477c9', '#073a75'],
    log: 'Veyra: sonar found a forest of glass sponges 212 m tall, ringing at 41 Hz.' },
  { id: 'ossin', kind: 'desert', name: 'Ossin, the Red Ledger', short: 'Ossin', x: 1500, y: 1680, r: 58,
    desc: 'Dunes scored with straight lines nobody admits to drawing.',
    yieldText: '3 samples', samples: 3, hue: ['#ffd9a0', '#e07840', '#8a3b1d'],
    log: 'Ossin: 37 dune lines point at one buried door, 90 m under the sand.' },
  { id: 'thale', kind: 'ice', name: 'Thale, the Slow Bell', short: 'Thale', x: 720, y: 640, r: 62,
    desc: 'An ice shell that tolls once a day as the tide flexes it.',
    yieldText: '3 samples', samples: 3, hue: ['#ffffff', '#a8dcff', '#4a7fb8'],
    log: 'Thale: the ice bell tolled at 6.2 Hz; brine below is 3x saltier than seawater.' },
  { id: 'brumek', kind: 'lava', name: 'Brumek, the Open Furnace', short: 'Brumek', x: 1520, y: 780, r: 56,
    desc: 'A cracked crust over a magma sea. Rich, hot, and impatient.',
    yieldText: '4 samples', samples: 4, hue: ['#ffe08a', '#ff7a2f', '#6e1408'],
    log: 'Brumek: lava rivers run uphill here, 14 of them, against a 0.8 g pull.' },
  { id: 'saffra', kind: 'gas', name: 'Saffra, the Amber Giant', short: 'Saffra', x: 2080, y: 1300, r: 98,
    desc: 'A ringed gas giant. Skim the rings to scoop fuel, again and again.',
    yieldText: '2 samples + fuel', samples: 2, hue: ['#ffe6b8', '#e8a34c', '#8a5420'], scoop: 'fuel',
    log: 'Saffra: ring ice is 98% clean water; the scoop filled 46 fuel in one pass.' },
  { id: 'ilo', kind: 'jungle', name: 'Ilo, the Breathing Forest', short: 'Ilo', x: 1180, y: 330, r: 60,
    desc: 'Canopy so dense the planet exhales visible green weather.',
    yieldText: '3 samples', samples: 3, hue: ['#c8ffb0', '#3fae5a', '#14532d'],
    log: 'Ilo: 9,000 km of canopy breathes in one rhythm, a 26-hour cycle.' },
  { id: 'nima', kind: 'crystal', name: 'Nima, the Prism Fields', short: 'Nima', x: 2430, y: 640, r: 54,
    desc: 'Crystal plains that split starlight into slow rainbows.',
    yieldText: '4 samples', samples: 4, hue: ['#ffd6ff', '#b06ee8', '#4a1d7a'],
    log: 'Nima: prisms bend light 11 degrees further than physics allows. Twice.' },
  { id: 'orun', kind: 'storm', name: 'Orun, the Turning Eye', short: 'Orun', x: 2780, y: 1520, r: 70,
    desc: 'One storm, three centuries old, with a calm green eye.',
    yieldText: '4 samples', samples: 4, hue: ['#b8ffe0', '#2fae8f', '#0b4a44'],
    log: 'Orun: the eye is calm to 0.4 km/h while the wall spins at 310 km/h.' },
  { id: 'choir', kind: 'choir', name: 'The Quiet Choir', short: 'Quiet Choir', x: 3060, y: 330, r: 64, hidden: true,
    desc: 'A planet that hums in harmony and was on no chart until you listened.',
    yieldText: '6 samples', samples: 6, hue: ['#fff3c8', '#e8c85a', '#7a5a10'],
    log: 'The Quiet Choir: 64 stone throats sing one chord, tuned to 432.0 Hz exactly.' },
  { id: 'mothlight', kind: 'derelict', name: 'Derelict SS Mothlight', short: 'SS Mothlight', x: 1760, y: 1040, r: 30,
    desc: 'A survey ship from a century ago, still holding its last course.',
    yieldText: '2 samples + tanks', samples: 2, effect: 'tanks',
    log: 'SS Mothlight: her tanks fit ours. Max fuel +40, and her log ends mid-word.' },
  { id: 'comet', kind: 'comet', name: 'Comet Pell', short: 'Comet Pell', x: 980, y: 1880, r: 26,
    desc: 'A slow comet with a tail of clean ice. Harvest it for fuel.',
    yieldText: '2 samples + fuel', samples: 2, scoop: 'fuel',
    log: 'Comet Pell: tail ice is 12,000 years old and melts straight into fuel.' },
  { id: 'spire', kind: 'spire', name: 'The Signal Spire', short: 'Signal Spire', x: 2280, y: 1880, r: 30,
    desc: 'A listening post that hears something answering from the dark.',
    yieldText: '2 samples + signal', samples: 2, effect: 'signal',
    log: 'Signal Spire: a reply, 41 seconds late, from a planet on no chart.' },
  { id: 'gravel', kind: 'belt', name: 'The Gravel Choir', short: 'Gravel Choir', x: 1920, y: 430, r: 46,
    desc: 'An asteroid belt that chimes when the rocks collide. Mind the hull.',
    yieldText: '3 samples', samples: 3,
    log: 'Gravel Choir: 1,400 rocks chime in C major when the belt turns.' },
  { id: 'ember', kind: 'star', name: 'Ember, the Small Sun', short: 'Ember', x: 2620, y: 1010, r: 58,
    desc: 'A dwarf star. Beautiful, and it cooks hull plating up close.',
    yieldText: '3 samples', samples: 3,
    log: 'Ember: a sun 0.3x ours, flaring every 19 minutes like clockwork.' },
];

export function siteById(id) {
  return SITES.find((site) => site.id === id) || SITES[0];
}

export function scanRadius(site) {
  return site.r + 105;
}
