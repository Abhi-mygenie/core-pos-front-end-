import markdown
src=open('/app/memory/investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md').read()
out='/app/frontend/public/CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html'
old=open(out).read()
head=old[:old.index('<nav ')]
md=markdown.Markdown(extensions=['tables','fenced_code','toc'],extension_configs={'toc':{'toc_depth':'2-3'}})
body=md.convert(src)
for sym,cls in (('✅','ok'),('🟡','part'),('❌','miss'),('➖','na')):
    body=body.replace('<td>'+sym,'<td class="'+cls+'">'+sym)
body=body.replace('<table>','<div class="tw"><table>').replace('</table>','</table></div>')
legend=old[old.index('<div class="legend">'):old.index('</div>',old.index('<div class="legend">'))+6]
open(out,'w').write(head+'<nav data-testid="report-toc"><div class="t">Contents</div>'+md.toc+'</nav>\n<main data-testid="report-body">'+legend+body+'</main></div></body></html>')
