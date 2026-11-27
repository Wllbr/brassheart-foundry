import _ from 'lodash';

import type { RawSymbol, SymbolState } from './types';

export const SYMBOL_SIZE = 120;

export const REEL_PADDING = 0.53;

// initial board (padded top and bottom)
const b = (...names: string[]) => names.map((name) => ({ name }) as RawSymbol);
export const INITIAL_BOARD: RawSymbol[][] = [
	b('L2', 'L1', 'L4', 'H2', 'L1'),
	b('H1', 'L3', 'L2', 'H3', 'L4'),
	b('L3', 'H4', 'L3', 'H4', 'L4'),
	b('H4', 'H3', 'L4', 'L1', 'L1'),
	b('L1', 'H3', 'L3', 'H1', 'H1'),
];

export const BOARD_DIMENSIONS = { x: INITIAL_BOARD.length, y: INITIAL_BOARD[0].length - 2 };

export const BOARD_SIZES = {
	width: SYMBOL_SIZE * BOARD_DIMENSIONS.x,
	height: SYMBOL_SIZE * BOARD_DIMENSIONS.y,
};

export const BACKGROUND_RATIO = 2039 / 1000;
export const PORTRAIT_BACKGROUND_RATIO = 1242 / 2208;
const PORTRAIT_RATIO = 800 / 1422;
const LANDSCAPE_RATIO = 1600 / 900;
const DESKTOP_RATIO = 1422 / 800;

const DESKTOP_HEIGHT = 800;
const LANDSCAPE_HEIGHT = 900;
const PORTRAIT_HEIGHT = 1422;
export const DESKTOP_MAIN_SIZES = { width: DESKTOP_HEIGHT * DESKTOP_RATIO, height: DESKTOP_HEIGHT };
export const LANDSCAPE_MAIN_SIZES = {
	width: LANDSCAPE_HEIGHT * LANDSCAPE_RATIO,
	height: LANDSCAPE_HEIGHT,
};
export const PORTRAIT_MAIN_SIZES = {
	width: PORTRAIT_HEIGHT * PORTRAIT_RATIO,
	height: PORTRAIT_HEIGHT,
};

export const HIGH_SYMBOLS = ['H1', 'H2', 'H3', 'H4'];

export const INITIAL_SYMBOL_STATE: SymbolState = 'static';

const SPIN_OPTIONS_SHARED = {
	reelBounceBackSpeed: 0.15,
	reelSpinSpeedBeforeBounce: 4,
	reelPaddingMultiplierNormal: 1.2,
	reelPaddingMultiplierAnticipated: 10,
	reelSpinDelay: 145,
};

export const SPIN_OPTIONS_DEFAULT = {
	...SPIN_OPTIONS_SHARED,
	reelPreSpinSpeed: 2,
	reelSpinSpeed: 3,
	reelBounceSizeMulti: 0.3,
};

export const SPIN_OPTIONS_FAST = {
	...SPIN_OPTIONS_SHARED,
	reelPreSpinSpeed: 5,
	reelSpinSpeed: 5,
	reelBounceSizeMulti: 0.05,
};

export const MOTION_BLUR_VELOCITY = 31;

export const zIndexes = {
	background: {
		backdrop: -3,
		normal: -2,
		feature: -1,
	},
};



/**
 * PLACEHOLDER ART. Every symbol is drawn with Pixi graphics + text until the AI-made,
 * hand-finished art from the art pipeline lands. Swap this map for sprite/Spine entries then.
 */
export type SymbolLook = { label: string; fill: number; text: number; shape: 'square' | 'round' | 'hex' };
export const SYMBOL_LOOK: Record<string, SymbolLook> = {
	L1: { label: 'RIVET', fill: 0x5b6470, text: 0xe8e8e8, shape: 'square' },
	L2: { label: 'GAUGE', fill: 0x4c6a5c, text: 0xe8e8e8, shape: 'square' },
	L3: { label: 'WRENCH', fill: 0x5a5170, text: 0xe8e8e8, shape: 'square' },
	L4: { label: 'VALVE', fill: 0x6b4f43, text: 0xe8e8e8, shape: 'square' },
	H1: { label: 'HEART', fill: 0xb3262e, text: 0xfff1d6, shape: 'round' },
	H2: { label: 'LANTERN', fill: 0xc98a1b, text: 0x2a1a05, shape: 'round' },
	H3: { label: 'PISTON', fill: 0x8a8f99, text: 0x1a1a1a, shape: 'round' },
	H4: { label: 'GEAR', fill: 0xb8662e, text: 0xfff1d6, shape: 'round' },
	W: { label: 'COG\nWILD', fill: 0x2e86c1, text: 0xffffff, shape: 'hex' },
	I: { label: 'INGOT', fill: 0xff7a1a, text: 0x2a0d00, shape: 'hex' },
	CR: { label: 'CRUCIBLE', fill: 0x7d1fa8, text: 0xffffff, shape: 'hex' },
	HM: { label: 'HAMMER', fill: 0xe8c547, text: 0x1a1a1a, shape: 'hex' },
	BL: { label: 'BELLOWS', fill: 0x3fa34d, text: 0xffffff, shape: 'hex' },
};

/** Ingot tint by value (x bet): bronze 1-5, silver 10-25, gold 50+. */
export const ingotFill = (value: number) => (value >= 50 ? 0xffd34d : value >= 10 ? 0xd7dde3 : 0xcd7f32);

export const SCATTER_LAND_SOUND_MAP = {
	1: 'sfx_scatter_stop_1',
	2: 'sfx_scatter_stop_2',
	3: 'sfx_scatter_stop_3',
	4: 'sfx_scatter_stop_4',
	5: 'sfx_scatter_stop_5',
} as const;
