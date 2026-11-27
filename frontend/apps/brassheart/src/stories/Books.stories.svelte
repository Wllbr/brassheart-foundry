<script lang="ts" module>
	import { defineMeta } from '@storybook/addon-svelte-csf';

	const { Story } = defineMeta({
		title: 'BRASSHEART/books',
	});
</script>

<script lang="ts">
	// Plays real books exported from the math run (tools/export_sample_books.py), one per feature.
	import { StoryGameTemplate, StoryLocale, type TemplateArgs, templateArgs } from 'components-storybook';

	import Game from '../components/Game.svelte';
	import { setContext } from '../game/context';
	import { playBet } from '../game/utils';
	import books from './data/sample_books';

	setContext();
	const play = (name: string) => {
		const book = (books as Record<string, any>)[name];
		return playBet({ ...book, state: book.events });
	};
</script>

{#snippet template(args: TemplateArgs<any>)}
	<StoryGameTemplate
		skipLoadingScreen={args.skipLoadingScreen}
		action={async () => {
			await args.action?.(args.data);
		}}
	>
		<StoryLocale lang="en">
			<Game />
		</StoryLocale>
	</StoryGameTemplate>
{/snippet}

<Story
	name="base - no win"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - no win'),
	})}
	{template}
/>

<Story
	name="base - line win"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - line win'),
	})}
	{template}
/>

<Story
	name="base - crucible collect"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - crucible collect'),
	})}
	{template}
/>

<Story
	name="base - steam vent"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - steam vent'),
	})}
	{template}
/>

<Story
	name="base - the pour"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - the pour'),
	})}
	{template}
/>

<Story
	name="base - double pour"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - double pour'),
	})}
	{template}
/>

<Story
	name="base - mother lode"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - mother lode'),
	})}
	{template}
/>

<Story
	name="base - hammer and new row"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - hammer and new row'),
	})}
	{template}
/>

<Story
	name="base - max win"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('base - max win'),
	})}
	{template}
/>

<Story
	name="buy - full furnace"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: async () => play('buy - full furnace'),
	})}
	{template}
/>

