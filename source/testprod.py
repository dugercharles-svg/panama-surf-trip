import re,sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,w,h in (('M',390,844),('O',1440,900)):
        g=b.new_context(viewport={'width':w,'height':h}).new_page()
        g.on('pageerror',lambda e:print('ERR',str(e)[:300])); g.on('response',lambda r:r.status>=400 and print('HTTP',r.status,r.url))
        m=lambda: g.evaluate("(()=>{const e=document.querySelector('.scroll');return [e.scrollWidth-innerWidth,e.scrollHeight,e.scrollTop,location.hash,document.title]})()")
        s=lambda k:g.screenshot(path=f't/{n}{k}.jpg',type='jpeg',quality=80)
        nav=lambda t:(g.locator('header').get_by_role('button',name=t,exact=True).click(),g.wait_for_timeout(1900))
        g.goto(U); g.wait_for_timeout(2300); s('0'); print(n,'accueil',m())
        for k,q in enumerate(('.best','.def','.doors','.duo','footer')):
            g.evaluate("q=>document.querySelector(q).scrollIntoView({block:'center'})",q); g.wait_for_timeout(700); s(f'0{k}')
        g.evaluate("(()=>{const e=document.querySelector('.scroll');e.scrollTop=1e6})()"); g.wait_for_timeout(500); s('09')
        g.locator('header').get_by_role('button',name='Collection',exact=True).click()
        for k,t in (('w1',230),('w2',330),('w3',330)): g.wait_for_timeout(t); s(k)
        g.wait_for_timeout(1000); s('1'); print('vestiaire',m())
        g.get_by_role('switch').click(); g.get_by_role('button',name='En cuisine').first.click(); g.wait_for_timeout(1100); s('1b')
        nav('Looks'); s('2'); print('looks',m()); g.get_by_role('button',name=re.compile('Les couverts pour finir')).click(); g.wait_for_timeout(1500); s('2b')
        g.evaluate("document.querySelectorAll('.look')[1].scrollIntoView()"); g.wait_for_timeout(500); s('2c')
        nav('Le bois'); s('3'); print('bois',m())
        for i,t in enumerate(('Son vrai coût','Comparer','Entretien')): g.get_by_role('button',name=t).click(); g.wait_for_timeout(700); s(f'3{i}'); print(t,m()[:2])
        g.get_by_role('button',name=re.compile('Page suivante')).click(); g.wait_for_timeout(1900); s('4'); print('avis',m())
        g.go_back(); g.wait_for_timeout(500); print('retour',m())
        nav('Collection'); g.get_by_role('button',name='Voir Assiettes Galet').click(); g.wait_for_timeout(900); s('5'); g.locator('#ini').press_sequentially('C. & B.'); g.wait_for_timeout(300); g.evaluate("document.querySelector('.scroll').scrollTop=0"); s('5b'); print('produit',m(),g.input_value('#ini'))
        g.get_by_role('button',name='Dans le look Tête-à-tête').click(); g.wait_for_timeout(1000); s('5c')
        g.get_by_role('button',name=re.compile('^Ajouter au panier')).first.click(); g.wait_for_timeout(600); g.keyboard.press('Escape'); g.wait_for_timeout(500)
        g.get_by_role('button',name=re.compile('Le look Tête')).click(); g.wait_for_timeout(700); s('6'); print(g.locator('aside').inner_text().replace('\n',' | ')); g.keyboard.press('Escape'); g.wait_for_timeout(500)
        g.reload(); g.wait_for_timeout(500); print('recharge',m()[3],g.get_by_role('button',name=re.compile('Ouvrir le panier')).get_attribute('aria-label'))
    b.close()
