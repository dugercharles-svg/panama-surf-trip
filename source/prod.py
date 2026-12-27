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
<title>Atelier Veine, le bois habille la table</title>
<meta property="og:title" content="Atelier Veine, le bois habille la table"><meta property="og:description" content="La première table est ouverte. Prenez votre place."><meta property="og:image" content="https://atelierveine.com/img/photo-fete.webp"><meta property="og:type" content="website">
<link rel="icon" href="/favicon.ico?a11" sizes="16x16 32x32 48x48">
<link rel="icon" href="/img/icone-grande.png?a11" type="image/png" sizes="512x512">
<link rel="apple-touch-icon" href="/img/icone.png?a11">
<meta name="apple-mobile-web-app-title" content="Atelier Veine">
<link rel="preload" href="img/photo-accueil.webp" as="image">
<link rel="preload" href="fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<style>{ff}
{css}</style>
</head>
<body>
<div id="app"></div>
<template id="page">{body}</template>
<script>
window.VEINE_API='/api/inscription';
{open('runtime.js').read().replace('/*APP*/',js)}
</script>
</body>
</html>
'''
(O/'index.html').write_text(html); shutil.copy('icones/favicon.ico',O); [shutil.copy('icones/'+n,O/'img') for n in('icone.png','icone-grande.png')]
for v in F.values(): shutil.copy('r/'+v,O/'img'/v)
shutil.copy('/home/claude/logo/node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2',O/'fonts/instrument.woff2'); shutil.copy('f/package/files/bricolage-grotesque-latin-standard-normal.woff2',O/'fonts/bricolage.woff2')
(O/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
assert '/_blob/' not in html and '@@' not in html and 'sc-if' not in html
