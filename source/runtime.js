// Petit moteur : lit le gabarit de la page et met à jour uniquement ce qui change.
class DCLogic { setState(n) { this.state = { ...this.state, ...n }; this.changed && this.changed(); } }
/*APP*/
(() => {
const app = new Component(), root = document.getElementById('app'), tpl = document.getElementById('page');
const get = (s, p) => p.split('.').reduce((o, k) => (o == null ? o : o[k]), s);
const whole = /^\s*\{\{\s*([\w.$]+)\s*\}\}\s*$/, part = /\{\{\s*([\w.$]+)\s*\}\}/g;
const val = (t, s) => { const m = whole.exec(t); return m ? get(s, m[1]) : t.replace(part, (_, p) => { const v = get(s, p); return v == null ? '' : v; }); };
let uid = 0; const id = (n) => n._i || (n._i = ++uid);
function build(nodes, s, key, out) {
  for (const n of nodes) {
    const k = key + '/' + id(n);
    if (n.nodeType === 3) { const v = n.data.includes('{{') ? n.data.replace(part, (_, p) => { const x = get(s, p); return x == null ? '' : x; }) : n.data; out.push({ k, text: v == null || v === false ? '' : String(v) }); continue; }
    if (n.nodeType !== 1) continue;
    if (n.localName === 'template') {
      if (n.dataset.if != null) { if (val(n.dataset.if, s)) build(n.content.childNodes, s, k, out); }
      else (val(n.dataset.for, s) || []).forEach((it, i) => build(n.content.childNodes, { ...s, [n.dataset.as]: it }, k + '.' + (it && it.id || i), out));
      continue;
    }
    const a = {}, on = {}; let ref;
    for (const { name, value } of n.attributes) {
      if (name.startsWith('hint-')) continue;
      const v = value.includes('{{') ? val(value, s) : value;
      if (name === 'ref') ref = v; else if (name.startsWith('on')) on[name === 'onchange' ? 'input' : name.slice(2)] = v;
      else if (v != null && (v !== false || name.startsWith('aria-'))) a[name] = String(v);
    }
    const kids = []; build(n.childNodes, s, '', kids); out.push({ k, n, a, on, ref, kids });
  }
  return out;
}
function make(v) {
  if (v.text != null) return (v.el = document.createTextNode(v.text));
  const el = v.el = document.createElementNS(v.n.namespaceURI, v.n.localName); el._on = {};
  apply(el, {}, v); patch(el, [], v.kids); if (v.ref) v.ref(el); return el;
}
function apply(el, old, v) {
  for (const k in v.a) if (old[k] !== v.a[k]) { el.setAttribute(k, v.a[k]); }
  for (const k in old) if (!(k in v.a)) el.removeAttribute(k);
  if (v.n.localName === 'input' && 'value' in v.a && el.value !== v.a.value) el.value = v.a.value;
  for (const t in v.on) { if (!(t in el._on)) el.addEventListener(t, (e) => el._on[t] && el._on[t](e)); el._on[t] = v.on[t]; }
}
function patch(parent, old, now) {
  const was = new Map(old.map((v) => [v.k, v])); let at = parent.firstChild;
  for (const v of now) {
    const o = was.get(v.k); let el;
    if (o) { was.delete(v.k); el = v.el = o.el; if (v.text != null) { if (o.text !== v.text) el.data = v.text; } else { apply(el, o.a, v); patch(el, o.kids, v.kids); } }
    else el = make(v);
    if (el === at) at = at.nextSibling; else parent.insertBefore(el, at);
  }
  for (const o of was.values()) o.el.remove();
}
// Panier gardé d'une visite à l'autre, et bouton retour du navigateur.
try { const c = JSON.parse(localStorage.getItem('veine-panier') || '[]'); if (Array.isArray(c)) app.state.cart = c; } catch (e) {}
const ROUTES = { boutique: 'La collection', looks: 'Les looks', bois: 'Le bois', avis: 'Les avis', confidentialite: 'Confidentialité', produit: 'La pièce', table: 'La première table' };
const TITLES = { boutique: 'The collection', looks: 'The looks', bois: 'The wood', avis: 'Reviews', confidentialite: 'Privacy', produit: 'The piece', table: 'The first table' }, isEn = () => app.state.lang === 'en';
try { const q = new URLSearchParams(location.search).get('lang') || localStorage.getItem('veine-langue'); if (q === 'en') app.state.lang = 'en'; } catch (e) {}
try { const q = new URLSearchParams(location.search), i = q.get('i'), m = /^#place-([a-z0-9]{24})$/.exec(location.hash); if (i && /^[a-z0-9]{7}$/.test(i)) sessionStorage.setItem('veine-invite', i); const de = q.get('de'); if (de && /^[a-z0-9-]{1,40}$/.test(de)) sessionStorage.setItem('veine-source', de); app.state.src = sessionStorage.getItem('veine-source') || ''; app.state.inv = sessionStorage.getItem('veine-invite') || ''; if (m) app.keep(m[1]); if (i || m || de) { q.delete('i'); q.delete('de'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + (i || m ? '#table' : location.hash)); } } catch (e) {}
const fromUrl = () => { const h = location.hash.slice(1); return ROUTES[h] && !(h === 'avis' && typeof SOON !== 'undefined' && SOON) ? h : 'home'; };
const title = () => { const r = (isEn() ? TITLES : ROUTES)[app.state.screen]; document.title = (r ? r + ', ' : '') + (isEn() ? 'Atelier Veine, wood dresses the table' : 'Atelier Veine, le bois habille la table'); document.documentElement.lang = app.state.lang; };
try { const n = Number(sessionStorage.getItem('veine-piece')); if (n > 0 && n < 8) app.state.prod = n; } catch (e) {}
app.state.screen = fromUrl(); history.replaceState({ y: 0 }, '');
let tree = [], cart = app.state.cart, screen = app.state.screen, lang = app.state.lang;
app.changed = () => {
  const s = app.state;
  if (s.screen !== screen) { if (!app.back) { history.replaceState({ y: app.el ? app.el.scrollTop : 0 }, ''); history.pushState({ y: 0 }, '', s.screen !== 'home' ? '#' + s.screen : location.pathname + location.search); } screen = s.screen; title(); }
  if (s.lang !== lang) { lang = s.lang; title(); try { localStorage.setItem('veine-langue', lang); } catch (e) {} const u = new URL(location.href); if (lang === 'en') u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang'); history.replaceState(history.state, '', u); }
  if (s.cart !== cart) { cart = s.cart; try { localStorage.setItem('veine-panier', JSON.stringify(cart)); } catch (e) {} }
  try { sessionStorage.setItem('veine-piece', s.prod); } catch (e) {}
  const next = build(tpl.content.childNodes, app.renderVals(), '', []); patch(root, tree, next); tree = next;
};
addEventListener('popstate', (e) => { app.back = true; app.setState({ screen: fromUrl(), open: false }); app.back = false; if (app.el) app.el.scrollTop = (e.state && e.state.y) || 0; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && (app.state.open || app.state.langOpen)) app.setState({ open: false, langOpen: false }); });
title(); app.changed(); app.componentDidMount();
})();
