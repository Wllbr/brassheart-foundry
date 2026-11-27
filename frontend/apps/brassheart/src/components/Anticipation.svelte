<script lang="ts">
	// Anticipation on a reel: a pulsing column of furnace heat (code-driven, our own glow sprite).
	import { onDestroy } from 'svelte';
	import { Container, Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import type { Reel } from '../game/stateGame.svelte';
	import { REEL_PADDING, SYMBOL_SIZE } from '../game/constants';

	type Props = {
		reel: Reel;
		oncomplete: () => void;
	};

	const props: Props = $props();
	const context = getContext();

	let alpha = $state(0);
	let t = $state(0);
	let ending = false;
	const id = setInterval(() => {
		t += 1;
		if (!ending) {
			alpha = Math.min(1, alpha + 0.08);
		} else {
			alpha = Math.max(0, alpha - 0.1);
			if (alpha === 0) {
				clearInterval(id);
				props.oncomplete();
			}
		}
	}, 25);
	onDestroy(() => clearInterval(id));

	$effect(() => {
		if (props.reel.reelState.motion === 'stopped') ending = true;
	});

	const sparks = Array.from({ length: 7 }, (_, i) => ({ phase: i / 7, dx: (Math.sin(i * 12.9) * 0.5) * SYMBOL_SIZE * 0.5 }));
</script>

<Container
	x={context.stateGameDerived.boardLayout().x -
		context.stateGameDerived.boardLayout().width * 0.5 +
		(props.reel.reelIndex + REEL_PADDING) * SYMBOL_SIZE}
	y={context.stateGameDerived.boardLayout().y}
	{alpha}
>
	<Sprite key="particle_glow.png" anchor={0.5} width={SYMBOL_SIZE * 1.6} height={SYMBOL_SIZE * 3.8} blendMode="add" tint={0xff6a1a} alpha={0.75 + 0.25 * Math.sin(t / 5)} />
	<Sprite key="particle_glow.png" anchor={0.5} width={SYMBOL_SIZE * 0.7} height={SYMBOL_SIZE * 3.2} blendMode="add" tint={0xffd08a} alpha={0.5 + 0.2 * Math.sin(t / 3)} />
	{#each sparks as s}
		{@const p = (t / 60 + s.phase) % 1}
		<Sprite key="particle_spark.png" anchor={0.5} x={s.dx} y={SYMBOL_SIZE * (1.6 - 3.2 * p)} width={8} height={24} alpha={Math.sin(p * Math.PI)} blendMode="add" />
	{/each}
</Container>
