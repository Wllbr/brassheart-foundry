<script lang="ts">
	// Placeholder scene change: a short furnace-glow flash over the screen, then continue.
	import { Rectangle } from 'pixi-svelte';
	import { OnMount } from 'components-shared';
	import { waitForTimeout } from 'utils-shared/wait';

	import { getContext } from '../game/context';

	type Props = {
		oncomplete: () => void;
	};

	const props: Props = $props();
	const context = getContext();
</script>

<Rectangle {...context.stateLayoutDerived.canvasSizes()} backgroundColor={0x8a3a0a} backgroundAlpha={0.9} />
<OnMount
	onmount={async () => {
		await waitForTimeout(700);
		props.oncomplete();
	}}
/>
