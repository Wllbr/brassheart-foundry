"""Independent check of the published lookup tables (after run.py).

Reads library/publish_files/lookUpTable_<mode>_0.csv and the force files, and prints RTP,
hit rate, max-win odds and Pour tier odds for every mode, plus the SDK risk numbers.
Usage: python tools/report.py   (writes library/report.md too)
"""

import csv
import json
import os

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(HERE, "library")
MODES = [("base", 1), ("stoke", 3), ("buy_pour", 100), ("buy_double_pour", 250), ("buy_mother_lode", 500)]
WINCAP = 5000


def load(mode):
    rows = {}
    with open(os.path.join(LIB, "publish_files", f"lookUpTable_{mode}_0.csv")) as f:
        for bid, w, p in csv.reader(f):
            rows[int(bid)] = (int(w), int(p) / 100)
    return rows


def tier_ids(mode):
    with open(os.path.join(LIB, "forces", f"force_record_{mode}.json")) as f:
        recs = json.load(f)
    out = {}
    for r in recs:
        keys = {s["name"]: s["value"] for s in r["search"]}
        if "pour_tier" in keys:
            out.setdefault(int(keys["pour_tier"]), set()).update(r["bookIds"])
        if keys.get("feature"):
            out.setdefault(keys["feature"], set()).update(r["bookIds"])
    return out


def main():
    stats = json.load(open(os.path.join(LIB, "stats_summary.json")))
    lines = ["| Mode | Cost | RTP | Hit rate | Max win odds | Pour | Double Pour | Mother Lode | Crucible Collect | Steam Vent | Full furnace | Std | etl40 |",
             "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for mode, cost in MODES:
        rows = load(mode)
        tw = sum(w for w, _ in rows.values())
        rtp = sum(w * p for w, p in rows.values()) / tw / cost
        hit = sum(w for w, p in rows.values() if p > 0) / tw
        cap = sum(w for w, p in rows.values() if p >= WINCAP) / tw
        ids = tier_ids(mode)

        def odds(key):
            s = ids.get(key, set())
            p = sum(rows[i - 0][0] for i in s if i in rows) / tw if s else 0
            return f"1 in {1/p:,.0f}" if p else "-"

        s = stats.get(mode, {})
        lines.append(
            f"| {mode} | {cost}x | {rtp*100:.3f}% | 1 in {1/hit:.2f} | {'1 in %s' % format(round(1/cap), ',') if cap else 'never'} | "
            f"{odds(1)} | {odds(2)} | {odds(3)} | {odds('crucible_collect')} | {odds('steam_vent')} | {odds('furnace_full')} | "
            f"{s.get('std', '-')} | {s.get('norm_etl40', '-')} |"
        )
    text = "\n".join(lines)
    print(text)
    open(os.path.join(LIB, "report.md"), "w").write(text + "\n")


if __name__ == "__main__":
    main()
