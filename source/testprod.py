import re,sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,w,h in(('M',390,844),('O',1440,900)):
        c=b.new_context(viewport={'width':w,'height':h}); g=c.new_page()
        g.on('pageerror',lambda e:print('ERR',str(e)[:300])); g.on('response',lambda r:r.status>=400 and print('HTTP',r.status,r.url))
        g.goto(U); g.wait_for_timeout(1200); g.screenshot(path=f't/P{n}1.png')
        print(n,g.evaluate("[document.querySelector('.scroll').scrollWidth,innerWidth,document.querySelector('.scroll').scrollHeight]"), '{{' in g.inner_text('body'))
        g.fill('#freq','7'); g.wait_for_timeout(100); print('7x:',re.search(r'\d,\d\d €',g.inner_text('body'))[0])
        g.get_by_role('button',name='Un coton lavé').last.click(); print('spot',g.get_by_text('Doux dès le premier jour').count()); g.locator('table').scroll_into_view_if_needed(); g.wait_for_timeout(300); print('rows',g.locator('tbody tr').count()); g.screenshot(path=f't/P{n}2.png')
        g.get_by_role('button',name='Cadeau').click(); print('avis',g.get_by_text('thème cadeau').count())
        g.get_by_role('button',name='Boutique').click(); g.wait_for_timeout(1100)
        g.get_by_role('button',name='Voir La Baguette, dessin Dune').click(); g.wait_for_timeout(500); g.locator('#prenom').press_sequentially('Camille'); print('saisie',g.input_value('#prenom'),g.url)
        g.get_by_role('button',name=re.compile('Prenez les deux')).click(); g.get_by_role('button',name=re.compile('Ajouter')).first.click(); g.wait_for_timeout(700); g.get_by_role('button',name='En ajouter un').click(); g.screenshot(path=f't/P{n}3.png')
        print(g.locator('aside').inner_text().replace('\n',' | ')); g.keyboard.press('Escape'); g.wait_for_timeout(500); g.go_back(); g.wait_for_timeout(600); print('retour',g.url,g.locator('#shop').count(),g.evaluate("document.querySelector('.scroll').scrollTop"))
        g.reload(); g.wait_for_timeout(600); print('panier gardé',g.get_by_role('button',name=re.compile('Ouvrir le panier')).get_attribute('aria-label')); g.get_by_role('button',name=re.compile('Ouvrir le panier')).click(); g.get_by_role('button',name='Passer commande').click(); print(g.get_by_text('Paiement à venir').count())
    b.close()
