import sys, json, re, shutil, os
lang=sys.argv[1]
q=f"src/i18n/lang/{lang}.ts"
a=json.load(open("i18n-extract/all.json",encoding="utf-8"))
t=open(q,encoding="utf-8").read()
if not os.path.exists(q+".bakpx"): shutil.copy(q,q+".bakpx")
n=lambda s: re.sub(r"[^a-z0-9]","",s.lower())
byn={}
for k,v in a.items(): byn.setdefault(n(v),[]).append(k)
add="";c=0
for line in sys.stdin:
    if " | " not in line: continue
    en,v=line.split(" | ",1); en=en.strip(); v=v.strip()
    ks=[k for k,x in a.items() if x.strip()==en]
    if not ks:
        ks=byn.get(n(en),[])
        if len(ks)>1: print("AMBIG",en); continue
    if not ks: print("??",en); continue
    for k in ks:
        if json.dumps(k) in t or json.dumps(k) in add: continue
        add+=f"  {json.dumps(k)}: {json.dumps(v,ensure_ascii=False)},\n"; c+=1
idx=t.rfind("};\nexport default d;")
if idx<0: sys.exit("❌ anchor")
head=t[:idx].rstrip()
if not head.endswith(",") and not head.endswith("{"): head+=","
open(q,"w",encoding="utf-8").write(head+"\n"+add+t[idx:]); print("✅",lang,c,"keys")
