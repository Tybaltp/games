// ===== L'en-tête commun des pages hors plateau (common/entete.js) — refonte du site, 29.11.2026 =====
// « waya » (l'accueil) · Jouer · Créer · Observer · thème · langue · le bouton du compte. Sur téléphone : waya, thème,
// langue, compte (les trois mots sont sur l'accueil). Sur l'accueil d'un jeu : « waya / <jeu> » et le bouton du compte
// (common/core.js s'en sert, sans les trois mots).
// La page met <header class="wh" id="wh"></header> puis ce script, aussitôt : l'en-tête est dessiné avant le reste.
//   data-page sur le header : 'accueil' | 'salle' | 'observer' | 'compte' | 'joueur' (le mot de la page est souligné)
// Le bouton du compte : « Se connecter » (compte.html), ou le nom et une pastille (le nombre d'invitations) ; son menu :
// Mes parties (joueur.html#<nom>), Mon compte, Administration (compte administrateur seulement : la page du serveur, qui
// demande sa propre connexion), Se déconnecter.
// WH.compte(c) et WH.inv(n) : la page (common/salle.js, common/core.js) dit le compte et le nombre d'invitations quand le
// serveur les envoie ; avant, ce que l'appareil garde (waya-compte, si un jeton est là).
// Le menu des langues reste celui de chaque page ([data-lang], sa fonction) ; le thème : common/theme.js (header .seg).
const WH=(function(){
  const TX={fr:{jouer:'Jouer',creer:'Créer',observer:'Observer',signin:'Se connecter',mine:'Mes parties',acct:'Mon compte',admin:'Administration',out:'Se déconnecter',mocha:'Mochalunt',nW:'{n} table(s) attendent un adversaire',nL:'{n} partie(s) en cours',
      home:'waya, accueil',site:'Site',inv:'{n} invitation(s)',menu:'Menu du compte'},
    en:{jouer:'Play',creer:'Create',observer:'Watch',signin:'Sign in',mine:'My games',acct:'My account',admin:'Administration',out:'Sign out',mocha:'Mochalunt',nW:'{n} table(s) waiting for an opponent',nL:'{n} game(s) in progress',
      home:'waya, home',site:'Site',inv:'{n} invitation(s)',menu:'Account menu'},
    es:{jouer:'Jugar',creer:'Crear',observer:'Observar',signin:'Iniciar sesión',mine:'Mis partidas',acct:'Mi cuenta',admin:'Administración',out:'Cerrar sesión',mocha:'Mochalunt',nW:'{n} mesa(s) esperan a un adversario',nL:'{n} partida(s) en curso',
      home:'waya, inicio',site:'Sitio',inv:'{n} invitación(es)',menu:'Menú de la cuenta'}};
  const R=document.documentElement,lg=()=>{const l=(R.lang||'fr').slice(0,2);return TX[l]?l:'en';},t=(k,v)=>{let s=TX[lg()][k];if(v)s=s.replace(/\{(\w+)\}/g,(m,n)=>v[n]!==undefined?v[n]:m);return s;};
  const get=k=>{try{const v=localStorage.getItem(k);return v===null?null:JSON.parse(v);}catch(e){return null;}};
  const S={compte:get('waya-jeton')?get('waya-compte'):null,inv:0,h:null,wa:null,game:null,nb:{jouer:0,observer:0}};
  // the styles (the page's colours: --bg --ink --muted --line --panel --accent)
  {const s=document.createElement('style');s.id='whCss';s.textContent=
    '.wh{display:flex;align-items:center;gap:12px;min-height:56px;padding:10px 0 6px;max-width:64rem;margin:0 auto}'+
    '.wh .wm{font-family:"Bricolage Grotesque","Avenir Next","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:1.5rem;letter-spacing:-.02em;color:var(--ink);text-decoration:none;display:inline-flex;align-items:center;gap:.26em;line-height:1;flex:none}'+
    '.wh .wm i{display:block;width:.32em;height:.92em;background:var(--accent);transform:skewX(-24deg);border-radius:1px}'+
    '.wh .wm small{font-family:system-ui,-apple-system,sans-serif;font-weight:500;font-size:.85rem;color:var(--muted);letter-spacing:0}'+
    '.wh .wg{font-family:"Bricolage Grotesque","Avenir Next","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:1.25rem;color:var(--ink);text-decoration:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
    '.wh .wsl{color:var(--muted);font-size:1.25rem;font-weight:400;margin:0 -4px}'+
    '.wh nav{display:flex;gap:2px;margin-left:8px}.wh nav a{text-decoration:none;font-weight:600;font-size:.95rem;color:var(--muted);padding:7px 10px;border-radius:8px}'+
    '.wh nav a:hover{color:var(--ink);background:var(--panel)}.wh nav a[aria-current="page"]{color:var(--ink);box-shadow:inset 0 -2px 0 var(--accent);border-radius:0}'+
    '.wh .wsp{flex:1}.wh .seg{margin-top:0!important}'+
    '.wa{position:relative;flex:none}'+
    '.wab{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:999px;padding:4px 12px 4px 4px;font:inherit;font-weight:600;font-size:.9rem;min-height:36px;max-width:12rem;cursor:pointer;text-decoration:none}'+
    '.wab .av{width:26px;height:26px;border-radius:50%;background:var(--ink);color:var(--bg);display:grid;place-items:center;font-weight:800;font-size:.85rem;flex:none;text-transform:uppercase}'+
    '.wab .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
    '.wab .n{background:var(--accent);color:var(--bg);border-radius:999px;font-size:.72rem;font-weight:700;min-width:1.5em;padding:1px 5px;text-align:center}.wab .n:empty{display:none}'+
    '.wab.out{padding:6px 14px;background:var(--ink);color:var(--bg);border-color:var(--ink)}'+
    '.wmn{position:absolute;right:0;top:calc(100% + 6px);min-width:14rem;background:var(--panel);border:1px solid var(--line);border-radius:10px;box-shadow:0 8px 28px rgb(0 0 0/.2);z-index:60;padding:6px;display:grid}'+
    '.wmn[hidden]{display:none}.wmn a,.wmn button{display:flex;justify-content:space-between;gap:10px;text-align:left;text-decoration:none;border:0;background:none;color:var(--ink);font:inherit;font-size:.92rem;padding:9px 10px;border-radius:7px;cursor:pointer}'+
    '.wmn a:hover,.wmn button:hover{background:var(--line)}.wmn hr{border:0;border-top:1px solid var(--line);margin:4px 0;width:100%}.wmn .adm{color:var(--accent);font-weight:600}'+
    '.wh a:focus-visible,.wh button:focus-visible,.wa a:focus-visible,.wa button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}'+
    '.wh nav .nb{display:inline-flex;align-items:center;gap:4px;margin-left:6px;font-size:.7rem;font-weight:700;line-height:1;border-radius:999px;padding:3px 7px 3px 6px;background:color-mix(in srgb,var(--live,#1f8a57) 24%,var(--panel));color:var(--ink);vertical-align:1px}'+
    '.wh nav .nb::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--live,#1f8a57)}'+
    '@media (max-width:640px){.wh{gap:8px;flex-wrap:wrap}.wh nav{order:9;flex-basis:100%;margin:0 0 0 -6px;overflow-x:auto;scrollbar-width:none}.wh nav a{padding:6px 6px;white-space:nowrap}.wh nav .nb{margin-left:4px;padding:3px 6px}.wh nav .nb::before{display:none}.wh .wm{font-size:1.38rem}.wab .nm{max-width:5.2rem}}';
    (document.head||R).appendChild(s);}
  const LANGS='<div class="seg" role="group" aria-label="Langue / Language"><div class="langdd"><button type="button" class="langBtn" aria-haspopup="menu" aria-expanded="false">FR</button><div class="menu" role="menu" hidden><button type="button" role="menuitem" data-lang="fr">Français</button><button type="button" role="menuitem" data-lang="en">English</button><button type="button" role="menuitem" data-lang="es">Español</button></div></div></div>';
  const srvUrl=()=>typeof WAYA!=='undefined'&&WAYA.url?WAYA.url:typeof SRV!=='undefined'&&SRV.url?SRV.url:'';
  const beta=/^beta\./.test(location.hostname);
  // draw the header in h; o = {page, game: {name, href} (a game's home: « waya / <game> »), langs (false: the page has its own)}
  function build(h,o){S.h=h;o=o||{};S.page=o.page||h.dataset.page||'';S.game=o.game||null;h.classList.add('wh');
    h.innerHTML='<a class="wm" href="index.html">waya<i></i>'+(beta&&!S.game?'<small>beta</small>':'')+'</a>'+
      (S.game?'<span class="wsl">/</span><a class="wg"></a>':'<nav><a href="index.html#jouer" data-k="jouer"></a><a href="index.html#creer" data-k="creer"></a><a href="salle.html#observer" data-k="observer"></a><a href="match.html" data-k="mocha"></a></nav>')+
      '<span class="wsp"></span>'+(o.langs===false?'':LANGS)+'<div class="wa"></div>';
    if(S.game){const g=h.querySelector('.wg');g.textContent=S.game.name;g.href=S.game.href||'#';if(S.game.on)g.onclick=S.game.on;}
    S.wa=h.querySelector('.wa');draw();}
  // the account button alone, in an element of the page (a game's header: common/core.js)
  function mount(el){el.classList.add('wa');S.h=S.wa=el;S.mounted=true;draw();}
  function draw(){const h=S.h;if(!h)return;const wm=h.querySelector('.wm');if(wm)wm.setAttribute('aria-label',t('home'));
    const nv=h.querySelector('nav');if(nv){nv.setAttribute('aria-label',t('site'));nv.querySelectorAll('a').forEach(a=>{a.textContent=t(a.dataset.k);const n=S.nb[a.dataset.k];if(n){const b=document.createElement('span');b.className='nb';b.textContent=String(n);a.appendChild(b);a.title=t(a.dataset.k==='jouer'?'nW':'nL',{n});}else a.removeAttribute('title');
      if(a.dataset.k===S.page||S.page==='salle'&&a.dataset.k==='jouer'&&false)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});}
    const w=S.wa,c=S.compte,open=!!(w.querySelector('.wmn')&&!w.querySelector('.wmn').hidden);w.textContent='';
    if(!c){const a=document.createElement('a');a.className='wab out';a.href='compte.html'+(S.mounted?'?retour='+encodeURIComponent(location.pathname.split('/').pop()):'');a.textContent=t('signin');w.appendChild(a);return;}
    const b=document.createElement('button');b.type='button';b.className='wab';b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',t('menu')+' : '+c.nom);
    b.innerHTML='<span class="av"></span><span class="nm"></span><span class="n"></span>';b.querySelector('.av').textContent=(c.nom||'?').slice(0,1);b.querySelector('.nm').textContent=c.nom;
    const n=b.querySelector('.n');n.textContent=S.inv?String(S.inv):'';n.title=S.inv?t('inv',{n:S.inv}):'';w.appendChild(b);
    const m=document.createElement('div');m.className='wmn';m.setAttribute('role','menu');m.hidden=!open;w.appendChild(m);
    const item=(tag,txt,href,cls)=>{const e=document.createElement(tag);e.setAttribute('role','menuitem');e.textContent=txt;if(href)e.href=href;if(cls)e.className=cls;m.appendChild(e);return e;};
    item('a',t('mine'),'joueur.html#'+encodeURIComponent(c.nom));item('a',t('acct'),'compte.html');
    if(c.admin&&srvUrl()){m.appendChild(document.createElement('hr'));const a=item('a',t('admin')+' ›',srvUrl()+'/admin','adm');a.target='_blank';a.rel='noopener';}
    m.appendChild(document.createElement('hr'));const o=item('button',t('out'));o.type='button';o.onclick=signOut;
    const show=v=>{m.hidden=!v;b.setAttribute('aria-expanded',String(v));};
    b.onclick=e=>{e.stopPropagation();show(m.hidden);if(!m.hidden&&m.firstElementChild)m.firstElementChild.focus();};}
  document.addEventListener('click',e=>{const m=S.wa&&S.wa.querySelector('.wmn');if(m&&!m.hidden&&!m.contains(e.target)){m.hidden=true;const b=S.wa.querySelector('.wab');if(b)b.setAttribute('aria-expanded','false');}});
  document.addEventListener('keydown',e=>{const m=S.wa&&S.wa.querySelector('.wmn');if(e.key==='Escape'&&m&&!m.hidden){m.hidden=true;const b=S.wa.querySelector('.wab');if(b){b.setAttribute('aria-expanded','false');b.focus();}}});
  function signOut(){const u=srvUrl(),j=get('waya-jeton'),done=()=>{try{localStorage.removeItem('waya-jeton');localStorage.removeItem('waya-compte');}catch(e){}location.reload();};
    if(!u||!j){done();return;}fetch(u+'/compte/deconnexion',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+j},body:'{}'}).then(done,done);}
  if(typeof MutationObserver!=='undefined')new MutationObserver(draw).observe(R,{attributes:true,attributeFilter:['lang']});
  if(typeof addEventListener==='function')addEventListener('storage',e=>{if(e.key==='waya-jeton'||e.key==='waya-compte'){S.compte=get('waya-jeton')?get('waya-compte'):null;draw();}});
  const X={build,mount,page(p){S.page=p;draw();},compte(c){S.compte=c?{nom:c.nom,admin:!!c.admin}:null;if(!c)S.inv=0;draw();},inv(n){S.inv=n|0;draw();},counts(w,l){S.nb={jouer:w|0,observer:l|0};draw();},state:S};
  const h=document.getElementById('wh');if(h)build(h);
  return X;})();
