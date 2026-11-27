import _ from 'lodash';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateUi } from 'state-shared';
import { sequence } from 'utils-shared/sequence';

import { eventEmitter } from './eventEmitter';
import { playBookEvent } from './utils';
import { winLevelMap, type WinLevel, type WinLevelData } from './winLevelMap';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';
import type { Position } from './types';
import config from './config';
import { stateFurnace, upsertCell, resetFurnace } from './stateFurnace.svelte';
import { waitForTimeout } from 'utils-shared/wait';
import { formatX } from './utils';

const pace = (ms: number) => waitForTimeout(stateBet.isTurbo ? ms / 3 : ms);
const banner = (text: string, duration = 900) =>
	eventEmitter.broadcastAsync({ type: 'banner', text, duration });
const furnaceSounds = { lock: 'sfx_scatter_stop_3', hammer: 'sfx_wild_explode', row: 'sfx_scatter_win_v2' } as const;

const winLevelSoundsPlay = ({ winLevelData }: { winLevelData: WinLevelData }) => {
	if (winLevelData?.alias === 'max') eventEmitter.broadcastAsync({ type: 'uiHide' });
	if (winLevelData?.sound?.sfx) {
		eventEmitter.broadcast({ type: 'soundOnce', name: winLevelData.sound.sfx });
	}
	if (winLevelData?.sound?.bgm) {
		eventEmitter.broadcast({ type: 'soundMusic', name: winLevelData.sound.bgm });
	}
	if (winLevelData?.type === 'big') {
		eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_bigwin_coinloop' });
	}
};

const winLevelSoundsStop = () => {
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_bigwin_coinloop' });
	if (stateFurnace.show || stateGame.gameType === 'freegame') {
		// check if SUPERSPIN, when finishing a bet.
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
	} else {
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_main' });
	}
	eventEmitter.broadcastAsync({ type: 'uiShow' });
};

