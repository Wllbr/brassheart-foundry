<script lang="ts">
	// Foundry hall backdrop (Blender render, art/tools/render_scenes.py): calm in the base game,
	// hotter and redder during the Pour. Cover-fits the canvas; portrait screens get the tall render.
	import { Rectangle, Sprite } from 'pixi-svelte';
	import { FadeContainer } from 'components-pixi';
	import { SECOND } from 'constants-shared/time';

	import { getContext } from '../game/context';

	const context = getContext();
	const size = $derived(context.stateLayoutDerived.canvasSizes());
	const inPour = $derived(context.stateGame.gameType !== 'basegame');
	const portrait = $derived(size.width / size.height < 0.8);
	const ratio = $derived(portrait ? 1242 / 2208 : 2039 / 1000);
	const cover = $derived.by(() => {
		const w = Math.max(size.width, size.height * ratio);
		return { x: size.width / 2, y: size.height / 2, width: w, height: w / ratio, anchor: 0.5 };
	});
</script>

<Rectangle {...size} backgroundColor={0x140b06} zIndex={-3} />
<Sprite key={portrait ? 'bgBasePort' : 'bgBaseLand'} {...cover} zIndex={-2} />
<FadeContainer show={inPour} duration={SECOND} zIndex={-1}>
	<Sprite key={portrait ? 'bgPourPort' : 'bgPourLand'} {...cover} />
</FadeContainer>
