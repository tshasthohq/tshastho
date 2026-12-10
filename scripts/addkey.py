import sys, re, shutil
lang = sys.argv[1]
p = f'src/i18n/lang/{lang}.ts'
txt = open(p, encoding='utf-8').read()
have = set(m.group(1) for m in re.finditer(r'''["']([A-Za-z0-9_\-]+\.[A-Za-z0-9_.\-]+)["']\s*:''', txt))
add, skipped = [], 0
for line in sys.stdin:
    line = line.rstrip('\n')
    if '|' not in line: continue
    k, v = line.split('|', 1)
    k, v = k.strip(), v.strip()
    if not k or not v: continue
    if k in have: skipped += 1; continue
    have.add(k)
    v = v.replace('\\', '\\\\').replace('"', '\\"')
    add.append(f'  "{k}": "{v}",\n')
m = list(re.finditer(r'\n\};\s*\nexport default d;', txt))
if not m: print(f'❌ {lang}: file-er shesh pattern pawa jayni'); sys.exit(1)
pos = m[-1].start() + 1
head = txt[:pos]
s = head.rstrip()
if not s.endswith((',', '{')): head = s + ',\n'
shutil.copy(p, p + '.bakpx')
open(p, 'w', encoding='utf-8').write(head + ''.join(add) + txt[pos:])
print(f'✅ {lang}: {len(add)} keys added, {skipped} already')
