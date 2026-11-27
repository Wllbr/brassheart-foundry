<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventWin =
		| { type: 'winShow' }
		| { type: 'winHide' }
		| { type: 'winUpdate'; amount: number; winLevelData: WinLevelData };
</script>

<script lang="ts">
	import { Container, Sprite, Text } from 'pixi-svelte';
	import { FadeContainer, WinCountUpProvider, ResponsiveBitmapText } from 'components-pixi';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';
	import { bookEventAmountToCurrencyString } from 'utils-shared/amount';
	import { CanvasSizeRectangle, MainContainer } from 'components-layout';
	import { OnMount } from 'components-shared';

	import WinCoins from './WinCoins.svelte';
	import PressToContinue from './PressToContinue.svelte';
	import { SYMBOL_SIZE } from '../game/constants';
	import { getContext } from '../game/context';
	import { formatX } from '../game/utils';

	const context = getContext();
	const PLAQUES: Record<string, string> = {
		nice: 'win_nice.png',
		substantial: 'win_nice.png',
		big: 'win_big.png',
		superwin: 'win_huge.png',
		mega: 'win_mega.png',
		epic: 'win_mega.png',
		max: 'win_max.png',
	};
	const plaqueKey = (alias: string) => PLAQUES[alias] ?? 'win_nice.png';

	let show = $state(false);
	let amount = $state(0);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});
	let onCountUpComplete = $state(() => {});

	context.eventEmitter.subscribeOnMount({
		winShow: () => (show = true),
		winHide: () => (show = false),
		winUpdate: async (emitterEvent) => {
			amount = emitterEvent.amount;
			winLevelData = emitterEvent.winLevelData;
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});
</script>

<FadeContainer {show}>
	{#if winLevelData}
		{@const isBigWin = winLevelData.type === 'big'}
		{@const duration = winLevelData.presentDuration}
		<WinCountUpProvider {amount} {duration} oncomplete={() => onCountUpComplete()}>
			{#snippet children({ countUpAmount, startCountUp, finishCountUp, countUpCompleted })}
				{#if isBigWin}
					<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.5} />
				{/if}

				<OnMount
					onmount={async () => {
						await startCountUp();
						await waitForTimeout(300);
						oncomplete();
					}}
				/>

				<MainContainer>
					<Container
						x={context.stateGameDerived.boardLayout().x}
						y={context.stateGameDerived.boardLayout().y}
					>
						{#if winLevelData.text}
							<!-- celebration plaque (Blender render, art/tools/render_ui.py), tier by alias -->
							<Sprite key="particle_glow.png" anchor={0.5} y={isBigWin ? -40 : -20} width={isBigWin ? 1400 : 900} height={isBigWin ? 900 : 560} blendMode="add" tint={0xff7a2a} alpha={0.7} />
							<Sprite key={plaqueKey(winLevelData.alias)} anchor={0.5} y={isBigWin ? -130 : -80} width={isBigWin ? 840 : 560} height={isBigWin ? 384 : 256} />
							<ResponsiveBitmapText anchor={0.5} y={isBigWin ? 110 : 70} maxWidth={isBigWin ? 900 : 700} text={bookEventAmountToCurrencyString(countUpAmount)} style={{ fontFamily: 'gold', fontSize: SYMBOL_SIZE * (isBigWin ? 1.4 : 1.1), align: 'center', fontWeight: 'bold', letterSpacing: 0 }} />
							<Text anchor={0.5} y={isBigWin ? 220 : 150} text={formatX(countUpAmount) + ' BET'} style={{ fontFamily: 'proxima-nova', fontSize: 40, fontWeight: '800', fill: 0xffe3b0, align: 'center', stroke: { color: 0x2a0f04, width: 6 } }} />
						{:else}
							<ResponsiveBitmapText
								anchor={0.5}
								maxWidth={context.stateLayoutDerived.canvasSizes().width /
									context.stateLayoutDerived.mainLayout().scale}
								text={bookEventAmountToCurrencyString(countUpAmount)}
								style={{
									fontFamily: 'gold',
									fontSize: SYMBOL_SIZE * (winLevelData.alias === 'standard' ? 0.7 : 1),
									align: 'center',
									fontWeight: 'bold',
									letterSpacing: 0,
								}}
							/>
						{/if}
					</Container>
				</MainContainer>

				<WinCoins emit={!countUpCompleted} levelAlias={winLevelData?.alias} />

				<PressToContinue onpress={() => (countUpCompleted ? oncomplete() : finishCountUp())} />
			{/snippet}
		</WinCountUpProvider>
	{/if}
</FadeContainer>
