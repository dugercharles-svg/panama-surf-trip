// Studio Atelier Veine : espace privé. Les fichiers du dépôt sont chiffrés, seule cette page sait les ouvrir.
const SRC='https://raw.githubusercontent.com/dugercharles-svg/panama-surf-trip/refs/heads/studio/';
const T={webp:'image/webp',png:'image/png',jpg:'image/jpeg',mp4:'video/mp4',pdf:'application/pdf',json:'application/json; charset=utf-8',woff2:'font/woff2',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml'};
const S={'x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY'};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...S,'content-type':T.json,'cache-control':'no-store'}});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''), oct=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
const enc=new TextEncoder(); let CLE,IDX,IDXN;
const cle=async e=>CLE||(CLE=await crypto.subtle.importKey('raw',oct(e.COFFRE),'AES-CTR',false,['decrypt']));
const codes=e=>e.ENTREE.split(','); // un code par personne
const IDS=['charles','associe'],sid=x=>String(x||'').normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase(); // un identifiant par code, dans le même ordre
const jeton=async(e,c)=>hex(await crypto.subtle.sign('HMAC',await crypto.subtle.importKey('raw',enc.encode(e.COFFRE),{name:'HMAC',hash:'SHA-256'},false,['sign']),enc.encode('studio|'+c)));
const pareil=(a,b)=>{if(a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0};
async function ouvre(e,n,a,buf){const ctr=new Uint8Array(16);ctr.set(oct(n.slice(0,24)));new DataView(ctr.buffer).setUint32(12,a/16);return crypto.subtle.decrypt({name:'AES-CTR',counter:ctr,length:32},await cle(e),buf)}
const plage=(q,max)=>{const m=/^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range')||'');return m?[+m[1],m[2]?+m[2]:max]:null};
async function fichier(q,e,n){
 const r=plage(q,1e12),a=r?r[0]-r[0]%16:0,b=r?Math.min(r[1],a+4194303):null;
 const g=await fetch(SRC+'f/'+n,{headers:r?{range:`bytes=${a}-${b}`}:{},cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':2592000,'400-599':0}}});
 if(!g.ok)return new Response('',{status:g.status===416?416:502,headers:S});
 const d=new Uint8Array(await ouvre(e,n,g.status===206?a:0,await g.arrayBuffer())),h={...S,'content-type':T[n.split('.')[1]]||'application/octet-stream','cache-control':'private, max-age=31536000, immutable','accept-ranges':'bytes'};
 if(!r)return new Response(d,{headers:h});
 let o,t;if(g.status===206){o=d.subarray(r[0]-a);t=+g.headers.get('content-range').split('/')[1]}else{t=d.length;o=d.subarray(r[0],Math.min(r[1],t-1)+1)}
 h['content-range']=`bytes ${r[0]}-${r[0]+o.length-1}/${t}`;return new Response(o,{status:206,headers:h})}
async function depot(q,e,id){
 const f=await e.DB.prepare('SELECT nom,type,taille,pas FROM fichier WHERE id=?1 AND pret=1').bind(id).first();if(!f)return new Response('',{status:404,headers:S});
 const r=plage(q,f.taille-1),a=r?r[0]:0,b=Math.min(r?r[1]:f.taille-1,f.taille-1,a+3*f.pas-1);if(a>=f.taille)return new Response('',{status:416,headers:S});
 const n0=Math.floor(a/f.pas),n1=Math.floor(b/f.pas),o=new Uint8Array(b-a+1);
 const Z=await Promise.all(Array.from({length:n1-n0+1},(_,q)=>e.DB.prepare('SELECT data FROM morceau WHERE fichier=?1 AND n=?2').bind(id,n0+q).first()));
 for(let n=n0;n<=n1;n++){const m=Z[n-n0];if(!m)return new Response('',{status:404,headers:S});
  const d=new Uint8Array(m.data),x=n*f.pas,i=Math.max(a-x,0),j=Math.min(b-x+1,d.length);o.set(d.subarray(i,j),x+i-a)}
 const sur=/^(image\/(png|jpeg|webp|gif|heic|avif)|video\/(mp4|quicktime|webm)|application\/pdf)$/.test(f.type);
 const h={...S,'content-type':sur?f.type:'application/octet-stream','cache-control':'private, max-age=31536000, immutable','accept-ranges':'bytes','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'"};if(!sur)h['content-disposition']='attachment';
 const entier=!r&&b===f.taille-1;if(!entier)h['content-range']=`bytes ${a}-${b}/${f.taille}`;return new Response(o,{status:entier?200:206,headers:h})}
const tx=(v,n)=>v==null?null:String(v).slice(0,n), ID=/^[A-Za-z0-9_-]{1,60}$/;
async function index(e){const g=await fetch(SRC+'index.txt',{cf:{cacheEverything:true,cacheTtl:60}});if(!g.ok){if(IDX)return IDX;throw 0}const n=(await g.text()).trim();if(n!==IDXN){const f=await fetch(SRC+'f/'+n,{cf:{cacheEverything:true,cacheTtl:2592000}});if(!f.ok){if(IDX)return IDX;throw 0}IDX=new TextDecoder().decode(await ouvre(e,n,0,await f.arrayBuffer()));IDXN=n}return IDX}
async function etat(e){const [a,b,c]=await e.DB.batch([e.DB.prepare('SELECT * FROM etat'),e.DB.prepare('SELECT id,cible,auteur,texte,le FROM note ORDER BY le'),e.DB.prepare('SELECT id,nom,type,taille,rayon,post,auteur,le FROM fichier WHERE pret=1 ORDER BY le DESC')]);return {etat:a.results,notes:b.results,fichiers:c.results}}
const GEN=['client','commande','fournisseur','depense','tache'],IDO=/^[A-Za-z0-9:@._+\-]{1,280}$/,nm=v=>{v=+v;return isFinite(v)&&v>0?v:0};
// pubs : une ligne par pub et par jour. Meta donne la dépense, les vues et les clics ; les inscrits et ventes viennent de notre base.
const range=(e,L,s)=>e.DB.batch(L.map(x=>e.DB.prepare('INSERT INTO pub (jour,cle,campagne,nom,depense,vues,clics,origine) VALUES (?1,?2,?3,?4,?5,?6,?7,?8) ON CONFLICT(jour,cle) DO UPDATE SET campagne=?3,nom=?4,depense=?5,vues=?6,clics=?7,origine=?8').bind(x.jour,tx(x.cle,60)||'pub',tx(x.campagne,120)||'',tx(x.nom,120),nm(x.depense),Math.round(nm(x.vues)),Math.round(nm(x.clics)),s)));
async function meta(e){const c=String(e.META_COMPTE).replace(/^act_/,'').replace(/\D/g,''),z=new Date,a=new Date(z-30*864e5),i=x=>x.toISOString().slice(0,10);
 let v='https://graph.facebook.com/v26.0/act_'+c+'/insights?'+new URLSearchParams({level:'ad',time_increment:'1',limit:'200',fields:'ad_id,ad_name,campaign_name,spend,impressions,inline_link_clicks',time_range:JSON.stringify({since:i(a),until:i(z)})}),L=[];
 for(let k=0;v&&k<10;k++){if(!v.startsWith('https://graph.facebook.com/'))break;const r=await fetch(v,{headers:{authorization:'Bearer '+e.META_JETON}}),j=await r.json();if(j.error)throw Error(String(j.error.message||'erreur').slice(0,160));for(const x of j.data||[])L.push({jour:x.date_start,cle:'m'+x.ad_id,campagne:x.campaign_name,nom:x.ad_name,depense:x.spend,vues:x.impressions,clics:x.inline_link_clicks});v=j.paging&&j.paging.next}
 for(let k=0;k<L.length;k+=60)await range(e,L.slice(k,k+60),'meta')}
async function pubs(e,force){const connecte=!!(e.META_JETON&&e.META_COMPTE);let R=Object.fromEntries((await e.DB.prepare('SELECT cle,valeur FROM reglage').all()).results.map(x=>[x.cle,x.valeur])),erreur='';
 if(connecte&&(force||!R.meta_maj||Date.now()-Date.parse(R.meta_maj)>18e5)){try{await meta(e);R.meta_maj=new Date().toISOString();await e.DB.prepare('INSERT INTO reglage (cle,valeur) VALUES (?1,?2) ON CONFLICT(cle) DO UPDATE SET valeur=?2').bind('meta_maj',R.meta_maj).run()}catch(x){erreur=String(x&&x.message||'').replaceAll(e.META_JETON,'')||'erreur'}}
 const l=await e.DB.prepare('SELECT jour,cle,campagne,nom,depense,vues,clics FROM pub ORDER BY jour').all();return {connecte,erreur,maj:R.meta_maj||'',reglages:{budget:R.budget||'',objectif:R.objectif||''},lignes:l.results}}
async function api(q,e,u){
 const p=u.pathname.slice(5),M=q.method;
 if(p==='tout'&&M==='GET'){const i=await index(e),s=await etat(e);return new Response(`{"index":${i},"etat":${JSON.stringify(s)}}`,{headers:{...S,'content-type':T.json,'cache-control':'no-store'}})}
 if(p==='etat'&&M==='GET')return J(await etat(e));
 if(p==='gestion'&&M==='GET'){const [r,o]=await Promise.all([e.SITE.prepare('SELECT numero,email,langue,piece,liste,convives,source,inscrit_le le,(SELECT count(*) FROM inscrits i WHERE i.parrain=m.code) invites,(SELECT numero FROM inscrits i WHERE i.code=m.parrain) par FROM inscrits m ORDER BY numero DESC').all(),e.DB.prepare('SELECT id,genre,data,maj,maj_par,cree FROM objet').all()]);return J({membres:r.results,objets:o.results.map(x=>({...x,data:JSON.parse(x.data)}))})}
 if(p==='pubs'&&M==='GET')return J(await pubs(e))
 if(M==='GET')return J({ok:false},404);
 if(q.headers.get('origin')!==u.origin)return J({ok:false},403);
 let m;
 if((m=/^morceau\/([a-z0-9]{16})\/(\d{1,3})$/.exec(p))&&M==='PUT'){
  const f=await e.DB.prepare('SELECT taille,pas FROM fichier WHERE id=?1 AND pret=0').bind(m[1]).first();if(!f)return J({ok:false},404);
  const d=await q.arrayBuffer(),n=+m[2],voulu=Math.min(f.pas,f.taille-n*f.pas);if(voulu<=0||d.byteLength!==voulu)return J({ok:false},400);
  await e.DB.prepare('INSERT OR REPLACE INTO morceau (fichier,n,data) VALUES (?1,?2,?3)').bind(m[1],n,d).run();return J({ok:true})}
 if(M!=='POST'||Number(q.headers.get('content-length')||0)>20000)return J({ok:false},400);
 let d;try{d=JSON.parse((await q.text()).slice(0,20000))}catch{return J({ok:false},400)} if(!d||typeof d!=='object')return J({ok:false},400);
 const qui=tx(d.qui,40)||'', le=new Date().toISOString();
 if(p==='post'){if(!ID.test(d.id||''))return J({ok:false},400);
  const C={fait:v=>v?1:0,fait_par:v=>tx(v,40),fait_le:v=>tx(v,30),lien:v=>tx(v,300),date:v=>/^\d{4}-\d\d-\d\d$/.test(v)?v:null,heure:v=>/^\d\d:\d\d$/.test(v)?v:null,titre:v=>tx(v,120),format:v=>/^[PCRVS]$/.test(v)?v:null,theme:v=>tx(v,20),fr:v=>tx(v,2200),en:v=>tx(v,2200),retire:v=>v?1:0};
  if(d.lien&&!/^https:\/\//.test(d.lien))return J({ok:false},400);
  const k=Object.keys(C).filter(k=>k in d);if(!k.length)return J({ok:false},400);
  await e.DB.prepare(`INSERT INTO etat (id,maj,maj_par,${k}) VALUES (?1,?2,?3,${k.map((_,i)=>'?'+(i+4))}) ON CONFLICT(id) DO UPDATE SET maj=?2,maj_par=?3,${k.map((x,i)=>x+'=?'+(i+4))}`).bind(d.id,le,qui,...k.map(x=>C[x](d[x]))).run();return J({ok:true})}
 if(p==='objet'){if(!GEN.includes(d.genre)||!IDO.test(d.id||'')||!d.data||typeof d.data!=='object'||Array.isArray(d.data))return J({ok:false},400);const x=JSON.stringify(d.data);if(x.length>9000)return J({ok:false},413);await e.DB.prepare('INSERT INTO objet (id,genre,data,maj,maj_par,cree) VALUES (?1,?2,?3,?4,?5,?4) ON CONFLICT(id) DO UPDATE SET data=?3,maj=?4,maj_par=?5 WHERE genre=?2').bind(d.id,d.genre,x,le,qui).run();return J({ok:true})}
 if(p==='objet/effacer'){await e.DB.prepare('DELETE FROM objet WHERE id=?1').bind(tx(d.id,280)||'').run();return J({ok:true})}
 if(p==='reglage'){const K=['budget','objectif'].filter(k=>k in d);if(K.length)await e.DB.batch(K.map(k=>e.DB.prepare('INSERT INTO reglage (cle,valeur) VALUES (?1,?2) ON CONFLICT(cle) DO UPDATE SET valeur=?2').bind(k,tx(d[k],20))));return J({ok:true})}
 if(p==='pubs/import'){const L=(Array.isArray(d.lignes)?d.lignes:[]).slice(0,100).filter(x=>x&&/^\d{4}-\d\d-\d\d$/.test(x.jour)&&x.nom);if(L.length)await range(e,L,'import');return J({ok:true,n:L.length})}
 if(p==='pubs/maj')return J(await pubs(e,1));
 if(p==='membre/effacer'){const m=tx(d.email,254)||'';await e.DB.prepare('DELETE FROM objet WHERE id=?1').bind('c:'+m.toLowerCase()).run();await e.SITE.batch([e.SITE.prepare('UPDATE inscrits SET parrain=NULL WHERE parrain=(SELECT code FROM inscrits WHERE email=?1)').bind(m),e.SITE.prepare('DELETE FROM inscrits WHERE email=?1').bind(m)]);return J({ok:true})}
 if(p==='note'){const t=tx(d.texte,1500);if(!t||!t.trim()||!ID.test(d.cible||''))return J({ok:false},400);await e.DB.prepare('INSERT INTO note (cible,auteur,texte,le) VALUES (?1,?2,?3,?4)').bind(d.cible,qui,t.trim(),le).run();return J({ok:true})}
 if(p==='note/effacer'){await e.DB.prepare('DELETE FROM note WHERE id=?1').bind(+d.id||0).run();return J({ok:true})}
 if(p==='fichier'){const t=Math.floor(+d.taille);if(!(t>0&&t<=62914560))return J({ok:false,trop:true},413);
  const s=await e.DB.prepare('SELECT coalesce(sum(taille),0) s FROM fichier').first();if(s.s+t>440e6)return J({ok:false,plein:true},507);
  const id=hex(crypto.getRandomValues(new Uint8Array(8)));await e.DB.prepare('INSERT INTO fichier (id,nom,type,taille,pas,rayon,post,auteur,le,pret) VALUES (?1,?2,?3,?4,1000000,?5,?6,?7,?8,0)').bind(id,tx(d.nom,160)||'fichier',tx(d.type,80)||'',t,tx(d.rayon,20)||'divers',ID.test(d.post||'')?d.post:null,qui,le).run();return J({ok:true,id,pas:1000000})}
 if(p==='fichier/pret'){const f=await e.DB.prepare('SELECT f.taille,f.pas,(SELECT count(*) FROM morceau WHERE fichier=f.id) c FROM fichier f WHERE id=?1').bind(tx(d.id,16)).first();if(!f||f.c!==Math.ceil(f.taille/f.pas))return J({ok:false},409);await e.DB.prepare('UPDATE fichier SET pret=1 WHERE id=?1').bind(d.id).run();return J({ok:true})}
 if(p==='fichier/effacer'){const id=tx(d.id,16);await e.DB.batch([e.DB.prepare('DELETE FROM morceau WHERE fichier=?1').bind(id),e.DB.prepare('DELETE FROM fichier WHERE id=?1').bind(id)]);return J({ok:true})}
 return J({ok:false},404)}
const CSP="default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
export default{async fetch(q,e){try{
 const u=new URL(q.url),p=u.pathname;
 if(p==='/robots.txt')return new Response('User-agent: *\nDisallow: /\n',{headers:{'content-type':'text/plain'}});
 if(p==='/entrer'&&q.method==='POST'){
  if(q.headers.get('origin')!==u.origin)return J({ok:false},403);
  const {success}=await e.LIMITE.limit({key:q.headers.get('cf-connecting-ip')||'x'});if(!success)return J({ok:false},429);
  let c=(await q.text()).slice(0,400).trim(),v=null;if(c[0]==='{'){try{const d=JSON.parse(c);v=IDS.indexOf(sid(d.id));c=v<0?'':String(d.mdp||'').trim()}catch{c=''}}c=c.toLowerCase();if(v!==null&&!(v>=0&&codes(e)[v]&&pareil(c,codes(e)[v])))return J({ok:false},401);if(!codes(e).some(x=>pareil(c,x)))return J({ok:false},401);
  return new Response('{"ok":true}',{headers:{...S,'content-type':T.json,'cache-control':'no-store','set-cookie':`studio=${await jeton(e,c)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`}})}
 if(p==='/sortir'&&q.method==='POST')return new Response('{"ok":true}',{headers:{...S,'content-type':T.json,'set-cookie':'studio=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax'}});
 // la coquille (aucune donnée dedans)
 let c;if((q.method==='GET'||q.method==='HEAD')&&(p==='/'||(c=/^\/(app\.(js|css)|crm\.js|fonts\/[a-z-]+\.woff2|icone\.png|accueil\.webp|manifest\.json)$/.exec(p)))){
  const n=p==='/'?'index.html':p.slice(1),r=await fetch(SRC+n,{cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':/woff2|png|webp/.test(n)?86400:60,'400-599':0}}});if(!r.ok)return new Response('Studio momentanément indisponible, réessayez dans un instant.',{status:502,headers:{...S,'content-type':'text/plain; charset=utf-8'}});
  return new Response(r.body,{headers:{...S,'content-type':T[n.split('.').pop()],'cache-control':/woff2|png|webp/.test(n)?'public, max-age=86400':'no-cache',...(p==='/'?{'content-security-policy':CSP}:{})}})}
 const k=/(?:^|;\s*)studio=([a-f0-9]{64})/.exec(q.headers.get('cookie')||'');let bon=false;if(k)for(const c of codes(e))if(pareil(k[1],await jeton(e,c)))bon=true;if(!bon)return p.startsWith('/api/')||p.startsWith('/f/')||p.startsWith('/d/')?J({ok:false},401):Response.redirect(u.origin+'/',302);
 let m;
 if(p.startsWith('/api/'))return await api(q,e,u);
 if(q.method!=='GET'&&q.method!=='HEAD')return J({ok:false},405);
 if(m=/^\/f\/([a-f0-9]{24}\.[a-z0-9]{2,5})$/.exec(p))return await fichier(q,e,m[1]);
 if(m=/^\/d\/([a-z0-9]{16})$/.exec(p))return await depot(q,e,m[1]);
 return Response.redirect(u.origin+'/',302)}catch(x){console.error(x&&x.stack||x);return J({ok:false},500)}}};
