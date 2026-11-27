<script lang="ts">
	import { Container, Sprite } from 'pixi-svelte';
	import { FadeContainer, LoadingProgress } from 'components-pixi';
	import { MainContainer } from 'components-layout';

	import { getContext } from '../game/context';
	import TransitionAnimation from './TransitionAnimation.svelte';
	import PressToContinue from './PressToContinue.svelte';

	type Props = {
		onloaded: () => void;
	};

	const props: Props = $props();
	const context = getContext();

	let loadingType = $state<'start' | 'transition'>('start');
</script>

<!-- logo and loading progress -->
<FadeContainer show={loadingType === 'start'}>
	<MainContainer>
		<Container
			x={context.stateLayoutDerived.mainLayout().width * 0.5}
			y={context.stateLayoutDerived.mainLayout().height * 0.5}
		>
			<!-- title: the Blender-rendered logo (art/tools/render_ui.py) over a soft furnace glow -->
			<Sprite key="particle_glow.png" anchor={0.5} y={-40} width={1300} height={760} blendMode="add" tint={0xff7a2a} alpha={0.55} />
			<Sprite key="ui_logo.png" anchor={0.5} y={-40} width={960} height={540} />
			{#if !context.stateApp.loaded}
				<LoadingProgress y={275} width={1967 * 0.2} height={346 * 0.2}>
					{#snippet background(sizes)}
						<Sprite key="bar_bg.png" {...sizes} />
					{/snippet}
					{#snippet progress(sizes)}
						<Sprite key="bar_fill.png" {...sizes} />
					{/snippet}
					{#snippet frame(sizes)}
						<Sprite key="bar_frame.png" {...sizes} />
					{/snippet}
				</LoadingProgress>
			{/if}
		</Container>
	</MainContainer>
</FadeContainer>

<!-- press to continue -->
<FadeContainer show={loadingType === 'start' && context.stateApp.loaded}>
	<PressToContinue onpress={() => (loadingType = 'transition')} />
</FadeContainer>

<!-- transition between the loading screen and the game -->
<FadeContainer show={loadingType === 'transition'}>
	<TransitionAnimation oncomplete={props.onloaded} />
</FadeContainer>
