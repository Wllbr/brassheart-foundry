<script lang="ts" module>
	export type EmitterEventBanner = { type: 'banner'; text: string; duration?: number };
</script>

<script lang="ts">
	// Short feature call-outs ("STEAM VENT!", "HEAT x3"). Gold lettering on a brass-edged plate.
	import { BitmapText, Container, Rectangle } from 'pixi-svelte';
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
			<Rectangle anchor={0.5} width={640} height={92} borderRadius={20} backgroundColor={0x1b0d07} backgroundAlpha={0.92} borderColor={0xd99a3a} borderWidth={5} />
			<BitmapText anchor={0.5} text={text.toUpperCase()} style={{ fontFamily: 'gold', fontSize: 50, align: 'center' }} />
		</Container>
	</MainContainer>
{/if}
