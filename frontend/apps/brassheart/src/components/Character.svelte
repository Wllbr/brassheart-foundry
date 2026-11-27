<script lang="ts">
	// Brassheart, the automaton smith (Blender render), standing beside the reels on wide screens.
	// Idle: a slow breathing bob; he leans in and his heart glows brighter during the Pour.
	import { onDestroy } from 'svelte';
	import { Container, Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';

	const context = getContext();
	const layout = $derived(context.stateGameDerived.boardLayout());
	const wide = $derived(!context.stateLayoutDerived.isStacked());
	const inPour = $derived(context.stateGame.gameType !== 'basegame');

	let t = $state(0);
	const id = setInterval(() => (t += 1), 33);
	onDestroy(() => clearInterval(id));
</script>

{#if wide}
	<Container x={layout.x - 545} y={layout.y + 40 + Math.sin(t / 30) * 4} rotation={inPour ? 0.05 : 0}>
		<Sprite
			key="particle_glow.png"
			anchor={0.5}
			x={-14}
			y={30}
			width={220}
			height={220}
			blendMode="add"
			tint={0xff6a1a}
			alpha={(inPour ? 0.75 : 0.35) + 0.15 * Math.sin(t / 12)}
		/>
		<Sprite key="char_brassheart.png" anchor={0.5} width={300} height={367} />
	</Container>
{/if}
