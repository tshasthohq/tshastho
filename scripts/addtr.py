import sys, json, shutil, os
lang=sys.argv[1]
q=f"src/i18n/lang/{lang}.ts"
if not os.path.exists(q+".bakpx"): shutil.copy(q,q+".bakpx")
t=open(q,encoding="utf-8").read(); add=""; n=0
for line in sys.stdin:
    if "|" not in line: continue
    h,v=line.split("|",1); h=h.strip(); v=v.strip()
    k=h if "." in h else "px."+h
    if not v or json.dumps(k) in t: continue
    add+=f"  {json.dumps(k)}: {json.dumps(v,ensure_ascii=False)},\n"; n+=1
idx=t.rfind("};\nexport default d;")
if idx<0: sys.exit("❌ anchor")
head=t[:idx].rstrip()
if not head.endswith(",") and not head.endswith("{"): head+=","
open(q,"w",encoding="utf-8").write(head+"\n"+add+t[idx:]); print("✅",lang,n,"keys")
