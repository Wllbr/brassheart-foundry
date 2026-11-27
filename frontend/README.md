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
- `src/components/Symbol.svelte`: the rendered symbol art with a code-driven win pulse and glow; ingots switch
  bronze / silver / gold by value and show it in the gold bitmap font.
- `src/components/Character.svelte`: Brassheart, the automaton smith, beside the reels on wide screens.

## Art and sound: all our own

Everything in `static/` is made by the scripts in [`art/tools`](../art/README.md): symbols, backgrounds, reel frame,
logo, win plaques, coins, loading bar and the automaton are Blender renders; the gold number font, particles and
"press anywhere" line are drawn in code; the 52 sounds are synthesized. `setup.sh` copies only our `static/` into the
SDK workspace, plus Stake Engine's own `stake-engine-loader.gif`. No sample-game art is used.

## Next steps

- Win celebrations per the design (quiet for wins at or below the bet; tiers at 1x / 5x / 20x / 100x / 500x) in
  `src/game/winLevelMap.ts`.
- Intro / splash with feature cards, row-open and Heat animations, more particles. A painted art pass can replace any
  render one-for-one (ids in `art/PROMPTS.md`).
- Buy menu text and confirmation for the 3x / 100x / 250x / 500x modes; social-mode wording ("Get", "play").
- Rules and paytable screens from `math/README.md`.
