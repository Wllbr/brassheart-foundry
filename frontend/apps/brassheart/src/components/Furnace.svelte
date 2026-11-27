<script lang="ts">
	// The Pour: 5 x 5 furnace grid drawn over the board, with the rendered symbol art in each cell.
	import _ from 'lodash';
	import { BitmapText, Container, Rectangle, Sprite, Text } from 'pixi-svelte';
	import { MainContainer } from 'components-layout';

	import { getContext } from '../game/context';
	import { stateFurnace } from '../game/stateFurnace.svelte';
	import { symbolKey } from '../game/constants';
	import { formatX } from '../game/utils';
	import config from '../game/config';

	const context = getContext();
	const CELL = 84;
	const ROWS = config.pourRows;
	const REELS = config.numReels;
	const W = CELL * REELS;
	const H = CELL * ROWS;
	const origin = $derived({
		x: context.stateGameDerived.boardLayout().x - W / 2,
		y: context.stateGameDerived.boardLayout().y - H / 2 + 30,
	});
	const firstOpenRow = $derived(ROWS - stateFurnace.rowsOpen);
	const cellAt = (reel: number, row: number) =>
		stateFurnace.cells.find((c) => c.reel === reel && c.row === row);
	const isHighlighted = (reel: number, row: number) =>
		stateFurnace.highlight.some((p) => p.reel === reel && p.row === row);
</script>

{#if stateFurnace.show}
	<MainContainer>
		<Container x={origin.x} y={origin.y}>
			<Rectangle x={-18} y={-18} width={W + 36} height={H + 36} borderRadius={22} backgroundColor={0x140c07} backgroundAlpha={0.97} borderColor={0xd99a3a} borderWidth={6} />
			<Rectangle x={-9} y={-9} width={W + 18} height={H + 18} borderRadius={16} backgroundAlpha={0} borderColor={0xff6a1a} borderWidth={2} />
			{#each _.range(REELS) as reel}
				{#each _.range(ROWS) as row}
					{@const cell = cellAt(reel, row)}
					{@const locked = row < firstOpenRow}
					<Container x={reel * CELL + CELL / 2} y={row * CELL + CELL / 2}>
						<Rectangle
							anchor={0.5}
							width={CELL - 6}
							height={CELL - 6}
							borderRadius={12}
							backgroundColor={locked ? 0x120c09 : 0x2a1509}
							backgroundAlpha={locked ? 0.75 : 1}
							borderColor={isHighlighted(reel, row) ? 0xffe08a : locked ? 0x3a2a20 : 0x8a5a2a}
							borderWidth={isHighlighted(reel, row) ? 5 : 2}
						/>
						{#if isHighlighted(reel, row)}
							<Sprite key="particle_glow.png" anchor={0.5} width={CELL * 1.5} height={CELL * 1.5} blendMode="add" alpha={0.8} />
						{/if}
						{#if cell}
							<Sprite key={symbolKey(cell.type, cell.value / 100)} anchor={0.5} width={CELL * 0.98} height={CELL * 0.98} />
							{#if cell.value}
								<BitmapText anchor={0.5} y={2} text={formatX(cell.value)} style={{ fontFamily: 'gold', fontSize: 24, align: 'center' }} />
							{/if}
						{:else if locked}
							<Text anchor={0.5} text="LOCKED" style={{ fontFamily: 'proxima-nova', fontSize: 13, fontWeight: '700', fill: 0x6b5545, letterSpacing: 2 }} />
						{/if}
					</Container>
				{/each}
			{/each}

			<!-- header: tier, Heat (only ever rises), respins, pressure gauge -->
			<BitmapText x={0} y={-110} text={stateFurnace.tierName.toUpperCase()} style={{ fontFamily: 'gold', fontSize: 36 }} />
			<BitmapText x={W} y={-114} anchor={{ x: 1, y: 0 }} text={`HEAT X${stateFurnace.heat}`} style={{ fontFamily: 'gold', fontSize: 42 }} tint={0xff8a4a} />
			<Text x={0} y={-58} text={`RESPINS ${stateFurnace.respins}`} style={{ fontFamily: 'proxima-nova', fontSize: 22, fontWeight: '700', fill: 0xffffff }} />
			<Text x={W / 2} y={-58} anchor={{ x: 0.5, y: 0 }} text={`GAUGE ${Math.min(stateFurnace.gauge, 10)}/10`} style={{ fontFamily: 'proxima-nova', fontSize: 22, fontWeight: '700', fill: 0x9fd3ff }} />
			{#if stateFurnace.tally > 0}
				<BitmapText x={W} y={-64} anchor={{ x: 1, y: 0 }} text={formatX(stateFurnace.tally)} style={{ fontFamily: 'gold', fontSize: 34 }} />
			{/if}
		</Container>
	</MainContainer>
{/if}
