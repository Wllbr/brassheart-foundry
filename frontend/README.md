# Brassheart Foundry: frontend

A Svelte 5 + PixiJS 8 app for the free, open-source [Stake Engine web SDK](https://github.com/StakeEngine/web-sdk),
started from the SDK's `lines` sample and rebuilt for Brassheart's book events.

```bash
./frontend/setup.sh        # clone the SDK (pinned), copy this app into it, pnpm install
./frontend/build.sh        # sync + static production build -> frontend/dist (what Stake Engine hosts)

cd frontend/.sdk/web-sdk/apps/brassheart && pnpm exec storybook dev -p 6101 public
```

Storybook (`BRASSHEART/books`) plays real books from the math run: no win, line win, Crucible Collect, Steam Vent,
The Pour, Double Pour, Mother Lode, Hammer + new row, max win, and a full furnace. Press **Action** to play one.
The real game page needs the Stake Engine RGS (it reads `rgs_url`, `sessionID` etc. from the URL), so test it through
Storybook locally or through the Stake Engine dev environment.

## What is built

- `src/game/config.ts`: generated from the math (`math/games/brassheart_foundry/tools/export_fe_config.py`).
- `src/game/bookEventHandlerMap.ts`: plays every math event, including the whole Pour flow.
- `src/components/Furnace.svelte`: the 5x5 furnace grid with locked rows, ingot values, Heat, respins, pressure
  gauge and the end-of-round tick-up. State in `src/game/stateFurnace.svelte.ts`.
- `src/components/Banner.svelte`: feature call-outs (Steam Vent, Crucible, Hammer, new row, full furnace, max win).
- `src/components/Symbol.svelte`: **placeholder symbols** drawn with Pixi graphics + text (ingots tinted bronze /
  silver / gold with their value).

## Placeholder art: must be replaced before submission

- Symbols are drawn in code: swap `SYMBOL_LOOK` in `src/game/constants.ts` and `Symbol.svelte` for the final art.
- Background, reel frame, big-win, coins, transitions, fonts and sounds are **borrowed from the SDK sample** by
  `setup.sh` (copied into `apps/brassheart/static/`, git-ignored). Stake Engine refuses sample art, so every one of
  them gets replaced with our own AI-made, hand-finished assets.

## Next steps

- Win celebrations per the design (quiet for wins at or below the bet; tiers at 1x / 5x / 20x / 100x / 500x) in
  `src/game/winLevelMap.ts`.
- Intro / splash with feature cards, the automaton, row-open and Heat animations (Spine), particles.
- Buy menu text and confirmation for the 3x / 100x / 250x / 500x modes; social-mode wording ("Get", "play").
- Rules and paytable screens from `math/README.md`.
