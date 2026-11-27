<script lang="ts">
	// Placeholder foundry backdrop (flat colours) until the AI art pass replaces it.
	import { Rectangle } from 'pixi-svelte';
	import { FadeContainer } from 'components-pixi';
	import { SECOND } from 'constants-shared/time';

	import { getContext } from '../game/context';

	const context = getContext();
	const size = $derived(context.stateLayoutDerived.canvasSizes());
	const inPour = $derived(context.stateGame.gameType !== 'basegame');
</script>

<Rectangle {...size} backgroundColor={0x140b06} zIndex={-3} />
<!-- furnace glow along the floor -->
<Rectangle x={0} y={size.height * 0.62} width={size.width} height={size.height * 0.38} backgroundColor={0x3a1606} backgroundAlpha={0.85} zIndex={-2} />
<FadeContainer show={inPour} duration={SECOND} zIndex={-1}>
	<Rectangle {...size} backgroundColor={0x5a1f04} backgroundAlpha={0.45} />
</FadeContainer>
