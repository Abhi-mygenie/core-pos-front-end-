import markdown,re
PUB='/app/frontend/public/'
MAIN=PUB+'CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html'
old=open(MAIN).read()
head=old[:old.index('<nav ')]
legend=old[old.index('<div class="legend">'):old.index('</div>',old.index('<div class="legend">'))+6]
bar='<div style="font:13px system-ui,sans-serif;margin:0 0 14px"><a data-testid="link-investigation" href="CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html">Investigation report</a> &nbsp;|&nbsp; <a data-testid="link-backend-brief" href="CR-071_BACKEND_BRIEF_2026_12_18.html">Backend brief</a></div>'
def build(src,out,title,with_legend):
    import shutil; mdname=out.split('/')[-1].replace('.html','.md'); shutil.copyfile(src,PUB+mdname)
    mbar=bar.replace('</div>',' &nbsp;|&nbsp; <a data-testid="link-markdown" href="'+mdname+'">Markdown file</a></div>')
    md=markdown.Markdown(extensions=['tables','fenced_code','toc'],extension_configs={'toc':{'toc_depth':'2-3'}})
    body=md.convert(open(src).read())
    for sym,cls in (('✅','ok'),('🟡','part'),('❌','miss'),('➖','na')):
        body=body.replace('<td>'+sym,'<td class="'+cls+'">'+sym)
    body=body.replace('<table>','<div class="tw"><table>').replace('</table>','</table></div>')
    h=re.sub(r'<title>.*?</title>','<title>'+title+'</title>',head)
    open(out,'w').write(h+'<nav data-testid="report-toc"><div class="t">Contents</div>'+md.toc+'</nav>\n<main data-testid="report-body">'+mbar+(legend if with_legend else '')+body+'</main></div></body></html>')
build('/app/memory/investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md',MAIN,'CR-071 Role Gating Investigation',True)
build('/app/memory/backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md',PUB+'CR-071_BACKEND_BRIEF_2026_12_18.html','CR-071 Backend Brief',False)
