# Brassheart Foundry

An original 5x3 hold-and-win slot for [Stake Engine](https://engine.stake.com): a brass automaton runs a midnight
foundry, molten ingots drop onto the reels, and 6+ ingots start **The Pour**, a furnace grid that grows from 3 to 5
rows while a Heat multiplier climbs.

- **`math/`**: the game math on the Stake Engine Math SDK. All 5 modes simulated (1M rounds each), optimized and
  verified at **96.50% RTP**, max win 5,000x, 6 of 6 risk checks, $1,000 max bet. See [`math/README.md`](math/README.md).
- **`frontend/`**: the Svelte + PixiJS game on the Stake Engine web SDK, with our own 3D-rendered art and
  synthesized sound (made by [`art/tools`](art/README.md)). See
  [`frontend/README.md`](frontend/README.md).

Everything uses free, open-source tools. Both SDKs are fetched at pinned commits by the setup scripts.
