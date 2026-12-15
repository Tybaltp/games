// L'en-tête commun du site (common/entete.js) — reprise du 30.11.2026. Le même sur toutes les pages, jeux compris :
//   waya/ [ / <jeu> ]   Rejoindre · Créer · Observer · Mochalunt · À propos · Beta   qui est là · thème · langue · compte
// Beta : la page des jeux en beta (beta.html, tirés de CODE_GAMES, beta:1) ; pas d'entrée quand aucun jeu ne l'est.
// Son aspect est dans common/site.css (.wh, .wa). Le trait du logo garde la couleur du site, même dans un jeu.
//
// Une page hors jeu met <header id="wh" data-page="…"></header> puis ce script, aussitôt : l'en-tête est dessiné avant
// le reste. data-page : 'accueil' | 'rejoindre' | 'creer' | 'observer' | 'mocha' | 'apropos' | 'beta' | 'compte' | 'joueur' (le mot de la
// page est souligné). Une page de jeu appelle WH.build(header, {game: {name, href, on}, …}) depuis common/core.js.
//
// Le bouton du compte : « Se connecter », ou le nom et le nombre d'invitations ; son menu : Mes parties, Mon compte,
// Administration (compte administrateur seulement), Se déconnecter.
//
// La page qui tient la liaison au serveur (common/salle.js, common/core.js) prévient l'en-tête :
//   WH.compte(c)       le compte connu du serveur, ou null
//   WH.inv(n)          le nombre d'invitations reçues
//   WH.counts(w, l)    les tables qui attendent, les parties en cours (pastilles de Rejoindre et d'Observer)
//   WH.presents(n)     le nombre de joueurs en ligne (« qui est là ») ; null : inconnu, rien n'est montré
//   WH.gameName(n)     le nom du jeu, quand la langue change (pages de jeu)
//   WH.avis(d)         un avis du serveur ({quoi: 'assis' | 'trait', code, jeu, nom}) : quelqu'un s'est assis à ma
//                      table, c'est mon tour. Une bande sous l'en-tête avec le lien de la table, un son, et une
//                      notification du navigateur si le joueur l'a permise (WH.notifAsk, WH.notifState). Avec
//                      d.ici (la page est déjà cette table) : pas de bande, et le reste seulement si l'onglet est caché.
// Le menu des langues reste branché par chaque page ([data-lang]) ; le thème : common/theme.js.
const WH = (function () {
  const TX = {
    fr: { rejoindre: 'Rejoindre', creer: 'Créer', observer: 'Observer', mocha: 'Mochalunt', apropos: 'À propos', beta: 'Beta', signin: 'Se connecter',
      mine: 'Mes parties', acct: 'Mon compte', admin: 'Administration', out: 'Se déconnecter',
      home: 'waya, accueil', site: 'Site', menu: 'Menu du compte', inv: '{n} invitation(s)',
      nW: '{n} table(s) en attente', nL: '{n} partie(s) en cours', who1: '1 joueur en ligne', who: '{n} joueurs en ligne',
      bT: 'Site en construction', bTxt: 'waya.games est en version bêta : certaines fonctions ne sont pas garanties. Libre à vous d’y créer un compte et d’y jouer.', bOk: 'Compris',
      aSit: '{n} s’est assis à votre table de {g}.', aTurn: 'C’est votre tour contre {n} ({g}).', aOpen: 'Ouvrir', aClose: 'Fermer' },
    en: { rejoindre: 'Join', creer: 'Create', observer: 'Watch', mocha: 'Mochalunt', apropos: 'About', beta: 'Beta', signin: 'Sign in',
      mine: 'My games', acct: 'My account', admin: 'Administration', out: 'Sign out',
      home: 'waya, home', site: 'Site', menu: 'Account menu', inv: '{n} invitation(s)',
      nW: '{n} table(s) waiting', nL: '{n} game(s) in progress', who1: '1 player online', who: '{n} players online',
      bT: 'Site under construction', bTxt: 'waya.games is in beta: some features are not guaranteed. You are welcome to create an account and play.', bOk: 'Got it',
      aSit: '{n} sat down at your {g} table.', aTurn: 'It is your turn against {n} ({g}).', aOpen: 'Open', aClose: 'Close' },
    es: { rejoindre: 'Unirse', creer: 'Crear', observer: 'Observar', mocha: 'Mochalunt', apropos: 'Acerca de', beta: 'Beta', signin: 'Iniciar sesión',
      mine: 'Mis partidas', acct: 'Mi cuenta', admin: 'Administración', out: 'Cerrar sesión',
      home: 'waya, inicio', site: 'Sitio', menu: 'Menú de la cuenta', inv: '{n} invitación(es)',
      nW: '{n} mesa(s) en espera', nL: '{n} partida(s) en curso', who1: '1 jugador en línea', who: '{n} jugadores en línea',
      bT: 'Sitio en construcción', bTxt: 'waya.games está en versión beta: algunas funciones no están garantizadas. Puedes crear una cuenta y jugar libremente.', bOk: 'Entendido',
      aSit: '{n} se ha sentado a tu mesa de {g}.', aTurn: 'Te toca contra {n} ({g}).', aOpen: 'Abrir', aClose: 'Cerrar' },
  };
  // le menu : la clé du texte, l'adresse
  const MENU = [
    ['rejoindre', 'salle.html#rejoindre'],
    ['creer', 'creer.html'],
    ['observer', 'salle.html#observer'],
    ['mocha', 'match.html'],
    ['apropos', 'apropos.html'],
    ['beta', 'beta.html'],
  ];
  const LANGS = '<div class="seg" role="group" aria-label="Langue / Language / Idioma"><div class="langdd">' +
    '<button type="button" class="langBtn" aria-haspopup="menu" aria-expanded="false">FR</button>' +
    '<div class="menu" role="menu" hidden>' +
    '<button type="button" role="menuitem" data-lang="fr">Français</button>' +
    '<button type="button" role="menuitem" data-lang="en">English</button>' +
    '<button type="button" role="menuitem" data-lang="es">Español</button>' +
    '</div></div></div>';

  const R = document.documentElement;
  const lg = () => { const l = (R.lang || 'fr').slice(0, 2); return TX[l] ? l : 'en'; };
  const t = (k, v) => {
    let s = TX[lg()][k];
    if (v) s = s.replace(/\{(\w+)\}/g, (m, n) => (v[n] !== undefined ? v[n] : m));
    return s;
  };
  const get = (k) => { try { const v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; } };
  const srvUrl = () => (typeof WAYA !== 'undefined' && WAYA.url ? WAYA.url : typeof SRV !== 'undefined' && SRV.url ? SRV.url : '');
  const beta = true;   // la mention « beta » à côté du logo, sur waya.games aussi (décision de Thibault, 01.12.2026) ; false le jour où la bêta finit

  // Mochalunt fermé sur waya.games (match.html dit « En construction ») : pas d'entrée au menu, tant que le serveur ne
  // l'annonce pas ouvert (/sante : mochalunt true). La réponse est gardée (waya-mocha) et redemandée toutes les dix minutes
  // au plus ; beta, l'essai et le Mac gardent l'entrée. match.html et mochalunt.html lisent aussi waya-mocha.
  const MOCHA = (() => {
    const prod = /^(www\.)?waya\.games$/.test(location.hostname);
    const lu = () => { const v = get('waya-mocha'); return v && typeof v === 'object' ? v : null; };
    const ouvert = () => !prod || !!(lu() || {}).ouvert;
    function demander() {
      const v = lu(), u = 'https://serveur.waya.games';
      if (!prod || typeof fetch === 'undefined' || (v && Date.now() - (v.at || 0) < 600e3)) return;
      fetch(u + '/sante', { cache: 'no-store' }).then((r) => r.json()).then((d) => {
        const o = !!(d && d.mochalunt === true), avant = ouvert();
        try { localStorage.setItem('waya-mocha', JSON.stringify({ ouvert: o, at: Date.now() })); } catch (e) { /* rien */ }
        if (o !== avant) { draw(); if (S.page === 'mocha') document.documentElement.classList.toggle('mferme', !o); }
      }).catch(() => {});
    }
    return { ouvert, demander };
  })();

  // l'état : le compte (ce que l'appareil garde, tant que le serveur n'a rien dit), les compteurs
  const S = { compte: get('waya-jeton') ? get('waya-compte') : null, inv: 0, nb: { rejoindre: 0, observer: 0 }, presents: null,
    h: null, wa: null, page: '', game: null, mounted: false };

  // l'en-tête entier dans h ; o = {page, game: {name, href, on} (dans un jeu : « waya / <jeu> »), langs (false : la
  // page a son propre menu des langues), go (une fonction : appelée avant de suivre un lien du menu ou du logo ;
  // elle rend false pour retenir le lien, par exemple pendant une partie en cours), target (la cible des liens : '_parent'
  // dans la coquille d'un match)}
  // le nom du jeu de la page, suivi de « beta » si le jeu l'est (game.beta ; common/codes.js)
  function nomJeu(g) {
    g.textContent = S.game.name;
    if (S.game.beta) { const b = document.createElement('small'); b.className = 'gbeta'; b.textContent = 'beta'; g.appendChild(b); }
  }
  function build(h, o) {
    o = o || {};
    S.h = h; S.page = o.page || h.dataset.page || ''; S.game = o.game || null; S.go = o.go || null; S.mounted = false;
    h.classList.add('wh');
    h.innerHTML = '<a class="wm" href="index.html">waya<i></i>' + (beta ? '<small>beta</small>' : '') + '</a>' +
      (S.game ? '<a class="wg"></a>' : '') +
      '<nav>' + MENU.map(([k, href]) => '<a href="' + href + '" data-k="' + k + '"></a>').join('') + '</nav>' +
      '<span class="wsp"></span><button type="button" class="who" hidden><span></span></button>' +
      (o.langs === false ? '' : LANGS) + '<div class="wa"></div>';
    if (S.game) {
      const g = h.querySelector('.wg');
      nomJeu(g); g.href = S.game.href || '#';
      if (S.game.on) g.onclick = S.game.on;
    }
    if (S.go) h.querySelectorAll('.wm, nav a').forEach((a) => a.addEventListener('click', (e) => { if (S.go(a.getAttribute('href'), e) === false) e.preventDefault(); }));
    h.querySelector('.who').onclick = () => { location.href = 'salle.html#presents'; };
    if (o.target) h.querySelectorAll('.wm, nav a').forEach((a) => { a.target = o.target; });
    S.target = o.target || '';
    S.wa = h.querySelector('.wa');
    if (window.WAYA_THEME) window.WAYA_THEME.attach();   // le bouton du thème et le menu des langues (common/theme.js)
    draw();
  }

  // le bouton du compte seul, dans un élément de la page (ancien en-tête des pages de jeu)
  function mount(el) { el.classList.add('wa'); S.h = S.wa = el; S.mounted = true; draw(); }

  function draw() {
    const h = S.h;
    if (!h) return;
    const wm = h.querySelector('.wm');
    if (wm) wm.setAttribute('aria-label', t('home'));
    const nv = h.querySelector('nav');
    if (nv) {
      nv.setAttribute('aria-label', t('site'));
      nv.querySelectorAll('a').forEach((a) => {
        const k = a.dataset.k, n = S.nb[k];
        a.hidden = k === 'mocha' ? !MOCHA.ouvert() && S.page !== 'mocha' : k === 'beta' && !aBeta();
        a.textContent = t(k);
        if (n) {
          const b = document.createElement('span');
          b.className = 'nb'; b.textContent = String(n);
          a.appendChild(b);
          a.title = t(k === 'rejoindre' ? 'nW' : 'nL', { n });
        } else a.removeAttribute('title');
        if (k === S.page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    }
    const who = h.querySelector('.who');
    if (who) {
      who.hidden = !(S.presents > 0);
      if (S.presents > 0) who.firstElementChild.textContent = S.presents === 1 ? t('who1') : t('who', { n: S.presents });
    }
    drawAccount();
  }

  // un jeu au moins en beta (common/codes.js, chargé après ce script : tant qu'il manque, l'entrée reste)
  const aBeta = () => typeof CODE_GAMES === 'undefined' || Object.values(CODE_GAMES).some((g) => g.beta);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => draw());

  // « Se connecter » : la page du compte, puis retour à cette page (son nom de fichier, index.html pour la racine du site,
  // .html ajouté à une adresse qui ne l'a pas) ; aucun retour depuis la page du compte elle-même
  function compteHref() {
    let p = location.pathname.split('/').pop() || 'index.html';
    if (!/\.html$/.test(p)) p += '.html';
    return p === 'compte.html' ? 'compte.html' : 'compte.html?retour=' + encodeURIComponent(p + location.hash);
  }

  function drawAccount() {
    const w = S.wa, c = S.compte;
    if (!w) return;
    const old = w.querySelector('.wmn'), open = !!(old && !old.hidden);
    w.textContent = '';
    if (!c) {
      const a = document.createElement('a');
      a.className = 'wab out';
      a.href = compteHref();
      a.addEventListener('click', () => { a.href = compteHref(); });   // l'adresse du moment (son # a pu changer)
      a.textContent = t('signin');
      if (S.target) a.target = S.target;
      w.appendChild(a);
      return;
    }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'wab';
    b.setAttribute('aria-haspopup', 'menu');
    b.setAttribute('aria-expanded', String(open));
    b.setAttribute('aria-label', t('menu') + ' : ' + c.nom);
    b.innerHTML = '<span class="av"></span><span class="nm"></span><span class="n"></span>';
    b.querySelector('.av').textContent = (c.nom || '?').slice(0, 1);
    b.querySelector('.nm').textContent = c.nom;
    const n = b.querySelector('.n');
    n.textContent = S.inv ? String(S.inv) : '';
    n.title = S.inv ? t('inv', { n: S.inv }) : '';
    w.appendChild(b);

    const m = document.createElement('div');
    m.className = 'wmn'; m.setAttribute('role', 'menu'); m.hidden = !open;
    w.appendChild(m);
    const item = (tag, txt, href) => {
      const e = document.createElement(tag);
      e.setAttribute('role', 'menuitem'); e.textContent = txt;
      if (href) e.href = href;
      m.appendChild(e);
      return e;
    };
    item('a', t('mine'), 'joueur.html#' + encodeURIComponent(c.nom));
    item('a', t('acct'), 'compte.html');
    if (c.admin && srvUrl()) {
      m.appendChild(document.createElement('hr'));
      const a = item('a', t('admin'), srvUrl() + '/admin');
      a.target = '_blank'; a.rel = 'noopener';
    }
    m.appendChild(document.createElement('hr'));
    const out = item('button', t('out'));
    out.type = 'button'; out.onclick = signOut;
    b.onclick = (e) => {
      e.stopPropagation();
      m.hidden = !m.hidden;
      b.setAttribute('aria-expanded', String(!m.hidden));
      if (!m.hidden && m.firstElementChild) m.firstElementChild.focus();
    };
  }

  function closeMenu(focus) {
    const m = S.wa && S.wa.querySelector('.wmn');
    if (!m || m.hidden) return;
    m.hidden = true;
    const b = S.wa.querySelector('.wab');
    if (b) { b.setAttribute('aria-expanded', 'false'); if (focus) b.focus(); }
  }
  document.addEventListener('click', (e) => { const m = S.wa && S.wa.querySelector('.wmn'); if (m && !m.contains(e.target)) closeMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(true); });

  function signOut() {
    const u = srvUrl(), j = get('waya-jeton');
    const done = () => {
      try { localStorage.removeItem('waya-jeton'); localStorage.removeItem('waya-compte'); } catch (e) { /* rien */ }
      location.reload();
    };
    if (!u || !j) { done(); return; }
    fetch(u + '/compte/deconnexion', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j }, body: '{}' }).then(done, done);
  }

  // ---- les avis : quelqu'un s'est assis à ma table, c'est mon tour ----
  const jeuDe = (id) => Object.values(typeof CODE_GAMES !== 'undefined' ? CODE_GAMES : {}).find((g) => g.id === id) || { n: id, page: id };
  function bip() {
    try {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      const ac = bip.ac || (bip.ac = new A()), o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = 660;
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.35);
      o.connect(g); g.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + 0.4);
    } catch (e) { /* pas de son : tant pis */ }
  }
  const notifState = () => (typeof Notification === 'undefined' ? 'none' : Notification.permission);
  function notifAsk() {
    if (notifState() !== 'default') return Promise.resolve(notifState());
    try { return Promise.resolve(Notification.requestPermission()).catch(() => 'denied'); } catch (e) { return Promise.resolve('denied'); }
  }
  function notifier(texte, href) {
    if (notifState() !== 'granted') return;
    try {
      const n = new Notification('waya', { body: texte, tag: 'waya-' + href });
      n.onclick = () => { try { window.focus(); } catch (e) { /* rien */ } if (href && !location.href.endsWith(href)) location.href = href; n.close(); };
    } catch (e) { /* rien */ }
  }
  function avis(d) {
    if (!d || (d.quoi !== 'assis' && d.quoi !== 'trait')) return;
    const g = jeuDe(d.jeu), texte = t(d.quoi === 'assis' ? 'aSit' : 'aTurn', { n: d.nom || '…', g: typeof codeN === 'function' ? codeN(g) : g.n });
    const href = g.page + '.html#join-' + (typeof codeShow === 'function' ? codeShow(d.code) : d.code);
    if (d.ici) { if (document.hidden) { bip(); notifier(texte, href); } return; }
    bip(); notifier(texte, href);
    let b = document.getElementById('wavis');
    if (!b) { b = document.createElement('div'); b.id = 'wavis'; b.className = 'wavis'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    const l = document.createElement('p');
    const tx = document.createElement('span'); tx.textContent = texte;
    const a = document.createElement('a'); a.href = href; a.textContent = t('aOpen'); a.className = 'go';
    if (S.target) a.target = S.target;
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', t('aClose'));
    x.onclick = () => { l.remove(); if (!b.children.length) b.remove(); };
    l.dataset.k = d.quoi + d.code;
    b.querySelectorAll('p').forEach((p) => { if (p.dataset.k === l.dataset.k) p.remove(); });   // un seul avis par table et par sorte
    l.append(tx, a, x); b.appendChild(l);
  }

  // la langue de la page change : les textes suivent ; un autre onglet se connecte ou se déconnecte : le bouton suit
  if (typeof MutationObserver !== 'undefined') new MutationObserver(draw).observe(R, { attributes: true, attributeFilter: ['lang'] });
  if (typeof addEventListener === 'function') addEventListener('storage', (e) => {
    if (e.key === 'waya-jeton' || e.key === 'waya-compte') { S.compte = get('waya-jeton') ? get('waya-compte') : null; draw(); }
  });

  const X = {
    build, mount, state: S, compteHref,
    page(p) { S.page = p; draw(); },
    compte(c) { S.compte = c ? { nom: c.nom, admin: !!c.admin } : null; if (!c) S.inv = 0; draw(); },
    inv(n) { S.inv = n | 0; draw(); },
    counts(w, l) { S.nb = { rejoindre: w | 0, observer: l | 0 }; draw(); },
    presents(n) { S.presents = typeof n === 'number' ? n : null; draw(); },
    avis, notifAsk, notifState,
    gameName(n) { if (S.game) { S.game.name = n; const g = S.h && S.h.querySelector('.wg'); if (g) nomJeu(g); } },
  };
  // ---- l'avis de la bêta (décision de Thibault, 01.12.2026) : un cadre à l'arrivée sur le site, une fois par session de
  // navigation (sessionStorage, waya-beta-vu : il revient à la visite suivante, dans un nouvel onglet ou une fois le
  // navigateur fermé). Pas dans la coquille elle-même : c'est la page de son cadre qui le montre.
  const betaVu = () => { try { return !!sessionStorage.getItem('waya-beta-vu'); } catch (e) { return false; } };
  function avisBeta() {
    if (!beta || window.COQ_SHELL || betaVu()) return;
    const fond = document.createElement('div');
    fond.className = 'wbeta'; fond.setAttribute('role', 'dialog'); fond.setAttribute('aria-modal', 'true');
    const c = document.createElement('div'), ti = document.createElement('h2'), tx = document.createElement('p'), ok = document.createElement('button');
    ok.type = 'button';
    const ecrire = () => { ti.textContent = t('bT'); tx.textContent = t('bTxt'); ok.textContent = t('bOk'); fond.setAttribute('aria-label', t('bT')); };
    ecrire();
    if (typeof MutationObserver !== 'undefined') new MutationObserver(ecrire).observe(R, { attributes: true, attributeFilter: ['lang'] });
    ok.onclick = () => { try { sessionStorage.setItem('waya-beta-vu', '1'); } catch (e) { /* rien */ } fond.remove(); };
    c.append(ti, tx, ok); fond.appendChild(c);
    const poser = () => { document.body.appendChild(fond); ok.focus(); };
    if (document.body) poser(); else document.addEventListener('DOMContentLoaded', poser);
  }
  avisBeta();

  const h = document.getElementById('wh');
  if (h) build(h);
  MOCHA.demander();
  return X;
})();
