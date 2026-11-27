<script lang="ts" module>
	export type EmitterEventBoardFrame =
		| { type: 'boardFrameGlowShow' }
		| { type: 'boardFrameGlowHide' };
</script>

<script lang="ts">
	// Brass reel frame (Blender render, art/tools/render_ui.py). The window in the render is 12 x 7.2
	// units and the board is 600 x 360, so 1 unit = 50 px; the render is 16.4 x 12 units with its
	// centre 0.4 units above the window's centre.
	import { onDestroy } from 'svelte';
	import { Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';

	const context = getContext();
	const UNIT = 50;
	const layout = $derived(context.stateGameDerived.boardLayout());

	let glow = $state(0);
	let target = 0;
	let t = 0;
	const id = setInterval(() => {
		t += 1;
		const pulse = target ? 0.75 + 0.25 * Math.sin(t / 8) : 0;
		glow += (pulse - glow) * 0.12;
	}, 30);
	onDestroy(() => clearInterval(id));

	context.eventEmitter.subscribeOnMount({
		boardFrameGlowShow: () => (target = 1),
		boardFrameGlowHide: () => (target = 0),
	});
</script>

{#if glow > 0.01}
	<Sprite
		key="particle_glow.png"
		anchor={0.5}
		x={layout.x}
		y={layout.y}
		width={16.4 * UNIT * 1.35}
		height={12 * UNIT * 1.5}
		alpha={glow}
		blendMode="add"
		tint={0xff7a2a}
	/>
{/if}

<Sprite
	key="ui_frame.png"
	anchor={0.5}
	x={layout.x}
	y={layout.y - 0.4 * UNIT}
	width={16.4 * UNIT}
	height={12 * UNIT}
/>
