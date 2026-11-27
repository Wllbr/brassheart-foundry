<script lang="ts">
	// Rendered symbol art (Blender, art/tools/render_symbols.py) with a code-driven win pulse and glow.
	import { onMount } from 'svelte';
	import { BitmapText, Container, Sprite } from 'pixi-svelte';

	import { SYMBOL_SIZE, symbolKey } from '../game/constants';
	import type { SymbolState, RawSymbol } from '../game/types';
	import { formatX } from '../game/utils';

	type Props = {
		x?: number;
		y?: number;
		state: SymbolState;
		rawSymbol: RawSymbol;
		oncomplete?: () => void;
		loop?: boolean;
	};

	const props: Props = $props();
	const value = $derived(typeof props.rawSymbol.prize === 'number' ? props.rawSymbol.prize : 0);
	const key = $derived(symbolKey(props.rawSymbol.name, value / 100));
	const size = SYMBOL_SIZE * 1.04;
	const isWin = $derived(props.state === 'win');
	let pulse = $state(1);
	let glow = $state(0);

	// Win state: a punchy pulse with a furnace glow behind, then report completion (the board waits on it).
	$effect(() => {
		if (props.state === 'win') {
			let frame = 0;
			const id = setInterval(() => {
				frame += 1;
				const t = frame / 28;
				pulse = 1 + 0.12 * Math.sin(t * Math.PI * 2) * (1 - t * 0.5);
				glow = Math.sin(Math.min(1, t) * Math.PI);
				if (frame >= 28) {
					clearInterval(id);
					pulse = 1;
					glow = 0;
					props.oncomplete?.();
				}
			}, 25);
			return () => clearInterval(id);
		}
		props.oncomplete?.();
	});

	onMount(() => props.oncomplete?.());
</script>

<Container x={props.x ?? 0} y={props.y ?? 0} scale={pulse}>
	{#if isWin}
		<Sprite key="particle_glow.png" anchor={0.5} width={size * 1.5} height={size * 1.5} alpha={glow} blendMode="add" />
	{/if}
	<Sprite {key} anchor={0.5} width={size} height={size} />
	{#if value}
		<BitmapText anchor={0.5} y={SYMBOL_SIZE * 0.02} text={formatX(value)} style={{ fontFamily: 'gold', fontSize: 34, align: 'center' }} />
	{/if}
</Container>
