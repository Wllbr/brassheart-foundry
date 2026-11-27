<script lang="ts">
	// The Pour: 5 x 5 furnace grid drawn over the board. PLACEHOLDER art (graphics + text).
	import _ from 'lodash';
	import { Container, Rectangle, Text } from 'pixi-svelte';
	import { MainContainer } from 'components-layout';

	import { getContext } from '../game/context';
	import { stateFurnace } from '../game/stateFurnace.svelte';
	import { SYMBOL_LOOK, ingotFill } from '../game/constants';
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
			<Rectangle x={-16} y={-16} width={W + 32} height={H + 32} borderRadius={20} backgroundColor={0x140c07} backgroundAlpha={0.96} borderColor={0xff7a1a} borderWidth={5} />
			{#each _.range(REELS) as reel}
				{#each _.range(ROWS) as row}
					{@const cell = cellAt(reel, row)}
					{@const locked = row < firstOpenRow}
					<Container x={reel * CELL + CELL / 2} y={row * CELL + CELL / 2}>
						<Rectangle
							anchor={0.5}
							width={CELL - 8}
							height={CELL - 8}
							borderRadius={12}
							backgroundColor={cell ? (cell.type === 'I' ? ingotFill(cell.value / 100) : SYMBOL_LOOK[cell.type].fill) : locked ? 0x2a2a2a : 0x3b2212}
							backgroundAlpha={locked && !cell ? 0.6 : 1}
							borderColor={isHighlighted(reel, row) ? 0xffffff : 0x000000}
							borderWidth={isHighlighted(reel, row) ? 6 : 2}
						/>
						{#if cell}
							<Text anchor={0.5} y={cell.value ? -13 : 0} text={SYMBOL_LOOK[cell.type].label} style={{ fontFamily: 'proxima-nova', fontSize: 12, fontWeight: '700', fill: 0x1a0a00 }} />
							{#if cell.value}
								<Text anchor={0.5} y={13} text={formatX(cell.value)} style={{ fontFamily: 'proxima-nova', fontSize: 20, fontWeight: '800', fill: 0x1a0a00 }} />
							{/if}
						{:else if locked}
							<Text anchor={0.5} text="LOCKED" style={{ fontFamily: 'proxima-nova', fontSize: 14, fill: 0x777777 }} />
						{/if}
					</Container>
				{/each}
			{/each}

			<!-- header: tier, Heat (only ever rises), respins, pressure gauge -->
			<Text x={0} y={-104} text={stateFurnace.tierName.toUpperCase()} style={{ fontFamily: 'proxima-nova', fontSize: 30, fontWeight: '800', fill: 0xffc46b }} />
			<Text x={W} y={-108} anchor={{ x: 1, y: 0 }} text={`HEAT x${stateFurnace.heat}`} style={{ fontFamily: 'proxima-nova', fontSize: 34, fontWeight: '900', fill: 0xff5a1f }} />
			<Text x={0} y={-58} text={`RESPINS ${stateFurnace.respins}`} style={{ fontFamily: 'proxima-nova', fontSize: 22, fontWeight: '700', fill: 0xffffff }} />
			<Text x={W / 2} y={-58} anchor={{ x: 0.5, y: 0 }} text={`GAUGE ${Math.min(stateFurnace.gauge, 10)}/10`} style={{ fontFamily: 'proxima-nova', fontSize: 22, fontWeight: '700', fill: 0x9fd3ff }} />
			{#if stateFurnace.tally > 0}
				<Text x={W} y={-60} anchor={{ x: 1, y: 0 }} text={formatX(stateFurnace.tally)} style={{ fontFamily: 'proxima-nova', fontSize: 30, fontWeight: '900', fill: 0xffd34d }} />
			{/if}
		</Container>
	</MainContainer>
{/if}
