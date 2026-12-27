import markdown,re
PUB='/app/frontend/public/'
MAIN=PUB+'CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html'
REPORT='/app/memory/investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md'
old=open(MAIN).read()
head=old[:old.index('<nav ')]
legend=old[old.index('<div class="legend">'):old.index('</div>',old.index('<div class="legend">'))+6]
bar='<div style="font:13px system-ui,sans-serif;margin:0 0 14px"><a data-testid="link-investigation" href="CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html">Investigation report</a> &nbsp;|&nbsp; <a data-testid="link-backend-brief" href="CR-071_BACKEND_BRIEF_2026_12_18.html">Backend brief</a> &nbsp;|&nbsp; <a data-testid="link-printer-brief" href="CR-071_PRINTER_TEAM_BRIEF_2026_12_19.html">Printer brief</a></div>'
def render(text,out,title,with_legend):
    mdname=out.split('/')[-1].replace('.html','.md'); open(PUB+mdname,'w').write(text)
    mbar=bar.replace('</div>',' &nbsp;|&nbsp; <a data-testid="link-markdown" href="'+mdname+'">Markdown file</a></div>')
    md=markdown.Markdown(extensions=['tables','fenced_code','toc'],extension_configs={'toc':{'toc_depth':'2-3'}})
    body=md.convert(text)
    for sym,cls in (('✅','ok'),('🟡','part'),('❌','miss'),('➖','na')):
        body=body.replace('<td>'+sym,'<td class="'+cls+'">'+sym)
    body=body.replace('<table>','<div class="tw"><table>').replace('</table>','</table></div>')
    h=re.sub(r'<title>.*?</title>','<title>'+title+'</title>',head)
    open(out,'w').write(h+'<nav data-testid="report-toc"><div class="t">Contents</div>'+md.toc+'</nav>\n<main data-testid="report-body">'+mbar+(legend if with_legend else '')+body+'</main></div></body></html>')
def build(src,out,title,with_legend):
    render(open(src).read(),out,title,with_legend)
# Per-item pages: one page per item ID (P-x, C-xx, N-xx) found in section 13 of the report.
def build_items():
    rep=open(REPORT).read()
    s13=rep[rep.index('\n## 13.'):]
    s13=s13[s13.index('\n',1):]
    blocks=re.split(r'\n(?=### )',s13)
    items={}
    for b in blocks:
        m=re.match(r'### (?:Rule )?([A-Z]-\d+)\b',b.strip())
        if m: items.setdefault(m.group(1),[]).append(b.strip())
    for iid,bs in items.items():
        txt=('# CR-071 — '+iid+' review page\n\n'
             '**Generated copy** of the '+iid+' entry in section 13 (Freeze log) of the '
             '[investigation report](CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html). '
             'Section 13 is the source; do not edit this page.\n\n---\n\n'
             +'\n\n'.join(re.sub(r'^(#{3,4}) ',lambda x:x.group(1)[1:]+' ',b,flags=re.M) for b in bs)+'\n')
        render(txt,PUB+'CR-071_'+iid+'_2026_12_18.html','CR-071 '+iid,False)
        print('item page:',iid)
build(REPORT,MAIN,'CR-071 Role Gating Investigation',True)
build('/app/memory/backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md',PUB+'CR-071_PRINTER_TEAM_BRIEF_2026_12_19.html','CR-071 Printer team brief',False)
build('/app/memory/backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md',PUB+'CR-071_BACKEND_BRIEF_2026_12_18.html','CR-071 Backend Brief',False)
build_items()
