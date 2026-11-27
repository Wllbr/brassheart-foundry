# SUBLEVEL (prototype)

A 6-reel ways slot inside a megacorp whose floors go down. Every win opens a new floor (6x3 up to 6x12,
2,985,984 ways); past B12 each cascade raises an Earnings multiplier. Max win 50,000x.
Design and math: see the SUBLEVEL game bible.

- `math/sim.py`: the Python simulator used to tune the math (`config.json` is the current tuning).
  `./evalcfg.sh config.json 250000 10000` estimates RTP, tier averages and max-win frequency.
- `web/`: a dependency-free browser prototype. `engine.js` is a direct port of the simulator that also
  records the events the front end plays; `art.js` draws the whole cast in code; `sfx.js` synthesizes sound.
  Serve the folder (`python3 -m http.server`) and open `index.html`. `?force=bonus0|bonus1|bonus2|max|tier` plays a showcase.

Next: port the math to the Stake Engine math SDK (books + lookup tables, optimizer pins 96.3% RTP),
then move the front end into the Stake Engine web SDK.
