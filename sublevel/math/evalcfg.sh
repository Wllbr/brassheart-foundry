#!/bin/bash
# evalcfg.sh cfg nbase_per_core nbonus_per_core
cfg=$1
./par.sh base $2 $cfg > /tmp/e_base.txt
for t in 0 1 2; do ./par.sh $t $3 $cfg > /tmp/e_t$t.txt; done
python3 - <<'PY'
import re
def parse(f):
    s=open(f).read()
    d={}
    d['n']=int(re.search(r'n=(\d+) rtp',s).group(1))
    d['rtp']=float(re.search(r'rtp=([\d.]+)%',s).group(1))
    d['brtp']=float(re.search(r'bonus_rtp=([\d.]+)%',s).group(1))
    d['mw']=int(re.search(r'maxwins=(\d+)',s).group(1))
    m=re.search(r"trig=(\{[^}]*\})",s); d['trig']=eval(m.group(1))
    d['avg']=float(re.search(r'avg=([\d.]+)',s).group(1))
    return d
b=parse('/tmp/e_base.txt'); t=[parse(f'/tmp/e_t{i}.txt') for i in range(3)]
n=b['n']; base_only=b['rtp']-b['brtp']
P=[b['trig'].get(str(i),0)/n for i in range(3)]
bon=sum(P[i]*t[i]['avg'] for i in range(3))*100
pmax=sum(P[i]*t[i]['mw']/t[i]['n'] for i in range(3))
print(f"base_only={base_only:.2f}% bonus={bon:.2f}% total={base_only+bon:.2f}%")
print("trig 1/", [round(1/p) if p else None for p in P], "tier avg", [t[i]['avg'] for i in range(3)])
print("tier P(max) 1/", [round(t[i]['n']/t[i]['mw']) if t[i]['mw'] else None for i in range(3)], "overall max 1/", round(1/pmax) if pmax else None)
PY
