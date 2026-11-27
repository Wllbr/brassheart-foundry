# Brassheart Foundry art pipeline ($0, all original)

Every picture and sound in the game is made by the scripts in `art/tools`. Nothing comes from the
Stake Engine sample games. The only outside file the build uses is Stake Engine's own loading
animation (`stake-engine-loader.gif`), which the platform shows before the game.

| What | Script | Made with |
|---|---|---|
| 15 symbols (low pays, high pays, Cog Wild, ingots, crucible, hammer, bellows) | `render_symbols.py` | Blender 5 (`pip install bpy`), Cycles on CPU |
| Foundry hall backgrounds, base and Pour, landscape and portrait | `render_scenes.py` | Blender + numpy bloom, haze and vignette |
| Reel frame, logo, win plaques, coin spin, loading bar | `render_ui.py` | Blender |
| Brassheart, the automaton smith | `render_character.py` | Blender |
| Gold number font (BMFont), particles, "press anywhere" line | `make_2d.py` | numpy + Pillow, Alfa Slab One (SIL OFL, `fonts/`) |
| Atlases for PixiJS | `pack.py` | Pillow |
| 52 sounds and music loops | `make_audio.py` | numpy + scipy synthesis |

Shared look: `blib.py` holds the studio light rig (warm key, molten under-light, rim), the
materials (brass, copper, patina, enamel, glass, molten metal) and the modelling helpers.

## Rebuild everything

```bash
pip install bpy==5.3.0 numpy scipy pillow
R=/tmp/art
python3 art/tools/render_symbols.py $R/symbols      # ~4 min on 4 CPU cores
python3 art/tools/render_scenes.py  $R/bg           # ~15 min
python3 art/tools/render_ui.py      $R/ui           # ~10 min
python3 art/tools/render_character.py $R/ui
python3 art/tools/make_2d.py        $R/2d
python3 art/tools/pack.py $R frontend/apps/brassheart/static/assets/brassheart
python3 art/tools/make_audio.py frontend/apps/brassheart/static/assets/audio
./frontend/build.sh
```

To change one symbol, render only it, e.g. `python3 art/tools/render_symbols.py $R/symbols sym_H1`,
then re-run `pack.py`.

`PROMPTS.md` is the brief for painting a hand-made or ChatGPT-made art pass later; the ids there
match the files these scripts write, so a painted symbol can replace a rendered one one-for-one.
