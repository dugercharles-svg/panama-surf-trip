import {connect} from 'cloudflare:sockets';
// Studio Atelier Veine : espace privé. Les fichiers du dépôt sont chiffrés, seule cette page sait les ouvrir.
const SRC='https://raw.githubusercontent.com/dugercharles-svg/panama-surf-trip/refs/heads/studio/';
const T={webp:'image/webp',png:'image/png',jpg:'image/jpeg',mp4:'video/mp4',pdf:'application/pdf',json:'application/json; charset=utf-8',woff2:'font/woff2',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml'};
const S={'x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY'};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...S,'content-type':T.json,'cache-control':'no-store'}});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''), oct=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
const enc=new TextEncoder(); let CLE,IDX,IDXN;
const cle=async e=>CLE||(CLE=await crypto.subtle.importKey('raw',oct(e.COFFRE),'AES-CTR',false,['decrypt']));
const codes=e=>e.ENTREE.split(','); // un code par personne
const IDS=['charles','guillaume'],sid=x=>String(x||'').normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase().replace(/^associe$/,'guillaume'); // un identifiant par code, dans le même ordre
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
const GEN=['client','commande','fournisseur','depense','tache','acces','produit','emballage'],IDO=/^[A-Za-z0-9:@._+\-]{1,280}$/,nm=v=>{v=+v;return isFinite(v)&&v>0?v:0};
// pubs : une ligne par pub et par jour. Meta donne la dépense, les vues et les clics ; les inscrits et ventes viennent de notre base.
const range=(e,L,s)=>e.DB.batch(L.map(x=>e.DB.prepare('INSERT INTO pub (jour,cle,campagne,nom,depense,vues,clics,origine) VALUES (?1,?2,?3,?4,?5,?6,?7,?8) ON CONFLICT(jour,cle) DO UPDATE SET campagne=?3,nom=?4,depense=?5,vues=?6,clics=?7,origine=?8').bind(x.jour,tx(x.cle,60)||'pub',tx(x.campagne,120)||'',tx(x.nom,120),nm(x.depense),Math.round(nm(x.vues)),Math.round(nm(x.clics)),s)));
async function meta(e){const c=String(e.META_COMPTE).replace(/^act_/,'').replace(/\D/g,''),z=new Date,a=new Date(z-30*864e5),i=x=>x.toISOString().slice(0,10);
 let v='https://graph.facebook.com/v26.0/act_'+c+'/insights?'+new URLSearchParams({level:'ad',time_increment:'1',limit:'200',fields:'ad_id,ad_name,campaign_name,spend,impressions,inline_link_clicks',time_range:JSON.stringify({since:i(a),until:i(z)})}),L=[];
 for(let k=0;v&&k<10;k++){if(!v.startsWith('https://graph.facebook.com/'))break;const r=await fetch(v,{headers:{authorization:'Bearer '+e.META_JETON}}),j=await r.json();if(j.error)throw Error(String(j.error.message||'erreur').slice(0,160));for(const x of j.data||[])L.push({jour:x.date_start,cle:'m'+x.ad_id,campagne:x.campaign_name,nom:x.ad_name,depense:x.spend,vues:x.impressions,clics:x.inline_link_clicks});v=j.paging&&j.paging.next}
 for(let k=0;k<L.length;k+=60)await range(e,L.slice(k,k+60),'meta')}
async function pubs(e,force){const connecte=!!(e.META_JETON&&e.META_COMPTE);let R=Object.fromEntries((await e.DB.prepare('SELECT cle,valeur FROM reglage').all()).results.map(x=>[x.cle,x.valeur])),erreur='';
 if(connecte&&(force||!R.meta_maj||Date.now()-Date.parse(R.meta_maj)>18e5)){try{await meta(e);R.meta_maj=new Date().toISOString();await e.DB.prepare('INSERT INTO reglage (cle,valeur) VALUES (?1,?2) ON CONFLICT(cle) DO UPDATE SET valeur=?2').bind('meta_maj',R.meta_maj).run()}catch(x){erreur=String(x&&x.message||'').replaceAll(e.META_JETON,'')||'erreur'}}
 const l=await e.DB.prepare('SELECT jour,cle,campagne,nom,depense,vues,clics FROM pub ORDER BY jour').all();return {connecte,erreur,maj:R.meta_maj||'',reglages:{budget:R.budget||'',objectif:R.objectif||''},lignes:l.results}}
