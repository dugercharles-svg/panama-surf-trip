const SRC='https://raw.githubusercontent.com/dugercharles-svg/panama-surf-trip/refs/heads/veine';
const T={html:'text/html; charset=utf-8',txt:'text/plain; charset=utf-8',webp:'image/webp',png:'image/png',ico:'image/x-icon',woff2:'font/woff2',pdf:'application/pdf'};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-robots-tag':'noindex'}});
const alea=n=>{const A='abcdefghijkmnpqrstuvwxyz23456789',o=[];while(o.length<n)for(const x of crypto.getRandomValues(new Uint8Array(n*2)))if(x<248&&o.length<n)o.push(A[x%31]);return o.join('')};
const PI=/^[pl]\d$/,CO=/^[a-z0-9]{7}$/,JE=/^[a-z0-9]{24}$/;
const sl=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40);
const fiche=(env,j)=>env.DB.prepare('SELECT numero,code,piece,convives,liste,(SELECT count(*) FROM inscrits i WHERE i.parrain=m.code) invites FROM inscrits m WHERE jeton=?1').bind(j).first();
async function lire(q,env,u,lim){
if(q.method!=='POST')return J({ok:false},405);
if(q.headers.get('origin')!==u.origin)return J({ok:false},403);
if(Number(q.headers.get('content-length')||0)>2000)return J({ok:false},413);
const {success}=await lim.limit({key:q.headers.get('cf-connecting-ip')||'x'});if(!success)return J({ok:false},429);
try{const d=JSON.parse((await q.text()).slice(0,2000));if(d&&typeof d==='object')return d}catch{}return J({ok:false},400)}
async function inscrire(q,env,u){
const d=await lire(q,env,u,env.LIMITE);if(d instanceof Response)return d;
if(d.site)return J({ok:true,deja:true});
const m=String(d.email||'').trim().toLowerCase();
if(m.length>254||!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(m))return J({ok:false},400);
const l=d.langue==='en'?'en':'fr',w=String(d.piece||'').slice(0,2),p=PI.test(w)?w:null,i=CO.test(d.invite||'')?d.invite:null,j=alea(24);
const r=await env.DB.prepare('INSERT INTO inscrits (email,langue,piece,numero,code,jeton,parrain,source) SELECT ?1,?2,?3,(SELECT coalesce(max(numero),0)+1 FROM inscrits),?4,?5,(SELECT code FROM inscrits WHERE code=?6),?7 WHERE true ON CONFLICT(email) DO NOTHING').bind(m,l,p,alea(7),j,i,sl(d.source)||null).run();
if(!r.meta.changes)return J({ok:true,deja:true});
return J({ok:true,jeton:j,...await fiche(env,j)})}
async function place(q,env,u){
const d=await lire(q,env,u,env.LECTURE);if(d instanceof Response)return d;
if(!JE.test(d.jeton||''))return J({ok:false},404);
if(PI.test(d.piece||''))await env.DB.prepare('UPDATE inscrits SET piece=?2 WHERE jeton=?1').bind(d.jeton,d.piece).run();
if([1,2,4,6].includes(d.convives))await env.DB.prepare('UPDATE inscrits SET convives=?2 WHERE jeton=?1').bind(d.jeton,d.convives).run();
if(typeof d.liste==='string'&&/^(p[0-7]:([1-9]|1[0-2])(,(?=p)|$)){0,8}$/.test(d.liste))await env.DB.prepare('UPDATE inscrits SET liste=?2 WHERE jeton=?1').bind(d.jeton,d.liste).run();
const f=await fiche(env,d.jeton);return f?J({ok:true,...f}):J({ok:false},404)}
async function quitter(q,env,u){
const d=await lire(q,env,u,env.LECTURE);if(d instanceof Response)return d;
if(!JE.test(d.jeton||''))return J({ok:false},404);
await env.DB.batch([env.DB.prepare('UPDATE inscrits SET parrain=NULL WHERE parrain=(SELECT code FROM inscrits WHERE jeton=?1)').bind(d.jeton),env.DB.prepare('DELETE FROM inscrits WHERE jeton=?1').bind(d.jeton)]);return J({ok:true})}
const chaise=(o,c)=>`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>On vous a gardé une chaise. Atelier Veine</title><meta property="og:title" content="On vous a gardé une chaise."><meta property="og:description" content="La première table d’Atelier Veine. Prenez votre place."><meta property="og:image" content="${o}/img/photo-fete.webp"><meta property="og:type" content="website"><meta name="theme-color" content="#1F3BC6"><meta http-equiv="refresh" content="0;url=/?i=${c}#table"><style>body{background:#1F3BC6}a{color:#fff;font:20px system-ui}</style></head><body><a href="/?i=${c}#table">Prendre ma place</a></body></html>`;
export default{async fetch(q,env){const u=new URL(q.url);
try{if(u.pathname==='/api/inscription')return await inscrire(q,env,u);if(u.pathname==='/api/place')return await place(q,env,u);if(u.pathname==='/api/quitter')return await quitter(q,env,u)}catch(e){console.error(e&&e.stack||e);return J({ok:false},500)}
if(q.method!=='GET'&&q.method!=='HEAD')return new Response('',{status:405});let p=u.pathname==='/'?'/index.html':u.pathname;
const c=/^\/i\/([a-z0-9]{7})\/?$/.exec(p);if(c)return new Response(chaise(u.origin,c[1]),{headers:{'content-type':T.html,'cache-control':'public, max-age=300','x-robots-tag':'noindex','referrer-policy':'no-referrer'}});
if(/^\/(la-)?table\/?$/.test(p))return new Response(null,{status:302,headers:{location:(d=>d?'/?de='+d+'#table':'/#table')(sl(u.searchParams.get('de')))}});
if(p==='/apple-touch-icon.png'||p==='/apple-touch-icon-precomposed.png')p='/img/icone.png';
if(!/^\/(index\.html|robots\.txt|favicon\.ico|img\/[a-z-]+\.(webp|png)|fonts\/[a-z-]+\.woff2|doc\/[a-z-]+\.pdf)$/.test(p))return Response.redirect(u.origin+'/',302);
const html=/\.(html|txt)$/.test(p);const r=await fetch(SRC+p,{cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':html?60:3600,'400-599':0}}});
if(!r.ok)return new Response('Page momentanément indisponible, réessayez dans un instant.',{status:502,headers:{'content-type':T.txt}});
return new Response(r.body,{headers:{'content-type':T[p.split('.').pop()],'cache-control':'public, max-age='+(html?60:3600),'x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff'}})}};
