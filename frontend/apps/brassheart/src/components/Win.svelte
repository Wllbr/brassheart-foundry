<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventWin =
		| { type: 'winShow' }
		| { type: 'winHide' }
		| { type: 'winUpdate'; amount: number; winLevelData: WinLevelData };
</script>

<script lang="ts">
	import { Container, Rectangle, Text } from 'pixi-svelte';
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
							<!-- Placeholder celebration plaque until the AI art pass. -->
							<Rectangle anchor={0.5} width={isBigWin ? 980 : 760} height={isBigWin ? 420 : 300} borderRadius={36} backgroundColor={0x1b120b} backgroundAlpha={0.92} borderColor={isBigWin ? 0xff9a3c : 0xc98a3a} borderWidth={8} />
							<Text anchor={0.5} y={isBigWin ? -120 : -80} text={winLevelData.text} style={{ fontFamily: 'proxima-nova', fontSize: isBigWin ? 110 : 72, fontWeight: '900', fill: isBigWin ? 0xffc46b : 0xffe08a, align: 'center', stroke: { color: 0x4a1d05, width: 10 } }} />
							<ResponsiveBitmapText anchor={0.5} y={isBigWin ? 20 : 10} maxWidth={isBigWin ? 900 : 700} text={bookEventAmountToCurrencyString(countUpAmount)} style={{ fontFamily: 'gold', fontSize: SYMBOL_SIZE * (isBigWin ? 1.4 : 1.1), align: 'center', fontWeight: 'bold', letterSpacing: 0 }} />
							<Text anchor={0.5} y={isBigWin ? 140 : 100} text={formatX(countUpAmount) + ' BET'} style={{ fontFamily: 'proxima-nova', fontSize: 40, fontWeight: '700', fill: 0xf3e3c3, align: 'center' }} />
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
