<script lang="ts">
	// PLACEHOLDER symbol: coloured tile + label. Replace with sprites/Spine when final art lands.
	import { onMount } from 'svelte';
	import { Container, Rectangle, Text } from 'pixi-svelte';

	import { SYMBOL_SIZE, SYMBOL_LOOK, ingotFill } from '../game/constants';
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
	const look = $derived(SYMBOL_LOOK[props.rawSymbol.name] ?? SYMBOL_LOOK.L1);
	const value = $derived(typeof props.rawSymbol.prize === 'number' ? props.rawSymbol.prize : 0);
	const fill = $derived(props.rawSymbol.name === 'I' && value ? ingotFill(value / 100) : look.fill);
	const size = SYMBOL_SIZE * 0.88;
	const isWin = $derived(props.state === 'win');
	let pulse = $state(1);

	// Win state: a short pulse, then report completion (the board waits on it).
	$effect(() => {
		if (props.state === 'win') {
			let frame = 0;
			const id = setInterval(() => {
				frame += 1;
				pulse = 1 + 0.08 * Math.sin((frame / 6) * Math.PI);
				if (frame >= 24) {
					clearInterval(id);
					pulse = 1;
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
	<Rectangle
		anchor={0.5}
		width={size}
		height={size}
		borderRadius={look.shape === 'square' ? 10 : look.shape === 'round' ? size / 2.4 : 24}
		backgroundColor={fill}
		borderColor={isWin ? 0xffe08a : 0x1b120b}
		borderWidth={isWin ? 6 : 3}
	/>
	<Text
		anchor={0.5}
		y={value ? -14 : 0}
		text={look.label}
		style={{ fontFamily: 'proxima-nova', fontSize: 18, fontWeight: '700', fill: look.text, align: 'center' }}
	/>
	{#if value}
		<Text
			anchor={0.5}
			y={20}
			text={formatX(value)}
			style={{ fontFamily: 'proxima-nova', fontSize: 26, fontWeight: '800', fill: 0x1a0a00 }}
		/>
	{/if}
</Container>
