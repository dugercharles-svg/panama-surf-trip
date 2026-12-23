# maquette -> prod : mêmes sources (head/body/js), un seul geste pour garder les deux identiques
import re,shutil,pathlib,gen
O=pathlib.Path('dist'); shutil.rmtree(O,ignore_errors=True); (O/'img').mkdir(parents=True); (O/'fonts').mkdir()
nm=['brume','champ','dune','filet','epi','mariniere']
F={k:{'b':'baguette','m':'miche','d':'duo'}[k[0]]+'-'+nm[int(k[1])]+'.webp' for k in gen.I if k[0]!='c'}
F.update({k:f'concept-{v}.webp' for k,v in gen.C.items()})
def img(s):
    for k,v in F.items(): s=s.replace(f'@@{k}@@',v)
    return s
css=re.search(r'<style>(.*?)</style>',open('head.txt').read(),re.S)[1].replace('100vh','100dvh')
body=img(open('body.txt').read()).replace('/_blob/','img/').replace('height: 100vh','height: 100dvh').replace(' id="s"','')
body=re.sub(r'<sc-for list="([^"]*)" as="(\w+)"[^>]*>',r'<template data-for="\1" data-as="\2">',body)
body=re.sub(r'<sc-if value="([^"]*)"[^>]*>',r'<template data-if="\1">',body)
body=re.sub(r'</sc-(for|if)>','</template>',body).replace('</x-dc>','')
js=img(re.search(r'<script[^>]*>(.*?)</script>',open('js.txt').read(),re.S)[1]).replace("const b = '/_blob/'","const b = 'img/'")
ff="".join(f"@font-face{{font-family:'{n}';font-weight:{w};font-display:swap;src:url(fonts/{f}) format('woff2')}}" for n,w,f in (('Familjen Grotesk','400 700','familjen-grotesk.woff2'),('Yellowtail','400','yellowtail.woff2')))
html=f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#7A1734">
<meta name="description" content="Des sacs à pain en coton doux doublé de lin, pour rapporter sa baguette entière.">
<title>La baguette a enfin son sac</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%237A1734'/%3E%3Crect x='12' y='5' width='8' height='22' rx='4' fill='%23F6EEDC'/%3E%3C/svg%3E">
<link rel="preload" href="fonts/familjen-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<style>{ff}
{css}</style>
</head>
<body>
<div id="app"></div>
<template id="page">{body}</template>
<script>
{open('runtime.js').read().replace('/*APP*/',js)}
</script>
</body>
</html>
'''
(O/'index.html').write_text(html)
for v in F.values(): shutil.copy('r/'+v.replace('concept-','c-'),O/'img'/v)
fd=next(pathlib.Path('/opt/frame-emulator/run').glob('*/emulator-fonts'))
shutil.copy(fd/'familjen-grotesk-latin-wght-normal.woff2',O/'fonts/familjen-grotesk.woff2'); shutil.copy(fd/'yellowtail-400-normal.ttf.woff2',O/'fonts/yellowtail.woff2')
(O/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
assert '/_blob/' not in html and '@@' not in html and 'sc-if' not in html
