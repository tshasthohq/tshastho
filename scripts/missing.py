import json,re
a=json.load(open("i18n-extract/all.json",encoding="utf-8"))
b=open("src/i18n/lang/bn.ts",encoding="utf-8").read()
m=[(k,v) for k,v in a.items() if json.dumps(k) not in b]
print(len(m),"missing")
for k,v in m: print(k[3:],"|",v)
