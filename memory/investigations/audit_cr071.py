#!/usr/bin/env python3
"""CR-071 documentation audit: stale markers, links, pages, numbering. Read-only."""
import re, os, sys, glob

M = '/app/memory'
PUB = '/app/frontend/public'
REPORT = f'{M}/investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md'
BRIEF = f'{M}/backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md'
PRINTER = f'{M}/backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md'
DOCS = [REPORT, BRIEF, PRINTER] + sorted(glob.glob(f'{M}/handover/*CR-071*')) + [f'{M}/handover/SESSION_HANDOVER_2026-12-18_CR-071_FREEZE.md']
DOCS = [d for d in dict.fromkeys(DOCS) if os.path.exists(d)]
SUPERSEDED = {'CR-071_NEXT_AGENT_HANDOVER_C01_C08_2026_12_18.md'}
fails, warns = [], []

def rd(p): return open(p, encoding='utf-8').read()

# 1. stale markers
stale = [r'PENDING', r'NOT YET TAKEN', r'waiting for the owner.s team', r'waiting for the backend', r'Not decided', r'still waiting', r'Q-13.*open', r'OPEN']
for d in DOCS:
    if os.path.basename(d) in SUPERSEDED: continue
    for n, line in enumerate(rd(d).split('\n'), 1):
        for pat in stale:
            if re.search(pat, line):
                warns.append(f'STALE? {os.path.basename(d)}:{n}: {pat}: {line.strip()[:170]}')

# 2. report links resolve to a generated page
rep = rd(REPORT)
for l in sorted(set(re.findall(r'\]\((CR-071_[^)]+\.html)\)', rep + rd(BRIEF) + rd(PRINTER)))):
    if not os.path.exists(f'{PUB}/{l}'): fails.append(f'MISSING PAGE {l}')

# 3. every freeze-log ID has an item page
sec13 = rep[rep.index('## 13. Freeze log'):]
ids = sorted(set(re.findall(r'^### ([A-Z]-?\d+|[A-Z]-\d+)[:\s]', sec13, re.M)))
for i in ids:
    if not os.path.exists(f'{PUB}/CR-071_{i}_2026_12_18.html'): fails.append(f'NO ITEM PAGE {i}')
for i in ids:
    if not re.search(rf'CR-071_{re.escape(i)}_2026_12_18\.html', rep): warns.append(f'ITEM {i} has a page but is not linked from the report')

# 4. numbering
b = rd(BRIEF)
qs = sorted({int(x) for x in re.findall(r'^\| Q-(\d+) \|', b, re.M)})
if qs != list(range(1, 20)) and qs != [q for q in range(1, 20) if q != 5 and q != 2]:
    warns.append(f'brief Q numbers: {qs}')
a = sorted({int(x) for x in re.findall(r'^\| A-(\d+) \|', b, re.M)})
if a != list(range(1, 15)): fails.append(f'brief A numbers: {a}')
p = rd(PRINTER)
pq = sorted({int(x) for x in re.findall(r'^### Q-P(\d)', p, re.M)})
if pq != list(range(1, 7)): fails.append(f'printer Q-P numbers: {pq}')
for q in range(1, 7):
    if not re.search(rf'### Q-P{q}[^\n]*\n\n\*\*(DECIDED|CONFIRMED) 2026-12-20', p): fails.append(f'Q-P{q} has no decision line')

# 5. section 9 decisions all taken
s9 = rep[rep.index('## 9. Owner decisions'):rep.index('## 10.')]
rows = re.findall(r'^\| \*?\*?(OD-\d+)\*?\*? \|(.*)$', s9, re.M)
if len(rows) != 22: fails.append(f'section 9 has {len(rows)} OD rows, expected 22')
for od, rest in rows:
    if re.search(r'PENDING|OPEN|Not decided|waiting', rest): fails.append(f'{od} not decided in section 9')

# 6. status line / handover agree on the four answers
need = {'OD-07': 'a', 'OD-08': 'b', 'OD-09': 'b', 'OD-11': 'a'}
for od in need:
    for d in (REPORT, f'{M}/handover/CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md'):
        if od not in rd(d): fails.append(f'{od} missing in {os.path.basename(d)}')

# 7. generated pages in sync with masters (md copy == master)
pairs = [(REPORT, f'{PUB}/CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.md'), (BRIEF, f'{PUB}/CR-071_BACKEND_BRIEF_2026_12_18.md'), (PRINTER, f'{PUB}/CR-071_PRINTER_TEAM_BRIEF_2026_12_19.md')]
for src, dst in pairs:
    if not os.path.exists(dst): fails.append(f'no generated copy {dst}'); continue
    if rd(src).strip() != rd(dst).strip(): warns.append(f'generated md differs from master: {os.path.basename(dst)} (rebuild or builder adds a header)')

print('FAILS', len(fails)); [print(' ', x) for x in fails]
print('WARNINGS', len(warns)); [print(' ', x) for x in warns]
sys.exit(1 if fails else 0)
