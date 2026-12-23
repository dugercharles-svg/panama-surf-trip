import re
I=dict(zip([a+str(i) for a in 'bmd' for i in range(6)],"1bb27ee05b23370998aae02e71541a59 91e76cf0f5420f7ba2ea107062070115 58fc9c5ec7679f969d0e371fdc68ddfb 29930695e5d2d7e0d73c18afedfbcc2d d552017fac4498b0c32651a24a179be7 21ca466c13b45815997c3e182bc7bcc8 1bffb19819cecd34e39be855f6ab7b49 4fd49cfaaf45be46777861f0b5b3fa4c 8d14ac7adcd53e0de8a4e4a531144969 c74fc3381a7a9f0a966e165c7a14ec00 e78ee8add1be21cd1d3807b0a2f05164 cd29c93faeed6a38f59b73bdcd51d166 21983c90e54d02123a10079f6edb5de9 b47a55cdae3d9b315a38cf76ebaf88da 83af1b801b6ed75a0df1e99d73c8425d c5a6a465333abbd0793e69c41aabf844 e3acf9b39175661d9d4207a101a52f56 12088d5e8cdd70d514ab4c1f19e88c17".split()))
I.update(c0='0d09e2939f29f1485670c3ac744ff989',c1='9856ad9646500ed737d8e99facc2ed39',c2='dc36ed94ac4f841ee632882cdbcf0d84',c3='e06d5c25f92c761928f73d6a2679c865',c4='4a4cab4c72d7b28686b2ae1d861cf1f1',c5='80882aa7399518c29d9980fd798f7098')
C=dict(c0='baguette',c1='miche',c2='porte',c3='casse',c4='miettes',c5='sec')
if __name__=='__main__':
    s=open('head.txt').read()+open('body.txt').read().replace(' id="s"','')+open('js.txt').read()
    for k,v in I.items(): s=s.replace(f'@@{k}@@',v)
    for f,t,w,h in(('Main','Site, mobile',390,844),('Ordinateur','Site, ordinateur',1440,900)):
        open(f'project/{f}.dc.html','w').write(s.replace('@@TITLE@@',t).replace('@@W@@',str(w)).replace('@@H@@',str(h)))
