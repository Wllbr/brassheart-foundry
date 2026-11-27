// Buy menu / mode texts for Brassheart Foundry. Keys are the RGS mode names (math bet modes, upper-cased).
// Icons are placeholder SVGs until the final art lands.
import type { BetModeMeta } from 'state-shared';

const icon = (label: string, fill: string) =>
	'data:image/svg+xml;utf8,' +
	encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" rx="28" fill="${fill}"/><text x="100" y="112" font-family="Arial" font-weight="700" font-size="26" fill="#1a0a00" text-anchor="middle">${label}</text></svg>`,
	);
const noAssets = (label: string, fill: string) => ({
	icon: icon(label, fill),
	dialogImage: icon(label, fill),
	dialogVolatility: '',
	volatility: '',
	button: '',
});

export const betModeMeta: BetModeMeta = {
	BASE: {
		mode: 'BASE',
		costMultiplier: 1,
		type: 'default',
		parent: '',
		children: '',
		assets: noAssets('BASE', '#cd7f32'),
		text: { title: '', dialog: '', button: '', betAmountLabel: '', tickerIdle: '', tickerSpin: '', bannerText: '' },
		maxWin: 5000,
	},
	STOKE: {
		mode: 'STOKE',
		costMultiplier: 3,
		type: 'activate',
		parent: '',
		children: '',
		assets: noAssets('STOKE', '#ff7a1a'),
		text: {
			title: 'STOKE THE FURNACE',
			dialog:
				'Ingots land far more often, so The Pour starts about 3.75 times as often. Costs 3x your bet per spin and stays on until you turn it off. RTP 96.50%.',
			description: 'The Pour about 3.75x as often.',
			button: 'ACTIVATE',
			betAmountLabel: 'STOKED',
			tickerIdle: 'STOKE THE FURNACE IS ON',
			tickerSpin: 'GOOD LUCK',
			bannerText: '',
		},
		maxWin: 5000,
	},
	BUY_POUR: {
		mode: 'BUY_POUR',
		costMultiplier: 100,
		type: 'buy',
		parent: '',
		children: '',
		assets: noAssets('THE POUR', '#cd7f32'),
		text: {
			title: 'BUY THE POUR',
			dialog: 'Start The Pour with 6 or 7 ingots, 3 rows open and Heat x1. RTP 96.50%.',
			description: '3 rows, Heat x1',
			button: 'BUY',
			betAmountLabel: 'BUY THE POUR',
			tickerIdle: '',
			tickerSpin: 'THE POUR',
			bannerText: '',
		},
		maxWin: 5000,
	},
	BUY_DOUBLE_POUR: {
		mode: 'BUY_DOUBLE_POUR',
		costMultiplier: 250,
		type: 'buy',
		parent: '',
		children: '',
		assets: noAssets('DOUBLE', '#d7dde3'),
		text: {
			title: 'BUY DOUBLE POUR',
			dialog: 'Start with 8 or 9 ingots, 4 rows open and Heat x2. RTP 96.50%.',
			description: '4 rows, Heat x2',
			button: 'BUY',
			betAmountLabel: 'BUY DOUBLE POUR',
			tickerIdle: '',
			tickerSpin: 'DOUBLE POUR',
			bannerText: '',
		},
		maxWin: 5000,
	},
	BUY_MOTHER_LODE: {
		mode: 'BUY_MOTHER_LODE',
		costMultiplier: 500,
		type: 'buy',
		parent: '',
		children: '',
		assets: noAssets('MOTHER LODE', '#ffd34d'),
		text: {
			title: 'BUY MOTHER LODE',
			dialog: 'Start with 10+ ingots, all 5 rows open, Heat x2 and a Crucible in the centre. RTP 96.50%.',
			description: '5 rows, Heat x2, Crucible',
			button: 'BUY',
			betAmountLabel: 'BUY MOTHER LODE',
			tickerIdle: '',
			tickerSpin: 'MOTHER LODE',
			bannerText: '',
		},
		maxWin: 5000,
	},
};
