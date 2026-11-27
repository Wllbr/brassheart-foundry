<script lang="ts">
	// Pay table and game rules for Brassheart Foundry. Shown inside the SDK's HTML modals.
	// Numbers come from math/games/brassheart_foundry (game_config.py) and math/results.
	import { stateModal } from 'state-shared';

	const PAYS = [
		{ name: 'Automaton Heart', pays: [10, 2.5, 0.5] },
		{ name: 'Brass Lantern', pays: [5, 1.5, 0.4] },
		{ name: 'Steam Piston', pays: [3, 1, 0.3] },
		{ name: 'Copper Gear', pays: [2, 0.6, 0.2] },
		{ name: 'Rivet', pays: [1, 0.3, 0.1] },
		{ name: 'Gauge', pays: [0.8, 0.3, 0.1] },
		{ name: 'Wrench', pays: [0.6, 0.2, 0.1] },
		{ name: 'Valve', pays: [0.5, 0.2, 0.1] },
	];

	const MODES = [
		{ name: 'Base game', cost: '1x', text: 'Normal spins.' },
		{ name: 'Stoke the Furnace', cost: '3x', text: 'Twice as many ingots land, so The Pour triggers about 4 times as often.' },
		{ name: 'Buy The Pour', cost: '100x', text: 'Starts The Pour with 6 or 7 ingots.' },
		{ name: 'Buy Double Pour', cost: '250x', text: 'Starts a Double Pour with 8 or 9 ingots.' },
		{ name: 'Buy Mother Lode', cost: '500x', text: 'Starts a Mother Lode with 10 to 12 ingots.' },
	];
</script>

<div class="rules">
	{#if stateModal.modal?.name === 'payTable'}
		<h2>Pay table</h2>
		<p>Pays are multiples of the total bet. 20 fixed lines pay left to right from the first reel.</p>
		<table>
			<thead><tr><th>Symbol</th><th>5</th><th>4</th><th>3</th></tr></thead>
			<tbody>
				{#each PAYS as row}
					<tr><td>{row.name}</td>{#each row.pays as p}<td>{p}x</td>{/each}</tr>
				{/each}
			</tbody>
		</table>
		<p>The Wild substitutes for every paying symbol.</p>
		<p><b>Molten Ingots</b> carry a cash value: bronze 1x to 5x, silver 10x to 25x, gold 50x or 100x the total bet.</p>
	{:else}
		<h2>Game rules</h2>

		<h3>Crucible</h3>
		<p>A Crucible can land on reel 5. It collects the value of every ingot on the screen.</p>

		<h3>Steam Vent</h3>
		<p>On any spin a Steam Vent can add 2 to 4 Wilds to reels 2 to 5 before the spin settles.</p>

		<h3>The Pour</h3>
		<p>6 or more ingots start The Pour. Ingots lock in place on the furnace grid and you get 3 respins. Anything new that lands locks in place and resets the respins to 3. The Pour ends when respins run out or the furnace is full.</p>
		<ul>
			<li><b>The Pour</b> (6 or 7 ingots): 3 rows open, Heat x1.</li>
			<li><b>Double Pour</b> (8 or 9 ingots): 4 rows open, Heat x2.</li>
			<li><b>Mother Lode</b> (10 or more ingots): 5 rows open, Heat x2, and it starts with a Crucible.</li>
		</ul>
		<p><b>Pressure Gauge:</b> fills as new items land in The Pour. At 5 and again at 10, it opens the next row and adds 1 respin.</p>
		<p><b>Hammer:</b> raises Heat by 1.</p>
		<p><b>Bellows:</b> opens the next row.</p>
		<p><b>Crucible:</b> takes the total value of everything on the grid as its own value.</p>
		<p>When The Pour ends, all values on the grid are added and multiplied by Heat. Filling every cell of the 5-row furnace adds a 1,000x Full Furnace prize on top.</p>

		<h3>Bet modes</h3>
		<table>
			<thead><tr><th>Mode</th><th>Cost</th><th></th></tr></thead>
			<tbody>
				{#each MODES as m}
					<tr><td>{m.name}</td><td>{m.cost}</td><td>{m.text}</td></tr>
				{/each}
			</tbody>
		</table>

		<h3>Return to player</h3>
		<p>The theoretical return is 96.50% in every bet mode. The maximum win is 5,000x the total bet in every bet mode. When a round reaches 5,000x it ends straight away and pays 5,000x.</p>

		<h3>General</h3>
		<p>Malfunction voids all pays and plays. If you lose connection, reload the game to finish any unfinished round. The theoretical return is calculated over a very large number of rounds.</p>
	{/if}
</div>

<style>
	.rules {
		color: #f3e3c3;
		text-align: left;
		max-width: 46rem;
		line-height: 1.45;
		font-size: 1rem;
	}
	h2 {
		color: #ffc46b;
		margin: 0.5rem 0 1rem;
	}
	h3 {
		color: #ff9a3c;
		margin: 1.25rem 0 0.4rem;
	}
	table {
		border-collapse: collapse;
		width: 100%;
		margin: 0.5rem 0 1rem;
	}
	th,
	td {
		border-bottom: 1px solid #5a3a1c;
		padding: 0.35rem 0.6rem;
		text-align: left;
	}
	th {
		color: #ffc46b;
	}
</style>
