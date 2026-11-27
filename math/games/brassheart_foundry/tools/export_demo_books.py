"""Write demo book pools for the browser preview (no RGS needed).

Each mode gets N rounds drawn from its published lookup table *by weight*, so the demo plays with
the real odds of the optimized math (same as the RGS would). Output: OUT_DIR/<mode>.json
  {"draws": [book ids in draw order], "books": {id: book}}

Usage (from the math-sdk root, after run.py):
  env/bin/python games/brassheart_foundry/tools/export_demo_books.py OUT_DIR
"""

import csv
import io
import json
import os
import random
import sys

import zstandard

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(HERE, "library", "publish_files")
DRAWS = {"base": 3000, "stoke": 1500, "buy_pour": 300, "buy_double_pour": 200, "buy_mother_lode": 150}


def main(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    rng = random.Random(1127)
    for mode, n in DRAWS.items():
        ids, weights = [], []
        with open(os.path.join(PUB, f"lookUpTable_{mode}_0.csv")) as f:
            for bid, w, _ in csv.reader(f):
                ids.append(int(bid))
                weights.append(int(w))
        draws = rng.choices(ids, weights=weights, k=n)
        want = set(draws)
        books = {}
        with open(os.path.join(PUB, f"books_{mode}.jsonl.zst"), "rb") as f:
            for line in io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(f)):
                b = json.loads(line)
                if b["id"] in want:
                    books[b["id"]] = {"id": b["id"], "payoutMultiplier": b["payoutMultiplier"], "events": b["events"]}
                    if len(books) == len(want):
                        break
        path = os.path.join(out_dir, f"{mode}.json")
        with open(path, "w") as f:
            json.dump({"draws": draws, "books": books}, f, separators=(",", ":"))
        rtp = sum(books[i]["payoutMultiplier"] for i in draws) / 100 / n
        print(f"{mode}: {n} draws, {len(books)} unique books, {os.path.getsize(path)//1024} KB, sample return {rtp:.1f}x per round")


if __name__ == "__main__":
    main(sys.argv[1])
