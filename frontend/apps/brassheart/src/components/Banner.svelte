<script lang="ts" module>
	export type EmitterEventBanner = { type: 'banner'; text: string; duration?: number };
</script>

<script lang="ts">
	// Short feature call-outs ("STEAM VENT!", "HEAT x3"). Placeholder styling.
	import { Container, Rectangle, Text } from 'pixi-svelte';
	import { MainContainer } from 'components-layout';
	import { waitForTimeout } from 'utils-shared/wait';
	import { stateBet } from 'state-shared';

	import { getContext } from '../game/context';

	const context = getContext();
	let text = $state('');
	let show = $state(false);

	context.eventEmitter.subscribeOnMount({
		banner: async ({ text: t, duration = 900 }) => {
			text = t;
			show = true;
			await waitForTimeout(stateBet.isTurbo ? duration / 3 : duration);
			show = false;
		},
	});
</script>

{#if show}
	<MainContainer>
		<Container x={context.stateGameDerived.boardLayout().x} y={context.stateGameDerived.boardLayout().y - 330}>
			<Rectangle anchor={0.5} width={620} height={84} borderRadius={18} backgroundColor={0x1b120b} backgroundAlpha={0.88} borderColor={0xff9a3c} borderWidth={4} />
			<Text anchor={0.5} {text} style={{ fontFamily: 'proxima-nova', fontSize: 40, fontWeight: '800', fill: 0xffc46b, align: 'center' }} />
		</Container>
	</MainContainer>
{/if}
