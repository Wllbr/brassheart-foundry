#!/bin/bash
# usage: par.sh mode n_per_core cfg
mode=$1; n=$2; cfg=$3
for s in 1 2 3 4; do python3 sim.py $mode $n $((s*7919+RANDOM)) $cfg > /tmp/out_$s.json & done; wait
python3 -c "
import json
rs=[json.load(open(f'/tmp/out_{s}.json')) for s in (1,2,3,4)]
n=sum(r['n'] for r in rs); tot=sum(r['tot'] for r in rs); hits=sum(r['hits'] for r in rs)
bt=sum(r['bonus_tot'] for r in rs); mw=sum(r['maxwins'] for r in rs)
tr={}
for r in rs:
  for k,v in r['trig'].items(): tr[k]=tr.get(k,0)+v
top=sorted(sum((r['top'] for r in rs),[]))
import bisect
print('n>=5k',sum(1 for t in top if t>=5000),'n>=10k',sum(1 for t in top if t>=10000),'n>=25k',sum(1 for t in top if t>=25000),'max',top[-1] if top else 0)
print(f'n={n} rtp={tot/n*100:.2f}% hit=1/{n/max(hits,1):.2f} bonus_rtp={bt/n*100:.2f}% trig={tr} trigfreq=1/{n/max(sum(tr.values()),1):.0f} maxwins={mw} avg={tot/n:.2f}')
"
