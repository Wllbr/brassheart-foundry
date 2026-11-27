import { SECOND } from 'constants-shared/time';

// Win celebration tiers, from the product plan: quiet at or below the bet,
// then 1x / 5x / 20x / 100x / 500x. Level 5 and 9 are kept only so the SDK's
// coin-particle presets line up; getWinLevel never returns them.
export const winLevelMap = {
	1: {
		level: 1,
		alias: 'zero',
		type: 'small',
		text: null,
		presentDuration: 0 * SECOND,
		sound: { sfx: undefined, bgm: undefined },
	},
	2: {
		level: 2,
		alias: 'standard',
		type: 'small',
		text: null,
		presentDuration: 0.6 * SECOND,
		sound: { sfx: undefined, bgm: undefined },
	},
	3: {
		level: 3,
		alias: 'small',
		type: 'small',
		text: null,
		presentDuration: 1.2 * SECOND,
		sound: { sfx: undefined, bgm: undefined },
	},
	4: {
		level: 4,
		alias: 'nice',
		type: 'medium',
		text: 'NICE WIN',
		presentDuration: 2.0 * SECOND,
		sound: { sfx: undefined, bgm: undefined },
	},
	5: {
		level: 5,
		alias: 'substantial',
		type: 'medium',
		text: 'NICE WIN',
		presentDuration: 2.0 * SECOND,
		sound: { sfx: undefined, bgm: undefined },
	},
	6: {
		level: 6,
		alias: 'big',
		type: 'big',
		text: 'BIG WIN',
		presentDuration: 5 * SECOND,
		sound: { sfx: undefined, bgm: 'bgm_winlevel_big' },
	},
	7: {
		level: 7,
		alias: 'superwin',
		type: 'big',
		text: 'HUGE WIN',
		presentDuration: 9 * SECOND,
		sound: { sfx: undefined, bgm: 'bgm_winlevel_superwin' },
	},
	8: {
		level: 8,
		alias: 'mega',
		type: 'big',
		text: 'MEGA WIN',
		presentDuration: 14 * SECOND,
		sound: { sfx: undefined, bgm: 'bgm_winlevel_mega' },
	},
	9: {
		level: 9,
		alias: 'epic',
		type: 'big',
		text: 'MEGA WIN',
		presentDuration: 14 * SECOND,
		sound: { sfx: undefined, bgm: 'bgm_winlevel_epic' },
	},
	10: {
		level: 10,
		alias: 'max',
		type: 'big',
		text: 'MAX WIN',
		presentDuration: 18 * SECOND,
		sound: { sfx: undefined, bgm: 'bgm_winlevel_max' },
	},
} as const;

export type WinLevelMap = typeof winLevelMap;
export type WinLevel = keyof typeof winLevelMap;
export type WinLevelData = WinLevelMap[WinLevel];
export type WinLevelAlias = WinLevelData['alias'];

// Thresholds in multiples of the base bet. Book amounts are in hundredths of the bet.
export const WIN_TIERS: [WinLevel, number][] = [
	[10, 5000],
	[8, 500],
	[7, 100],
	[6, 20],
	[4, 5],
	[3, 1],
];

export const getWinLevel = (bookAmount: number): WinLevel => {
	const x = bookAmount / 100;
	if (x <= 0) return 1;
	for (const [level, threshold] of WIN_TIERS) {
		if (level === 3 ? x > threshold : x >= threshold) return level;
	}
	return 2;
};
