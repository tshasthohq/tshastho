import re, os, collections
KEY = re.compile(r'''\b(?:tr|t)\(\s*(["'])([A-Za-z0-9_\-]+\.[A-Za-z0-9_.\-]+)\1''')
ENT = re.compile(r'''["']([A-Za-z0-9_\-]+\.[A-Za-z0-9_.\-]+)["']\s*:\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`)''')
def load(l): return {m.group(1): m.group(2) for m in ENT.finditer(open(f'src/i18n/lang/{l}.ts', encoding='utf-8').read())}
d = {l: load(l) for l in ['bn', 'hi', 'ar', 'ur', 'ms']}
groups = collections.defaultdict(set)
for root, _, fs in os.walk('src'):
    if '/api' in root or '/i18n' in root or '/lib' in root: continue
    parts = root.split(os.sep)
    g = '/'.join(parts[:3]) if len(parts) >= 3 else root
    for f in fs:
        if not f.endswith(('.ts', '.tsx')) or '.bak' in f: continue
        try: s = open(os.path.join(root, f), encoding='utf-8').read()
        except Exception: continue
        for m in KEY.finditer(s): groups[g].add(m.group(2))
rows = []
for g, ks in groups.items():
    rows.append((len([k for k in ks if k not in d['hi']]), g, len(ks), len([k for k in ks if k not in d['bn']]), len([k for k in ks if k not in d['ar']]), len([k for k in ks if k not in d['ms']])))
rows.sort(reverse=True)
print(f"{'section':42} {'keys':>5} {'bn':>5} {'hi':>5} {'ar':>5} {'ms':>5}  (missing)")
tot = set()
for hi, g, n, bn, ar, ms in rows:
    if hi or bn: print(f"{g:42} {n:5} {bn:5} {hi:5} {ar:5} {ms:5}")
allk = set().union(*groups.values())
print("TOTAL used keys:", len(allk), "| bn missing:", len([k for k in allk if k not in d['bn']]), "| hi missing:", len([k for k in allk if k not in d['hi']]), "| ar:", len([k for k in allk if k not in d['ar']]), "| ur:", len([k for k in allk if k not in d['ur']]), "| ms:", len([k for k in allk if k not in d['ms']]))