// messagerie : Gmail par IMAP et SMTP chiffrés. L'adresse et le mot de passe d'application sont des secrets du Worker.
const bin=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return s},b64=s=>btoa(bin(enc.encode(s))),cote=s=>'"'+String(s).replace(/[\r\n]/g,'').replace(/(["\\])/g,'\\$1')+'"';
function fil(h,p){const k=connect({hostname:h,port:p},{secureTransport:'on',allowHalfOpen:false}),R=k.readable.getReader(),W=k.writable.getWriter();let L=[],t=0;
 const lis=async()=>{let m;const r=await Promise.race([R.read(),new Promise((_,n)=>m=setTimeout(()=>n(Error('delai')),20000))]).finally(()=>clearTimeout(m));if(r.done)throw Error('coupe');L.push(r.value);t+=r.value.length};
 const prend=n=>{const o=new Uint8Array(n);let i=0;while(i<n){const c=L[0],q=Math.min(c.length,n-i);o.set(c.subarray(0,q),i);i+=q;if(q===c.length)L.shift();else L[0]=c.subarray(q)}t-=n;return o};
 return {ecris:s=>W.write(enc.encode(s)),octets:async n=>{while(t<n)await lis();return prend(n)},ligne:async()=>{let i=0,v=0;for(;;){for(;i<L.length;i++){const x=L[i].indexOf(10);if(x>=0)return bin(prend(v+x+1)).replace(/\r?\n$/,'');v+=L[i].length}await lis()}},ferme:()=>k.close().catch(()=>{})}}
async function imap(e,fn){const f=fil('imap.gmail.com',993);let n=0;const dit=async c=>{const g='a'+ ++n,o=[];await f.ecris(g+' '+c+'\r\n');for(;;){let l=await f.ligne();const d=[];let m;while(m=/\{(\d+)\}$/.exec(l)){d.push(await f.octets(+m[1]));l=l.slice(0,m.index)+'~'+(await f.ligne())}if(l.startsWith(g+' ')){if(!/^\S+ OK/i.test(l))throw Error(c.startsWith('LOGIN')?'refus':'imap');return o}o.push({l,d})}};
 try{await f.ligne();await dit('LOGIN '+cote(e.MAIL_ADRESSE.trim())+' '+cote(e.MAIL_CLE.replace(/\s/g,'')));return await fn(dit)}finally{f.ecris('z LOGOUT\r\n').catch(()=>{});f.ferme()}}
const boite=async(dit,b)=>{if(b==='INBOX')return 'INBOX';const x=(await dit('LIST "" "*"')).find(x=>new RegExp('\\\\'+b+'\\b').test(x.l)),m=x&&/ ("(?:[^"\\]|\\.)*"|\S+)$/.exec(x.l);if(!m)throw Error('dossier');return m[1]};
const BO={recus:'INBOX',envoyes:'Sent'};
async function courrier(p,u,e){if(!(e.MAIL_ADRESSE&&e.MAIL_CLE))return p==='courrier'?{connecte:false}:{ok:false};
 const b=BO[u.searchParams.get('b')]||'INBOX',id=/^courrier\/(\d{1,10})$/.exec(p);
 try{return await imap(e,async dit=>{const n=await boite(dit,b);
  if(id){await dit('SELECT '+n);const t=(await dit('UID FETCH '+id[1]+' (RFC822.SIZE)')).map(x=>/RFC822\.SIZE (\d+)/.exec(x.l)).find(Boolean);if(!t)return {ok:false};if(+t[1]>8e6)return {ok:false,lourd:true};const r=(await dit('UID FETCH '+id[1]+' (BODY.PEEK[])')).find(x=>x.d[0]);if(b==='INBOX')await dit('UID STORE '+id[1]+' +FLAGS.SILENT (\\Seen)');return {brut:r.d[0]}}
  const s=await dit('EXAMINE '+n),N=+(s.map(x=>/^\* (\d+) EXISTS/.exec(x.l)).find(Boolean)||[0,0])[1],k=Math.min(Math.max(+u.searchParams.get('n')||40,1),200);
  const L=N?await dit('FETCH '+Math.max(1,N-k+1)+':'+N+' (UID FLAGS INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT DATE)])'):[];
  return {connecte:true,adresse:e.MAIL_ADRESSE.trim(),total:N,messages:L.filter(x=>x.d[0]).map(x=>({uid:+(/UID (\d+)/.exec(x.l)||[])[1],lu:/\\Seen/.test(x.l),rep:/\\Answered/.test(x.l),le:(/INTERNALDATE "([^"]+)"/.exec(x.l)||[])[1],t:btoa(bin(x.d[0]))})).reverse()}})}catch(x){const m=String(x&&x.message);if(!/^(refus|delai|coupe|imap|dossier)$/.test(m))console.error('courrier',m);return p==='courrier'?{connecte:true,erreur:m==='refus'?'refus':'panne'}:{ok:false}}}
async function range_mail(d,e){const id=Math.floor(+d.uid);if(!(id>0)||!['archiver','corbeille','nonlu'].includes(d.geste))return {ok:false};await imap(e,async dit=>{const v=d.geste==='nonlu'?0:await boite(dit,d.geste==='archiver'?'All':'Trash');await dit('SELECT INBOX');await dit(v?'UID MOVE '+id+' '+v:'UID STORE '+id+' -FLAGS.SILENT (\\Seen)')});return {ok:true}}
async function envoie(d,e){const de=e.MAIL_ADRESSE.trim(),a=String(d.a||'').split(/[,;\s]+/).filter(Boolean),t=String(d.texte||'').slice(0,15000);if(!a.length||a.length>10||!t.trim()||a.some(x=>x.length>254||!/^[^\s@<>"',;:()\\]+@[^\s@<>"',;:()\\]+\.[A-Za-z0-9-]{2,}$/.test(x)))return {ok:false,adresse:true};
 const mi=x=>(String(x||'').match(/<[^<>\s]{1,250}>/g)||[]).slice(-12).join(' '),mot=s=>{const o=[];let c='';for(const x of s){if(enc.encode(c+x).length>42){o.push(c);c=''}c+=x}o.push(c);return o.map(x=>'=?UTF-8?B?'+b64(x)+'?=').join('\r\n ')},r=mi(d.reponse).split(' ')[0],f=(mi(d.refs)+' '+r).trim(),dom=de.split('@')[1],pt=(k,x)=>['Content-Type: text/'+k+'; charset=utf-8','Content-Transfer-Encoding: base64','',b64(x.replace(/\r?\n/g,'\r\n')).replace(/(.{76})/g,'$1\r\n')].join('\r\n');
 const M=['From: Atelier Veine <'+de+'>','To: '+a.join(', '),'Subject: '+mot(String(d.objet||'').replace(/[\r\n]+/g,' ').slice(0,200)),'Date: '+new Date().toUTCString().replace('GMT','+0000'),'Message-ID: <'+crypto.randomUUID()+'@'+dom+'>',...(/^https:\/\/atelierveine\.com\/stop\/[a-z0-9]{16}$/.test(d.stop)?['List-Unsubscribe: <'+d.stop+'>','List-Unsubscribe-Post: List-Unsubscribe=One-Click']:[]),...(r?['In-Reply-To: '+r,'References: '+f.split(' ').join('\r\n ')]:[]),'MIME-Version: 1.0',...(d.html?['Content-Type: multipart/alternative; boundary="=_veine"','','--=_veine',pt('plain',t),'--=_veine',pt('html',String(d.html).slice(0,60000)),'--=_veine--']:[pt('plain',t)])].join('\r\n');
 const s=fil('smtp.gmail.com',465),rep=async c=>{for(;;){const l=await s.ligne();if(l[3]!=='-'){if(!l.startsWith(c))throw Error('smtp '+l.slice(0,3));return}}},dit=async(x,c)=>{await s.ecris(x+'\r\n');await rep(c)};
 try{await rep('220');await dit('EHLO studio.atelierveine.com','250');await dit('AUTH PLAIN '+b64('\0'+de+'\0'+e.MAIL_CLE.replace(/\s/g,'')),'235');await dit('MAIL FROM:<'+de+'>','250');for(const x of a)await dit('RCPT TO:<'+x+'>','25');await dit('DATA','354');await dit(M+'\r\n.','250');return {ok:true}}finally{s.ecris('QUIT\r\n').catch(()=>{});s.ferme()}}
// accès partagés : le mot de passe est chiffré dans la base et n'est renvoyé que sur demande, un par un.
const serrure=async(e,u)=>crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('studio-veine'),info:enc.encode('acces')},await crypto.subtle.importKey('raw',enc.encode(e.COFFRE),'HKDF',false,['deriveKey']),{name:'AES-GCM',length:256},false,[u]);
async function scelle(e,id,t){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},await serrure(e,'encrypt'),enc.encode(t)));return btoa(bin(iv)+bin(c))}
async function descelle(e,id,s){const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:enc.encode(id)},await serrure(e,'decrypt'),b.subarray(12)))}
const secret=async(e,id)=>{const x=await e.DB.prepare('SELECT data FROM objet WHERE id=?1 AND genre=?2').bind(id,'acces').first();return x?JSON.parse(x.data).s||'':''};
async function acces(e,id,d){const {mdp,s,a,vide,...r}=d,k=vide?'':mdp?await scelle(e,id,String(mdp).slice(0,500)):await secret(e,id);return k?{...r,s:k}:r}
const voile=x=>{const d=JSON.parse(x.data);if(x.genre==='acces'){d.a=!!d.s;delete d.s}return {...x,data:d}};
// emailing : les textes de la suite sont chiffrés dans le dépôt, les retouches et les réglages sont dans la base
const SITEW='https://atelierveine.com',MC=['objet_fr','texte_fr','bouton_fr','objet_en','texte_en','bouton_en'],INV='(SELECT count(*) FROM inscrits i WHERE i.parrain=m.code AND (i.confirme IS NOT NULL OR i.envoi IS NULL))',QUI='SELECT m.email,m.langue,m.numero,m.code,m.jeton,m.preuve,'+INV+' invites FROM inscrits m';let SU,SUN;
const hx=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),met=(t,V)=>String(t||'').replace(/\{([a-z]+)\}/g,(a,c)=>V[c]??a),il=j=>new Date(Date.now()-j*864e5).toISOString().slice(0,19)+'Z',paris=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'}).format(new Date());
async function suite(e){const g=await fetch(SRC+'mails.txt',{cf:{cacheEverything:true,cacheTtl:60}}).catch(()=>null);if(g&&g.ok){const n=(await g.text()).trim();if(n!==SUN){const f=await fetch(SRC+'f/'+n,{cf:{cacheEverything:true,cacheTtl:2592000}});if(f.ok){SU=JSON.parse(new TextDecoder().decode(await ouvre(e,n,0,await f.arrayBuffer())));SUN=n}}}if(!SU)throw Error('suite');
 const [o,r]=await e.DB.batch([e.DB.prepare("SELECT id,data FROM objet WHERE genre='mailing'"),e.DB.prepare("SELECT cle,valeur FROM reglage WHERE cle IN ('mail_pause','ouverture')")]),C=new Map(o.results.map(x=>[x.id.slice(2),JSON.parse(x.data)])),R=Object.fromEntries(r.results.map(x=>[x.cle,x.valeur]));
 return {gabarits:SU.gabarits,mails:SU.mails.map(m=>({...m,...C.get(m.cle),change:MC.some(k=>k in (C.get(m.cle)||{}))})),pause:R.mail_pause==='1',ouverture:/^\d{4}-\d\d-\d\d$/.test(R.ouverture||'')?R.ouverture:''}}
function lettre(m,x,g){const l=m.langue==='en'?'en':'fr',G=g.gabarits[l],n=+m.invites||0,k=n<1?1:n<3?3:5,V={numero:m.numero,reste:k-n,s:k-n>1?'s':'',cadeau:G.cadeaux[k],lien:SITEW+'/i/'+m.code,liencourt:SITEW.slice(8)+'/i/'+m.code,stop:SITEW+'/stop/'+(m.preuve||'exemple'),date:g.ouverture?new Date(g.ouverture+'T12:00:00Z').toLocaleDateString(l==='fr'?'fr-FR':'en-GB',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'}):'…'};
 const P=met(String(x['texte_'+l]||'').split(/\n{2,}/).filter(p=>p.trim()&&(n<5||!p.includes('{reste}'))).join('\n\n'),V),url=SITEW+'/#'+({place:'table'}[x.lien]||x.lien).replace(/^(table|composer)$/,a=>m.jeton?(a==='table'?'place':a)+'-'+m.jeton+'-'+m.preuve:a),objet=met(x['objet_'+l],V),titre=x['titre_'+l],bouton=x['bouton_'+l],ch=p=>`<img src="${SITEW}/img/mail-chaise-${p?'prise':'libre'}.png" width="44" height="57" alt="${p?'●':'○'}" style="display:inline-block;border:0;margin:0 6px 0 0">`;
 const W={...V,chaises:[0,1,2,3,4].map(i=>ch(i<n)).join('')},bl=b=>b?met(G[b],W):'';
 return {objet,stop:m.preuve?V.stop:'',texte:[titre,'',P,'',bouton+' : '+url,...(x.suite?['',V.lien]:[]),'',G.stop+' : '+V.stop,'','Atelier Veine'].join('\n'),html:met(G.page,{objet:hx(objet),avant:hx(P.split('\n')[0]),img:x.img,titre:hx(titre),bloc:bl(x.bloc),texte:P.split(/\n{2,}/).map(p=>G.p+hx(p).replace(/\n/g,'<br>')+'</p>').join(''),url:hx(url),bouton:hx(bouton),suite:bl(x.suite),stop:V.stop})}}
const jma=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
// à qui écrire maintenant : jamais deux fois le même e-mail, jamais aux désinscrits, et trois jours de calme entre deux e-mails de la suite
async function cibles(e,x,g,n,j){const o=g.ouverture,W=['m.stop IS NULL','m.preuve IS NOT NULL','NOT EXISTS(SELECT 1 FROM envois z WHERE z.jeton=m.jeton AND z.cle=?1 AND (z.ok=1 OR z.essais>2 OR z.le>?2))'],B=[x.cle,il(.02)],b=v=>'?'+B.push(v),deja=L=>`NOT EXISTS(SELECT 1 FROM envois z WHERE z.jeton=m.jeton AND z.ok=1 AND z.cle IN (${L.map(b).join()}))`;
 if(x.quand==='nonconfirme')W.push('m.confirme IS NULL','m.envoi BETWEEN '+b(il(10))+' AND '+b(il(x.jours)));else W.push('m.confirme IS NOT NULL');
 if(x.quand==='apres'){if(o&&j>=jma(o,-8))return [];W.push('m.confirme<='+b(il(x.jours)),'NOT EXISTS(SELECT 1 FROM envois z WHERE z.jeton=m.jeton AND z.ok=1 AND z.le>'+b(il(3))+')')}
 if(x.quand==='invites'){if(o&&j>=o)return [];W.push(INV+' BETWEEN '+(+x.mini)+' AND '+(+x.maxi));const p=g.mails.filter(y=>y.quand==='invites'&&y.mini>x.mini).map(y=>y.cle);if(p.length)W.push(deja(p))}
 if(x.quand==='ouverture'){if(!o)return [];const d=jma(o,x.jours);if(j<d||j>jma(d,x.jours===-1||x.jours>0?0:2))return []}
 if(x.si==='sansliste')W.push("coalesce(m.liste,'')=''");if(x.si==='moins5')W.push(INV+'<5');if(x.si==='invite')W.push(INV+'>0');if(x.si==='sansinvite')W.push(deja(['veille']));
 return (await e.SITE.prepare(QUI+' WHERE '+W.join(' AND ')+' ORDER BY m.numero LIMIT '+(+n)).bind(...B).all()).results}
const ORD=['ouverture','invites','nonconfirme','apres'],marque=(e,j,c,ok)=>e.SITE.prepare('INSERT INTO envois (jeton,cle,le,essais,ok) VALUES (?1,?2,?3,1,?4) ON CONFLICT(jeton,cle) DO UPDATE SET le=?3,essais=essais+1,ok=?4 WHERE ok=0 AND essais<3 RETURNING essais').bind(j,c,il(0),ok).first();
async function tourne(e){if(!(e.MAIL_ADRESSE&&e.MAIL_CLE))return 0;const z=paris(),h=+z.slice(11,13);if(h<9||h>19)return 0;const g=await suite(e);if(g.pause)return 0;
 const c=await e.SITE.prepare('SELECT count(*) c FROM envois WHERE ok=1 AND le>?1').bind(il(1)).first();let n=Math.min(8,400-c.c),rate=0,fait=0;
 for(const x of g.mails.filter(x=>+x.actif&&ORD.includes(x.quand)).sort((a,b)=>ORD.indexOf(a.quand)-ORD.indexOf(b.quand))){if(n<=0)break;for(const m of await cibles(e,x,g,n,z.slice(0,10))){
  if(!await marque(e,m.jeton,x.cle,1))continue;n--;
  try{const r=await envoie({a:m.email,...lettre(m,x,g)},e);if(!r.ok)throw Error('adresse');fait++}catch(q){console.error('emailing',x.cle,q&&q.message);await e.SITE.prepare('UPDATE envois SET ok=0 WHERE jeton=?1 AND cle=?2').bind(m.jeton,x.cle).run();if(++rate>1)return fait}}}return fait}
async function accueil(e,mail){let g;try{g=await suite(e)}catch{return J({ok:false},503)}const m=await e.SITE.prepare(QUI+' WHERE m.email=?1').bind(String(mail||'')).first();if(!m||!m.preuve)return J({ok:false},404);
 const x=await envoie({a:m.email,...lettre(m,g.mails.find(x=>x.quand==='inscription'),g)},e);if(x.ok)await marque(e,m.jeton,'bienvenue',1);return J(x,x.ok?200:400)}
const modele=(x,l)=>({langue:l,numero:12,code:'exemple',invites:x.mini??(x.bloc==='chaises'?1:0)});
async function emailing(p,M,d,e,le,qui){const g=await suite(e);
 if(M==='GET'){const [a,b,c]=await e.SITE.batch([e.SITE.prepare('SELECT cle,count(*) n,max(le) le FROM envois WHERE ok=1 GROUP BY cle'),e.SITE.prepare('SELECT count(*) inscrits,count(confirme) confirmes,count(stop) stops FROM inscrits'),e.SITE.prepare('SELECT v.cle,v.le,m.email FROM envois v JOIN inscrits m ON m.jeton=v.jeton WHERE v.ok=1 ORDER BY v.le DESC LIMIT 12')]);return J({mails:g.mails,pause:g.pause,ouverture:g.ouverture,envois:a.results,base:b.results[0],derniers:c.results,adresse:(e.MAIL_ADRESSE||'').trim(),branche:!!(e.MAIL_ADRESSE&&e.MAIL_CLE)})}
 const x=g.mails.find(x=>x.cle===d.cle);if(!x)return J({ok:false},404);const l=d.langue==='en'?'en':'fr',N={};for(const k of MC)if(typeof d[k]==='string'&&d[k].trim())N[k]=d[k].replace(/\r\n/g,'\n').trim().slice(0,k.startsWith('texte')?3000:120);
 if(p==='emailing/apercu'){const y={...x,...N},o=lettre(modele(y,l),y,g);return J({ok:true,objet:o.objet,html:o.html})}
 if(p==='emailing/essai'){if(!(e.MAIL_ADRESSE&&e.MAIL_CLE))return J({ok:false},409);const o=lettre(modele(x,l),x,g),a=tx(d.a,254)||'';if(/[,;\s]/.test(a.trim()))return J({ok:false,adresse:true},400);const r=await envoie({a:a.trim(),...o,objet:'[Essai] '+o.objet},e);return J(r,r.ok?200:400)}
 if(p==='emailing'){const r=await e.DB.prepare('SELECT data FROM objet WHERE id=?1').bind('m:'+x.cle).first();let o=r?JSON.parse(r.data):{};if(d.origine)for(const k of MC)delete o[k];else o={...o,...N};if('actif' in d)o.actif=d.actif?1:0;if(+({...x,...o}).actif&&/\[/.test(({...x,...o}).texte_fr))return J({ok:false,trous:true},400);await e.DB.prepare('INSERT INTO objet (id,genre,data,maj,maj_par,cree) VALUES (?1,?2,?3,?4,?5,?4) ON CONFLICT(id) DO UPDATE SET data=?3,maj=?4,maj_par=?5').bind('m:'+x.cle,'mailing',JSON.stringify(o),le,qui).run();return J({ok:true})}
 return J({ok:false},404)}
async function api(q,e,u){
 const p=u.pathname.slice(5),M=q.method;
 if(p==='tout'&&M==='GET'){const i=await index(e),s=await etat(e);return new Response(`{"index":${i},"etat":${JSON.stringify(s)}}`,{headers:{...S,'content-type':T.json,'cache-control':'no-store'}})}
 if(p==='etat'&&M==='GET')return J(await etat(e));
 if(p==='gestion'&&M==='GET'){const [r,o]=await Promise.all([e.SITE.prepare('SELECT numero,email,langue,piece,liste,convives,source,inscrit_le le,(SELECT count(*) FROM inscrits i WHERE i.parrain=m.code AND (i.confirme IS NOT NULL OR i.envoi IS NULL)) invites,(confirme IS NOT NULL) confirme,(envoi IS NOT NULL) ecrit,(stop IS NOT NULL) stop,(SELECT numero FROM inscrits i WHERE i.code=m.parrain) par FROM inscrits m ORDER BY numero DESC').all(),e.DB.prepare('SELECT id,genre,data,maj,maj_par,cree FROM objet').all()]);return J({membres:r.results,objets:o.results.map(voile)})}
 if(p==='emailing'&&M==='GET')return emailing(p,M,{},e);
 if(p==='pubs'&&M==='GET')return J(await pubs(e));
 if(M==='GET'&&/^courrier(\/\d+)?$/.test(p)){const x=await courrier(p,u,e);return x.brut?new Response(x.brut,{headers:{...S,'content-type':'application/octet-stream','cache-control':'no-store'}}):J(x,x.ok===false?(x.lourd?413:502):200)}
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
 if(p==='objet'){if(!GEN.includes(d.genre)||!IDO.test(d.id||'')||!d.data||typeof d.data!=='object'||Array.isArray(d.data))return J({ok:false},400);if(d.genre==='acces')d.data=await acces(e,d.id,d.data);const x=JSON.stringify(d.data);if(x.length>9000)return J({ok:false},413);await e.DB.prepare('INSERT INTO objet (id,genre,data,maj,maj_par,cree) VALUES (?1,?2,?3,?4,?5,?4) ON CONFLICT(id) DO UPDATE SET data=?3,maj=?4,maj_par=?5 WHERE genre=?2').bind(d.id,d.genre,x,le,qui).run();return J({ok:true})}
 if(p==='acces/voir'){const id=tx(d.id,280)||'',s=await secret(e,id);return J({ok:true,mdp:s?await descelle(e,id,s):''})}
 if(p==='objet/effacer'){await e.DB.prepare('DELETE FROM objet WHERE id=?1').bind(tx(d.id,280)||'').run();return J({ok:true})}
 if(/^emailing(\/(apercu|essai))?$/.test(p))return emailing(p,M,d,e,le,qui);
 if(p==='reglage'){const K=['budget','objectif','mail_pause','ouverture'].filter(k=>k in d);if(K.length)await e.DB.batch(K.map(k=>e.DB.prepare('INSERT INTO reglage (cle,valeur) VALUES (?1,?2) ON CONFLICT(cle) DO UPDATE SET valeur=?2').bind(k,tx(d[k],20))));return J({ok:true})}
 if(p==='pubs/import'){const L=(Array.isArray(d.lignes)?d.lignes:[]).slice(0,100).filter(x=>x&&/^\d{4}-\d\d-\d\d$/.test(x.jour)&&x.nom);if(L.length)await range(e,L,'import');return J({ok:true,n:L.length})}
 if(p==='courrier/ranger'||p==='courrier/envoyer'){if(!(e.MAIL_ADRESSE&&e.MAIL_CLE))return J({ok:false},409);const x=await(p==='courrier/ranger'?range_mail(d,e):envoie(d,e));return J(x,x.ok?200:400)}
 if(p==='pubs/maj')return J(await pubs(e,1));
 if(p==='membre/effacer'){const m=tx(d.email,254)||'';await e.DB.prepare('DELETE FROM objet WHERE id=?1').bind('c:'+m.toLowerCase()).run();await e.SITE.batch([e.SITE.prepare('UPDATE inscrits SET parrain=NULL WHERE parrain=(SELECT code FROM inscrits WHERE email=?1)').bind(m),e.SITE.prepare('DELETE FROM envois WHERE jeton=(SELECT jeton FROM inscrits WHERE email=?1)').bind(m),e.SITE.prepare('DELETE FROM inscrits WHERE email=?1').bind(m)]);return J({ok:true})}
 if(p==='note'){const t=tx(d.texte,1500);if(!t||!t.trim()||!ID.test(d.cible||''))return J({ok:false},400);await e.DB.prepare('INSERT INTO note (cible,auteur,texte,le) VALUES (?1,?2,?3,?4)').bind(d.cible,qui,t.trim(),le).run();return J({ok:true})}
 if(p==='note/effacer'){await e.DB.prepare('DELETE FROM note WHERE id=?1').bind(+d.id||0).run();return J({ok:true})}
 if(p==='fichier'){const t=Math.floor(+d.taille);if(!(t>0&&t<=62914560))return J({ok:false,trop:true},413);
  const s=await e.DB.prepare('SELECT coalesce(sum(taille),0) s FROM fichier').first();if(s.s+t>440e6)return J({ok:false,plein:true},507);
  const id=hex(crypto.getRandomValues(new Uint8Array(8)));await e.DB.prepare('INSERT INTO fichier (id,nom,type,taille,pas,rayon,post,auteur,le,pret) VALUES (?1,?2,?3,?4,1000000,?5,?6,?7,?8,0)').bind(id,tx(d.nom,160)||'fichier',tx(d.type,80)||'',t,tx(d.rayon,20)||'divers',ID.test(d.post||'')?d.post:null,qui,le).run();return J({ok:true,id,pas:1000000})}
 if(p==='fichier/pret'){const f=await e.DB.prepare('SELECT f.taille,f.pas,(SELECT count(*) FROM morceau WHERE fichier=f.id) c FROM fichier f WHERE id=?1').bind(tx(d.id,16)).first();if(!f||f.c!==Math.ceil(f.taille/f.pas))return J({ok:false},409);await e.DB.prepare('UPDATE fichier SET pret=1 WHERE id=?1').bind(d.id).run();return J({ok:true})}
 if(p==='fichier/effacer'){const id=tx(d.id,16);await e.DB.batch([e.DB.prepare('DELETE FROM morceau WHERE fichier=?1').bind(id),e.DB.prepare('DELETE FROM fichier WHERE id=?1').bind(id)]);return J({ok:true})}
 return J({ok:false},404)}
const CSP="default-src 'self'; img-src 'self' blob: data: https://atelierveine.com; font-src 'self' https://atelierveine.com; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
export default{async scheduled(c,e,x){x.waitUntil(tourne(e).catch(y=>console.error('emailing',y&&y.message)))},async fetch(q,e){try{
 const u=new URL(q.url),p=u.pathname;
 // liaison interne avec le site public : cet hôte n'existe pas sur internet, seul l'autre Worker peut l'appeler
 if(u.hostname==='poste.interne'){if(!(e.MAIL_ADRESSE&&e.MAIL_CLE))return J({ok:false},409);if(p==='/etat')return J({ok:true});if(p==='/bienvenue'&&q.method==='POST')return await accueil(e,(await q.json()).email);if(p==='/envoi'&&q.method==='POST'){const d=await q.json(),x=await envoie({a:d.a,objet:d.objet,texte:d.texte,html:d.html},e);return J(x,x.ok?200:400)}return J({ok:false},404)}
 if(p==='/robots.txt')return new Response('User-agent: *\nDisallow: /\n',{headers:{'content-type':'text/plain'}});
 if(p==='/entrer'&&q.method==='POST'){
  if(q.headers.get('origin')!==u.origin)return J({ok:false},403);
  const {success}=await e.LIMITE.limit({key:q.headers.get('cf-connecting-ip')||'x'});if(!success)return J({ok:false},429);
  let c=(await q.text()).slice(0,400).trim(),v=null;if(c[0]==='{'){try{const d=JSON.parse(c);v=IDS.indexOf(sid(d.id));c=v<0?'':String(d.mdp||'').trim()}catch{c=''}}c=c.toLowerCase();if(v!==null&&!(v>=0&&codes(e)[v]&&pareil(c,codes(e)[v])))return J({ok:false},401);if(!codes(e).some(x=>pareil(c,x)))return J({ok:false},401);
  return new Response('{"ok":true}',{headers:{...S,'content-type':T.json,'cache-control':'no-store','set-cookie':`studio=${await jeton(e,c)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`}})}
 if(p==='/sortir'&&q.method==='POST')return new Response('{"ok":true}',{headers:{...S,'content-type':T.json,'set-cookie':'studio=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax'}});
 // la coquille (aucune donnée dedans)
 let c;if((q.method==='GET'||q.method==='HEAD')&&(p==='/'||(c=/^\/(app\.(js|css)|crm\.js|courrier\.js|fonts\/[a-z-]+\.woff2|icone\.png|accueil\.webp|manifest\.json)$/.exec(p)))){
  const n=p==='/'?'index.html':p.slice(1),r=await fetch(SRC+n,{cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':/woff2|png|webp/.test(n)?86400:60,'400-599':0}}});if(!r.ok)return new Response('Studio momentanément indisponible, réessayez dans un instant.',{status:502,headers:{...S,'content-type':'text/plain; charset=utf-8'}});
  return new Response(r.body,{headers:{...S,'content-type':T[n.split('.').pop()],'cache-control':/woff2|png|webp/.test(n)?'public, max-age=86400':'no-cache',...(p==='/'?{'content-security-policy':CSP}:{})}})}
 const k=/(?:^|;\s*)studio=([a-f0-9]{64})/.exec(q.headers.get('cookie')||'');let bon=false;if(k)for(const c of codes(e))if(pareil(k[1],await jeton(e,c)))bon=true;if(!bon)return p.startsWith('/api/')||p.startsWith('/f/')||p.startsWith('/d/')?J({ok:false},401):Response.redirect(u.origin+'/',302);
 let m;
 if(p.startsWith('/api/'))return await api(q,e,u);
 if(q.method!=='GET'&&q.method!=='HEAD')return J({ok:false},405);
 if(m=/^\/f\/([a-f0-9]{24}\.[a-z0-9]{2,5})$/.exec(p))return await fichier(q,e,m[1]);
 if(m=/^\/d\/([a-z0-9]{16})$/.exec(p))return await depot(q,e,m[1]);
 return Response.redirect(u.origin+'/',302)}catch(x){console.error(x&&x.stack||x);return J({ok:false},500)}}};
