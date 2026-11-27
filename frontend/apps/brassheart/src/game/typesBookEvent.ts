import type { BetType } from 'rgs-requests';

import type { SymbolName, RawSymbol, GameType, Position } from './types';

// book events shared with scatter game
type BookEventReveal = {
	index: number;
	type: 'reveal';
	board: RawSymbol[][];
	paddingPositions: number[];
	anticipation: number[];
	gameType: GameType;
};

type BookEventSetTotalWin = {
	index: number;
	type: 'setTotalWin';
	amount: number;
};

type BookEventFinalWin = {
	index: number;
	type: 'finalWin';
	amount: number;
};

type BookEventFreeSpinTrigger = {
	index: number;
	type: 'freeSpinTrigger';
	totalFs: number;
	positions: Position[];
};

type BookEventUpdateFreeSpin = {
	index: number;
	type: 'updateFreeSpin';
	amount: number;
	total: number;
};

type BookEventSetWin = {
	index: number;
	type: 'setWin';
	amount: number;
	winLevel: number;
};

type BookEventFreeSpinEnd = {
	index: number;
	type: 'freeSpinEnd';
	amount: number;
	winLevel: number;
};

type BookEventWinInfo = {
	index: number;
	type: 'winInfo';
	totalWin: number;
	wins: {
		symbol: SymbolName;
		kind: number;
		win: number;
		positions: Position[];
		meta: {
			lineIndex: number;
			multiplier: number;
			winWithoutMult: number;
			globalMult: number;
			lineMultiplier: number;
		};
	}[];
};


// ---- Brassheart Foundry events (see math/games/brassheart_foundry/game_events.py) ----
type Cell = { reel: number; row: number; type: 'I' | 'CR' | 'HM' | 'BL'; value: number };

type BookEventSteamVent = { index: number; type: 'steamVent'; wilds: Position[] };
type BookEventCrucibleCollect = {
	index: number;
	type: 'crucibleCollect';
	crucible: Position;
	ingots: (Position & { value: number })[];
	amount: number;
};
type BookEventPourTrigger = {
	index: number;
	type: 'pourTrigger';
	tier: 1 | 2 | 3;
	tierName: string;
	rowsOpen: number;
	heat: number;
	respins: number;
	locked: Cell[];
};
type BookEventRespin = { index: number; type: 'respin'; respinsLeft: number };
type BookEventIngotLock = { index: number; type: 'ingotLock'; new: Cell[]; gauge: number };
type BookEventCrucibleBonusCollect = {
	index: number;
	type: 'crucibleBonusCollect';
	crucible: Position;
	amount: number;
	boardTotal: number;
};
type BookEventHammer = { index: number; type: 'hammer'; reel: number; row: number; heat: number };
type BookEventRowUnlock = {
	index: number;
	type: 'rowUnlock';
	row: number;
	rowsOpen: number;
	cause: 'gauge' | 'bellows';
	respinsLeft: number;
};
type BookEventFurnaceFull = { index: number; type: 'furnaceFull'; amount: number };
type BookEventPourEnd = {
	index: number;
	type: 'pourEnd';
	cells: Cell[];
	ingotTotal: number;
	heat: number;
	furnaceFull: boolean;
	amount: number;
};
type BookEventWincap = { index: number; type: 'wincap'; amount: number };

// customised
type BookEventCreateBonusSnapshot = {
	index: number;
	type: 'createBonusSnapshot';
	bookEvents: BookEvent[];
};

export type BookEvent =
	| BookEventReveal
	| BookEventWinInfo
	| BookEventSetTotalWin
	| BookEventCreateBonusSnapshot
	| BookEventFinalWin
	| BookEventSetWin
	| BookEventSteamVent
	| BookEventCrucibleCollect
	| BookEventPourTrigger
	| BookEventRespin
	| BookEventIngotLock
	| BookEventCrucibleBonusCollect
	| BookEventHammer
	| BookEventRowUnlock
	| BookEventFurnaceFull
	| BookEventPourEnd
	| BookEventWincap
	// customised
	| BookEventCreateBonusSnapshot;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };
