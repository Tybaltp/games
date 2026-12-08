// L'accueil d'une page de jeu : le panneau « Créer » (common/accueil.js) — reprise du 30.11.2026.
// Chargé en fin de page, après le script du jeu et common/core.js. Un seul cadre, sans étapes :
//   Jeu          une liste déroulante ; en changer ouvre la page de l'autre jeu, au même endroit, avec ses couleurs
//   Adversaire   un joueur en ligne · l'ordinateur · sur cet écran · aucun (analyse)
//   les réglages de ce choix (les formulaires de la page : createForm, aiForm, faceForm, testForm, loadForm)
// On arrive ici par l'étiquette d'un jeu sur l'accueil du site, ou par « Créer » dans le menu (creer.html, le même
// cadre sans jeu choisi). Les adresses #creer, #ordi et #creer-<link|ai|face|ana> ouvrent le cadre sur ce choix.
// Le socle garde la mécanique (homeStep : 'play' avec le mode de #modeSel, 'free', 'load') ; ce fichier la présente.
(function () {
  const $i = (id) => document.getElementById(id);
  const ms = $i('modeSel'), card = $i('newCard');
  if (!ms || !card) return;
  const tx = (k) => (typeof tS === 'function' ? tS : t)(k);

  Object.assign(I18N.fr, { acc_jeu: 'Jeu', acc_adv: 'Adversaire', acc_o_link: 'Un joueur en ligne', acc_o_ai: "L'ordinateur", acc_o_face: 'Sur cet écran', acc_o_ana: 'Aucun (analyse)',
    acc_a_free: 'Position de départ', acc_a_load: 'Fichier SGF', acc_off: 'indisponible' });
  Object.assign(I18N.en, { acc_jeu: 'Game', acc_adv: 'Opponent', acc_o_link: 'A player online', acc_o_ai: 'The computer', acc_o_face: 'On this screen', acc_o_ana: 'None (analysis)',
    acc_a_free: 'Starting position', acc_a_load: 'SGF file', acc_off: 'unavailable' });
  Object.assign(I18N.es, { acc_jeu: 'Juego', acc_adv: 'Adversario', acc_o_link: 'Un jugador en línea', acc_o_ai: 'El ordenador', acc_o_face: 'En esta pantalla', acc_o_ana: 'Ninguno (análisis)',
    acc_a_free: 'Posición inicial', acc_a_load: 'Archivo SGF', acc_off: 'no disponible' });

  // ---- le fond : le plateau du jeu, en fondu (common/accueil.css) ; l'angle et le facteur du fondu viennent de la
  // proportion de l'image (--accR), que la page déclare
  {
    const bg = document.createElement('div');
    bg.className = 'accBg'; bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = '<div class="accZone"></div>';
    document.body.prepend(bg);
    const R = document.documentElement, r = parseFloat(getComputedStyle(R).getPropertyValue('--accR'));
    if (r > 0) {
      R.style.setProperty('--accAng', (180 - Math.atan(1 / r) * 180 / Math.PI).toFixed(3) + 'deg');
      R.style.setProperty('--accK', (1 / Math.sqrt(1 + r * r)).toFixed(5));
    }
  }

  const mk = (tag, cls, par) => { const e = document.createElement(tag); if (cls) e.className = cls; if (par) par.appendChild(e); return e; };
  // un choix parmi quelques-uns : des boutons côte à côte, un seul enfoncé
  function choix(cls, cles, label, on) {
    const g = mk('div', 'accSeg ' + cls);
    g.setAttribute('role', 'radiogroup');
    g.dataset.i18nLabel = label;
    for (const k of cles) {
      const b = mk('button', '', g);
      b.type = 'button'; b.dataset.k = k;
      b.setAttribute('role', 'radio');
      if (cls === 'accAdv' && off.includes(k)) {   // pas encore proposé pour ce jeu : montré, grisé, dit indisponible
        b.disabled = true;
        mk('span', '', b).dataset.i18n = 'acc_o_' + k;
        mk('small', '', b).dataset.i18n = 'acc_off';
        continue;
      }
      if (cls === 'accAdv' && essai.includes(k)) {   // proposé, à l'essai pour ce jeu : son nom et l'étiquette « beta »
        mk('span', '', b).dataset.i18n = 'acc_o_' + k;
        mk('small', 'gbeta', b).textContent = 'beta';
      } else b.dataset.i18n = cls === 'accAdv' ? 'acc_o_' + k : 'acc_a_' + k;
      b.onclick = () => on(k);
    }
    return g;
  }
  const champ = (label, el) => { const w = mk('div', 'accRow'); const s = mk('span', 'accLab', w); s.dataset.i18n = label; w.appendChild(el); return w; };

  // ---- Jeu
  const jeux = typeof CODE_GAMES !== 'undefined' ? Object.values(CODE_GAMES).filter((g) => g.id !== 'mochalunt').sort((a, b) => a.n.localeCompare(b.n)) : [];
  const sel = document.createElement('select');
  sel.id = 'accJeu';
  for (const g of jeux) { const o = mk('option', '', sel); o.value = g.page; o.textContent = typeof codeNom === 'function' ? codeNom(g) : g.n; if (g.id === GAME.id) o.selected = true; }
  sel.onchange = () => { location.href = sel.value + '.html#creer-' + courant(); };

  // ---- Adversaire, et pour l'analyse : position de départ ou fichier
  // (un adversaire pas encore proposé pour ce jeu — common/codes.js, off — n'est plus dans #modeSel : le socle l'en a retiré)
  const off = (typeof codeById === 'function' && (codeById(GAME.id) || {}).off) || [];
  const essai = (typeof codeById === 'function' && (codeById(GAME.id) || {}).essai) || [];
  const dispo = [...ms.querySelectorAll('option')].map((o) => o.value);
  const modes = ['link', 'ai', 'face'].filter((k) => dispo.includes(k) || off.includes(k)).concat('ana');
  let ana = 'free';
  const courant = () => (typeof homeK !== 'undefined' && (homeK === 'free' || homeK === 'load' || homeK === 'ana') ? 'ana' : ms.value);
  const adv = choix('accAdv', modes, 'acc_adv', (k) => {
    if (k === 'ana') { homeStep(ana); return; }
    ms.value = k;
    ms.onchange();                              // (le socle : retient le mode, puis homeStep('play'))
  });
  const anaSeg = choix('accAna', ['free', 'load'], 'acc_o_ana', (k) => homeStep(k));

  // ---- le cadre : Jeu, la phrase du jeu, Adversaire, puis les formulaires de la page
  const lede = document.querySelector('#setup .home > .lede');
  const tete = mk('div', 'accTete');
  tete.appendChild(champ('acc_jeu', sel));
  if (lede) tete.appendChild(lede);
  tete.appendChild(champ('acc_adv', adv));
  tete.appendChild(anaSeg);
  card.prepend(tete);
  // les parties de cet appareil à reprendre (le socle : saveRender) : sous le cadre, dans le leur
  const reprises = $i('resumeCard');
  if (reprises) { reprises.classList.add('card'); card.after(reprises); }

  function textes() {
    tete.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = tx(e.dataset.i18n); });
    tete.querySelectorAll('[data-i18n-label]').forEach((e) => e.setAttribute('aria-label', tx(e.dataset.i18nLabel)));
  }
  function etat() {
    const c = courant();
    adv.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.k === c)));
    anaSeg.hidden = c !== 'ana';
    anaSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.k === ana)));
  }

  // le socle montre les formulaires ; ici, pas d'étape vide ni d'étape « choisir l'analyse » : toujours un choix fait
  const base = homeStep;
  homeStep = function (k) {
    if (!k) k = 'play';
    if (k === 'ana') k = ana;
    if (k === 'free' || k === 'load') ana = k;
    base(k);
    etat();
  };
  if (typeof MutationObserver !== 'undefined') new MutationObserver(textes).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  textes();
  homeStep(typeof homeK !== 'undefined' ? homeK : '');

  // ---- le bouton plein écran existe partout où le navigateur le permet (le socle ne le met que sur écran tactile)
  {
    const D = document, R = D.documentElement;
    if (!$i('fsBtn') && D.fullscreenEnabled && R.requestFullscreen && $i('optBtn')) {
      const f = D.createElement('button');
      f.type = 'button'; f.className = 'fsbtn'; f.id = 'fsBtn';
      f.setAttribute('data-i18n-t', 'fullscreen');
      f.title = t('fullscreen'); f.setAttribute('aria-label', f.title);
      f.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 5.5v-4h4M10.5 1.5h4v4M14.5 10.5v4h-4M5.5 14.5h-4v-4"/></svg>';
      f.onclick = () => { if (D.fullscreenElement) D.exitFullscreen().catch(() => {}); else R.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };
      D.addEventListener('fullscreenchange', () => f.classList.toggle('on', !!D.fullscreenElement));
      $i('optBtn').before(f);
    }
  }
})();