const animateSymbols = async ({ positions }: { positions: Position[] }) => {
	eventEmitter.broadcast({ type: 'boardShow' });
	await eventEmitter.broadcastAsync({
		type: 'boardWithAnimateSymbols',
		symbolPositions: positions,
	});
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		const isBonusGame = checkIsMultipleRevealEvents({ bookEvents });
		if (isBonusGame) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		stateGame.gameType = bookEvent.gameType;
		await stateGameDerived.enhancedBoard.spin({
			revealEvent: bookEvent,
			paddingBoard: config.paddingReels[bookEvent.gameType],
		});
		eventEmitter.broadcast({ type: 'soundScatterCounterClear' });
	},
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_winlevel_small' });
		await sequence(bookEvent.wins, async (win) => {
			await animateSymbols({ positions: win.positions });
		});
	},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	// ---- base game features ----
	steamVent: async (bookEvent: BookEventOfType<'steamVent'>) => {
		// The automaton vents steam before the reels stop: 2-4 extra Cog Wilds (cannot lose the spin).
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_multiplier_landing' });
		await banner(`STEAM VENT! +${bookEvent.wilds.length} COG WILDS`, 800);
	},
	crucibleCollect: async (bookEvent: BookEventOfType<'crucibleCollect'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		await animateSymbols({ positions: [bookEvent.crucible, ...bookEvent.ingots] });
		await banner(`CRUCIBLE COLLECT ${formatX(bookEvent.amount)}`, 1000);
	},
	// ---- The Pour (hold-and-win) ----
	pourTrigger: async (bookEvent: BookEventOfType<'pourTrigger'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		await banner(`${bookEvent.tierName.toUpperCase()}!`, 1200);
		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		await eventEmitter.broadcastAsync({ type: 'transition' });
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
		stateGame.gameType = 'freegame';
		resetFurnace();
		stateFurnace.tier = bookEvent.tier;
		stateFurnace.tierName = bookEvent.tierName;
		stateFurnace.rowsOpen = bookEvent.rowsOpen;
		stateFurnace.heat = bookEvent.heat;
		stateFurnace.respins = bookEvent.respins;
		bookEvent.locked.forEach(upsertCell);
		stateFurnace.show = true;
		eventEmitter.broadcast({ type: 'boardHide' });
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await pace(600);
	},
	respin: async (bookEvent: BookEventOfType<'respin'>) => {
		stateFurnace.highlight = [];
		stateFurnace.respins = bookEvent.respinsLeft;
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_reel_stop_1' });
		await pace(450);
	},
	ingotLock: async (bookEvent: BookEventOfType<'ingotLock'>) => {
		bookEvent.new.forEach(upsertCell);
		stateFurnace.highlight = bookEvent.new.map(({ reel, row }) => ({ reel, row }));
		stateFurnace.gauge = bookEvent.gauge;
		stateFurnace.respins = 3; // every new lock resets respins to 3
		eventEmitter.broadcast({ type: 'soundOnce', name: furnaceSounds.lock });
		await pace(500);
	},
	crucibleBonusCollect: async (bookEvent: BookEventOfType<'crucibleBonusCollect'>) => {
		const { reel, row } = bookEvent.crucible;
		upsertCell({ reel, row, type: 'CR', value: bookEvent.amount });
		stateFurnace.highlight = [{ reel, row }];
		await banner(`CRUCIBLE COLLECTS ${formatX(bookEvent.amount)}`, 900);
	},
	hammer: async (bookEvent: BookEventOfType<'hammer'>) => {
		stateFurnace.heat = bookEvent.heat;
		stateFurnace.highlight = [{ reel: bookEvent.reel, row: bookEvent.row }];
		eventEmitter.broadcast({ type: 'soundOnce', name: furnaceSounds.hammer });
		await banner(`HAMMER! HEAT x${bookEvent.heat}`, 900);
	},
	rowUnlock: async (bookEvent: BookEventOfType<'rowUnlock'>) => {
		stateFurnace.rowsOpen = bookEvent.rowsOpen;
		stateFurnace.respins = bookEvent.respinsLeft;
		eventEmitter.broadcast({ type: 'soundOnce', name: furnaceSounds.row });
		await banner(bookEvent.cause === 'bellows' ? 'BELLOWS! NEW ROW' : 'GAUGE FULL! NEW ROW +1 RESPIN', 900);
	},
	furnaceFull: async (bookEvent: BookEventOfType<'furnaceFull'>) => {
		await banner(`FULL FURNACE! +${formatX(bookEvent.amount)}`, 1500);
	},
	pourEnd: async (bookEvent: BookEventOfType<'pourEnd'>) => {
		// Tick up every value left to right, then multiply by Heat.
		stateFurnace.tally = 0;
		for (const cell of bookEvent.cells) {
			stateFurnace.highlight = [{ reel: cell.reel, row: cell.row }];
			stateFurnace.tally += cell.value;
			await pace(140);
		}
		stateFurnace.highlight = [];
		if (bookEvent.heat > 1) {
			await banner(`${formatX(bookEvent.ingotTotal)} x HEAT ${bookEvent.heat}`, 1000);
		}
		stateFurnace.tally = bookEvent.amount;
		await pace(500);
	},
	wincap: async (bookEvent: BookEventOfType<'wincap'>) => {
		await banner(`MAX WIN ${formatX(bookEvent.amount)}`, 2000);
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];

		eventEmitter.broadcast({ type: 'winShow' });
		winLevelSoundsPlay({ winLevelData });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			winLevelData,
		});
		winLevelSoundsStop();
		eventEmitter.broadcast({ type: 'winHide' });
	},
	finalWin: async (bookEvent: BookEventOfType<'finalWin'>) => {
		if (stateFurnace.show) {
			await eventEmitter.broadcastAsync({ type: 'uiHide' });
			await eventEmitter.broadcastAsync({ type: 'transition' });
			resetFurnace();
			stateGame.gameType = 'basegame';
			eventEmitter.broadcast({ type: 'boardShow' });
			eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_main' });
			await eventEmitter.broadcastAsync({ type: 'uiShow' });
		}
	},
	// customised
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		// Resume an interrupted Pour: rebuild the furnace from the events already played.
		for (const event of bookEvent.bookEvents) {
			if (event.type === 'pourTrigger') await playBookEvent(event, { bookEvents: bookEvent.bookEvents });
			else if (['ingotLock', 'hammer', 'rowUnlock', 'crucibleBonusCollect', 'setTotalWin'].includes(event.type))
				playBookEvent(event, { bookEvents: bookEvent.bookEvents });
		}
	},
};
