import re, sys
LANGS = ['bn', 'hi', 'ar', 'ur', 'ms']
KEY = re.compile(r'''\b(?:tr|t)\(\s*(["'])([A-Za-z0-9_\-]+\.[A-Za-z0-9_.\-]+)\1(?:\s*,\s*(["'])((?:\\.|(?!\3).)*)\3)?''')
ENT = re.compile(r'''["']([A-Za-z0-9_\-]+\.[A-Za-z0-9_.\-]+)["']\s*:\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`)''')

def load(lang):
    d = {}
    txt = open(f'src/i18n/lang/{lang}.ts', encoding='utf-8').read()
    for m in ENT.finditer(txt):
        d[m.group(1)] = m.group(2)[1:-1]
    return d

files = [f for f in sys.argv[1:] if '.bak' not in f]
used = {}
for f in files:
    try: src = open(f, encoding='utf-8').read()
    except Exception: continue
    for m in KEY.finditer(src):
        used.setdefault(m.group(2), m.group(4))

en = load('en')
dic = {l: load(l) for l in LANGS}
print(f"files: {len(files)} | keys used: {len(used)} | en entries: {len(en)}")
miss_u, same_u = {}, {}
for l in LANGS:
    miss = [k for k in used if k not in dic[l]]
    same = []
    for k in used:
        if k in dic[l]:
            e = en.get(k) or used.get(k) or ''
            v = dic[l][k]
            if v.strip() == e.strip() and re.search('[A-Za-z]{3}', v): same.append(k)
    print(f"{l}: missing {len(miss)} | same-as-English {len(same)}")
    for k in miss: miss_u.setdefault(k, []).append(l)
    for k in same: same_u.setdefault(k, []).append(l)
todo = {}
for k, ls in miss_u.items(): todo.setdefault(k, set()).update(ls)
for k, ls in same_u.items(): todo.setdefault(k, set()).update(ls)
lines = []
for k in sorted(todo):
    eng = en.get(k) or used.get(k) or '??'
    lines.append(f"{k} | {eng} | needs: {','.join(l for l in LANGS if l in todo[k])}")
open('/tmp/lm_home.txt', 'w', encoding='utf-8').write("\n".join(lines) + "\n")
print(f"keys needing work: {len(todo)} -> /tmp/lm_home.txt")
