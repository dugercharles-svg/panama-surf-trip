import re,json,pathlib
N='assiettes apero saladier couverts moulins planche sets brigade'.split()
F={}
for i,n in enumerate(N): F[f'a{i}']=f'calme-{n}'; F[f'k{i}']=f'couleur-{n}'; F[f'z{i}']=f'veines-{n}'
F.update(c0='photo-accueil',c1='photo-tete',c2='photo-dimanche',c3='photo-tablee',q0='photo-pareil',q1='photo-couverts',q2='photo-fete',q3='photo-tranche',q4='photo-montagne',q5='photo-bols',s0='planche-nue')
F.update({f't{i}':'piece-'+t for i,t in enumerate('set assiette bol fourchette couteau cuillere'.split())})
F.update({f'h{i}':'poste-'+t for i,t in enumerate('olive diner dos lunettes trio salade tour saut pile'.split(),1)})
ST="M9 1l2.400 5.200 5.600.700-4.100 3.900 1.100 5.600L9 13.600l-5 2.800 1.100-5.600L1 6.900l5.600-.700z"
M={'ARW':'<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h14M12 5l6 6-6 6"></path></svg>',
'STARS':'<svg width="96" height="18" viewBox="0 0 96 18" fill="currentColor" aria-hidden="true">'+''.join(f'<path transform="translate({19*i} 0)" d="{ST}"></path>' for i in range(5))+'</svg>',
'CARD':'''<article class="{{d.cls}}" style="position: relative"><button type="button" onClick="{{d.open}}" aria-label="{{d.openLabel}}" style="display: block; width: 100%"><span class="pic"><img src="{{d.img}}" alt="{{d.alt}}"><img class="col" src="{{d.col}}" alt=""></span><span style="display: flex; justify-content: space-between; gap: 0 12px; padding-top: 12px; font-weight: 650; font-size: 18px; line-height: 1.25"><span>{{d.name}}</span><span style="white-space: nowrap">{{d.price}} €</span></span><span style="display: block; color: #50535F">{{d.note}}</span></button><button type="button" class="plus1" onClick="{{d.quick}}" aria-label="{{d.quickLabel}}"><svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" aria-hidden="true"><path d="{{d.ico}}" fill="none" stroke-linejoin="round"></path></svg></button></article>'''}
def src():
    s=open('body.txt').read()
    s=re.sub(r'@@NEXT\|(\w+)\|(#\w+)\|([^@]+)@@',lambda m:f'<section class="wrap" style="padding-top: 72px; padding-bottom: 32px"><button type="button" class="next" onClick="{{{{{m[1]}}}}}" style="background: {m[2]}"><span><span style="display: block; font-weight: 600">Page suivante</span><span class="h1" style="display: block">{m[3]}</span></span><span class="go" aria-hidden="true">@@ARW@@</span></button></section>',s)
    for k,v in M.items(): s=s.replace(f'@@{k}@@',v)
    return s
# Traduction : chaque texte fixe du gabarit devient un repère, avec sa version anglaise obligatoire
from en import EN,SAME
def tidy(b,j):
    K={}; bad=set()
    def one(t):
        c=t.strip()
        if not re.search(r'[A-Za-zÀ-ÿ]',c) or c in SAME: return t
        if c not in EN: bad.add(c); return t
        i=K.setdefault(c,len(K)); return t.replace(c,'{{x.t%d}}'%i)
    def seg(t):
        t=re.sub(r'\{\{([\w.]+)\}\} €',r'{{x.eb}}{{\1}}{{x.ea}}',t)
        return ''.join(p if p.startswith('{{') else one(p) for p in re.split(r'(\{\{[^}]*\}\})',t))
    b=re.sub(r'>([^<>]+)<',lambda m:'>'+seg(m[1])+'<',b)
    b=re.sub(r'(aria-label|alt|placeholder)="([^"]+)"',lambda m:f'{m[1]}="{seg(m[2])}"',b)
    # données du script : tout texte français connu, et contrôle des oublis
    for c in EN:
        if c not in K and ("'"+c+"'") in j: K[c]=len(K)
    a=j.index('const P = '); z=j.index('// pièces de la table')
    for c in re.findall(r"'([^'\n]*)'",j[a:z]):
        if re.search(r'[à-ÿ]|[A-Za-z]{3,}.* ',c) and c not in EN and not re.search(r'look|Look |engrav|grav|@@|^, |thème|^(Add|View|Voir|Ajouter|Me prévenir pour|Notify me about) $|^(card|chip) ',c): bad.add(c)
    assert not bad,sorted(bad)
    X=json.dumps([[c,EN[c]] for c in K],ensure_ascii=False)
    return b,j.replace('/*TXT*/[]',X)
if __name__=='__main__':
    I=json.load(open('ids.json')); B,J=tidy(src(),open('js.txt').read()); s=open('head.txt').read()+B+J
    for k in F: s=s.replace(f'@@{k}@@',I[k])
    for f,t,w,h in(('Main','Site, mobile',390,844),('Ordinateur','Site, ordinateur',1440,900)):
        o=s.replace('@@TITLE@@',t).replace('@@W@@',str(w)).replace('@@H@@',str(h)); assert '@@' not in o,re.findall('@@.{20}',o)[:3]
        open(f'project/{f}.dc.html','w').write(o)
