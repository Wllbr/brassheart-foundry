/**
 * DEMO MODE: lets the game run on any static host with no Stake Engine RGS.
 *
 * Active when the page URL has no `rgs_url` (or has `demo=1`). It answers the RGS calls in the browser:
 * a fake $1,000 balance, and every bet plays a real book drawn (by the optimized weights) from
 * static/demo/<mode>.json, exported by math/games/brassheart_foundry/tools/export_demo_books.py.
 * On Stake Engine (rgs_url present) this file does nothing.
 */
const MULT = 1_000_000; // API amount multiplier: 1_000_000 = $1
const COST: Record<string, number> = {
	base: 1,
	stoke: 3,
	buy_pour: 100,
	buy_double_pour: 250,
	buy_mother_lode: 500,
};

type DemoBook = { id: number; payoutMultiplier: number; events: unknown[] };
type Pool = { draws: number[]; books: Record<string, DemoBook> };

export const isDemo = () => {
	if (typeof window === 'undefined') return false;
	const params = new URLSearchParams(window.location.search);
	return params.get('demo') === '1' || !params.get('rgs_url');
};

export const installDemoRgs = () => {
	if (!isDemo() || (window as any).__demoRgsInstalled) return;
	(window as any).__demoRgsInstalled = true;

	const realFetch = window.fetch.bind(window);
	const base = new URL('.', window.location.href).href;
	const pools: Record<string, Promise<Pool>> = {};
	const loadPool = (mode: string) =>
		(pools[mode] ??= realFetch(`${base}demo/${mode}.json`).then((r) => r.json()));

	let balance = 1000 * MULT;
	let pending = 0;
	let roundID = 1;

	const json = (data: unknown) =>
		new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });

	window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		// With an empty rgs_url the SDK asks for 'https:///wallet/...', which the browser turns into 'https://wallet/...'.
		const path = '/' + url.replace(/^https?:\/+/, '').replace(/^[^/]*\/(?=(wallet|bet)\/)/, '');
		const body = init?.body ? JSON.parse(String(init.body)) : {};

		if (path.startsWith('/wallet/authenticate')) {
			const levels = [0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 4, 6, 8, 10, 20, 50, 100].map((x) => x * MULT);
			return json({
				balance: { amount: balance, currency: 'USD' },
				config: {
					gameID: 'brassheart_foundry',
					minBet: levels[0],
					maxBet: levels[levels.length - 1],
					stepBet: 0.1 * MULT,
					defaultBetLevel: 1 * MULT,
					betLevels: levels,
					betModes: {},
					jurisdiction: {
						socialCasino: false,
						disabledFullscreen: false,
						disabledTurbo: false,
						disabledSuperTurbo: false,
						disabledAutoplay: false,
						disabledSlamstop: false,
						disabledSpacebar: false,
						disabledBuyFeature: false,
						displayNetPosition: false,
						displayRTP: true,
						displaySessionTimer: false,
						minimumRoundDuration: 0,
					},
				},
			});
		}
		if (path.startsWith('/wallet/play')) {
			const mode = String(body.mode || 'base').toLowerCase();
			const cost = COST[mode] ?? 1;
			const stake = Number(body.amount) * cost;
			if (stake > balance) {
				return json({ error: 'ERR_IPB', message: 'Demo balance too low. Reload the page to reset it to $1,000.' });
			}
			const pool = await loadPool(COST[mode] ? mode : 'base');
			const book = pool.books[pool.draws[Math.floor(Math.random() * pool.draws.length)]];
			balance -= stake;
			const payoutMultiplier = book.payoutMultiplier / 100;
			pending = Math.round(Number(body.amount) * payoutMultiplier);
			return json({
				balance: { amount: balance, currency: 'USD' },
				round: {
					roundID: roundID++,
					amount: Number(body.amount),
					payout: pending,
					payoutMultiplier,
					active: payoutMultiplier > 0,
					mode,
					event: null,
					state: book.events,
				},
			});
		}
		if (path.startsWith('/wallet/end-round')) {
			balance += pending;
			pending = 0;
			return json({ balance: { amount: balance, currency: 'USD' } });
		}
		if (path.startsWith('/bet/event')) return json({ event: body.event });
		if (path.startsWith('/wallet/balance')) return json({ balance: { amount: balance, currency: 'USD' } });
		return realFetch(input as RequestInfo, init);
	};
};
