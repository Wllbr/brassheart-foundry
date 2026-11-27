# Brassheart Foundry: math model

Built on the free, open-source [Stake Engine Math SDK](https://github.com/StakeEngine/math-sdk) (Python + a Rust optimizer).
Game files live in `games/brassheart_foundry/`; `setup.sh` fetches the SDK at a pinned commit and links the game into it.

```bash
./math/setup.sh                 # once: clone SDK, Python venv, build the Rust optimizer
./math/run.sh                   # 1M rounds per mode -> optimize -> analysis -> Stake upload checks -> report
BF_SIMS=100000 ./math/run.sh    # quicker smoke run
```

Outputs (lookup tables, compressed books, force files, configs) land in `games/brassheart_foundry/library/`
(git-ignored, ~hundreds of MB). Seeds are fixed per round, so a re-run reproduces the same books.

## Results (1,000,000 simulated rounds per mode)

| Mode | Cost | RTP | Hit rate | Max win (5,000x) | The Pour | Double Pour | Mother Lode | Crucible Collect | Steam Vent | Full furnace |
|---|---|---|---|---|---|---|---|---|---|---|
| Base | 1x | 96.50% | 1 in 2.96 | 1 in 5,000,022 | 1 in 240 | 1 in 1,250 | 1 in 6,990 | 1 in 25 | 1 in 40 | 1 in 23,914 |
| Stoke the Furnace | 3x | 96.50% | 1 in 2.84 | 1 in 1,666,669 | 1 in 64 | 1 in 335 | 1 in 1,862 | 1 in 25 | 1 in 40 | 1 in 4,886 |
| Buy The Pour | 100x | 96.50% | every round | 1 in 50,000 | always | - | - | - | - | 1 in 135 |
| Buy Double Pour | 250x | 96.50% | every round | 1 in 20,000 | - | always | - | - | - | 1 in 22 |
| Buy Mother Lode | 500x | 96.50% | every round | 1 in 10,000 | - | - | always | - | - | 1 in 9 |

Any Pour in base: about 1 in 196 spins. Stake Engine checks (SDK `rgs_verification`): all modes inside 96.0-96.7%,
**6 of 6 risk checks pass, max base bet $1,000** (the top template). Every mode's max win (5,000x) hits far more
often than the required 1 in 20,000,000. Full numbers: [`results/report.md`](results/report.md), [`results/stats_summary.json`](results/stats_summary.json).

## Rules (what the rules screen must say)

**Base game.** 5 reels x 3 rows, 20 fixed lines, left to right from reel 1. Pays are multiples of the total bet.

| Symbol | 3 | 4 | 5 |
|---|---|---|---|
| Automaton Heart (H1) | 0.5 | 2.5 | 10 |
| Brass Lantern (H2) | 0.4 | 1.5 | 5 |
| Steam Piston (H3) | 0.3 | 1.0 | 3 |
| Copper Gear (H4) | 0.2 | 0.6 | 2 |
| Rivet (L1) | 0.1 | 0.3 | 1.0 |
| Gauge (L2) | 0.1 | 0.3 | 0.8 |
| Wrench (L3) | 0.1 | 0.2 | 0.6 |
| Valve (L4) | 0.1 | 0.2 | 0.5 |

- **Cog Wild** lands on reels 2-5 and substitutes for every paying symbol.
- **Molten ingots** carry a cash value: Bronze 1-5x, Silver 10-25x, Gold 50-100x the bet.
- **Crucible Collect**: a Crucible on reel 5 collects the value of every ingot showing, paid instantly.
- **Steam Vent**: before the reels stop, the automaton adds 2-4 Cog Wilds to reels 2-5. A vented spin always pays.
- **6 or more ingots** start The Pour. The count sets the tier.

**The Pour (hold-and-win).**

| Ingots | Tier | Starts with |
|---|---|---|
| 6-7 | The Pour | 3 rows open, Heat x1 |
| 8-9 | Double Pour | 4 rows open, Heat x2 |
| 10+ | Mother Lode | 5 rows open, Heat x2, a Crucible locked in the centre (collects the trigger ingots) |

- The trigger ingots lock and 3 respins start. Only ingots and specials land; each new one locks and resets respins to 3.
- **Pressure gauge**: at 5 and 10 new symbols, the next locked row opens and adds +1 respin.
- **Hammer**: Heat +1 (Heat only ever rises). **Crucible**: collects the value of everything on the board into itself.
  **Bellows**: opens the next row at once. Specials have no value of their own.
- **Full furnace**: filling all 25 cells pays a fixed 1,000x on top and ends the round.
- When respins run out, all values are added and multiplied by Heat. Wins are capped at 5,000x; reaching it ends the round.

**Modes.** Stoke the Furnace (3x per spin): ingots land far more often, so The Pour starts about 3.75x as often.
Buy The Pour 100x, Buy Double Pour 250x, Buy Mother Lode 500x: a bought feature starts from a trigger board with
that tier's ingot count and pays only The Pour. Every mode returns 96.50%.

## How the model works

- `game_config.py`: paytable, 20 lines, ingot values, landing profiles, the five bet modes and their criteria.
- `gamestate.py`, `game_executables.py`, `game_override.py`: one round = base spin (reel strips, then ingots dropped
  per cell, then Crucible / Steam Vent), then The Pour if 6+ ingots.
- `game_events.py`: book events the frontend plays: `reveal`, `winInfo`, `steamVent`, `crucibleCollect`,
  `pourTrigger`, `respin`, `ingotLock`, `crucibleBonusCollect`, `hammer`, `rowUnlock`, `furnaceFull`, `pourEnd`,
  `setWin`, `setTotalWin`, `wincap`, `finalWin`. Money values are in hundredths of the bet.
- `game_optimization.py`: hit-rate and RTP targets per criteria. The Rust optimizer weights the books to hit them.
- `tools/calibrate.py` (natural averages before optimizing), `tools/report.py` (independent check of the published
  tables), `tools/export_fe_config.py` and `tools/export_sample_books.py` (feed the frontend), `tools/make_reels.py`.

## Changes from the product plan, and why

- **Max win 5,000x** (plan's design section). Well under the 15,000x ceiling; keeps every risk check green.
- **Stoke the Furnace** triggers The Pour about **3.75x** as often, not 5x: at 3x cost, 5x would push the mode over 96.5%
  unless every Pour paid less than in base.
- **Pour odds** are 1 in 240 / 1,250 / 6,990 (plan: 180 / 900 / 4,000). At the plan's odds the Pours alone would return
  more than 96.5% with buy prices of 100x / 250x / 500x. Combined, a Pour still starts about every 196 spins.
- **Hammer** adds +1 Heat (design table), not a 2x/3x multiply (older summary line).
- **Bought features don't pay lines on the trigger board.** With line wins included, the optimizer over-weighted rare
  decimal payouts and distorted the feature mix.
- Hidden landing chances in The Pour differ by tier (10.05% / 10.6% / 15.2% per empty cell per respin) so each buy's
  natural return sits near its price before optimizing.
