# maquette -> prod : mêmes sources (head/body/js), un seul geste pour garder les deux identiques
import re,shutil,pathlib,gen
B,J=gen.tidy(gen.src(),open('js.txt').read())
O=pathlib.Path('dist'); shutil.rmtree(O,ignore_errors=True); (O/'img').mkdir(parents=True); (O/'fonts').mkdir()
F={k:v+'.webp' for k,v in gen.F.items()}
def img(s):
    for k,v in F.items(): s=s.replace(f'@@{k}@@',v)
    return s
css=re.search(r'<style>(.*?)</style>',open('head.txt').read(),re.S)[1].replace('100vh','100dvh'); css=img(css).replace('/_blob/','img/')
body=img(B).replace('/_blob/','img/').replace('height: 100vh','height: 100dvh')
body=re.sub(r'<sc-for list="([^"]*)" as="(\w+)"[^>]*>',r'<template data-for="\1" data-as="\2">',body)
body=re.sub(r'<sc-if value="([^"]*)"[^>]*>',r'<template data-if="\1">',body)
body=re.sub(r'</sc-(for|if)>','</template>',body).replace('</x-dc>','')
js=img(re.search(r'<script[^>]*>(.*?)</script>',J,re.S)[1]).replace("const b = '/_blob/'","const b = 'img/'")
ff="@font-face{font-family:'Bricolage Grotesque';font-weight:200 800;font-stretch:75% 100%;font-display:swap;src:url(fonts/bricolage.woff2) format('woff2')}@font-face{font-family:'Instrument Serif';font-style:italic;font-weight:400;font-display:swap;src:url(fonts/instrument.woff2) format('woff2')}"
html=f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#1F3BC6">
<meta name="description" content="Assiettes, couverts, planches et moulins en bois. Chaque pièce a ses veines, aucune n’a de jumelle.">
<title>Veine, le bois habille la table</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%231F3BC6'/%3E%3Cg fill='none' stroke='%23fff' stroke-width='2.4'%3E%3Cellipse cx='16' cy='16' rx='11' ry='10'/%3E%3Cellipse cx='15' cy='16.500' rx='6.500' ry='5.500'/%3E%3Cellipse cx='14.500' cy='17' rx='2' ry='1.500'/%3E%3C/g%3E%3C/svg%3E">
<link rel="preload" href="img/photo-accueil.webp" as="image">
<link rel="preload" href="fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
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
for v in F.values(): shutil.copy('r/'+v,O/'img'/v)
shutil.copy('/home/claude/logo/node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2',O/'fonts/instrument.woff2'); shutil.copy('f/package/files/bricolage-grotesque-latin-standard-normal.woff2',O/'fonts/bricolage.woff2')
(O/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
assert '/_blob/' not in html and '@@' not in html and 'sc-if' not in html
