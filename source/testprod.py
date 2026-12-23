import re,sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,w,h in (('M',390,844),('O',1440,900)):
        g=b.new_context(viewport={'width':w,'height':h}).new_page()
        g.on('pageerror',lambda e:print('ERR',str(e)[:300])); g.on('response',lambda r:r.status>=400 and print('HTTP',r.status,r.url))
        m=lambda: g.evaluate("(()=>{const e=document.querySelector('.scroll');return [e.scrollWidth-innerWidth,e.scrollHeight,e.scrollTop,location.hash,document.title]})()")
        s=lambda k:g.screenshot(path=f't/P{n}{k}.png')
        nav=lambda t:(g.locator('header').get_by_role('button',name=t,exact=True).click(),g.wait_for_timeout(1700))
        g.goto(U); g.wait_for_timeout(1200); s('0'); print(n,'accueil',m())
        g.evaluate("document.querySelector('.doors').scrollIntoView()"); g.wait_for_timeout(500); s('0b')
        g.locator('header').get_by_role('button',name='Boutique',exact=True).click()
        for k,t in (('w1',260),('w2',290),('w3',330)): g.wait_for_timeout(t); s(k)
        g.wait_for_timeout(1000); s('1'); print('boutique',m())
        nav('Le duo'); s('2'); print('duo',m())
        nav('Le sac'); s('3'); print('sac',m())
        for i,t in enumerate(('Son vrai coût','Comparer','Questions')): g.get_by_role('button',name=t).click(); g.wait_for_timeout(700); s(f'3{i}'); print(t,m()[:2])
        g.get_by_role('button',name=re.compile('Page suivante')).click(); g.wait_for_timeout(1700); s('4'); print('avis',m())
        g.go_back(); g.wait_for_timeout(500); print('retour',m())
        nav('Boutique'); g.get_by_role('button',name='Voir La Baguette, dessin Dune').click(); g.wait_for_timeout(600); g.locator('#prenom').press_sequentially('Camille'); s('5'); print('produit',m(),g.input_value('#prenom'))
        g.get_by_role('button',name=re.compile('Prenez les deux')).click(); g.get_by_role('button',name=re.compile('^Ajouter')).first.click(); g.wait_for_timeout(600); print(g.locator('aside').inner_text().replace('\n',' | ')); g.keyboard.press('Escape'); g.wait_for_timeout(500)
        g.reload(); g.wait_for_timeout(500); print('recharge',m()[3],g.get_by_role('button',name=re.compile('Ouvrir le panier')).get_attribute('aria-label'))
    b.close()
