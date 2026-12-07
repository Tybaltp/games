// ===== Shared code of the two-player games (common/core.js) =====
// The pages load this file and games.css with a version (?v=N): bump N in every page after changing either, so
// browsers never mix a cached shared file with a newer page.
// Everything that is not a game's rules or board: storage, language, home page, link games over PeerJS (host / guest /
// spectator, reconnection, takeover, rematch, clocks), computer opponent plumbing, face to face (clock),
// free play (undo, hints), action bar, side panel and bottom sheet, sounds. A plain script: its top-level names are
// globals shared with the page's script, which runs after it, defines `const GAME={…}` and then calls coreStart().
//
// Globals the game may read: view (the game shown: {size,…rules,tc,names,first,moves,clock,running,elapsed,result,
// started,ready,paused,held,myHold,…}), role ('host'|'guest'|'watch'|'ai'|'local'|'test'), mySeat (-1 = spectator), ui,
// flip (mySeat 1 over the network), navAt (null = live), busy (''|'ai'|'hint'), hintMv (suggested move shown), sending,
// coordsOn (board coordinates shown), solo(), hintOn(), isMyTurn(r), meSt(r), netSim(r), seatName(s), soloWho(s,txt) (« Name — text » on one screen), tN(k,v) (t() naming {name} and its colour {c} once), formKeep(suffix,key,def), replay(rules,moves,result) (memoised, adds the
// result), renderGame(), status(txt,cls,btns), quiet(), send(mv), stopAI(), t(k,vars), $(id), LS, nickGet().
// ui is the game's object (GAME.newUi()); the shared code only clears ui.pending (on send) and ui.hover (hint off).
//
// GAME hooks (? = optional):
//  id, size             LS/PeerJS prefix ('gyges'), board size checked between peers
//  i18n:{fr,en,es}               the game's strings, merged over the shared ones (title and rules required)
//  rules(src)                    the rule fields of a game or view, normalised: {adv,setup} for Gyges ({} if none)
//  form(p)                       the rules read from the home form with id prefix p: 'c' link, 'a' computer, 'f' face, 't' free
//  replay(rules,moves)           {st (with st.turn = seat to move), log:[{p,txt}], last, over:null|{w (-1 draw),why}}
//                                (an illegal code ends it with {w:-1,why:'w_bad'}); the page's replay calls
//                                replayKept(rules,moves,{init,play}), which keeps the positions already replayed
//  legal(st,code,g)              the canonical code of a legal move in st, or null (host-side check)
//  tirage?(st)                   chance during a game (Entropy): the outcomes [{code,poids}] of the draw due in st, or null;
//                                on this device the page draws and writes the outcome in the moves (tirFill, « chance »)
//  enc(mv)                       code of a move object (moves sent, AI and hint results)
//  describe(mv,st)               text of a move played from st (hints, move awaiting confirmation)
//  newUi(), preparing(), cancel()  fresh move-preparation state · a move is being prepared · drop it (Reset, Escape)
//  board(c)                      draws the board, c={r,d (position shown: r or the navigated one),mine,ms (position to act on)};
//                                returns the game's click state o, handed back to turnStatus/hintable
//  turnStatus(c)                 my turn, nothing pending: calls status(); c={r,o,ms,prep,idle,undoB,RST}
//  pendBtns(mv,ms)               optional: extra buttons between Reset and Confirm while a move awaits confirmation
//  noReset?(mv)                  true: no Reset button while mv awaits confirmation (the game drops it otherwise)
//  waitStatus?(c)                the opponent's turn, live: calls status() and returns true, or false for « X to move »
//  pendText?(mv,st)              [message, confirm label] for a move awaiting confirmation
//  again?(mv)                    true: mv, awaiting confirmation, is a one-step move confirmed by a second click on it (the page
//                                calls pendAgain() then); the bar says so (pend_again) and a click elsewhere that leaves the
//                                move unchanged (an illegal point, the page's background) drops it (charte B10, C14)
//  hintable?(o), hintOk?(mv)     Hint offered now · a found move may be shown
//  playerCard?(el,p,d)          Add game content to seat p's card (d: the position shown)
//  logDesc?(e)                   Extra description line under a move-list entry
//  logText?(e,r)                 text of a move-list entry (default e.txt)
//  logNum?(j,e)                  the number shown before move j (from 0) in the move list (default « j+1. »)
//  logNode?(e,r)                 a DOM node for a move-list entry instead of the text (pictures)
//  drawOffer?                    true: the players may offer a draw (accepted: drawn by agreement)
//                                Repetition (Gygès, Pylos): the game's replayKept gets sig(st), the key of a position (pieces and
//                                side to move); the third time a position comes back, a frame over the board asks both players
//                                whether to offer a draw (the draw offer below, even without drawOffer); the fourth time, a draw (w_rep)
//  quietWhy?(why)                true: the end of the game says only who wins (« Player 2 wins. »), not why
//  whyText?(why,v)               the text of a reason of the end with its values (over.v; the log of a server table),
//                                when t(why,v) is not enough (Ponte: the tie-break, the fixed score)
//  rich?(txt)                    status texts with pictures: txt holds U+2063…U+2063 marks; returns {node(), plain}
//  applyStatic?()                the game's static texts and selects, on load and on a language switch
//  home()                        draws the board shown on the home page (and again when the coordinates are switched)
//  simMode?(g), simHold?(g,r), holdLegal?(r,s,code,g)  simultaneous hidden first moves over the network: the rules use it ·
//                                it is that phase now · seat s's held code is legal
//  clockOff?(v,st)               no clock runs in st (face to face)
//  sgf?                          {gm, sz: the game's SGF number and size (sz: or a function of the view) · nodes?(r,view) → [{B|W|other prop: value}],
//                                codes?(nodes,{old,root,rules}) → move codes: a notation of its own · black?(st) → the seat of B ·
//                                val?(code,st,e,view) → the move's value in the file, its notation (st: the position it is played
//                                from, e: its log entry) · code?(val,st,rules) → the move code of a value, or null ·
//                                accept?(root) → true: a file from elsewhere, without XG, in the game's format ·
//                                rulesOf?(root,rules) → the rules of such a file};
//                                by default, one node per move: B (seat 0) or W (seat 1), the move's code as value (val: its notation)
//  howto?                       {n, scene(k,A), key?}: the « Comment jouer » card (n pages, texts ht_1…ht_n in i18n;
//                                scene(k,A) plays page k's animation once, async, replayed while the page is shown;
//                                A: htKit below); key: the localStorage key of « Ne plus montrer » (default id-howto-off)
//  sgfHead?(v)                   extra private properties of the file's header {XA: …}: not shown in the game
//  seatCol?(s)                   i18n key of seat s's colour (« Or », « Noir »…), its name when no name was typed; null: not settled
//  rulesTxt?(rules)              a short text of the rules chosen (rules: GAME.rules()), in « Parties en cours » on the home page
//  levels, levelDefault?, hintLevel  computer levels {key:opt}, weakest first; the options of hints. The shared code names
//                                them (« Niveau n » by place, n from 0; opt.random: « au hasard »; the last one « le plus
//                                fort »), stores the choice under id-level (an unknown
//                                key: back to the default) and picks the default: levelDefault if given, else the level
//                                nearest a third of the scale (decision of 15.11.2026: a quarter to a third)
//  engine                        {v, fr, en, es}: the engine's version and kind, the grey line under the level and in
//                                « Signaler un défaut » (« Moteur : recherche alpha-bêta, v1 »)
//  levelDesc(opt)                [i18n key, number?, {other values}?]: what a level does, for the help text under
//                                « Ordinateur »; runs of levels with the same key (and no other values) are put together,
//                                their numbers listed, or as a range beyond three ({n} in the text)
//                                and m_aiMore, an optional sentence of the page, follows them
//  aiSrc(), aiPos(st), aiSearch(st,opt), aiOpt?(v), aiView?(st), evalInfo(res,st)  worker source defining
//                                aiSearch(pos,opt) on the aiPos() form · page fallback search · extra search options ·
//                                position the computer is shown · {k,d} opinion line or null. A level is an amount of
//                                work, never a time; a search may call aiBest({move,score,depth}) (defined in the
//                                worker) with its best move so far, for « Play now » (see « computer opponent »)
//  wasm?                         {id, v}: a precompiled engine for the worker (wasm/<id>.wasm), the same moves as the JS
//                                engine; aiSrc uses self.WASM.search when set (see « computer opponent »)
const $=id=>document.getElementById(id);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}},del(k){try{localStorage.removeItem(k);}catch(e){}}};
// Time control: two choices, the main time (minutes, or no clock) and the time added per move (seconds)
const TC_MAIN=[3,5,10,20],TC_INC=[1,3,5,10,20,30];
// fill a main-time select (id) and its per-move select (id+'I', made here, in a label after it); saved under key, key+'-inc'
function tcFill(id,key,dMain,dInc){const sel=$(id);if(!sel)return;
  if(!sel.tcI){const lab=document.createElement('label');lab.htmlFor=id+'I';lab.append(document.createElement('span'));const si=document.createElement('select');si.id=id+'I';lab.append(si);
    (sel.closest('label')||sel).after(lab);sel.tcI=si;sel.tcL=lab;sel.addEventListener('change',()=>{lab.hidden=sel.value==='none';});}
  const si=sel.tcI,lab=sel.tcL,old=String(LS.get(key,dMain)),m=sel.value||(old.includes('+')?old.split('+')[0]:old),inc=+(si.value||LS.get(key+'-inc',dInc));
  sel.innerHTML=['none',...TC_MAIN].map(x=>`<option value="${x}">${x==='none'?t('tc_none'):t('tc_min',{m:x})}</option>`).join('');
  sel.value=m==='none'||TC_MAIN.includes(+m)?m:String(dMain);
  si.innerHTML=TC_INC.map(x=>`<option value="${x}">${t('tc_plus',{s:x})}</option>`).join('');si.value=String(TC_INC.includes(inc)?inc:dInc);
  lab.firstChild.textContent=t('tc_inc_l');lab.hidden=sel.value==='none';}
// the time control chosen there (null: no clock), saved for next time
function tcRead(id,key){const sel=$(id),m=sel.value,i=+sel.tcI.value;LS.set(key,m);LS.set(key+'-inc',i);return m==='none'||!TC_MAIN.includes(+m)?null:{base:m*60e3,inc:(TC_INC.includes(i)?i:10)*1e3};}
const I18C={fr:{
 ht_title:"Comment jouer",ht_skip:"Passer",ht_done:"C'est parti",ht_never:"Ne plus montrer",ht_prev:"Précédent",ht_next:"Suivant",
 fullscreen:"Plein écran (toucher à nouveau pour en sortir)", computer:"L'ordinateur",level:"Niveau",lv_n:"Niveau {n}",lv_rand:"Niveau {n}, au hasard",lv_top:"Niveau {n}, le plus fort",lv_one:"niveau {a}",lv_two:"niveaux {a} et {b}",lv_run:"niveaux {a} à {b}",lv_and:" et ",lv_grp:"{l} : {d}",lv_sep:" ; ",lvd_rand:"au hasard",lv_rg:"de {a} à {b}",lv_cnt:"{n} niveaux, de 0 à {m}.",eng_line:"Moteur : {e}",undo:"Annuler le dernier coup",undoS:"Annuler",hintPlayS:"Jouer",hint:"Suggestion",hintPlay:"Jouer ce coup",dismiss:"Ignorer",reset:"Réinitialiser",pend_mv:"Coup : {m}",pend_again:"Cliquez à nouveau pour jouer ce coup.",pend_againT:"Touchez à nouveau pour jouer ce coup.",st_yourTurn:"À vous de jouer.",st_turn:"Au tour de {n}.",hint_move:"Suggestion : {m}",st_aiThinking:"L'ordinateur réfléchit…",st_aiFailed:"L'ordinateur n'a pas pu jouer.",hintBusy:"Recherche d'une suggestion…",aiSlow:"Appareil lent pour ce niveau : le calcul peut être long.",hintSlow:"Appareil lent pour cette recherche : elle peut être longue.",playNow:"Jouer maintenant",hintNow:"Afficher maintenant",ai_eq:"Ordinateur : position équilibrée.",ai_better:"Ordinateur : se juge mieux.",ai_much:"Ordinateur : se juge nettement mieux.",ai_worse:"Ordinateur : se juge moins bien.",ai_muchWorse:"Ordinateur : se juge nettement moins bien.",ai_win:"Ordinateur : gain forcé en vue.",ai_lost:"Ordinateur : se sait perdu.",ai_forced:"Ordinateur : coup forcé.",leaveQ:"Une partie est en cours. La quitter ?",st_waitHost:"Coup envoyé, en attente de la table…",nav_first:"Début de la partie (Début, ou Maj + ←)",nav_prev:"Coup précédent (←)",nav_next:"Coup suivant (→)",nav_last:"Fin de la ligne (Fin, ou Maj + →)",nav_brP:"Branchement précédent (↑)",nav_brN:"Branchement suivant (↓)",nav_altU:"Variante précédente de ce coup (Maj + ↑)",nav_altD:"Variante suivante de ce coup (Maj + ↓)",altN:"{n} variantes de ce coup",opts:"Options",nav_pos:"Coup {k} / {n}",home:"Accueil",sepN:" — ",report:"Signaler un défaut",rp_subj:"{g} : défaut",rp_body:"Décrivez le défaut ici :",rp_info:"Renseignements ajoutés par la page",rp_mode:"Mode",rp_moves:"Coups",rp_long:"liste trop longue pour un courriel ; exportez la partie en SGF et joignez le fichier",rp_none:"aucune partie ouverte",turnPhone:"Tournez votre téléphone en hauteur pour jouer.",rematch:"Revanche",accept:"Accepter",decline:"Refuser",rm_ask:"{n} propose une nouvelle partie, côtés inversés.",rm_wait:"En attente de la réponse de {n}.",close:"Fermer",rm_no:"{n} a refusé.",rm_away:"{n} n'est plus connecté.",
 sub:"en ligne",create:"Créer une partie",nick:"Votre nom",firstIs:"Qui commence",rnd:"Aléatoire",me:"Moi",opp:"Mon adversaire",tc:"Temps principal",tc_none:"Sans pendule",tc_fmt:"{m} min + {s} s par coup",tc_inc:"+{s} s/coup",tc_min:"{m} min",tc_plus:"+{s} s",tc_inc_l:"Temps additionnel par coup",createBtn:"Créer la partie",
 join:"Rejoindre une partie avec un code",code:"Code de la partie",play:"Jouer",watch:"Observer",linkHint:"Avec un lien d'invitation, la page se connecte toute seule.",
 pickOpp:"Contre qui ?",back:"Retour",m_link:"Inviter par un lien",m_linkTxt:"Un adversaire sur un autre appareil, avec un lien ou un code.",m_linkS:"En ligne",m_linkTxtS:"Un adversaire sur un autre appareil : par la salle, un lien, un code ou une invitation.",m_ai:"Ordinateur",m_face:"Face à face",m_faceTxt:"Deux joueurs sur le même écran, avec pendule si vous voulez.",localBtn:"Démarrer la partie",
 invitedT:"Vous êtes invité à une partie",invitedTxt:"Choisissez le nom que verra votre adversaire, puis cliquez Jouer.",watchT:"Vous êtes invité à observer une partie",watchTxt:"Choisissez le nom que verront les joueurs, puis cliquez Observer, ou restez anonyme.",anon:"Anonyme",watchersT:"Observateurs ({n})",chat:"Discussion",chatN:"Discussion ({n})",chatPh:"Votre message",chatSend:"Envoyer",chatName:"Choisir un nom pour écrire",chatEmpty:"Aucun message.",chatW:"obs.",chatHintP:"Les messages des observateurs s'affichent à la fin de la partie.",chatHintW:"Les joueurs ne verront vos messages qu'à la fin de la partie.",voice:"Vocal",lg_join:"{n} a rejoint la partie.",lg_watch:"{n} a rejoint la partie en observateur.",lg_left:"{n} s'est déconnecté.",lg_back:"{n} est revenu.",lg_start:"La partie commence.",lg_rematch:"Revanche : la partie recommence, camps échangés.",lg_table:"Table {k} : {g}.",vAsk:"🎙 Proposer le vocal",vOut:"Vocal proposé à {n}…",vInvite:"{n} propose de parler à voix haute.",vConn:"Connexion du vocal…",vOn:"Vocal avec {n}",vMute:"Couper le micro",vUnmute:"Rétablir le micro",vVol:"Volume de la voix",vHang:"Raccrocher",vNo:"{n} a refusé le vocal.",vEnd:"Vocal terminé.",vMic:"Micro inaccessible : le vocal n'a pas démarré.",vFail:"Le vocal n'a pas pu se connecter (réseau).",vRelay:"Vocal indisponible : la partie passe par un relais (réseau restreint).",vRelayNo:"Vocal impossible : la partie passe par un relais (réseau restreint).",vRelayEnd:"Vocal coupé : la liaison passe désormais par un relais (réseau restreint).",
 resumeBtn:"Reprendre",rs_title:"Parties en cours",rs_link:"Par lien",rs_move:"coup {n}",rs_del:"Supprimer",rs_delOk:"Confirmer",gd_ailleurs:"La partie a avancé sur un autre appareil : la voici où elle en est.",
 cancel:"Annuler",confirmMv:"Confirmer",
 start:"Départ",startBtn:"Démarrer la partie",pass:"Passer",resign:"Abandonner",resignNo:"Continuer",resignYes:"Confirmer l'abandon",
 invite:"Inviter",codes:"Codes d’invitation",copy:"Copier",copied:"Copié",
 fileNote:"Ce fichier est ouvert depuis votre disque : les liens ne marcheront pour personne d'autre. Envoyez ce fichier HTML et le code : la personne l'ouvre, saisit le code et choisit Jouer ou Observer.",
 hostNote:"La partie tourne dans votre navigateur ; si vous décrochez, votre adversaire prend le relais.",cGame:"Adversaire",cWatch:"Observateurs",copyCode:"Copier le code",copyLink:"Copier le lien",cCode:"Code",cLink:"Lien",
 sounds:"Sons",moves:"Coups",
 noSpect:"Aucun observateur",you:"Vous",p1:"Joueur 1",p2:"Joueur 2",
 codeEmpty:"Tapez ou collez d'abord le code reçu.",codeShort:"Ce code est trop court : vérifiez qu'il est complet.",codeLong:"Ce code est trop long : vérifiez-le.",codeBad:"Ce code ne correspond à aucun jeu du site.",
 noPeer:"La bibliothèque de connexion n'a pas pu se charger : vérifiez votre accès Internet, puis rechargez la page.",
 st_open:"Ouverture de la table…",st_lostMm:"Contact perdu avec le service de mise en relation, reconnexion…",st_noMm:"Pas de connexion au service de mise en relation. Vérifiez votre accès Internet.",
 st_conn:"Connexion à la table…",st_netBad:"Ce réseau (hôtel, entreprise…) bloque les parties en ligne : passez en 4G ou en partage de connexion.",st_netFail:"Liaison impossible avec l'autre appareil : son réseau (hôtel, entreprise…) bloque sans doute les parties en ligne. La 4G ou un partage de connexion règle cela.",st_none:"Aucune partie ne répond à ce code.",retry:"Réessayer",st_nack:"Coup refusé : la position a changé. Rejouez.",st_noHost2:"Pas de connexion à la table pour le moment : réessayez dans un instant.",
 t_refused:"Deux joueurs sont déjà dans cette partie.",watchThis:"Observer cette partie",t_dup:"Cette partie est ouverte dans un autre onglet.",seat_ask:"Quelqu'un veut reprendre la place de {n} depuis un autre appareil.",seat_wait:"Cette place est tenue par un autre appareil : {n} doit accepter que vous la repreniez. En attente de sa réponse…",seat_no:"Votre adversaire a refusé que vous repreniez cette place.",seat_gone:"Le joueur de cette place est revenu : la demande est annulée.",
 draw:"Nulle : {why}.",youWin:"Vous gagnez : {why}.",wins:"{n} gagne : {why}.",drawQ:"Nulle.",youWinQ:"Vous gagnez.",winsQ:"{n} gagne.",st_waitOpp:"En attente de votre adversaire : envoyez-lui le code de la partie.",
 st_pausedHost:"{n} est injoignable. Les pendules sont arrêtées jusqu'à son retour.",st_pausedGuest:"Votre adversaire ne répond plus, reconnexion… Les pendules sont arrêtées.",st_lostWatch:"La table ne répond plus, nouvel essai…",st_pausedWatch:"Un joueur est déconnecté. Les pendules sont arrêtées.",
 st_waitBoth:"En attente du démarrage par les deux joueurs.",st_waitClick:"En attente que {n} clique Démarrer la partie.",st_bothHere:"Les deux joueurs sont là. Cliquez Démarrer la partie, chacun de votre côté.",
 
 w_time:"temps écoulé",w_resign:"abandon",w_agree:"accord mutuel",w_rep:"la même position est revenue une quatrième fois",rep_ask:"Vous avez répété la même position trois fois. Souhaitez-vous proposer la nulle ?",rep_warn:"Si la position revient encore, la nulle sera forcée.",rep_no:"Continuer",playGo:"Jouer",analyse:"Analyser",haveInvite:"J'ai un code d'invitation",modeOpt:"Mode de jeu",a_free:"Nouvelle analyse",a_freeTxt:"Les deux camps sur cet écran : retour en arrière, variantes, suggestions.",a_freeTxtN:"Les deux camps sur cet écran : retour en arrière, variantes.",a_load:"Charger une partie",a_loadTxt:"Un fichier SGF : une partie terminée à revoir, ou inachevée à poursuivre.",sgfFile:"Fichier SGF",sgfLoadBtn:"Charger la partie",sgfNoFile:"Choisissez d'abord un fichier.",editName:"Cliquez pour renommer",m_table:"Mochalunt · table {k} / {n} · {g}",m_score:"{a} {x} – {y} {b}",mq_p1:"en premier",mq_p2:"en second",m_plays:"{n} joue {s}",mq_1s:"vous jouez l'ouverture",mq_2s:"vous décidez d'échanger ou non",sf_clicked:"{n} a cliqué Démarrer la partie.",sf_waitOpp:"En attente de votre adversaire",sf_waitPl:"En attente des joueurs",sf_choosing:"{n} choisit sa place…",sf_go:"La partie commence",mq_q:"Voulez-vous jouer en premier ou en second ?",mq_1:"En premier",mq_2:"En second",m_choosing:"{n} choisit sa place.",m_waitOpp:"En attente de votre adversaire à cette table.",m_chooseYou:"À vous de choisir votre place à cette table.",m_next:"Rejoindre la table suivante",m_follow:"Suivre à la table suivante",m_result:"Voir le résultat du match",m_live:"en cours",m_drawn:"nulle",m_won:"{n} gagne",m_lgWin:"Table {k} : {n} gagne.",m_lgDraw:"Table {k} : nulle.",m_unknown:"Ce match n'existe plus.",spectator:"Observateur",options:"Options",drawOffer:"Proposer la nulle",drawWait:"Nulle proposée : en attente de la réponse de {n}.",drawNo:"{n} refuse la nulle.",drawAsk:"{n} propose la nulle.",w_bad:"coup illisible",coords:"Coordonnées",
 sgfExport:"Exporter la partie (SGF)",sgfBusy:"Export en cours…",sgfDone:"Fichier SGF enregistré ✓",
 sgfBad:"Fichier SGF illisible.",sgfOther:"Ce fichier est une partie d'un autre jeu ({g}).",sgfMove:"Fichier SGF : le coup {n} n'est pas légal.",
 an_title:"Table d'analyse",an_none:"Personne n'a le contrôle : le premier qui joue un coup ou se déplace dans les coups le prend.",an_you:"Vous avez le contrôle.",an_by:"{n} a le contrôle.",
 an_asked:"Vous avez demandé le contrôle à {n}.",an_reqAsk:"{n} demande le contrôle.",an_give:"Donner le contrôle",an_giveS:"Donner",an_giveTo:"Donner le contrôle à {n}",
 an_ask:"Demander le contrôle",an_unask:"Annuler la demande",an_take:"Reprendre le contrôle",an_takeFree:"Prendre le contrôle",an_drop:"Rendre le contrôle",
 an_free:"Vous parcourez les coups seul ; {n} a le contrôle.",an_freeN:"Vous parcourez les coups seul ; personne n'a le contrôle.",an_priv:"Variante privée, que vous seul voyez ; {n} a le contrôle.",an_privN:"Variante privée, que vous seul voyez ; personne n'a le contrôle.",an_privT:"Coup privé : vous seul le voyez",an_live:"Revenir au direct",an_taken:"{n} a repris le contrôle.",
 an_owner:"propriétaire",an_ctlTag:"a le contrôle",an_reqTag:"demande le contrôle",an_youTag:"vous",
 an_invite:"Inviter à analyser",an_open:"Ouvrir la table d'analyse",an_openTxt:"Ceux à qui vous donnez le lien rejoignent cette analyse et la suivent en direct ; vous en gardez le contrôle et pouvez le leur donner. La table vit dans votre navigateur : elle se ferme si vous la quittez.",an_openTxtS:"Ceux à qui vous donnez le lien, ou que vous invitez, rejoignent cette analyse et la suivent en direct ; vous en gardez le contrôle et pouvez le leur donner. Il faut un compte ; la table est tenue par le serveur de parties.",
 lg_ctl:"{n} a le contrôle du plateau.",lg_ctlA:"Un observateur anonyme a le contrôle du plateau.",lg_ctlNone:"Personne n'a plus le contrôle du plateau.",
 an_vInv:"🎙 Inviter au vocal",an_vPick:"Choisissez la personne à inviter :",an_vCall:"Inviter",an_vCallTo:"Inviter {n} au vocal",an_busy:"en appel",an_vBusy:"{n} est déjà en appel.",vNoAns:"{n} n'a pas répondu.",vRule:"Vocal coupé : la partie recommence, seuls les joueurs se parlent.",vGone:"{n} a quitté la table : le vocal n'a pas démarré."
},en:{
 ht_title:"How to play",ht_skip:"Skip",ht_done:"Let's play",ht_never:"Don't show again",ht_prev:"Previous",ht_next:"Next",
 fullscreen:"Full screen (tap again to leave it)", computer:"The computer",level:"Level",lv_n:"Level {n}",lv_rand:"Level {n}, at random",lv_top:"Level {n}, the strongest",lv_one:"level {a}",lv_two:"levels {a} and {b}",lv_run:"levels {a} to {b}",lv_and:" and ",lv_grp:"{l}: {d}",lv_sep:"; ",lvd_rand:"at random",lv_rg:"{a} to {b}",lv_cnt:"{n} levels, from 0 to {m}.",eng_line:"Engine: {e}",undo:"Undo last move",undoS:"Undo",hintPlayS:"Play",hint:"Hint",hintPlay:"Play this move",dismiss:"Dismiss",reset:"Reset",pend_mv:"Move: {m}",pend_again:"Click again to play this move.",pend_againT:"Tap again to play this move.",st_yourTurn:"Your move.",st_turn:"{n} to move.",hint_move:"Hint: {m}",st_aiThinking:"The computer is thinking…",st_aiFailed:"The computer could not play.",hintBusy:"Looking for a hint…",aiSlow:"Slow device for this level: this may take a while.",hintSlow:"Slow device for this search: it may take a while.",playNow:"Play now",hintNow:"Show now",ai_eq:"Computer: balanced position.",ai_better:"Computer: thinks it is better.",ai_much:"Computer: thinks it is clearly better.",ai_worse:"Computer: thinks it is worse.",ai_muchWorse:"Computer: thinks it is clearly worse.",ai_win:"Computer: sees a forced win.",ai_lost:"Computer: knows it is lost.",ai_forced:"Computer: forced move.",leaveQ:"A game is in progress. Leave it?",st_waitHost:"Move sent, waiting for the table…",nav_first:"Start of the game (Home, or Shift + ←)",nav_prev:"Previous move (←)",nav_next:"Next move (→)",nav_last:"End of the line (End, or Shift + →)",nav_brP:"Previous branching (↑)",nav_brN:"Next branching (↓)",nav_altU:"Previous variation of this move (Shift + ↑)",nav_altD:"Next variation of this move (Shift + ↓)",altN:"{n} variations of this move",opts:"Options",nav_pos:"Move {k} / {n}",home:"Home",sepN:" — ",report:"Report a problem",rp_subj:"{g}: problem",rp_body:"Describe the problem here:",rp_info:"Details added by the page",rp_mode:"Mode",rp_moves:"Moves",rp_long:"list too long for an email; export the game as SGF and attach the file",rp_none:"no game open",turnPhone:"Turn your phone upright to play.",rematch:"Rematch",accept:"Accept",decline:"Decline",rm_ask:"{n} offers a new game, sides swapped.",rm_wait:"Waiting for {n}'s answer.",close:"Close",rm_no:"{n} declined.",rm_away:"{n} is no longer connected.",
 sub:"online",create:"Create a game",nick:"Your name",firstIs:"Who starts",rnd:"Random",me:"Me",opp:"My opponent",tc:"Main time",tc_none:"No clock",tc_fmt:"{m} min + {s} s per move",tc_inc:"+{s} s/move",tc_min:"{m} min",tc_plus:"+{s} s",tc_inc_l:"Time added per move",createBtn:"Create game",
 join:"Join a game with a code",code:"Game code",play:"Play",watch:"Watch",linkHint:"With an invitation link, the page connects on its own.",
 pickOpp:"Against whom?",back:"Back",m_link:"Invite with a link",m_linkTxt:"An opponent on another device, with a link or a code.",m_linkS:"Online",m_linkTxtS:"An opponent on another device: through the lobby, a link, a code or an invitation.",m_ai:"Computer",m_face:"Face to face",m_faceTxt:"Two players on the same screen, with a clock if you like.",localBtn:"Start the game",
 invitedT:"You are invited to a game",invitedTxt:"Choose the name your opponent will see, then click Play.",watchT:"You are invited to watch a game",watchTxt:"Choose the name the players will see, then click Watch, or stay anonymous.",anon:"Anonymous",watchersT:"Spectators ({n})",chat:"Chat",chatN:"Chat ({n})",chatPh:"Your message",chatSend:"Send",chatName:"Choose a name to write",chatEmpty:"No messages yet.",chatW:"spect.",chatHintP:"Spectators' messages are shown once the game is over.",chatHintW:"The players will only see your messages once the game is over.",voice:"Voice",lg_join:"{n} joined the game.",lg_watch:"{n} joined as a spectator.",lg_left:"{n} disconnected.",lg_back:"{n} is back.",lg_start:"The game begins.",lg_rematch:"Rematch: a new game begins, sides swapped.",lg_table:"Table {k}: {g}.",vAsk:"🎙 Offer voice chat",vOut:"Voice chat offered to {n}…",vInvite:"{n} offers to talk out loud.",vConn:"Connecting voice…",vOn:"Voice with {n}",vMute:"Mute the mic",vUnmute:"Unmute the mic",vVol:"Voice volume",vHang:"Hang up",vNo:"{n} declined voice chat.",vEnd:"Voice chat ended.",vMic:"Microphone unavailable: voice chat did not start.",vFail:"Voice chat could not connect (network).",vRelay:"Voice chat unavailable: the game goes through a relay (restricted network).",vRelayNo:"Voice chat impossible: the game goes through a relay (restricted network).",vRelayEnd:"Voice chat cut: the link now goes through a relay (restricted network).",
 resumeBtn:"Resume",rs_title:"Games in progress",rs_link:"By link",rs_move:"move {n}",rs_del:"Delete",rs_delOk:"Confirm",gd_ailleurs:"The game moved on on another device: here it is where it stands.",
 cancel:"Cancel",confirmMv:"Confirm",
 start:"Start",startBtn:"Start the game",pass:"Pass",resign:"Resign",resignNo:"Keep playing",resignYes:"Confirm resignation",
 invite:"Invite",codes:"Invitation codes",copy:"Copy",copied:"Copied",
 fileNote:"This file is open from your disk, so links will not work for anyone else. Send them this HTML file and the code: they open it, enter the code and choose Play or Watch.",
 hostNote:"The game runs in your browser; if you drop out, your opponent takes over.",cGame:"Opponent",cWatch:"Spectators",copyCode:"Copy the code",copyLink:"Copy the link",cCode:"Code",cLink:"Link",
 sounds:"Sounds",moves:"Moves",
 noSpect:"No spectators",you:"You",p1:"Player 1",p2:"Player 2",
 codeEmpty:"Type or paste the code you received first.",codeShort:"This code is too short: check that it is complete.",codeLong:"This code is too long: check it.",codeBad:"This code matches none of the site's games.",
 noPeer:"The connection library could not load: check your Internet access, then reload the page.",
 st_open:"Opening the table…",st_lostMm:"Lost contact with the matchmaking service, reconnecting…",st_noMm:"No connection to the matchmaking service. Check your Internet access.",
 st_conn:"Connecting to the table…",st_netBad:"This network (hotel, office…) blocks online games: switch to mobile data or a hotspot.",st_netFail:"No link with the other device: its network (hotel, office…) probably blocks online games. Mobile data or a hotspot will fix it.",st_none:"No game answers to this code.",retry:"Try again",st_nack:"Move rejected: the position has changed. Play again.",st_noHost2:"No connection to the table right now: try again in a moment.",
 t_refused:"Two players are already in this game.",watchThis:"Watch this game",t_dup:"This game is open in another tab.",seat_ask:"Someone wants to take {n}'s seat from another device.",seat_wait:"This seat is held on another device: {n} must agree to let you take it. Waiting for their answer…",seat_no:"Your opponent declined to let you take this seat.",seat_gone:"The player in this seat is back: the request is cancelled.",
 draw:"Draw: {why}.",youWin:"You win: {why}.",wins:"{n} wins: {why}.",drawQ:"Draw.",youWinQ:"You win.",winsQ:"{n} wins.",st_waitOpp:"Waiting for your opponent: send them the game code.",
 st_pausedHost:"{n} is unreachable. The clocks are stopped until they are back.",st_pausedGuest:"Your opponent is not responding, reconnecting… The clocks are stopped.",st_lostWatch:"The table is not responding, trying again…",st_pausedWatch:"A player is disconnected. The clocks are stopped.",
 st_waitBoth:"Waiting for both players to start.",st_waitClick:"Waiting for {n} to click Start the game.",st_bothHere:"Both players are here. Click Start the game, each on your side.",
 
 w_time:"time ran out",w_resign:"resignation",w_agree:"mutual agreement",w_rep:"the same position came back a fourth time",rep_ask:"You have repeated the same position three times. Do you want to offer a draw?",rep_warn:"If the position comes back once more, the draw will be forced.",rep_no:"Keep playing",playGo:"Play",analyse:"Analyse",haveInvite:"I have an invitation code",modeOpt:"Game mode",a_free:"New analysis",a_freeTxt:"Both sides on this screen: stepping back, variations, hints.",a_freeTxtN:"Both sides on this screen: stepping back, variations.",a_load:"Load a game",a_loadTxt:"An SGF file: a finished game to replay, or an unfinished one to go on with.",sgfFile:"SGF file",sgfLoadBtn:"Load the game",sgfNoFile:"Choose a file first.",editName:"Click to rename",m_table:"Mochalunt · table {k} / {n} · {g}",m_score:"{a} {x} – {y} {b}",mq_p1:"first",mq_p2:"second",m_plays:"{n} plays {s}",mq_1s:"you play the opening",mq_2s:"you decide whether to swap",sf_clicked:"{n} has clicked Start the game.",sf_waitOpp:"Waiting for your opponent",sf_waitPl:"Waiting for the players",sf_choosing:"{n} is choosing their seat…",sf_go:"The game starts",mq_q:"Do you want to play first or second?",mq_1:"First",mq_2:"Second",m_choosing:"{n} is choosing their seat.",m_waitOpp:"Waiting for your opponent at this table.",m_chooseYou:"Your turn to choose your seat at this table.",m_next:"Join the next table",m_follow:"Follow to the next table",m_result:"See the match result",m_live:"in progress",m_drawn:"draw",m_won:"{n} wins",m_lgWin:"Table {k}: {n} wins.",m_lgDraw:"Table {k}: draw.",m_unknown:"This match no longer exists.",spectator:"Spectator",options:"Options",drawOffer:"Offer a draw",drawWait:"Draw offered: waiting for {n}'s answer.",drawNo:"{n} declines the draw.",drawAsk:"{n} offers a draw.",w_bad:"unreadable move",coords:"Coordinates",
 sgfExport:"Export the game (SGF)",sgfBusy:"Exporting…",sgfDone:"SGF file saved ✓",
 sgfBad:"Unreadable SGF file.",sgfOther:"This file belongs to another game ({g}).",sgfMove:"SGF file: move {n} is not legal.",
 an_title:"Analysis table",an_none:"Nobody has control: the first to play a move or step through the moves takes it.",an_you:"You have control.",an_by:"{n} has control.",
 an_asked:"You asked {n} for control.",an_reqAsk:"{n} asks for control.",an_give:"Give control",an_giveS:"Give",an_giveTo:"Give control to {n}",
 an_ask:"Ask for control",an_unask:"Cancel the request",an_take:"Take control back",an_takeFree:"Take control",an_drop:"Release control",
 an_free:"You are going through the moves on your own; {n} has control.",an_freeN:"You are going through the moves on your own; nobody has control.",an_priv:"Private variation, seen by you only; {n} has control.",an_privN:"Private variation, seen by you only; nobody has control.",an_privT:"Private move: only you see it",an_live:"Back to live",an_taken:"{n} took control back.",
 an_owner:"owner",an_ctlTag:"has control",an_reqTag:"asks for control",an_youTag:"you",
 an_invite:"Invite to analyse",an_open:"Open the analysis table",an_openTxt:"Those you give the link to join this analysis and follow it live; you keep control and can give it to them. The table lives in your browser: it closes if you leave it.",an_openTxtS:"Those you give the link to, or invite, join this analysis and follow it live; you keep control and can give it to them. You need an account; the table is kept by the game server.",
 lg_ctl:"{n} has control of the board.",lg_ctlA:"An anonymous spectator has control of the board.",lg_ctlNone:"Nobody has control of the board any more.",
 an_vInv:"🎙 Invite to voice chat",an_vPick:"Choose who to invite:",an_vCall:"Invite",an_vCallTo:"Invite {n} to voice chat",an_busy:"in a call",an_vBusy:"{n} is already in a call.",vNoAns:"{n} did not answer.",vRule:"Voice chat cut: the game starts again, only the players talk.",vGone:"{n} left the table: voice chat did not start."
},es:{
 ht_title:"Cómo jugar",ht_skip:"Saltar",ht_done:"¡A jugar!",ht_never:"No volver a mostrar",ht_prev:"Anterior",ht_next:"Siguiente",
 fullscreen:"Pantalla completa (toca de nuevo para salir)", computer:"El ordenador",level:"Nivel",lv_n:"Nivel {n}",lv_rand:"Nivel {n}, al azar",lv_top:"Nivel {n}, el más fuerte",lv_one:"nivel {a}",lv_two:"niveles {a} y {b}",lv_run:"niveles {a} a {b}",lv_and:" y ",lv_grp:"{l}: {d}",lv_sep:"; ",lvd_rand:"al azar",lv_rg:"de {a} a {b}",lv_cnt:"{n} niveles, de 0 a {m}.",eng_line:"Motor: {e}",undo:"Deshacer la última jugada",undoS:"Deshacer",hintPlayS:"Jugar",hint:"Sugerencia",hintPlay:"Jugar esta jugada",dismiss:"Ignorar",reset:"Reiniciar",pend_mv:"Jugada: {m}",pend_again:"Haz clic de nuevo para hacer esta jugada.",pend_againT:"Toca de nuevo para hacer esta jugada.",st_yourTurn:"Te toca jugar.",st_turn:"Le toca a {n}.",hint_move:"Sugerencia: {m}",st_aiThinking:"El ordenador está pensando…",st_aiFailed:"El ordenador no ha podido jugar.",hintBusy:"Buscando una sugerencia…",aiSlow:"Dispositivo lento para este nivel: el cálculo puede tardar.",hintSlow:"Dispositivo lento para esta búsqueda: puede tardar.",playNow:"Jugar ahora",hintNow:"Mostrar ahora",ai_eq:"Ordenador: posición equilibrada.",ai_better:"Ordenador: se cree mejor.",ai_much:"Ordenador: se cree claramente mejor.",ai_worse:"Ordenador: se cree peor.",ai_muchWorse:"Ordenador: se cree claramente peor.",ai_win:"Ordenador: ve una victoria forzada.",ai_lost:"Ordenador: se sabe perdido.",ai_forced:"Ordenador: jugada forzada.",leaveQ:"Hay una partida en curso. ¿Salir de ella?",st_waitHost:"Jugada enviada, esperando a la mesa…",nav_first:"Inicio de la partida (Inicio, o Mayús + ←)",nav_prev:"Jugada anterior (←)",nav_next:"Jugada siguiente (→)",nav_last:"Fin de la línea (Fin, o Mayús + →)",nav_brP:"Bifurcación anterior (↑)",nav_brN:"Bifurcación siguiente (↓)",nav_altU:"Variante anterior de esta jugada (Mayús + ↑)",nav_altD:"Variante siguiente de esta jugada (Mayús + ↓)",altN:"{n} variantes de esta jugada",opts:"Opciones",nav_pos:"Jugada {k} / {n}",home:"Inicio",sepN:" — ",report:"Informar de un fallo",rp_subj:"{g}: fallo",rp_body:"Describe el fallo aquí:",rp_info:"Datos añadidos por la página",rp_mode:"Modo",rp_moves:"Jugadas",rp_long:"lista demasiado larga para un correo; exporta la partida en SGF y adjunta el archivo",rp_none:"ninguna partida abierta",turnPhone:"Pon el teléfono en vertical para jugar.",rematch:"Revancha",accept:"Aceptar",decline:"Rechazar",rm_ask:"{n} propone una nueva partida, con los bandos cambiados.",rm_wait:"Esperando la respuesta de {n}.",close:"Cerrar",rm_no:"{n} ha rechazado.",rm_away:"{n} ya no está conectado.",
 sub:"en línea",create:"Crear una partida",nick:"Tu nombre",firstIs:"Quién empieza",rnd:"Al azar",me:"Yo",opp:"Mi adversario",tc:"Tiempo principal",tc_none:"Sin reloj",tc_fmt:"{m} min + {s} s por jugada",tc_inc:"+{s} s/jugada",tc_min:"{m} min",tc_plus:"+{s} s",tc_inc_l:"Tiempo añadido por jugada",createBtn:"Crear la partida",
 join:"Unirse a una partida con un código",code:"Código de la partida",play:"Jugar",watch:"Observar",linkHint:"Con un enlace de invitación, la página se conecta sola.",
 pickOpp:"¿Contra quién?",back:"Volver",m_link:"Invitar con un enlace",m_linkTxt:"Un adversario en otro dispositivo, con un enlace o un código.",m_linkS:"En línea",m_linkTxtS:"Un adversario en otro dispositivo: por la sala, un enlace, un código o una invitación.",m_ai:"Ordenador",m_face:"Cara a cara",m_faceTxt:"Dos jugadores en la misma pantalla, con reloj si quieres.",localBtn:"Empezar la partida",
 invitedT:"Te han invitado a una partida",invitedTxt:"Elige el nombre que verá tu adversario y pulsa Jugar.",watchT:"Te han invitado a observar una partida",watchTxt:"Elige el nombre que verán los jugadores y pulsa Observar, o quédate anónimo.",anon:"Anónimo",watchersT:"Espectadores ({n})",chat:"Chat",chatN:"Chat ({n})",chatPh:"Tu mensaje",chatSend:"Enviar",chatName:"Elige un nombre para escribir",chatEmpty:"Ningún mensaje.",chatW:"esp.",chatHintP:"Los mensajes de los espectadores se muestran al final de la partida.",chatHintW:"Los jugadores solo verán tus mensajes al final de la partida.",voice:"Voz",lg_join:"{n} se ha unido a la partida.",lg_watch:"{n} se ha unido como espectador.",lg_left:"{n} se ha desconectado.",lg_back:"{n} ha vuelto.",lg_start:"Empieza la partida.",lg_rematch:"Revancha: la partida vuelve a empezar, con los bandos cambiados.",lg_table:"Mesa {k}: {g}.",vAsk:"🎙 Proponer hablar por voz",vOut:"Voz propuesta a {n}…",vInvite:"{n} propone hablar por voz.",vConn:"Conectando la voz…",vOn:"Voz con {n}",vMute:"Silenciar el micro",vUnmute:"Activar el micro",vVol:"Volumen de la voz",vHang:"Colgar",vNo:"{n} ha rechazado la voz.",vEnd:"Voz terminada.",vMic:"Micrófono inaccesible: la voz no ha arrancado.",vFail:"La voz no ha podido conectarse (red).",vRelay:"Voz no disponible: la partida pasa por un relé (red restringida).",vRelayNo:"Voz imposible: la partida pasa por un relé (red restringida).",vRelayEnd:"Voz cortada: el enlace pasa ahora por un relé (red restringida).",
 resumeBtn:"Reanudar",rs_title:"Partidas en curso",rs_link:"Por enlace",rs_move:"jugada {n}",rs_del:"Borrar",rs_delOk:"Confirmar",gd_ailleurs:"La partida ha avanzado en otro dispositivo: aquí está tal como va.",
 cancel:"Cancelar",confirmMv:"Confirmar",
 start:"Salida",startBtn:"Empezar la partida",pass:"Pasar",resign:"Abandonar",resignNo:"Continuar",resignYes:"Confirmar el abandono",
 invite:"Invitar",codes:"Códigos de invitación",copy:"Copiar",copied:"Copiado",
 fileNote:"Este archivo está abierto desde tu disco: los enlaces no funcionarán para nadie más. Envía este archivo HTML y el código: la persona lo abre, introduce el código y elige Jugar u Observar.",
 hostNote:"La partida corre en tu navegador; si te desconectas, tu adversario toma el relevo.",cGame:"Adversario",cWatch:"Espectadores",copyCode:"Copiar el código",copyLink:"Copiar el enlace",cCode:"Código",cLink:"Enlace",
 sounds:"Sonidos",moves:"Jugadas",
 noSpect:"Ningún espectador",you:"Tú",p1:"Jugador 1",p2:"Jugador 2",
 codeEmpty:"Escribe o pega primero el código recibido.",codeShort:"Este código es demasiado corto: comprueba que esté completo.",codeLong:"Este código es demasiado largo: compruébalo.",codeBad:"Este código no corresponde a ningún juego del sitio.",
 noPeer:"La biblioteca de conexión no se ha podido cargar: comprueba tu acceso a Internet y recarga la página.",
 st_open:"Abriendo la mesa…",st_lostMm:"Contacto perdido con el servicio de conexión, reconectando…",st_noMm:"Sin conexión con el servicio de conexión. Comprueba tu acceso a Internet.",
 st_conn:"Conectando con la mesa…",st_netBad:"Esta red (hotel, empresa…) bloquea las partidas en línea: usa datos móviles o comparte conexión.",st_netFail:"No hay enlace con el otro dispositivo: su red (hotel, empresa…) probablemente bloquea las partidas en línea. Los datos móviles o compartir conexión lo resuelven.",st_none:"Ninguna partida responde a este código.",retry:"Reintentar",st_nack:"Jugada rechazada: la posición ha cambiado. Vuelve a jugar.",st_noHost2:"Sin conexión con la mesa por ahora: vuelve a intentarlo en un momento.",
 t_refused:"Ya hay dos jugadores en esta partida.",watchThis:"Observar esta partida",t_dup:"Esta partida está abierta en otra pestaña.",seat_ask:"Alguien quiere ocupar el puesto de {n} desde otro dispositivo.",seat_wait:"Este puesto está ocupado en otro dispositivo: {n} tiene que aceptar que lo retomes. Esperando su respuesta…",seat_no:"Tu adversario no ha aceptado que retomes este puesto.",seat_gone:"El jugador de este puesto ha vuelto: la solicitud se ha cancelado.",
 draw:"Tablas: {why}.",youWin:"Ganas: {why}.",wins:"{n} gana: {why}.",drawQ:"Tablas.",youWinQ:"Ganas.",winsQ:"{n} gana.",st_waitOpp:"Esperando a tu adversario: envíale el código de la partida.",
 st_pausedHost:"{n} no responde. Los relojes están parados hasta que vuelva.",st_pausedGuest:"Tu adversario no responde, reconectando… Los relojes están parados.",st_lostWatch:"La mesa no responde, nuevo intento…",st_pausedWatch:"Un jugador está desconectado. Los relojes están parados.",
 st_waitBoth:"Esperando a que los dos jugadores empiecen.",st_waitClick:"Esperando a que {n} pulse Empezar la partida.",st_bothHere:"Los dos jugadores están aquí. Pulsad Empezar la partida, cada uno por su lado.",
 
 w_time:"tiempo agotado",w_resign:"abandono",w_agree:"acuerdo mutuo",w_rep:"la misma posición ha vuelto por cuarta vez",rep_ask:"Habéis repetido la misma posición tres veces. ¿Queréis proponer tablas?",rep_warn:"Si la posición vuelve otra vez, las tablas serán obligatorias.",rep_no:"Continuar",playGo:"Jugar",analyse:"Analizar",haveInvite:"Tengo un código de invitación",modeOpt:"Modo de juego",a_free:"Nuevo análisis",a_freeTxt:"Los dos bandos en esta pantalla: vuelta atrás, variantes, sugerencias.",a_freeTxtN:"Los dos bandos en esta pantalla: vuelta atrás, variantes.",a_load:"Cargar una partida",a_loadTxt:"Un archivo SGF: una partida terminada para repasarla, o sin terminar para continuarla.",sgfFile:"Archivo SGF",sgfLoadBtn:"Cargar la partida",sgfNoFile:"Elige primero un archivo.",editName:"Pulsa para cambiar el nombre",m_table:"Mochalunt · mesa {k} / {n} · {g}",m_score:"{a} {x} – {y} {b}",mq_p1:"primero",mq_p2:"segundo",m_plays:"{n} juega {s}",mq_1s:"juegas la apertura",mq_2s:"decides si intercambiar o no",sf_clicked:"{n} ha pulsado Empezar la partida.",sf_waitOpp:"Esperando a tu adversario",sf_waitPl:"Esperando a los jugadores",sf_choosing:"{n} elige su sitio…",sf_go:"La partida empieza",mq_q:"¿Quieres jugar primero o segundo?",mq_1:"Primero",mq_2:"Segundo",m_choosing:"{n} elige su sitio.",m_waitOpp:"Esperando a tu adversario en esta mesa.",m_chooseYou:"Te toca elegir tu sitio en esta mesa.",m_next:"Ir a la mesa siguiente",m_follow:"Seguir en la mesa siguiente",m_result:"Ver el resultado del encuentro",m_live:"en curso",m_drawn:"tablas",m_won:"{n} gana",m_lgWin:"Mesa {k}: gana {n}.",m_lgDraw:"Mesa {k}: tablas.",m_unknown:"Este encuentro ya no existe.",spectator:"Espectador",options:"Opciones",drawOffer:"Proponer tablas",drawWait:"Tablas propuestas: esperando la respuesta de {n}.",drawNo:"{n} rechaza las tablas.",drawAsk:"{n} propone tablas.",w_bad:"jugada ilegible",coords:"Coordenadas",
 sgfExport:"Exportar la partida (SGF)",sgfBusy:"Exportando…",sgfDone:"Archivo SGF guardado ✓",
 sgfBad:"Archivo SGF ilegible.",sgfOther:"Este archivo es una partida de otro juego ({g}).",sgfMove:"Archivo SGF: la jugada {n} no es legal.",
 an_title:"Mesa de análisis",an_none:"Nadie tiene el control: el primero que juegue una jugada o se mueva por las jugadas lo toma.",an_you:"Tienes el control.",an_by:"{n} tiene el control.",
 an_asked:"Has pedido el control a {n}.",an_reqAsk:"{n} pide el control.",an_give:"Dar el control",an_giveS:"Dar",an_giveTo:"Dar el control a {n}",
 an_ask:"Pedir el control",an_unask:"Anular la petición",an_take:"Recuperar el control",an_takeFree:"Tomar el control",an_drop:"Soltar el control",
 an_free:"Estás recorriendo las jugadas por tu cuenta; {n} tiene el control.",an_freeN:"Estás recorriendo las jugadas por tu cuenta; nadie tiene el control.",an_priv:"Variante privada, solo tú la ves; {n} tiene el control.",an_privN:"Variante privada, solo tú la ves; nadie tiene el control.",an_privT:"Jugada privada: solo tú la ves",an_live:"Volver al directo",an_taken:"{n} ha recuperado el control.",
 an_owner:"propietario",an_ctlTag:"tiene el control",an_reqTag:"pide el control",an_youTag:"tú",
 an_invite:"Invitar a analizar",an_open:"Abrir la mesa de análisis",an_openTxt:"Quienes reciban el enlace se unen a este análisis y lo siguen en directo; tú conservas el control y puedes dárselo. La mesa vive en tu navegador: se cierra si la abandonas.",an_openTxtS:"Quienes reciban el enlace, o a quienes invites, se unen a este análisis y lo siguen en directo; tú conservas el control y puedes dárselo. Hace falta una cuenta; la mesa la lleva el servidor de partidas.",
 lg_ctl:"{n} tiene el control del tablero.",lg_ctlA:"Un observador anónimo tiene el control del tablero.",lg_ctlNone:"Ya nadie tiene el control del tablero.",
 an_vInv:"🎙 Invitar al chat de voz",an_vPick:"Elige a quién invitar:",an_vCall:"Invitar",an_vCallTo:"Invitar a {n} al chat de voz",an_busy:"en llamada",an_vBusy:"{n} ya está en una llamada.",vNoAns:"{n} no ha respondido.",vRule:"Voz cortada: la partida vuelve a empezar, solo hablan los jugadores.",vGone:"{n} ha dejado la mesa: la voz no ha arrancado."
}};
// the texts of the game server's tables and of the account (the shared ones above take them in)
Object.assign(I18C.fr,{srv_conn:"Connexion au serveur de parties…",srv_down:"Serveur de parties indisponible. Nouvel essai en cours…",srv_back:"Le serveur de parties répond de nouveau.",srv_ai:"Jouer contre l'ordinateur",
  srv_lost:"Connexion au serveur perdue, nouvel essai… Les pendules sont arrêtées.",srv_downA:"Connexion au serveur perdue, nouvel essai…",srv_sgf:" Vous pouvez exporter la partie (SGF) dans ⋯.",
  srv_version:"Cette page n'est pas à jour pour le serveur de parties : rechargez-la.",srv_reload:"Recharger",srv_ailleurs:"Cette partie est maintenant ouverte sur un autre appareil ou dans un autre onglet.",srv_here:"Reprendre ici",
  srv_refused:"Le créateur de la table a refusé que vous vous asseyiez.",srv_fermee:"Le créateur a fermé cette table.",srv_prive:"Table privée : on ne l'observe qu'avec son lien d'observation.",
  srv_priveIn:"Table privée : connectez-vous pour vous y asseoir, ou ouvrez son lien d'observation.",srv_gone:"Cette table n'existe plus.",srv_err:"Le serveur de parties refuse cette table ({e}).",srv_tropVite:"Trop de tables ouvertes en peu de temps : réessayez dans une minute.",
  srv_noName:"compte effacé",srv_refuse:"Refuser cette personne",srv_close:"Fermer la table",srv_closeQ:"Fermer cette table ? Le lien ne mènera plus à rien.",srv_s:"{s} s",srv_min:"{m} min",
  aPriv:"Partie privée",cPriv:"Table privée",cPrivTxt:"Une table privée ne se rejoint que par son lien ; on ne l'observe qu'avec le lien d'observation.",
  ab_away:"{n} est absent.",ab_clock:" Sa pendule est arrêtée.",ab_relance:"Relancer sa pendule",ab_relanceIn:" Relancer sa pendule : possible dans {t}.",ab_relanced:" Sa pendule tourne : s'il ne revient pas, il perd au temps.",
  ab_ajourner:"Ajourner",ab_ajournerIn:" Ajourner : possible dans {t}.",ab_reclamer:"Réclamer la victoire",ab_reclamerAt:" Victoire réclamable à partir du {d}.",
  ab_ajournee:"Partie ajournée : elle reprendra quand les deux joueurs seront revenus à la table.",
  lg_relance:"{n} a relancé la pendule de son adversaire absent.",lg_ajourne:"{n} a ajourné la partie.",lg_reprise:"Les deux joueurs sont de retour : la partie reprend.",
  w_claim:"victoire réclamée après l'absence de l'adversaire",w_abandon:"partie close après 7 jours sans joueur",w_efface:"compte effacé",w_arret:"partie arrêtée par un organisateur",w_stop:"partie arrêtée",
  rf_salleEmpty:"Pas de table de ce jeu pour l'instant.",rf_wait1:"1 table attend",rf_waitN:"{n} tables attendent",rf_lvSimple:"Pour découvrir : niveaux 0 à {b}. Le plus fort : niveau {n}.",rf_lvMore:"Le détail des niveaux",rf_later:"Plus tard",rf_waits:"{n} vous attend à {g}, {tc}.",
  ac_need:"Il faut un compte pour jouer en ligne (pas pour observer).",ac_as:"Connecté : {n}",ac_open:"Se connecter ou créer un compte",ac_out:"Se déconnecter",ac_loginT:"Se connecter",ac_createT:"Créer un compte",
  ac_why_create:"Pour créer une table, il faut un compte.",ac_why_sit:"Pour vous asseoir à cette table, connectez-vous. Sans compte, vous pouvez l'observer.",ac_why_chat:"Pour écrire, connectez-vous.",ac_why_an:"Pour ouvrir une table d'analyse, il faut un compte.",
  ac_nom:"Nom",ac_nomMail:"Nom ou e-mail",ac_nomTxt:"Le nom (3 à 24 caractères : lettres, chiffres, tiret, espaces) est celui que les autres verront.",ac_mdp:"Mot de passe",ac_mail:"E-mail (facultatif)",
  ac_mailTxt:"L'e-mail sert seulement à retrouver le compte : sans lui, un mot de passe oublié fait perdre le compte.",ac_goLogin:"Se connecter",ac_goCreate:"Créer le compte",ac_toCreate:"Créer un compte",ac_toLogin:"J'ai déjà un compte",
  ac_forgot:"Mot de passe oublié ?",ac_forgotNom:"Écrivez d'abord le nom du compte (ou son e-mail).",ac_forgotSent:"Si ce compte a un e-mail, un lien vient d'y partir (valable une heure).",ac_data:"Ce que le site garde",ac_watch:"Observer sans compte",ac_chat:"Se connecter pour écrire",
  ace_vide:"Écrivez le nom et le mot de passe.",ace_nom_invalide:"Nom refusé : 3 à 24 caractères, lettres, chiffres, tiret ou espaces.",ace_nom_pris:"Ce nom est déjà pris.",ace_mdp_court:"Mot de passe trop court : 8 caractères au moins.",ace_mdp_long:"Mot de passe trop long.",
  ace_email_invalide:"Adresse e-mail invalide.",ace_trop_de_comptes:"Trop de comptes créés depuis cette adresse : réessayez dans une heure.",ace_identifiants:"Nom, e-mail ou mot de passe incorrect.",ace_attente:"Trop d'essais ratés : réessayez dans {m} min.",
  ace_bloque:"Ce compte est bloqué.",ace_reseau:"Le serveur de parties ne répond pas.",ace_autre:"Refus du serveur ({e}).",
  te_trop_de_tables:"Vous avez déjà 3 tables qui attendent un adversaire.",te_trop_d_analyses:"30 tables d'analyse par heure au plus : réessayez plus tard.",te_muet:"Vous ne pouvez pas écrire jusqu'au {d}.",te_trop_vite:"Trop vite : attendez un instant (un message par seconde au plus).",te_trop_tot:"Pas encore possible.",
  te_adversaire_present:"Votre adversaire est revenu.",te_adversaire_absent:"Votre adversaire n'est pas là.",te_interdit:"Seuls les joueurs peuvent demander le contrôle du plateau.",te_pas_la_main:"Quelqu'un d'autre a le contrôle du plateau.",
  te_deja_commencee:"La partie a déjà commencé.",te_cadence:"Cadence refusée par le serveur.",te_regles:"Règles refusées par le serveur.",te_autre:"Refusé par le serveur ({e}).",
  te_absent:"Cette personne n'est plus à la table.",te_ailleurs:"Cette partie est maintenant ouverte sur un autre appareil ou dans un autre onglet.",te_ajournee:"La partie est ajournée.",te_arbre:"Analyse refusée par le serveur (trop grande, ou illisible).",te_compte_inconnu:"Aucun compte ne porte ce nom.",te_compte_requis:"Il faut un compte : connectez-vous.",te_coup_decale:"Ce coup arrive trop tard : la partie a avancé.",te_coup_illegal:"Coup refusé : il n'est pas permis ici.",te_coup_invalide:"Coup refusé par le serveur.",te_deja:"C'est déjà fait.",te_introuvable:"Introuvable : cette partie n'existe plus, ou vous ne pouvez pas la voir.",te_jeu_inconnu:"Ce jeu n'est pas encore sur le serveur de parties.",te_lien_spectateur:"Ce lien sert à observer : pour jouer, il faut le lien des joueurs.",te_match:"Pas possible dans un match Mochalunt.",te_match_inconnu:"Ce match n'existe pas, ou plus.",te_non_connecte:"Vous n'êtes plus connecté : reconnectez-vous.",te_nulle_impossible:"La nulle n'est pas possible pour l'instant.",te_pas_a_la_table:"Vous n'êtes plus à cette table : rechargez la page.",te_pas_assis:"Vous n'êtes pas assis à cette table.",te_pas_choisi:"Il faut d'abord choisir sa place.",te_pas_d_analyse:"Pas de table d'analyse ici.",te_pas_de_match:"Cette table n'est pas celle d'un match.",te_pas_de_place:"Plus de place libre à cette table.",te_pas_en_jeu:"La partie n'est pas en cours.",te_pas_finie:"La partie n'est pas finie.",te_pas_toi:"Ce n'est pas à vous de le faire.",te_pas_ton_tour:"Ce n'est pas votre tour.",te_personne:"Personne en face.",te_place_prise:"Cette place vient d'être prise.",te_prive:"Table privée : on ne l'observe qu'avec son lien d'observation.",te_proprio:"Le créateur de la table ne peut pas se lever ; il peut la fermer.",te_proprio_seul:"Seul le créateur de la table peut le faire.",te_protocole:"Cette page n'est plus à jour : rechargez-la.",te_refuse:"Le créateur de la table a refusé que vous vous asseyiez.",te_sans_pendule:"Partie sans pendule : rien à relancer.",te_serveur:"Erreur du serveur de parties : réessayez.",te_soi_meme:"C'est votre propre compte.",te_table_inconnue:"Cette table n'existe plus.",te_trop_d_invitations:"20 invitations par jour au plus : réessayez demain.",te_version:"Cette page n'est pas à jour pour le serveur de parties : rechargez-la.",te_vide:"Message vide.",te_vocal_ferme:"Pas de vocal sur ce serveur.",te_vocal_interdit:"Vocal impossible ici : pendant une partie, seuls les deux joueurs se parlent."});
Object.assign(I18C.en,{srv_conn:"Connecting to the game server…",srv_down:"Game server unavailable. Trying again…",srv_back:"The game server is answering again.",srv_ai:"Play the computer",
  srv_lost:"Connection to the server lost, trying again… The clocks are stopped.",srv_downA:"Connection to the server lost, trying again…",srv_sgf:" You can export the game (SGF) under ⋯.",
  srv_version:"This page is out of date for the game server: reload it.",srv_reload:"Reload",srv_ailleurs:"This game is now open on another device or in another tab.",srv_here:"Continue here",
  srv_refused:"The table's creator declined to let you sit.",srv_fermee:"The creator closed this table.",srv_prive:"Private table: it can only be watched with its spectators' link.",
  srv_priveIn:"Private table: sign in to sit at it, or open its spectators' link.",srv_gone:"This table no longer exists.",srv_err:"The game server refuses this table ({e}).",srv_tropVite:"Too many tables opened in a short time: try again in a minute.",
  srv_noName:"deleted account",srv_refuse:"Decline this person",srv_close:"Close the table",srv_closeQ:"Close this table? Its link will lead nowhere.",srv_s:"{s} s",srv_min:"{m} min",
  aPriv:"Private game",cPriv:"Private table",cPrivTxt:"A private table is joined only by its link, and watched only with its spectators' link.",
  ab_away:"{n} is away.",ab_clock:" Their clock is stopped.",ab_relance:"Restart their clock",ab_relanceIn:" Restart their clock: possible in {t}.",ab_relanced:" Their clock is running: if they do not come back, they lose on time.",
  ab_ajourner:"Adjourn",ab_ajournerIn:" Adjourn: possible in {t}.",ab_reclamer:"Claim the win",ab_reclamerAt:" The win can be claimed from {d}.",
  ab_ajournee:"Game adjourned: it will resume when both players are back at the table.",
  lg_relance:"{n} restarted the absent opponent's clock.",lg_ajourne:"{n} adjourned the game.",lg_reprise:"Both players are back: the game resumes.",
  w_claim:"win claimed after the opponent's absence",w_abandon:"game closed after 7 days without a player",w_efface:"account deleted",w_arret:"game stopped by an organiser",w_stop:"game stopped",
  rf_salleEmpty:"No table of this game right now.",rf_wait1:"1 table waiting",rf_waitN:"{n} tables waiting",rf_lvSimple:"To discover: levels 0 to {b}. The strongest: level {n}.",rf_lvMore:"The levels in detail",rf_later:"Later",rf_waits:"{n} is waiting for you at {g}, {tc}.",
  ac_need:"You need an account to play online (not to watch).",ac_as:"Signed in: {n}",ac_open:"Sign in or create an account",ac_out:"Sign out",ac_loginT:"Sign in",ac_createT:"Create an account",
  ac_why_create:"Creating a table needs an account.",ac_why_sit:"To sit at this table, sign in. Without an account, you can watch it.",ac_why_chat:"To write, sign in.",ac_why_an:"Opening a table of analysis needs an account.",
  ac_nom:"Name",ac_nomMail:"Name or email",ac_nomTxt:"The name (3 to 24 characters: letters, digits, hyphen, spaces) is the one the others will see.",ac_mdp:"Password",ac_mail:"Email (optional)",
  ac_mailTxt:"The email is only used to recover the account: without it, a forgotten password loses the account.",ac_goLogin:"Sign in",ac_goCreate:"Create the account",ac_toCreate:"Create an account",ac_toLogin:"I already have an account",
  ac_forgot:"Forgot your password?",ac_forgotNom:"First write the account's name (or its email).",ac_forgotSent:"If this account has an email, a link has just been sent to it (valid for one hour).",ac_data:"What the site keeps",ac_watch:"Watch without an account",ac_chat:"Sign in to write",
  ace_vide:"Write the name and the password.",ace_nom_invalide:"Name refused: 3 to 24 characters, letters, digits, hyphen or spaces.",ace_nom_pris:"This name is already taken.",ace_mdp_court:"Password too short: 8 characters at least.",ace_mdp_long:"Password too long.",
  ace_email_invalide:"Invalid email address.",ace_trop_de_comptes:"Too many accounts created from this address: try again in an hour.",ace_identifiants:"Wrong name, email or password.",ace_attente:"Too many failed attempts: try again in {m} min.",
  ace_bloque:"This account is blocked.",ace_reseau:"The game server is not answering.",ace_autre:"Refused by the server ({e}).",
  te_trop_de_tables:"You already have 3 tables waiting for an opponent.",te_trop_d_analyses:"30 analysis tables an hour at most: try again later.",te_muet:"You cannot write until {d}.",te_trop_vite:"Too fast: wait a moment (one message per second at most).",te_trop_tot:"Not possible yet.",
  te_adversaire_present:"Your opponent is back.",te_adversaire_absent:"Your opponent is not there.",te_interdit:"Only the players may ask for control of the board.",te_pas_la_main:"Someone else has control of the board.",
  te_deja_commencee:"The game has already begun.",te_cadence:"Time control refused by the server.",te_regles:"Rules refused by the server.",te_autre:"Refused by the server ({e}).",
  te_absent:"That person is no longer at the table.",te_ailleurs:"This game is now open on another device or in another tab.",te_ajournee:"The game is adjourned.",te_arbre:"Analysis refused by the server (too large, or unreadable).",te_compte_inconnu:"No account has this name.",te_compte_requis:"You need an account: sign in.",te_coup_decale:"This move came too late: the game has moved on.",te_coup_illegal:"Move refused: it is not allowed here.",te_coup_invalide:"Move refused by the server.",te_deja:"Already done.",te_introuvable:"Not found: this game no longer exists, or you cannot see it.",te_jeu_inconnu:"This game is not on the game server yet.",te_lien_spectateur:"This link is for watching: to play, you need the players' link.",te_match:"Not possible in a Mochalunt match.",te_match_inconnu:"This match does not exist, or no longer.",te_non_connecte:"You are no longer signed in: sign in again.",te_nulle_impossible:"A draw is not possible right now.",te_pas_a_la_table:"You are no longer at this table: reload the page.",te_pas_assis:"You are not seated at this table.",te_pas_choisi:"The seat must be chosen first.",te_pas_d_analyse:"There is no analysis table here.",te_pas_de_match:"This table is not part of a match.",te_pas_de_place:"No free seat left at this table.",te_pas_en_jeu:"The game is not in progress.",te_pas_finie:"The game is not over.",te_pas_toi:"It is not up to you.",te_pas_ton_tour:"It is not your turn.",te_personne:"Nobody is sitting opposite.",te_place_prise:"This seat has just been taken.",te_prive:"Private table: it can only be watched with its spectator link.",te_proprio:"The table's creator cannot stand up; they can close it.",te_proprio_seul:"Only the table's creator can do that.",te_protocole:"This page is out of date: reload it.",te_refuse:"The table's creator declined to let you sit.",te_sans_pendule:"Game without a clock: nothing to restart.",te_serveur:"Game server error: try again.",te_soi_meme:"That is your own account.",te_table_inconnue:"This table no longer exists.",te_trop_d_invitations:"20 invitations a day at most: try again tomorrow.",te_version:"This page is out of date for the game server: reload it.",te_vide:"Empty message.",te_vocal_ferme:"No voice on this server.",te_vocal_interdit:"Voice not possible here: during a game, only the two players talk."});
Object.assign(I18C.es,{srv_conn:"Conectando con el servidor de partidas…",srv_down:"Servidor de partidas no disponible. Reintentando…",srv_back:"El servidor de partidas vuelve a responder.",srv_ai:"Jugar contra el ordenador",
  srv_lost:"Conexión con el servidor perdida, reintentando… Los relojes están parados.",srv_downA:"Conexión con el servidor perdida, reintentando…",srv_sgf:" Puedes exportar la partida (SGF) en ⋯.",
  srv_version:"Esta página no está al día para el servidor de partidas: recárgala.",srv_reload:"Recargar",srv_ailleurs:"Esta partida está abierta ahora en otro dispositivo o en otra pestaña.",srv_here:"Seguir aquí",
  srv_refused:"El creador de la mesa no ha aceptado que te sientes.",srv_fermee:"El creador ha cerrado esta mesa.",srv_prive:"Mesa privada: solo se observa con su enlace de espectadores.",
  srv_priveIn:"Mesa privada: inicia sesión para sentarte, o abre su enlace de espectadores.",srv_gone:"Esta mesa ya no existe.",srv_err:"El servidor de partidas rechaza esta mesa ({e}).",srv_tropVite:"Demasiadas mesas abiertas en poco tiempo: vuelve a intentarlo dentro de un minuto.",
  srv_noName:"cuenta borrada",srv_refuse:"Rechazar a esta persona",srv_close:"Cerrar la mesa",srv_closeQ:"¿Cerrar esta mesa? Su enlace ya no llevará a nada.",srv_s:"{s} s",srv_min:"{m} min",
  aPriv:"Partida privada",cPriv:"Mesa privada",cPrivTxt:"A una mesa privada solo se entra con su enlace, y solo se observa con el enlace de espectadores.",
  ab_away:"{n} está ausente.",ab_clock:" Su reloj está parado.",ab_relance:"Relanzar su reloj",ab_relanceIn:" Relanzar su reloj: posible dentro de {t}.",ab_relanced:" Su reloj corre: si no vuelve, pierde por tiempo.",
  ab_ajourner:"Aplazar",ab_ajournerIn:" Aplazar: posible dentro de {t}.",ab_reclamer:"Reclamar la victoria",ab_reclamerAt:" Podrás reclamar la victoria a partir del {d}.",
  ab_ajournee:"Partida aplazada: se reanudará cuando los dos jugadores vuelvan a la mesa.",
  lg_relance:"{n} ha relanzado el reloj de su adversario ausente.",lg_ajourne:"{n} ha aplazado la partida.",lg_reprise:"Los dos jugadores han vuelto: la partida se reanuda.",
  w_claim:"victoria reclamada tras la ausencia del adversario",w_abandon:"partida cerrada tras 7 días sin jugadores",w_efface:"cuenta borrada",w_arret:"partida detenida por un organizador",w_stop:"partida detenida",
  rf_salleEmpty:"Ninguna mesa de este juego por ahora.",rf_wait1:"1 mesa espera",rf_waitN:"{n} mesas esperan",rf_lvSimple:"Para descubrir: niveles 0 a {b}. El más fuerte: nivel {n}.",rf_lvMore:"Los niveles en detalle",rf_later:"Más tarde",rf_waits:"{n} te espera en {g}, {tc}.",
  ac_need:"Hace falta una cuenta para jugar en línea (no para observar).",ac_as:"Sesión iniciada: {n}",ac_open:"Iniciar sesión o crear una cuenta",ac_out:"Cerrar sesión",ac_loginT:"Iniciar sesión",ac_createT:"Crear una cuenta",
  ac_why_create:"Para crear una mesa hace falta una cuenta.",ac_why_sit:"Para sentarte en esta mesa, inicia sesión. Sin cuenta, puedes observarla.",ac_why_chat:"Para escribir, inicia sesión.",ac_why_an:"Para abrir una mesa de análisis hace falta una cuenta.",
  ac_nom:"Nombre",ac_nomMail:"Nombre o correo",ac_nomTxt:"El nombre (de 3 a 24 caracteres: letras, cifras, guion, espacios) es el que verán los demás.",ac_mdp:"Contraseña",ac_mail:"Correo (opcional)",
  ac_mailTxt:"El correo solo sirve para recuperar la cuenta: sin él, olvidar la contraseña hace perder la cuenta.",ac_goLogin:"Iniciar sesión",ac_goCreate:"Crear la cuenta",ac_toCreate:"Crear una cuenta",ac_toLogin:"Ya tengo una cuenta",
  ac_forgot:"¿Has olvidado la contraseña?",ac_forgotNom:"Escribe primero el nombre de la cuenta (o su correo).",ac_forgotSent:"Si esta cuenta tiene correo, se acaba de enviar un enlace (válido una hora).",ac_data:"Lo que guarda el sitio",ac_watch:"Observar sin cuenta",ac_chat:"Inicia sesión para escribir",
  ace_vide:"Escribe el nombre y la contraseña.",ace_nom_invalide:"Nombre rechazado: de 3 a 24 caracteres, letras, cifras, guion o espacios.",ace_nom_pris:"Este nombre ya está cogido.",ace_mdp_court:"Contraseña demasiado corta: 8 caracteres como mínimo.",ace_mdp_long:"Contraseña demasiado larga.",
  ace_email_invalide:"Correo no válido.",ace_trop_de_comptes:"Demasiadas cuentas creadas desde esta dirección: vuelve a intentarlo dentro de una hora.",ace_identifiants:"Nombre, correo o contraseña incorrectos.",ace_attente:"Demasiados intentos fallidos: vuelve a intentarlo dentro de {m} min.",
  ace_bloque:"Esta cuenta está bloqueada.",ace_reseau:"El servidor de partidas no responde.",ace_autre:"Rechazado por el servidor ({e}).",
  te_trop_de_tables:"Ya tienes 3 mesas esperando a un adversario.",te_trop_d_analyses:"30 mesas de análisis por hora como máximo: vuelve a intentarlo más tarde.",te_muet:"No puedes escribir hasta el {d}.",te_trop_vite:"Demasiado rápido: espera un momento (un mensaje por segundo como máximo).",te_trop_tot:"Todavía no es posible.",
  te_adversaire_present:"Tu adversario ha vuelto.",te_adversaire_absent:"Tu adversario no está.",te_interdit:"Solo los jugadores pueden pedir el control del tablero.",te_pas_la_main:"Otra persona tiene el control del tablero.",
  te_deja_commencee:"La partida ya ha empezado.",te_cadence:"Ritmo de juego rechazado por el servidor.",te_regles:"Reglas rechazadas por el servidor.",te_autre:"Rechazado por el servidor ({e}).",
  te_absent:"Esa persona ya no está en la mesa.",te_ailleurs:"Esta partida está abierta ahora en otro dispositivo o en otra pestaña.",te_ajournee:"La partida está aplazada.",te_arbre:"Análisis rechazado por el servidor (demasiado grande, o ilegible).",te_compte_inconnu:"Ninguna cuenta tiene este nombre.",te_compte_requis:"Hace falta una cuenta: inicia sesión.",te_coup_decale:"Esta jugada llega tarde: la partida ha avanzado.",te_coup_illegal:"Jugada rechazada: no está permitida aquí.",te_coup_invalide:"Jugada rechazada por el servidor.",te_deja:"Ya está hecho.",te_introuvable:"No encontrada: esta partida ya no existe, o no puedes verla.",te_jeu_inconnu:"Este juego aún no está en el servidor de partidas.",te_lien_spectateur:"Este enlace sirve para observar: para jugar, hace falta el enlace de los jugadores.",te_match:"No es posible en un match Mochalunt.",te_match_inconnu:"Este match no existe, o ya no.",te_non_connecte:"Ya no tienes la sesión iniciada: vuelve a iniciarla.",te_nulle_impossible:"Las tablas no son posibles por ahora.",te_pas_a_la_table:"Ya no estás en esta mesa: recarga la página.",te_pas_assis:"No estás sentado en esta mesa.",te_pas_choisi:"Primero hay que elegir el sitio.",te_pas_d_analyse:"Aquí no hay mesa de análisis.",te_pas_de_match:"Esta mesa no es de un match.",te_pas_de_place:"Ya no queda sitio libre en esta mesa.",te_pas_en_jeu:"La partida no está en curso.",te_pas_finie:"La partida no ha terminado.",te_pas_toi:"No te toca a ti hacerlo.",te_pas_ton_tour:"No es tu turno.",te_personne:"No hay nadie enfrente.",te_place_prise:"Este sitio acaba de ocuparse.",te_prive:"Mesa privada: solo se observa con su enlace de observación.",te_proprio:"Quien creó la mesa no puede levantarse; puede cerrarla.",te_proprio_seul:"Solo quien creó la mesa puede hacerlo.",te_protocole:"Esta página no está al día: recárgala.",te_refuse:"Quien creó la mesa no ha aceptado que te sientes.",te_sans_pendule:"Partida sin reloj: nada que relanzar.",te_serveur:"Error del servidor de partidas: vuelve a intentarlo.",te_soi_meme:"Es tu propia cuenta.",te_table_inconnue:"Esta mesa ya no existe.",te_trop_d_invitations:"20 invitaciones al día como máximo: vuelve a intentarlo mañana.",te_version:"Esta página no está al día para el servidor de partidas: recárgala.",te_vide:"Mensaje vacío.",te_vocal_ferme:"No hay voz en este servidor.",te_vocal_interdit:"Voz imposible aquí: durante una partida, solo hablan los dos jugadores."});
let I18N=I18C;
let lang=(()=>{try{return JSON.parse(localStorage.getItem('games-lang'))||JSON.parse(localStorage.getItem('volo-lang'));}catch(e){return null;}})()||(l=>l.startsWith('fr')?'fr':l.startsWith('es')?'es':'en')((navigator.language||'fr').toLowerCase());
// a text of the server version (key+'S') when this address has a game server (SRV, below), else the text of before
function tS(k,v){try{if(SRV.url&&I18N.en[k+'S']!==undefined)return t(k+'S',v);}catch(e){}return t(k,v);}
function t(k,v){let s=I18N[lang][k];if(s===undefined)s=I18N.en[k];if(s===undefined)return k;if(v)s=s.replace(/\{(\w+)\}/g,(m,n)=>v[n]!==undefined?v[n]:m);return s;}
const tcLabel=x=>x.id==='none'?t('tc_none'):t('tc_fmt',{m:x.base/60e3,s:x.inc/1e3});
const K=s=>GAME.id+'-'+s;   // this game's localStorage keys
// The computer's levels (decisions of 15.11.2026): named by their place in GAME.levels, never by a text of the page
const lvKeys=()=>Object.keys(GAME.levels||{});
function lvName(k){const L=lvKeys(),i=L.indexOf(k);if(i<0)return k;const o=GAME.levels[k];
  return t(o&&o.random?'lv_rand':i===L.length-1&&L.length>1?'lv_top':'lv_n',{n:i});}
function lvDefault(){const L=lvKeys();return GAME.levels[GAME.levelDefault]?GAME.levelDefault:L[Math.round((L.length-1)/3)];}
const lvKey=()=>K('level');   // an unknown key (a level removed): back to the default (no engine versions since 21.11.2026)
const engTxt=()=>t('eng_line',{e:GAME.engine[lang]||GAME.engine.en});
// (the engine's kind is not shown in the page any more, only in « Signaler un défaut »: reportMail)
// the help text of « Ordinateur »: how many levels, then what they do, runs of the same kind put together
function aiHelp(){const L=lvKeys(),n=L.length,nf=x=>typeof x==='number'?x.toLocaleString(lang==='en'?'en-US':lang==='es'?'es-ES':'fr-FR'):x;
  const G=[];L.forEach((k,i)=>{const o=GAME.levels[k],d=o.random?['lvd_rand']:GAME.levelDesc?GAME.levelDesc(o)||['']:[''];const g=G[G.length-1];
    if(g&&g.k===d[0]&&d[0]&&!g.x&&!d[2]){g.b=i;if(d.length>1)g.v.push(d[1]);}else G.push({k:d[0],a:i,b:i,v:d.length>1?[d[1]]:[],x:d[2]});});
  const parts=G.filter(g=>g.k).map(g=>{const v=[...new Set(g.v)].sort((a,b)=>a-b).map(nf),r=v.length>3?t('lv_rg',{a:v[0],b:v[v.length-1]}):v.length>1?v.slice(0,-1).join(', ')+t('lv_and')+v[v.length-1]:v.join('');   // up to three values listed, more as a range
    const l=g.a===g.b?t('lv_one',{a:g.a}):g.b===g.a+1?t('lv_two',{a:g.a,b:g.b}):t('lv_run',{a:g.a,b:g.b});
    const x={};for(const j in g.x||{})x[j]=nf(g.x[j]);return t('lv_grp',{l,d:t(g.k,{n:r,...x})});});
  const more=I18N[lang].m_aiMore||I18N.en.m_aiMore;
  return [t('lv_cnt',{n,m:n-1})+(parts.length?' '+parts.join(t('lv_sep')).replace(/^./,c=>c.toUpperCase())+'.':''),more].filter(Boolean).join(' ');}
function applyStatic(){document.documentElement.lang=lang;document.title=t('title');if($('ttl'))$('ttl').textContent=t('title');if(typeof WH!=='undefined')WH.gameName(t('title'));
  document.querySelectorAll('[data-i18n]').forEach(e=>{e.textContent=tS(e.dataset.i18n);});
  document.querySelectorAll('[data-i18n-t]').forEach(e=>{e.title=t(e.dataset.i18nT);e.setAttribute('aria-label',e.title);});
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang?'true':'false'));
  // the rules, and after them the button that opens « Comment jouer » again (GAME.howto)
  const RU=htOn()?t('rules').replace(/<\/ul>(?![\s\S]*<\/ul>)/,'</ul><p class="htopen"><button type="button" class="htbtn">'+t('ht_title')+'</button></p>'):t('rules');
  $('rules').innerHTML=RU;if($('rulesHome'))$('rulesHome').innerHTML=RU.replace(/ \(<span class="\w+State"><\/span>\)/g,'');   // home: the same rules, without « (on in this game) »
  tcFill('cTc',K('tc'),20,10);
  // face to face: its own time control, no clock by default
  tcFill('fTc',K('local-tc'),'none',10);
  if(GAME.levels)for(const id of ['aLevel','gLevel']){const s=$(id);if(!s)continue;s.innerHTML=Object.keys(GAME.levels).map(k=>`<option value="${k}">${lvName(k)}</option>`).join('');s.value=level;}
  if(GAME.applyStatic)GAME.applyStatic();
  if($('modeTxt')&&!$('modeTxt').hidden&&$('modeSel')&&$('modeSel').value==='ai'&&GAME.levels){$('modeTxt').textContent=lvSimple();lvMore(true);}   // against the computer: the levels' text (homeStep), in the new language
  if(SV.on)saveRender();mTexts();}
let level=null;
// Nickname shared by all the games (games-name), with this game's former key as fallback
// The name of the signed-in account (the game server), '' if none: a signed-in player is never asked for a name
// (against the computer, the nickname field is hidden and the cards show the account's name; remark of 01.12.2026)
// (before the server has answered, the account kept from the last visit: no field that shows then goes)
const acctNom=()=>{try{return (SRV.compte&&SRV.compte.nom)||(SRV.url&&LS.get(SRV_JK,'')&&(LS.get(SRV_CK,null)||{}).nom)||'';}catch(e){return '';}};
const nickGet=()=>acctNom()||LS.get('games-name','')||LS.get(K('name'),''),nickSet=v=>{LS.set('games-name',v);LS.set(K('name'),v);};
let view=null,MYID='';
const rnd=n=>{const a='abcdefghijkmnpqrstuvwxyz23456789';let s='';for(const b of crypto.getRandomValues(new Uint8Array(n)))s+=a[b%a.length];return s;};
function pickTabId(key,seed){const R=()=>{const a='abcdefghijkmnpqrstuvwxyz23456789';let s='';for(const b of crypto.getRandomValues(new Uint8Array(16)))s+=a[b%a.length];return s;};
  try{const L=localStorage,S1=sessionStorage;let id=S1.getItem(key+'-tab');
    if(!id){let ids=[];try{ids=JSON.parse(L.getItem(key+'-tabs')||'[]')||[];}catch(e){}if(!ids.length&&seed)ids=[seed];const now=Date.now();
      id=ids.slice().reverse().find(x=>now-(+L.getItem(key+'-alive-'+x)||0)>5000);
      if(!id){id=R();ids.push(id);}L.setItem(key+'-tabs',JSON.stringify(ids.filter((x,k)=>ids.indexOf(x)===k).slice(-10)));S1.setItem(key+'-tab',id);}
    const beat=()=>{try{L.setItem(key+'-alive-'+id,String(Date.now()));}catch(e){}};beat();setInterval(beat,1500);return id;}catch(e){return R();}}
function hh(t){let h=2166136261;t=String(t||'');for(let k=0;k<t.length;k++){h^=t.charCodeAt(k);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
let flip=false;   // the board is turned so that a player's own side is at the bottom (seat 1 over the network)
let memoKey='',memoVal=null;
// rules: the game or view object (its rule fields); the result (time, resignation) ends the game when the moves do not
function replay(rules,moves,result){const key=lang+'|'+JSON.stringify(GAME.rules(rules))+'|'+moves.join(',')+'|'+JSON.stringify(result);if(key===memoKey)return memoVal;
  const v=GAME.replay(rules,moves);if(!v.over&&result)v.over={w:result.winner,why:{time:'w_time',resign:'w_resign',agree:'w_agree',claim:'w_claim',abandon:'w_abandon',efface:'w_efface',arret:'w_arret'}[result.reason]||(I18N.en[result.reason]!==undefined?result.reason:'w_stop')};   // a reason the page does not know: neutral, never a resignation
  memoKey=key;memoVal=v;return v;}
const sameRules=(a,b)=>JSON.stringify(GAME.rules(a))===JSON.stringify(GAME.rules(b));
/*REGLES-SOCLE*/   // up to the closing mark: the part of the shared code that the game server (~/Jeux/serveur/moteurs)
// takes as it is, with each page's REGLES sections: no page, no language (lang only keys the memory), GAME.rules only
// Replaying with a memory, for GAME.replay. The shared code replays the game at every drawing and at every step of the
// navigation; from the start each time, a long game makes each step slow (330 ms at move 200 of a Volo game). So the
// positions already replayed are kept: the codes, the position after each of them, the log, the last move and the end of
// the game; a new list of moves only replays what follows the longest prefix it shares with them. One line is kept (a
// list that leaves it drops the rest). The memory holds for one set of rules and one language (the log's texts):
// another one empties it, and so do a new game, going home and an undo (replayForget).
// R: init(rules) → the position before the first move; play(st,code,k) → {st,e,last,over} after the k-th move (st:
// the new position, never the one given, which is not to be changed; e: its log entry; last: the last move shown, or
// undefined to keep the previous one; over: the end of the game, or null), or null for an illegal code (w_bad).
// The position and the last move returned are copies: what the callers do to them never reaches the memory.
// R.sig(st), optional: the key of a position for the repetition (pieces and side to move); the result then says in rep how
// many times the position reached has occurred (this time included), and the fourth time ends the game drawn (w_rep).
const RK={key:null,codes:[],sts:[],log:[],lasts:[],over:null,sigs:[]};
function replayForget(){RK.key=null;RK.codes=[];RK.sts=[];RK.log=[];RK.lasts=[];RK.over=null;RK.sigs=[];}
const REP_DRAW=4;   // the fourth time the same position occurs: drawn (decision of Thibault, 15.11.2026)
const repCount=(sigs,n)=>{let c=0;for(let k=0;k<=n;k++)if(sigs[k]===sigs[n])c++;return c;};
function deepCopy(x){if(x===null||typeof x!=='object')return x;
  if(ArrayBuffer.isView(x)){const c=new x.constructor(x);for(const k in x)if(!/^\d+$/.test(k))c[k]=deepCopy(x[k]);return c;}   // own fields too (st.turn)
  if(Array.isArray(x))return x.map(deepCopy);
  if(x instanceof Map)return new Map([...x].map(([k,v])=>[k,deepCopy(v)]));
  if(x instanceof Set)return new Set([...x].map(deepCopy));
  if(Object.getPrototypeOf(x)!==Object.prototype)return x;
  const c={};for(const k of Object.keys(x))c[k]=deepCopy(x[k]);return c;}
function replayKept(rules,moves,R){const key=lang+'|'+JSON.stringify(GAME.rules(rules));
  if(key!==RK.key){replayForget();RK.key=key;RK.sts.push(R.init(rules));RK.lasts.push(null);if(R.sig)RK.sigs.push(R.sig(RK.sts[0]));}
  const C=RK.codes;let L=0;while(L<moves.length&&L<C.length&&C[L]===moves[L])L++;
  let n=L,bad=null;
  if(L===C.length||L<moves.length){   // not a position already kept (navigating back): drop what follows L, replay the rest
    if(L<C.length){C.length=L;RK.sts.length=L+1;RK.log.length=L;RK.lasts.length=L+1;RK.sigs.length=R.sig?L+1:0;RK.over=null;}
    for(let k=L;k<moves.length&&!RK.over;k++){const x=R.play(RK.sts[k],moves[k],k);if(!x){bad={w:-1,why:'w_bad'};break;}
      C.push(moves[k]);RK.sts.push(x.st);RK.log.push(x.e);RK.lasts.push(x.last===undefined?RK.lasts[k]:x.last);RK.over=x.over||null;
      if(R.sig){RK.sigs.push(R.sig(x.st));if(!RK.over&&repCount(RK.sigs,k+1)>=REP_DRAW)RK.over={w:-1,why:'w_rep'};}}
    n=C.length;}
  return {st:deepCopy(RK.sts[n]),log:RK.log.slice(0,n),last:deepCopy(RK.lasts[n]),over:deepCopy(bad||(n===C.length?RK.over:null)),rep:R.sig&&!bad?repCount(RK.sigs,n):0};}
/*REGLES-SOCLE-FIN*/

// ---------- network (PeerJS) ----------
// Roles: the host (creator) is authoritative for rules and clock; the guest and spectators connect to it.
let role=null;          // 'host' | 'guest' | 'watch' | 'ai' (against the computer) | 'local' (face to face) | 'test' (free play) | 'file' (a game read from an SGF file): no network for the last four
// Both sides on this device (the seat follows the side to move, the board stays put)
const solo=()=>role==='test'||role==='local';
// Take-back and hints: against the computer and in free play only
const canUndo=()=>role==='ai'||role==='test',canHint=()=>canUndo()&&!!GAME.aiSrc;
// the game gives hints at all (GAME.hintable(null) false: never, as Arimaa)
const hintsAny=()=>{if(!GAME.aiSrc)return false;try{return !GAME.hintable||GAME.hintable(null)!==false;}catch(e){return true;}};   // hints need the game's AI
let peer=null;
let mySeat=-1;
// netSeat: my seat at the table by link, set with every network assignment of mySeat; the shared analysis (below) sets
// mySeat to the side to move, as an analysis on one screen does, so the network code reads seatN() instead
let netSeat=-1;
let ui={},sending=false;
const H={};             // host-only state

// The bar under the board (#notice): a message (2 lines at most) and the move commands available now. A command that
// does not apply is left out, never shown disabled.
// Rich status texts: a game may mark pictures in a text with U+2063 (GAME.rich(txt) gives {node(), plain})
const richOf=txt=>GAME.rich&&typeof txt==='string'&&txt.includes('\u2063')?GAME.rich(txt):null;
let barLast={txt:'',cls:'',btns:[]};   // the bar's last message, for the offers laid over it (renderGame)
function status(txt,cls,btns){barLast={txt:txt||'',cls:cls||'',btns:(btns||[]).filter(Boolean)};const s=$('status'),rt=richOf(txt);s.className='status'+(cls?' '+cls:'');if(rt){s.textContent='';s.append(rt.node());}else s.textContent=txt;if($('game').hidden)s.hidden=!txt;   // home: only for a message
  const n=$('notice');if(!n)return;btns=(btns||[]).filter(Boolean);n.className='notice on'+(cls?' '+cls:'')+(btns.length?' has-btns':'');n.textContent='';
  if(txt){const sp=document.createElement('span');sp.className='msg';if(rt){sp.append(rt.node());sp.title=rt.plain;}else{sp.textContent=txt;sp.title=txt;}n.appendChild(sp);}
  if(btns.length){const bx=document.createElement('div');bx.className='btns';n.appendChild(bx);
    for(const b of btns){const e=document.createElement('button');e.type='button';e.title=b.label;if(b.primary)e.className='primary';if(b.id)e.id=b.id;e.onclick=b.on;
      // b.short: a shorter label, used only when the buttons don't fit in the bar
      if(b.short){const l=document.createElement('span'),k=document.createElement('span');l.className='bl';l.textContent=b.label;k.className='bs';k.textContent=b.short;e.append(l,k);}else e.textContent=b.label;
      if(b.think){e.classList.add('thinkBtn');if(aiShow)e.appendChild(thinkDots());if(aiBar&&aiBarOn)e.appendChild(thinkBar());}
      if(b.hover){e.onpointerenter=ev=>{if(ev.pointerType!=='touch')b.hover(true);};e.onpointerleave=()=>b.hover(false);}bx.appendChild(e);}}
  fitBtns();bandSync(true);}
// Short labels when the full ones overflow the bar; if the buttons still overflow, they wrap onto a second row and the
// bar grows (checked again whenever the bar changes size)
function fitBtns(){const n=$('notice'),bx=n&&n.querySelector('.btns');if(!bx)return;n.classList.remove('short','rows2');
  // measure the buttons at their natural width (no shrinking): do they fit?
  const over=()=>{bx.classList.add('measure');const o=bx.scrollWidth>bx.clientWidth+1;bx.classList.remove('measure');return o;};
  if(!over())return;
  if(bx.querySelector('.bs')){n.classList.add('short');if(!over())return;}
  n.classList.add('rows2');}

function quiet(){barLast={txt:'',cls:'',btns:[]};const n=$('notice');if(n){n.className='notice';n.textContent='';}bandSync(true);}
// The ICE servers (Google's STUN, Metered's relay) and the test switches ?netblock, ?relay: common/ice.js, one place for
// the whole site (this page's table and voice, the coquille's link, Mochalunt's search)
const ICE_OK=()=>typeof ICE!=='undefined';   // (a page or a test bench without common/ice.js: PeerJS's own config)
function peerOpts(){return ICE_OK()?ICE.opts(1):{debug:1};}
// The network test, when a game over the network begins (host, guest, spectator): a connection gathers its candidates
// with the STUN and relay servers; none from outside (srflx, or relay: the relay over TCP or TLS reaches the hotel that
// blocks UDP) within 5 s, nor a public address of its own: this network lets nothing out, not even the relay, and the
// page says so. It only warns: nothing waits for it.
const NETW={st:''};   // '' not known, 'ok', 'bad'
const ipPublic=a=>{a=String(a||'').toLowerCase();if(!a||a.endsWith('.local'))return false;
  if(a.includes(':'))return !/^(fe[89ab]|f[cd]|::1?$|::ffff:)/.test(a);
  const q=a.split('.').map(Number);if(q.length!==4||q.some(isNaN))return false;
  return !(q[0]===10||q[0]===127||q[0]===0||q[0]===169&&q[1]===254||q[0]===172&&q[1]>=16&&q[1]<32||q[0]===192&&q[1]===168||q[0]===100&&q[1]>=64&&q[1]<128);};
function netProbe(){if(NETW.st==='ok'||NETW.run||typeof RTCPeerConnection==='undefined')return;let pc;
  try{pc=new RTCPeerConnection(ICE_OK()?{iceServers:ICE.servers()}:{});}catch(e){return;}
  NETW.run=true;let done=false,pub=false;
  const end=ok=>{if(done)return;done=true;NETW.run=false;clearTimeout(to);try{pc.close();}catch(e){}const was=NETW.st;NETW.st=ok?'ok':'bad';if(was!==NETW.st)netShow();};
  const to=setTimeout(()=>end(pub),5000);
  pc.onicecandidate=e=>{const c=e.candidate;if(!c||!c.candidate){if(!c)end(pub);return;}
    const f=c.candidate.split(' '),i=f.indexOf('typ'),typ=c.type||(i>0?f[i+1]:'');
    if(typ&&typ!=='host')end(true);else if(ipPublic(c.address||f[4]))pub=true;};
  try{pc.createDataChannel('t');pc.createOffer().then(o=>pc.setLocalDescription(o)).catch(()=>end(true));}catch(e){end(true);}}
// The link itself fails (the answer came, the connectivity checks found no way): NETF.fail (guest, spectator; kept per
// code, across a takeover tried and given up), H.netFail (host, for a guest that could not come in). Cleared by a link
// that opens.
const NETF={code:'',n:0,fail:false};
const iceUp=conn=>{const pc=conn&&conn.peerConnection;return !pc||pc.iceConnectionState==='connected'||pc.iceConnectionState==='completed';};
function netWarn(){if(srvT())return '';if(role==='guest'||role==='watch'){if(C.stop||C.refused||C.conn&&C.conn.open)return '';}
  else if(role==='host'){if(H.guestConn&&H.guestConn.open)return '';}else return '';
  return NETW.st==='bad'?t('st_netBad'):(role==='host'?H.netFail:NETF.fail)?t('st_netFail'):'';}
function netRetry(){NETW.st='';H.netFail=0;NETF.fail=false;NETF.n=0;netProbe();
  if(role==='guest'||role==='watch'){if(!view)status(t('st_conn'));clientWait();clearTimeout(C.t);C.t=null;if(peer&&peer.open)clientConnect();else clientRetry();}
  netShow();}
const netBtns=()=>[{label:t('retry'),primary:true,on:netRetry},view?null:{label:t('home'),on:()=>$('homeBtn').onclick()}];
function netShow(){if(view)renderGame();else if(role==='guest'||role==='watch'){const w=netWarn();if(w)status(w,'',netBtns());else if(barLast.txt===t('st_netBad')||barLast.txt===t('st_netFail'))status(t('st_conn'));}}
function hostNetWatch(conn){const tw=setTimeout(()=>{if(!conn.open&&role==='host'&&!iceUp(conn)&&conn.peerConnection&&conn.peerConnection.remoteDescription){H.netFail=Date.now();netShow();}},12000);
  conn.on('open',()=>{clearTimeout(tw);if(H.netFail){H.netFail=0;netShow();}});
  conn.on('error',e=>{if(e&&e.type==='negotiation-failed'&&role==='host'&&!conn.open){H.netFail=Date.now();netShow();}});}
function newPeer(id){return id?new Peer(id,peerOpts()):new Peer(peerOpts());}

// --- host ---
// Simultaneous first moves over the network (GAME.simHold): while that phase lasts, each player's validated move is kept
// by the host in g.hold[seat], out of the shared state (which only says who has validated, in held), and sent only to its
// owner (myHold). Once both are in, J1's then J2's are appended to the moves and broadcast. No clock runs meanwhile.
const simHold=(g,r)=>!!GAME.simHold&&GAME.simHold(g,r);
const simMode=g=>!!GAME.simMode&&GAME.simMode(g);
// Keep seat s's move in the simultaneous phase: 'ok' (kept; both revealed if the other one is in), 'dup' (already kept), 'bad'
function hostHold(s,code){const g=H.game;if(!g.hold)g.hold=[null,null];if(g.hold[s])return g.hold[s]===code?'dup':'bad';
  const r=replay(g,g.moves,g.result);if(!simHold(g,r)||!GAME.holdLegal(r,s,code,g))return 'bad';
  g.hold[s]=code;if(g.hold[0]&&g.hold[1]){g.moves=[g.hold[0],g.hold[1]];ctRec(g,2);g.hold=null;g.running=true;H.turnStart=Date.now();g.ver=(g.ver||0)+1;}return 'ok';}
const myHoldOf=s=>H.game.hold&&s>=0?H.game.hold[s]||null:null;
function hostPublic(){const g=H.game,run=g.running&&!g.result&&!g.paused;return {size:g.size,...GAME.rules(g),held:[0,1].map(q=>!!(g.hold&&g.hold[q])),tc:g.tc||null,names:g.names.slice(),first:g.first,moves:g.moves.slice(),clock:g.clock.slice(),ct:g.tc&&Array.isArray(g.ct)?g.ct.slice(0,g.moves.length):null,
  running:run,elapsed:run?Date.now()-H.turnStart:0,result:g.result,guestOn:!!H.guestConn,watchers:H.watchers.size,wnames:[...H.watchers].map(c=>c.wname||''),
  started:!!g.started,goIn:g.goAt&&!g.started?Math.max(0,g.goAt-Date.now()):null,ready:(g.ready||[false,false]).slice(),th:g.th.slice(),paused:!!g.paused,ver:g.ver||0,wcode:H.wcode||null,rematch:g.rematch||null,draw:g.draw||null,chat:(g.chat||[]).filter(x=>(!x.w||x.v)&&!chatHeld(g,x)),match:g.match?{...g.match,res:MATCH?MATCH.res:{}}:null,an:anPublic(g),anOnly:!!g.anOnly};}
// Only the guest also gets what it needs to take the table over (becomeHost): the whole chat, spectators' messages
// marked and not yet shown (it never shows them: chat stays filtered), the result already logged, the spectators
// already announced, the absence in progress.
const hostPriv=()=>{const g=H.game;return {chatAll:(g.chat||[]).slice(),endLog:!!g.endLog,wseen:(g.wseen||[]).slice(),away:g.away||null};};
// A log line held back (x.h: the game's version when it was written): « X s'est déconnecté » while it is the turn of
// the player present, shown once they have moved (or the game is over)
const chatHeld=(g,x)=>x.h!=null&&(g.ver||0)<=x.h;
// Rematch: either player offers it once the game is over; on acceptance a new game starts at once under the same code,
// sides swapped (the players exchange seats), same time control and same rule set.
function rematchOp(s,op){const g=H.game,rm=g.rematch;if(!replay(g,g.moves,g.result).over||!g.names[0]||!g.names[1])return;
  if(op==='ask'&&(!rm||rm.st==='no'))g.rematch={from:s,st:'ask'};
  else if(op==='cancel'&&rm&&rm.from===s&&rm.st==='ask')g.rematch=null;
  else if(op==='no'&&rm&&rm.from!==s&&rm.st==='ask')g.rematch={from:rm.from,st:'no'};
  else if(op==='yes'&&rm&&rm.from!==s&&rm.st==='ask'){
    g.first=g.first==='host'?'guest':'host';g.names.reverse();g.th.reverse();g.moves=[];g.ct=[];g.hold=null;g.result=null;g.rematch=null;g.draw=null;g.away=null;g.an=null;AN.free=false;AN.pt=null;
    g.clock=[g.tc?g.tc.base:0,g.tc?g.tc.base:0];g.started=true;g.running=true;g.ready=[true,true];g.paused=false;g.ver=(g.ver||0)+1;H.turnStart=Date.now();
    hostLog('lg_rematch',null,true);
    mySeat=netSeat=1-seatN();if(H.guestConn){H.guestConn.seat=1-H.guestConn.seat;try{H.guestConn.send({t:'welcome',role:'guest',seat:H.guestConn.seat});}catch(e){}}}
  else return;
  hostBroadcast();}
// Draw offer (games with GAME.drawOffer): g.draw = {from (seat), st:'ask'|'no'}; as at chess: offered at any time, no clock stops,
// the offer outlives its author's own move and cannot be withdrawn, the opponent's next move declines it; a refusal stays shown until the next move
// (no new offer meanwhile); acceptance ends the game, drawn by agreement
const drawAfter=(dr,s)=>!dr||dr.st!=='ask'?null:dr.from===s?dr:{from:dr.from,st:'no'};   // the offer once seat s has moved
function drawOp(g,s,op){const dr=g.draw,r=replay(g,g.moves,g.result);if(r.over||!g.started)return false;
  if(op==='ask'&&!dr&&(GAME.drawOffer||r.rep===REP_DRAW-1))g.draw={from:s,st:'ask'};
  else if(op==='no'&&dr&&dr.from!==s&&dr.st==='ask')g.draw={from:dr.from,st:'no'};
  else if(op==='yes'&&dr&&dr.from!==s&&dr.st==='ask'){g.draw=null;g.result={winner:-1,reason:'agree'};}
  else return false;
  return true;}
function drawSend(op){if(!view)return;const r=replay(view,view.moves,view.result);
  if(role==='host'){if(drawOp(H.game,mySeat,op))hostBroadcast();return;}
  if(srvT()){if(mySeat>=0)srvDo({t:'nulle',op});return;}
  if(role==='guest'){if(C.conn&&C.conn.open)C.conn.send({t:'draw',op});return;}
  if(role==='local'){const dr=view.draw,s=op==='ask'?r.st.turn:(dr?1-dr.from:0);
    if(op==='yes')localFreeze();if(drawOp(view,s,op))renderGame();return;}
  // against the computer: an answer at once, yes when its last evaluation is not in its favour
  if(role==='ai'&&op==='ask'&&!view.draw&&!r.over){const a=aiLast;
    if(a&&!a.policy&&!a.forced&&typeof a.score==='number'&&a.score<.3){stopAI();hintMv=null;resetUi();view.draw=null;view.result={winner:-1,reason:'agree'};}
    else view.draw={from:mySeat,st:'no'};renderGame();}}
const RMX={shut:false};   // the rematch frame closed by its cross (until the offer changes)
const REPX={seen:null};   // the position whose third-repetition frame was answered: repKey()
const repKey=()=>view?location.hash+'|'+view.moves.join(','):null;   // the game's address and its moves (forgotten when a game starts: renderGame)
function rmSend(op){if(srvT()){srvDo({t:'revanche',op});return;}if(role==='host')rematchOp(seatN(),op);else if(C.conn&&C.conn.open)C.conn.send({t:'rematch',op});else status(t('st_noHost2'));}
// The clocks stop only when it is the absent player's turn: while it is my turn, my clock keeps running.
function hostSyncPause(){const g=H.game;if(!g.started||g.result||g.an){g.paused=false;return;}const live=!!(H.guestConn&&H.guestConn.open);
  const r=replay(g,g.moves,g.result),absentTurn=!r.over&&r.st.turn!==seatN(),want=!live&&absentTurn&&!simHold(g,r);   // no clock, so no pause, in a simultaneous phase
  if(want&&!g.paused){if(g.running&&!r.over){const tt=r.st.turn;g.clock[tt]=Math.max(0,g.clock[tt]-(Date.now()-H.turnStart));}H.turnStart=Date.now();g.paused=true;}
  else if(!want&&g.paused){g.paused=false;H.turnStart=Date.now();}}
const PID=c=>GAME.id+'-p2p-'+c;
// Liveness: each side sends a ping every second and answers a ping at once (so a page whose timers are slowed in the
// background still answers); 3 s without any message: the link is lost. The guest then takes the table over at the
// next attempt (1 s later), at once (0.25 s) when the other said it was leaving (bye). Only one page can hold the
// table's PeerJS id: a host merely slow keeps it, the attempt fails (unavailable-id) and the guest joins it again.
const NET_PING=1000,NET_SILENT=3000,NET_RETRY=1000,NET_TAKE=1000,TAKE={at:0};
// this page (two tabs may share an identity: a duplicated tab copies sessionStorage)
const INST=Date.now().toString(36)+'.'+Math.round(performance.now()*1000).toString(36);
// a new game's codes begin with the game's two letters (common/codes.js), so that the home page knows which page opens
// them: 7 characters for the players, 9 for the spectators, without the dash that codeShow adds
const newCode=n=>Object.keys(CODE_GAMES).find(k=>CODE_GAMES[k].id===GAME.id)+rnd(n-2);
const cleanCode=v=>String(v||'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
function setHash(h){if(h&&typeof MATCH!=='undefined'&&MATCH&&MTW&&!MATCH.srv)h='m'+MTW+'-'+MATCH.code+'-'+MTK;   // a match table keeps its own address
  // from the game's home to a game (the computer, two on one screen, a table): a new entry, so that Back comes back to
  // the game's home (popstate, below), not to the page before
  const nw=h?'#'+h:location.pathname+location.search;try{if(h&&!location.hash&&!MTW)history.pushState(null,'',nw);else history.replaceState(null,'',nw);}catch(e){}gameHref=h?location.href:'';}
// The page closes or reloads (pagehide, or Home): the host saves, says bye to everyone and leaves the matchmaking service
// (the direct links stay, for bye to go out) so that the guest can take the table under its id at once; a guest or a
// spectator says bye too (absent at once)
function netBye(){try{if(role==='host'&&H.game&&H.conns){hostSave();for(const c of H.conns)if(c.open)c.send({t:'bye'});if(peer&&!peer.destroyed)peer.disconnect();if(H.wpeer&&!H.wpeer.destroyed)H.wpeer.disconnect();}
  else if((role==='guest'||role==='watch')&&C.conn&&C.conn.open&&!C.stop)C.conn.send({t:'bye'});}catch(e){}}
function hostSave(){const g=H.game,k=netKey('host',H.code);LS.set(k,{cid:MYID,code:H.code,wcode:H.wcode,guestCid:H.guestCid,game:g,savedAt:Date.now(),elapsed:g.running&&!g.paused&&!g.result?Date.now()-H.turnStart:0,...saveStamp(k,g.moves.length)});if(g.match&&MATCH){MATCH.cur=MTK;MATCH.at=Date.now();mSave();}}
function hostReady(s){const g=H.game;if(g.started||g.result||!g.names[0]||!g.names[1]||(g.match&&!g.match.chosen))return;g.ready[s]=true;
  hostJoinLog(H.guestConn);if(g.ready[0]&&g.ready[1]&&!g.goAt){g.goAt=Date.now()+GO_MS;setTimeout(hostGo,GO_MS);}hostBroadcast();}
// both have clicked: « La partie commence », 3, 2, 1, then the clocks start (the host keeps the time: g.goAt)
const GO_MS=4000;
function hostGo(){const g=H.game;if(role!=='host'||!g||!g.goAt||g.started)return;delete g.goAt;g.started=true;g.running=true;H.turnStart=Date.now();hostLog('lg_start',null,true);hostBroadcast();}
function hostBroadcast(bump){if(bump)H.game.ver=(H.game.ver||0)+1;hostSyncPause();chatReveal();anOpen(H.game);hostSave();const pub=hostPublic();
  const pubW={...pub,chat:(H.game.chat||[]).filter(x=>!chatHeld(H.game,x)),wcode:null,match:pub.match?{...pub.match,code:null}:null};
  for(const c of H.conns)if(c.open)c.send({t:'state',game:c===H.guestConn?{...pub,myHold:myHoldOf(c.seat),...hostPriv()}:pubW});
  showState({...pub,myHold:myHoldOf(seatN())});}
// Two codes: the game's (players; its id also lets them watch) and the spectators' (8 characters: its id only lets watch).
// The host listens on both; a spectator's code does not give the game's.
function wpeerStop(){const w=H.wpeer;H.wpeer=null;try{w&&w.destroy();}catch(e){}}
function hostWatchPeer(){wpeerStop();if(!H.wcode)return;const wp=newPeer(PID(H.wcode));H.wpeer=wp;
  wp.on('connection',conn=>{if(H.wpeer!==wp||role!=='host'){try{conn.close();}catch(e){}return;}conn.watchOnly=true;hostNetWatch(conn);
    conn.on('data',d=>{if(H.wpeer===wp)hostOnData(conn,d);});conn.on('close',()=>{if(H.wpeer===wp)hostDrop(conn);});conn.on('error',()=>{if(H.wpeer===wp)hostDrop(conn);});});
  wp.on('disconnected',()=>{if(H.wpeer!==wp)return;setTimeout(()=>{try{if(!wp.destroyed)wp.reconnect();}catch(e){}},1500);});
  wp.on('error',()=>{});}
function hostStart(saved){role='host';H.netFail=0;netProbe();CH={seen:-1,key:''};H.conns=new Set();H.watchers=new Set();H.guestConn=null;H.seatReq=null;C.stop=true;clearTimeout(C.t);clearTimeout(C.ct);
  if(saved){Object.assign(H,{code:saved.code,wcode:saved.wcode,guestCid:saved.guestCid,game:saved.game});H.turnStart=Date.now()-(saved.elapsed||0);if(saved.cid)MYID=saved.cid;}   // the identity this game knows
  if(!H.wcode)H.wcode=newCode(9);
  H.peerId=PID(H.code);const g0=H.game;if(!g0.ready)g0.ready=[false,false];if(g0.started===undefined)g0.started=!!(g0.running||g0.moves.length);Object.assign(g0,GAME.rules(g0));if(!Array.isArray(g0.chat))g0.chat=[];
  if(!g0.th){const hs=g0.first==='host'?0:1;g0.th=[null,null];g0.th[hs]=hh(MYID);g0.th[1-hs]=H.guestCid?hh(H.guestCid):null;}
  if(g0.anOnly)mySeat=-1;   // a table opened from an analysis: its host has no seat
  else{mySeat=g0.th.indexOf(hh(MYID));if(mySeat<0){mySeat=g0.first==='host'?0:1;g0.th[mySeat]=hh(MYID);}}netSeat=mySeat;
  if(g0.an){if(g0.an.ctl!==H.peerId)g0.an.ctl=null;g0.an.req=[];g0.an.busy=[];}   // the table reopened: the others come back, their control does not
  // reloaded at the opponent's turn: their clock ran meanwhile on their screen (no jump back when the state comes)
  if(saved&&saved.savedAt&&g0.running&&!g0.paused&&!g0.result){const r=replay(g0,g0.moves,g0.result);if(!r.over&&r.st.turn!==mySeat&&!simHold(g0,r))H.turnStart-=Math.min(30000,Math.max(0,Date.now()-saved.savedAt));}
  if(g0.ready[0]&&g0.ready[1]&&!g0.started&&!g0.goAt&&!g0.result)g0.goAt=Date.now()+GO_MS;   // both had clicked, the countdown lost: it starts again
  if(g0.goAt&&!g0.started)setTimeout(hostGo,Math.max(0,g0.goAt-Date.now()));   // reloaded during the countdown
  setHash('host-'+codeShow(H.code));status(t('st_open'));showGame();
  const me=newPeer(H.peerId);peer=me;
  me.on('open',()=>{if(peer!==me)return;TAKE.at=0;fillCodes();hostBroadcast();hostWatchPeer();});
  me.on('call',c=>{if(peer===me)voiceIncoming(c);else{try{c.close();}catch(e){}}});
  me.on('connection',conn=>{if(peer!==me){try{conn.close();}catch(e){}return;}hostNetWatch(conn);conn.on('data',d=>{if(peer===me)hostOnData(conn,d);});conn.on('close',()=>{if(peer===me)hostDrop(conn);});conn.on('error',()=>{if(peer===me)hostDrop(conn);});});
  me.on('disconnected',()=>{if(peer!==me)return;status(t('st_lostMm'));setTimeout(()=>{try{if(!me.destroyed)me.reconnect();}catch(e){}},1500);});
  me.on('error',e=>{if(peer!==me)return;
    if(e.type==='unavailable-id'){try{me.destroy();}catch(_){}wpeerStop();becomeClient();}
    else if(e.type==='network'||e.type==='server-error'||e.type==='socket-error')status(t('st_noMm'));});}
function becomeClient(){if(V.st!=='off')voiceStop('',false);const seat=seatN(),pub={...hostPublic(),myHold:myHoldOf(seat),...hostPriv()},code=H.code,nm=H.game.names[seat]||nickGet()||t('p1');role=null;
  const tk=TAKE.at;TAKE.at=0;{const sv=LS.get(netKey('host',code),null);if(sv&&sv.code===code)LS.del(netKey('host',code));}   // another page holds this game: this one is no longer to resume as its host
  if(pub.running&&!pub.result){const r=replay(pub,pub.moves,pub.result);if(!r.over)pub.clock[r.st.turn]=Math.max(0,pub.clock[r.st.turn]-pub.elapsed);}
  clientStart(code,nm,false);role='guest';mySeat=netSeat=seat;view={...pub,running:false,elapsed:0,paused:pub.started&&!pub.result,recvAt:Date.now()};if(pub.an){view.paused=false;anaNetView(view);}C.lostSince=tk&&Date.now()-tk<60000?tk:Date.now();renderGame();}   // a takeover that failed: tried again soon
function becomeHost(){if(!view)return;if(V.st!=='off')voiceStop('',false);const me=seatN(),myOld=peer&&peer.id;const pm=!!C.pending&&view.moves.length===C.pending.n+1;if(C.pending){pendClear();delete view.runSeat;}TAKE.at=C.lostSince||Date.now();LS.del(netKey('guest',C.code));C.stop=true;clearTimeout(C.t);clearTimeout(C.ct);const old=peer;peer=null;try{old&&old.destroy();}catch(e){}
  const rem=remaining(),v=view.g0||view;   // a shared analysis: the game itself, not the position shown
  H.code=C.code;H.wcode=v.wcode||newCode(9);H.guestCid=null;H.game={size:v.size,...GAME.rules(v),hold:v.myHold&&!v.moves.length?(me===0?[v.myHold,null]:[null,v.myHold]):null,tc:v.tc||null,first:v.first,names:v.names.slice(),moves:v.moves.slice(),clock:rem,ct:Array.isArray(v.ct)?v.ct.slice(0,v.moves.length):[],running:!!v.started,result:v.result,started:!!v.started,
    ready:(v.ready||[false,false]).slice(),th:(v.th||[null,null]).slice(),paused:!!v.started&&!v.result,ver:v.ver||0,match:v.match?{...v.match}:null,chat:(Array.isArray(v.chatAll)?v.chatAll:Array.isArray(v.chat)?v.chat:[]).slice(),
    draw:v.draw||null,endLog:!!v.endLog,wseen:Array.isArray(v.wseen)?v.wseen.slice():[],away:v.away||null};
  if(typeof v.goIn==='number'&&!v.started)H.game.goAt=v.recvAt+v.goIn;   // the countdown goes on
  if(pm&&H.game.tc){H.game.clock[me]+=H.game.tc.inc;ctRec(H.game);}   // my move the host never confirmed: kept, with its increment
  if(H.game.th.indexOf(hh(MYID))<0)H.game.th[me]=hh(MYID);
  if(v.an)H.game.an=anTaken(v.an,myOld,PID(C.code));mySeat=netSeat=me;hostAway(1-me,false);H.turnStart=Date.now();hostStart(null);}
function hostDrop(conn){H.conns.delete(conn);H.watchers.delete(conn);anLeft(conn);if(H.seatReq&&H.seatReq.conn===conn)H.seatReq=null;if(H.guestConn===conn){H.guestConn=null;hostAway(conn.seat,false);if(V.st!=='off'&&!V.with)voiceStop(t('vEnd'),false);}hostBroadcast();}
// A player's absence and return in the log (once the game has started, until it is over): leaving while it is the turn
// of the player here, the line is held back until their move (chatHeld), and dropped if the other comes back first
function hostAway(s,back){const g=H.game;if(!g||!g.started||s<0)return;const r=replay(g,g.moves,g.result);if(r.over){g.away=null;return;}if(!g.chat)g.chat=[];
  if(!back){if(g.away&&g.away.s===s)return;const mine=simHold(g,r)?!(g.hold&&g.hold[mySeat]):r.st.turn===mySeat,e={k:'lg_left',a:{n:g.names[s]||''}};if(mine)e.h=g.ver||0;g.chat.push(e);g.away={s};}
  else{if(!g.away||g.away.s!==s)return;g.away=null;const i=g.chat.findIndex(x=>x.k==='lg_left'&&chatHeld(g,x));if(i>=0)g.chat.splice(i,1);else g.chat.push({k:'lg_back',a:{n:g.names[s]||''}});}
  if(g.chat.length>CHATMAX)g.chat.splice(0,g.chat.length-CHATMAX);}
function hostReject(conn,why){try{conn.send({t:'reject',why});}catch(e){}setTimeout(()=>{try{conn.close();}catch(e){}},800);}
// A spectator's arrival, said once per name (they may reconnect, the host may change)
// A Mochalunt match is one table for its games: who already came to it (its chat goes on from table to table) is not
// announced again at the next game
const mSeen=(g,n)=>!!g.match&&(g.chat||[]).some(x=>(x.k==='lg_join'||x.k==='lg_watch')&&x.a&&x.a.n===n);
function hostWatchLog(n){const g=H.game;if(!n)return;if(!g.wseen)g.wseen=[];if(g.wseen.includes(n)||mSeen(g,n))return;g.wseen.push(n);if(g.wseen.length>50)g.wseen.shift();hostLog('lg_watch',{n},true);}
// conn takes seat s (known: the player of that seat comes back; took: a request accepted, the name kept)
function hostSeat(conn,d,s,known,took){const g=H.game;
  if(H.guestConn&&H.guestConn!==conn){try{H.guestConn.close();}catch(e){}}
  if(known&&H.seatReq&&H.seatReq.conn!==conn&&H.seatReq.s===s){hostReject(H.seatReq.conn,'seat_gone');H.seatReq=null;}   // the player is back: the request lapses
  g.th[s]=hh(d.cid);H.guestCid=d.cid;H.guestConn=conn;conn.seat=s;conn.inst=d.inst;H.conns.add(conn);if(d.name&&!took)g.names[s]=String(d.name).slice(0,24);
      const o=d.s;if(o&&typeof o==='object'&&o.size===g.size&&sameRules(o,g)&&Array.isArray(o.moves)&&o.moves.length>g.moves.length&&g.moves.every((x,k)=>o.moves[k]===x)){
        g.moves=o.moves.slice();g.clock=o.clock.slice();if(Array.isArray(o.ct))g.ct=o.ct.slice(0,o.moves.length);g.result=o.result||null;g.started=!!o.started;g.running=!!o.started;g.paused=true;H.turnStart=Date.now();}
      // a move the guest validated in a simultaneous phase that this host does not have (the host took over, or reloaded without it)
      else if(o&&typeof o==='object'&&typeof o.myHold==='string'&&!g.moves.length&&simMode(o)===simMode(g))hostHold(s,o.myHold);
  if(known||took)hostAway(s,true);
  if(!known&&!took){conn.jpend=true;if(!d.ask)hostJoinLog(conn);}
  conn.send({t:'welcome',role:'guest',seat:s,known:known||!!took});hostBroadcast();}
// a request for the seat of a player no longer connected, answered by the player here (Accept / Decline)
function seatAnswer(yes){const q=H.seatReq;H.seatReq=null;if(!q||role!=='host')return;
  if(q.conn.open){if(yes&&!(H.guestConn&&H.guestConn.open)){hostSeat(q.conn,{cid:q.cid,inst:q.inst},q.s,false,true);return;}hostReject(q.conn,yes?'seat_gone':'seat_no');}
  hostBroadcast();}
function hostOnData(conn,d){if(!d||typeof d!=='object')return;conn.lastSeen=Date.now();if(d.t==='ping'){try{conn.send({t:'pong'});}catch(e){}return;}if(d.t==='pong')return;const g=H.game;
  if(d.t==='bye'){try{conn.close();}catch(e){}hostDrop(conn);return;}   // the page is closing: absent at once
  if(d.t==='hello'){if(conn.watchOnly||g.anOnly)d={...d,role:'watch'};   // a table opened from an analysis has no seat to take
    const th=hh(d.cid);let s=d.role==='play'?g.th.indexOf(th):-1;const known=s>=0;   // known: this player already had the seat (they come back)
    const gc=H.guestConn,live=!!gc&&gc!==conn&&gc.open&&Date.now()-(gc.lastSeen||0)<NET_SILENT;   // the guest seat's player is connected
    // the same player in another tab (same identity, another page) while the first one is there: that one stops
    if(known&&(s===seatN()||live&&gc.inst!==d.inst)){hostReject(conn,'t_dup');return;}
    // a newcomer by the invitation link: the free seat, or the seat of a player no longer connected: at once before the
    // start, with the agreement of the player here once it has started (or is counting down)
    if(d.role==='play'&&s<0){const o=1-seatN(),other=!!H.seatReq&&H.seatReq.conn!==conn&&H.seatReq.conn.open;
      if(!g.th[o])s=o;
      else if(!live&&!other){if(g.started||g.goAt){H.seatReq={conn,cid:d.cid,inst:d.inst,s:o};conn.send({t:'seatWait',n:g.names[seatN()]||''});tone(520,.12,.05);hostBroadcast();return;}
        s=o;g.ready[o]=false;}}
    if(d.role==='play'&&s>=0){hostSeat(conn,d,s,known,false);return;}
    if(d.role==='play'){hostReject(conn,'t_refused');return;}
    conn.wname=nmClean(d.name);hostWatchLog(conn.wname);H.conns.add(conn);H.watchers.add(conn);conn.send({t:'welcome',role:'watch',seat:-1});hostBroadcast();return;}
  // a name chosen once connected (the frame over the board): a spectator's (empty: anonymous), the guest's
  if(d.t==='wname'){if(H.watchers.has(conn)){conn.wname=nmClean(d.name);hostWatchLog(conn.wname);hostBroadcast();}return;}
  if(d.t==='chat'){if(conn===H.guestConn&&conn.seat>=0)hostChat(g.names[conn.seat],false,d.m,{i:d.i});else if(H.watchers.has(conn)&&conn.wname)hostChat(conn.wname,true,d.m);return;}
  // a match: the guest, arrived, gives the messages this table does not have (written or received while the two were apart)
  if(d.t==='an'){if(H.conns.has(conn))anOp(conn.peer,d);return;}   // the shared analysis: anyone at the table
  if(d.t==='voice'&&d.to){if(H.conns.has(conn))voiceRelay(conn,d);return;}   // a table's call
  if(conn!==H.guestConn)return;
  if(d.t==='name'){const v=nmClean(d.name);if(v&&conn.seat>=0){g.names[conn.seat]=v;hostJoinLog(conn);hostBroadcast();}return;}
  const s=conn.seat;
  if(d.t==='move')hostMove(s,d.n,d.code,conn);
  if(d.t==='start')hostReady(s);
  if(d.t==='resign'&&!g.result&&g.started){g.result={winner:1-s,reason:'resign'};hostBroadcast();}
  if(d.t==='rematch')rematchOp(s,d.op);
  if(d.t==='draw'&&drawOp(g,s,d.op))hostBroadcast();   // drawOp: without GAME.drawOffer, only at a third repetition
  if(d.t==='voice')voiceOnMsg(d.op);}
function hostMove(s,n,code,conn){const g=H.game,pubFor=()=>({...hostPublic(),myHold:myHoldOf(s),...hostPriv()});if(conn&&n===g.moves.length-1&&g.moves[n]===code){conn.send({t:'state',game:pubFor()});return false;}
  // a simultaneous move sent again once both are revealed: its place is the seat's index
  if(conn&&simMode(g)&&n===0&&g.moves.length>=2&&g.moves[s]===code){conn.send({t:'state',game:pubFor()});return false;}
  if(g.result||!g.started||g.paused){conn&&conn.send({t:'nack'});return false;}
  const r=replay(g,g.moves,g.result);
  if(simHold(g,r)){if(n!==0||!H.guestConn&&s!==mySeat){conn&&conn.send({t:'nack'});return false;}
    const h=hostHold(s,code);if(h==='bad'){conn&&conn.send({t:'nack'});return false;}
    if(h==='dup'){conn&&conn.send({t:'state',game:pubFor()});return false;}
    hostBroadcast(true);return true;}if(r.over||r.st.turn!==s||n!==g.moves.length||!H.guestConn&&s!==mySeat){conn&&conn.send({t:'nack'});return false;}
  const cc=GAME.legal(r.st,code,g);if(!cc){conn&&conn.send({t:'nack'});return false;}
  const now=Date.now();
  if(g.running&&g.tc){g.clock[s]-=now-H.turnStart;if(g.clock[s]<=0){g.clock[s]=0;g.result={winner:1-s,reason:'time'};hostBroadcast();return false;}g.clock[s]+=g.tc.inc;}
  g.moves.push(cc);ctRec(g);g.draw=drawAfter(g.draw,s);g.running=true;H.turnStart=now;hostBroadcast(true);return true;}
let saveTick=0;
// Chat: the host keeps every message in H.game.chat ({n: author, w: from a spectator, m: text, v: shown to the players}).
// Players' messages go to everyone at once; a spectator's reaches the players only once the game is over (chatReveal,
// at each broadcast): the host filters (hostPublic), a player's page never receives them before. A spectator without a
// name cannot write (the host ignores it too).
const CHATMAX=100,chatClean=v=>String(v||'').replace(/\s+/g,' ').trim().slice(0,200);
// The chat also carries the game's log, written by the host ({k: i18n key, a: its values}, shown to everyone, in each
// one's language): a player or a named spectator joins, the game starts, a rematch, the result.
function hostLog(k,a,quiet){const g=H.game;if(!g.chat)g.chat=[];g.chat.push({k,a:a||{}});if(g.chat.length>CHATMAX)g.chat.splice(0,g.chat.length-CHATMAX);if(!quiet)hostBroadcast();}
function hostJoinLog(conn){if(conn&&conn.jpend&&conn.seat>=0){conn.jpend=false;const g=H.game,n=g.names[conn.seat];if(g.match&&(g.match.k>0||mSeen(g,n)))return;hostLog('lg_join',{n},true);}}
// A Mochalunt table (its chat goes on from the previous one) also shows them before its game starts.
function chatReveal(){const g=H.game;if(!g||!g.chat)return;if(g.anOnly){for(const x of g.chat)if(x.w)x.v=1;return;}const o=replay(g,g.moves,g.result).over;
  if(!o){g.endLog=false;if(!(g.match&&!g.started))return;}
  else if(!g.endLog){g.endLog=true;hostLog(o.w<0?'draw':'wins',o.w<0?{why:o.why}:{n:g.names[o.w]||'',why:o.why},true);}
  for(const x of g.chat){if(x.w)x.v=1;delete x.h;}}
// A message has an id (i), made where it is written: the same message, come twice (by the table and by the coquille of a
// match, or merged when a player joins), is kept once. o: {i: the id, r: the author's role in the match ('c'|'i')}
const chatId=()=>Math.random().toString(36).slice(2,10),chatIdOk=i=>typeof i==='string'&&/^[a-z0-9]{4,12}$/.test(i);
function hostChatAdd(n,w,m,o){const g=H.game;m=chatClean(m);n=nmClean(n);if(!m||!n)return false;if(!g.chat)g.chat=[];const i=o&&chatIdOk(o.i)?o.i:g.match?chatId():null;if(i&&g.chat.some(x=>x.i===i))return false;
  let c;if(!w){if(o&&(o.r==='c'||o.r==='i')&&g.match)c=o.r==='c'?0:1;else{c=Math.max(0,g.names.indexOf(n));if(g.match&&g.match.seats)c=g.match.seats[c]==='c'?0:1;}}else{const x=g.chat.find(x=>x.w&&x.n===n&&x.c!=null);c=x?x.c:2+new Set(g.chat.filter(x=>x.w&&x.m).map(x=>x.n)).size%6;}g.chat.push(i?{n,w:w?1:0,m,c,i}:{n,w:w?1:0,m,c});
  if(g.chat.length>CHATMAX)g.chat.splice(0,g.chat.length-CHATMAX);return true;}
function hostChat(n,w,m,o){if(hostChatAdd(n,w,m,o))hostBroadcast();}
function chatSend(){const i=$('chatIn'),m=chatClean(i.value);if(!m||!view)return;
  if(srvT()){if(!SRV.compte){acctOpen('chat');return;}if(SRV.st!=='on')return;srvDo({t:'dire',m});i.value='';CH.seen=-2;return;}   // (the connection down: the message stays in the field)
  if(role==='host')hostChat(view.names[seatN()]||nickGet()||t('p1'),false,m,{i:undefined,r:null});
  else if(C.conn&&C.conn.open&&(role==='guest'||(role==='watch'&&C.name)))C.conn.send({t:'chat',m});
  else return;
  i.value='';CH.seen=-2;}   // one's own message: seen
let CH={seen:-1,key:''};
// Voice chat, between the two players only (never the spectators): one proposes ({t:'voice',op:'ask'}), the other accepts
// or declines; the microphone is asked only once accepted. The audio goes straight between the two pages (PeerJS media
// call, the guest calls the host); the data link carries the offer, the answer and the hang-up. Mute: the track is
// disabled; the voice's volume is its own <audio> element, apart from the game's sounds. The call goes through the relay
// (common/ice.js) when no direct way works; failing even that, said after 15 s.
let V={st:'off',note:''};   // st: off | out (offered) | in (offered to me) | conn (accepted, connecting) | on; with: the other one at a table
// At a shared analysis (decision of Thibault, 25.11.2026), a call between two of those there, players or spectators,
// chosen in the card « Table d'analyse » (« Inviter au vocal », then a line): V.with is the other one's id (anMe()); one
// call at a time per person, the busy ones marked (g.an.busy). The offer, the answer and the hang-up go through the
// host ({t:'voice',op,to} from a page, {t:'voice',op,from} to it), which answers itself when it is the one called; the
// audio goes straight between the two pages, the caller being the one that is not the host (of two others, the smaller
// id). Between the two players of a game, and at a table by « Proposer le vocal », the call is the one above, unchanged.
const vNm=()=>V.nom?V.nom:V.with?anName(anA(),V.with):(view&&view.names[1-seatN()])||t(seatN()===0?'p2':'p1');
const vCaller=()=>!V.with?role==='guest':role==='host'?false:V.with===(anA()||{}).own||anMe()<V.with;
const vPeer=()=>V.with||C.host;
// (voiceAll: at a server table, calls beyond the two players — spectators, an analysis table — only where the server
// allows them; waya.games ties calls between the two players of a game only: vocalQui « joueurs », 01.12.2026)
const voiceAll=()=>!srvT()||SRV.vocalQui!=='joueurs';
const voiceOk=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)&&typeof Peer!=='undefined'&&(!srvT()||!!SRV.vocal);   // a server table: if that server ties calls (step 7)
const voiceNet=()=>(role==='host'&&!!H.guestConn&&H.guestConn.open)||(role==='guest'&&!!C.conn&&C.conn.open);
function voiceSend(op){if(V.with){voiceTo(V.with,op);return;}try{if(role==='host'&&H.guestConn)H.guestConn.send({t:'voice',op});else if(role==='guest'&&C.conn)C.conn.send({t:'voice',op});}catch(e){}}
// a table's call: to the other one, through the host
function voiceTo(id,op){try{if(role==='host'){for(const c of H.conns)if(c.open&&c.peer===id){c.send({t:'voice',op,from:H.peerId});break;}}else if(C.conn&&C.conn.open)C.conn.send({t:'voice',op,to:id});}catch(e){}}
// host: a table's voice message from a page, answered here or passed on
function voiceRelay(conn,d){const g=H.game;if(!g||!g.an||typeof d.to!=='string')return;if(d.to===H.peerId){voiceOnMsg(d.op,conn.peer);return;}
  for(const c of H.conns)if(c.open&&c.peer===d.to){try{c.send({t:'voice',op:d.op,from:conn.peer});}catch(e){}break;}}
// at a table: tell the host whether I am in a call (or offering one), for the « busy » mark
function voiceBusy(){if(!anaNet()||!anA())return;const on=V.st!=='off';if(on!==!!AN.busy){AN.busy=on;anSend({op:'busy',on});}}
function voiceInvite(id){if(srvT()){AN.pick=false;svAsk(id);return;}if(V.st!=='off'||!anaNet()||!id||id===anMe())return;AN.pick=false;V={st:'out',note:'',with:id};voiceTo(id,'ask');voiceUi();}
function voiceUi(){voiceBusy();if(view&&!$('game').hidden)renderGame();}
function voiceStop(note,tell){if(coqV())return;if(V.srv){svStop(note,tell);return;}const v=V;if(tell&&v.st!=='off')voiceSend('bye');clearTimeout(v.to);
  try{v.call&&v.call.close();}catch(e){}try{v.stream&&v.stream.getTracks().forEach(k=>k.stop());}catch(e){}
  if(v.audio){try{v.audio.srcObject=null;v.audio.remove();}catch(e){}}
  V={st:'off',note:note||''};voiceUi();}
function voiceMic(){return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(st=>{
  if(V.st!=='conn'){st.getTracks().forEach(k=>k.stop());return null;}V.stream=st;V.muted=false;return st;});}
function voiceConnect(){clearTimeout(V.to);V.to=setTimeout(()=>{if(V.st==='conn')voiceStop(t('vFail'),true);},15000);
  if(vCaller()&&peer&&V.stream){const c=peer.call(vPeer(),V.stream);voiceCall(c);}}
function voiceCall(c){V.call=c;c.on('stream',rs=>{if(V.call!==c)return;clearTimeout(V.to);
    if(!V.audio){const a=document.createElement('audio');a.autoplay=true;a.setAttribute('playsinline','');a.hidden=true;document.body.appendChild(a);V.audio=a;}
    V.audio.srcObject=rs;V.audio.volume=voiceVol()/100;const pl=V.audio.play&&V.audio.play();
    if(pl&&pl.catch)pl.catch(()=>{const f=()=>{if(V.audio&&V.audio.paused)V.audio.play().catch(()=>{});};document.addEventListener('pointerdown',f,{once:true});document.addEventListener('keydown',f,{once:true});});   // autoplay refused (a call started by itself): at the first touch
    V.st='on';voiceUi();});
  c.on('close',()=>{if(V.call===c)voiceStop(t('vEnd'),false);});c.on('error',()=>{if(V.call===c)voiceStop(t('vFail'),true);});}
function voiceIncoming(c){if(coqV()&&!V.with){try{c.close();}catch(e){}return;}const exp=V.with||role==='host'&&H.guestConn&&H.guestConn.peer;if(V.st!=='conn'||!V.stream||!exp||c.peer!==exp){try{c.close();}catch(e){}return;}
  c.answer(V.stream);voiceCall(c);}
function voiceAsk(){if(srvT()){svAsk();return;}if(coqV()){if(!CV.relay)coqVoice('ask');return;}if(V.st!=='off'||!voiceNet()||RLY.on)return;V={st:'out',note:''};voiceSend('ask');voiceUi();}
function voiceAnswer(yes){if(V.srv){svAnswer(yes);return;}if(coqV()){coqVoice(yes?'yes':'no');return;}if(V.st!=='in')return;if(!yes){voiceSend('no');V={st:'off',note:''};voiceUi();return;}
  V.st='conn';voiceUi();voiceMic().then(st=>{if(!st)return;voiceSend('yes');
    if(V.with&&vCaller()){clearTimeout(V.to);V.to=setTimeout(()=>{if(V.st==='conn')voiceStop(t('vFail'),true);},15000);}   // a table's call: I call once the other one has its microphone (go)
    else voiceConnect();},()=>voiceStop(t('vMic'),true));}
function voiceOnMsg(op,from){if(coqV()&&!from){if(op==='ask'||op==='reask')voiceSend('no');return;}   // in the coquille: the call is the coquille's (an older page's offer: declined)
  // a table's call: from someone else than the one I am talking to: busy; a players' offer while I am in a table's call: busy
  if(from&&V.st!=='off'&&V.with!==from){if(op==='ask')voiceTo(from,'busy');return;}
  if(!from&&V.with){if(op==='ask')try{if(role==='host'&&H.guestConn)H.guestConn.send({t:'voice',op:'no'});else if(C.conn)C.conn.send({t:'voice',op:'no'});}catch(e){}return;}
  if(!from&&RLY.on&&(op==='ask'||op==='reask')){voiceSend('relay');if(V.st==='out')V={st:'off',note:t('vRelayNo')};voiceUi();return;}   // through the relay: no voice
  if(op==='relay'&&V.st==='out'){V={st:'off',note:t('vRelayNo')};voiceUi();return;}
  if(op==='ask'||op==='reask'){if(V.st==='out'&&role==='guest'&&!from)V={st:'off',note:''};   // both offered at once: the host's offer stands
    if(V.st!=='off')return;V={st:'in',note:'',with:from||undefined};tone(520,.12,.05);voiceUi();}
  else if(op==='cancel'&&V.st==='in'){V={st:'off',note:''};voiceUi();}
  else if(op==='busy'&&V.st==='out'&&V.with&&from===V.with){V={st:'off',note:t('an_vBusy',{n:vNm()})};voiceUi();}   // a table's call: already in another one
  else if(op==='no'&&V.st==='out'){V={st:'off',note:t('vNo',{n:vNm()})};voiceUi();}
  else if(op==='yes'&&V.st==='out'){V.st='conn';voiceUi();voiceMic().then(st=>{if(!st)return;if(!vCaller())voiceSend('go');voiceConnect();},()=>voiceStop(t('vMic'),true));}
  else if(op==='go'&&V.st==='conn'&&V.stream)voiceConnect();
  else if(op==='bye'){if(V.st!=='off')voiceStop(t('vEnd'),false);}}
// Never the voice through the relay (Metered's quota; decision of Thibault, 28.11.2026). The link to the other player
// relayed (the pair its connection chose, from getStats, every 3 s): the offer button greyed, the reason in its tooltip;
// an offer from the other side answered 'relay' (said there); an offer or a call being set up dropped. A call whose own
// connection goes through the relay (a table's call too) is hung up. The link direct again: the button back.
const RLY={on:false};
function pcRelayed(pc){if(!pc||!pc.getStats)return Promise.resolve(false);
  return pc.getStats().then(st=>{let p=null;st.forEach(s=>{if(s.type==='transport'&&s.selectedCandidatePairId)p=st.get(s.selectedCandidatePairId)||p;});
    if(!p)st.forEach(s=>{if(s.type==='candidate-pair'&&s.nominated&&s.state==='succeeded')p=s;});if(!p)return false;
    const l=st.get(p.localCandidateId),r=st.get(p.remoteCandidateId);return !!(l&&l.candidateType==='relay'||r&&r.candidateType==='relay');}).catch(()=>false);}
const linkPc=()=>{const c=role==='host'?H.guestConn:role==='guest'?C.conn:null;return c&&c.open?c.peerConnection:null;};
function relayWatch(){if(typeof RTCPeerConnection==='undefined')return;
  const pc=linkPc();(pc?pcRelayed(pc):Promise.resolve(false)).then(on=>{if(on===RLY.on)return;RLY.on=on;
    if(on&&!coqV()&&!V.with&&V.st!=='off'&&V.st!=='on'){if(V.st==='in')voiceSend('relay');voiceStop(t('vRelayEnd'),V.st!=='in');}else voiceUi();});
  const vc=V.call&&V.call.peerConnection;if(vc&&V.srv){const v=V;pcRelayed(vc).then(on=>{if(V===v&&v.st==='on'&&on!==v.rl){v.rl=on;srvRaw({t:'vocal',op:'etat',id:v.sid,relais:on});}});}
  else if(vc&&!coqV())pcRelayed(vc).then(on=>{if(on&&V.call&&V.call.peerConnection===vc)voiceStop(t('vRelayEnd'),true);});}
setInterval(relayWatch,3000);
// ---------- Voice at a server table (step 7; ~/Jeux/serveur/PROTOCOLE.md § 2 ter) ----------
// The offer, the answer and the hang-up go through the server ({t:'vocal', op}); the call accepted, the server gives
// both pages a « go »: two PeerJS names for our rendez-vous (rdv), its address, and the STUN and relay servers
// (coturn on turn.waya.games, credentials of 12 h). The audio then goes straight between the two browsers, through
// our relay only when nothing else works (allowed here: the Metered rule « never through the relay » stays for the
// links by PeerJS of before). Both take their microphone at « go »; the caller places the call (again until 15 s,
// the other one perhaps not yet at the rendez-vous), the other answers once it has its own. In the site's coquille,
// the call itself is the coquille's (COQ.srvCall: it goes on from page to page); this page then shows its state (V.coq).
// V for such a call: srv, sid (the server's id), with (the other's account id, at an analysis), nom (their name).
function svAsk(a){if(V.st!=='off'||SRV.st!=='on')return;const v={st:'out',note:'',srv:1,with:a,nom:a?anName(anA(),a):((view&&view.names[1-seatN()])||'')};V=v;voiceUi();
  srvTab({t:'vocal',op:'ask',a}).then(r=>{if(r.t==='ok'&&(V!==v||v.st!=='out')){srvRaw({t:'vocal',op:'cancel',id:r.id});return;}if(V!==v)return;   // cancelled before the answer
    if(r.t==='ok'){v.sid=r.id;if(r.nom)v.nom=r.nom;voiceUi();return;}
    V={st:'off',note:r.erreur==='occupe'?t('an_vBusy',{n:vNm()}):r.erreur==='reseau'||r.erreur==='delai'?t('vFail'):srvErrTxt(r.erreur,r)};voiceUi();});}
function svCancel(){const v=V;if(!v.srv||v.st!=='out')return;if(v.sid)srvRaw({t:'vocal',op:'cancel',id:v.sid});V={st:'off',note:''};voiceUi();}
function svAnswer(yes){const v=V;if(!v.srv||v.st!=='in')return;srvRaw({t:'vocal',op:yes?'yes':'no',id:v.sid});
  if(!yes){V={st:'off',note:''};voiceUi();return;}v.st='conn';v.to=setTimeout(()=>{if(V===v&&v.st==='conn'&&!v.g)svStop(t('vFail'),true);},15000);voiceUi();}
function svOn(d){const v=V,mine=v.srv&&v.sid===d.id;
  if(d.op==='ask'){if(v.st!=='off'){srvRaw({t:'vocal',op:'occupe',id:d.id});return;}   // already in a call (or offering one)
    if(!srvT()||!d.de)return;V={st:'in',note:'',srv:1,sid:d.id,with:d.de.id,nom:d.de.nom};tone(520,.12,.05);voiceUi();return;}
  if(!mine)return;
  if(d.op==='cancel'){if(v.st==='in'||v.st==='out'){V={st:'off',note:v.st==='out'?t(d.raison==='absent'?'vGone':d.raison==='regle'?'vRule':'vNoAns',{n:vNm()}):''};voiceUi();}else if(v.st==='conn'&&!v.g)svStop(t('vGone',{n:vNm()}),false);}
  else if(d.op==='no'&&v.st==='out'){V={st:'off',note:t('vNo',{n:vNm()})};voiceUi();}
  else if(d.op==='occupe'&&v.st==='out'){V={st:'off',note:t('an_vBusy',{n:vNm()})};voiceUi();}
  else if(d.op==='go'&&(v.st==='out'||v.st==='conn')&&!v.g)svGo(d);
  else if(d.op==='bye')svStop(t(d.raison==='regle'?'vRule':'vEnd'),false);}
const svPeerOpts=g=>{let u;try{u=new URL(g.rdv);}catch(e){return null;}const sec=u.protocol==='https:';
  return {debug:0,host:u.hostname,port:Number(u.port)||(sec?443:80),path:u.pathname,secure:sec,key:'peerjs',config:{iceServers:g.ice||[],...(typeof ICE!=='undefined'&&ICE.relay?{iceTransportPolicy:'relay'}:{})}};};   // ?relay: through our relay only (testing)
function svGo(g){const v=V;v.g=g;v.st='conn';if(g.avec&&g.avec.nom)v.nom=g.avec.nom;clearTimeout(v.to);
  if(ENCOQ){v.coq=1;coqPost({t:'srvcall',g,nom:v.nom});voiceUi();return;}   // the coquille (the site's, or a match's) keeps the call from page to page
  v.to=setTimeout(()=>{if(V===v&&v.st==='conn')svStop(t('vFail'),true);},20000);voiceUi();
  const o=svPeerOpts(g);if(!o){svStop(t('vFail'),true);return;}
  let p;try{p=new Peer(g.moi,o);}catch(e){svStop(t('vFail'),true);return;}v.peer=p;
  p.on('open',()=>{if(V===v){v.open=true;svDial(v);}});
  p.on('call',c=>{if(V!==v||c.peer!==g.lui||v.call){try{c.close();}catch(e){}return;}v.pend=c;svAnswerCall(v);});
  p.on('error',e=>{if(V!==v)return;if(e&&e.type==='peer-unavailable'){v.call=null;setTimeout(()=>svDial(v),1500);return;}   // the other not yet at the rendez-vous
    if(v.st==='conn'&&e&&/^(network|server-error|socket-error|socket-closed|unavailable-id|ssl-unavailable|browser-incompatible)$/.test(e.type))svStop(t('vFail'),true);});
  voiceMic().then(st=>{if(!st||V!==v)return;svDial(v);svAnswerCall(v);},()=>{if(V===v)svStop(t('vMic'),true);});}
function svDial(v){if(V!==v||v.st!=='conn'||!v.g||!v.g.appelle||!v.open||!v.stream||v.call)return;try{voiceCall(v.peer.call(v.g.lui,v.stream));}catch(e){}}
function svAnswerCall(v){if(V!==v||!v.pend||!v.stream)return;const c=v.pend;v.pend=null;c.answer(v.stream);voiceCall(c);}
function svStop(note,tell){const v=V;if(!v.srv)return;if(tell&&v.sid&&v.st!=='off')srvRaw({t:'vocal',op:v.st==='out'?'cancel':v.st==='in'?'no':'bye',id:v.sid});
  if(v.coq&&v.st!=='off')coqVoice('hang');clearTimeout(v.to);
  try{v.call&&v.call.close();}catch(e){}try{v.pend&&v.pend.close();}catch(e){}try{v.stream&&v.stream.getTracks&&v.stream.getTracks().forEach(k=>k.stop());}catch(e){}
  try{v.peer&&v.peer.destroy();}catch(e){}if(v.audio){try{v.audio.srcObject=null;v.audio.remove();}catch(e){}}
  V={st:'off',note:note||''};voiceUi();}
const voiceVol=()=>{const v=LS.get('games-voicevol',80);return typeof v==='number'?v:80;};
function voiceMute(){if(coqV()||V.coq){coqVoice('mute');return;}if(!V.stream)return;V.muted=!V.muted;V.stream.getAudioTracks().forEach(k=>{k.enabled=!V.muted;});voiceUi();}
function voiceRender(){const tbl=seatN()<0&&anaNet(),b=$('voiceBox'),pl=coqV()?seatN()>=0&&(role==='host'||role==='guest')&&CV.ok:(seatN()>=0&&(role==='host'||role==='guest')||tbl&&(!!V.with||!!V.note))&&voiceOk();coqTell(pl);b.hidden=!pl;if(!pl)return;   // a spectator at a table: their call, or how the last one ended
  const o=vNm(),st=V.st,there=coqV()?CV.link:srvT()?SRV.st==='on'&&!!(SRV.vue&&SRV.vue.sieges[1-seatN()]&&SRV.vue.sieges[1-seatN()].present):!!(view&&view.names[1-seatN()])&&(role==='guest'||!!view.guestOn);
  if(st==='off'&&V.note&&!there&&!tbl)V.note='';
  {const rl=srvT()?false:coqV()?!!CV.relay:RLY.on,a=$('voiceAsk');a.hidden=st!=='off'||tbl;a.disabled=!there||rl;a.title=rl?t('vRelay'):'';
    if(rl)a.setAttribute('aria-description',t('vRelay'));else a.removeAttribute('aria-description');}
  $('voiceTxt').hidden=!(st==='out'||st==='in'||st==='conn'||st==='on'||V.note);
  $('voiceTxt').textContent=st==='out'?t('vOut',{n:o}):st==='in'?t('vInvite',{n:o}):st==='conn'?t('vConn'):st==='on'?t('vOn',{n:o}):V.note;
  $('voiceCancel').hidden=st!=='out';$('voiceIn').hidden=st!=='in';
  $('voiceCtl').hidden=!(st==='conn'||st==='on');$('voiceMute').disabled=!V.stream;
  $('voiceMute').textContent=V.muted?'🔇':'🎙';$('voiceMute').title=t(V.muted?'vUnmute':'vMute');$('voiceMute').setAttribute('aria-label',$('voiceMute').title);
  $('voiceMute').classList.toggle('on',!!V.muted);$('voiceVol').setAttribute('aria-label',t('vVol'));$('voiceVol').title=t('vVol');}
const chatShown=()=>{const b=$('chatBox'),R=document.documentElement;if(b.hidden)return false;if(isWide())return b.open;
  return R.classList.contains('chatup')||R.classList.contains('pchat')&&!!b.dataset.cm&&b.dataset.cm!=='none';};
const chatMsgs=()=>view&&Array.isArray(view.chat)?view.chat.filter(x=>x.m).length:0;
const chatUnread=()=>CH.seen<0?0:Math.max(0,chatMsgs()-CH.seen);
const CHATHUES=[210,12,140,275,35,330,180,95];
const chatHue=n=>{let h=0;for(const c of String(n))h=(h*31+c.charCodeAt(0))>>>0;return CHATHUES[h%CHATHUES.length];};
function chatRender(){const b=$('chatBox'),net=role==='host'||role==='guest'||role==='watch';b.hidden=!net||!view;if(b.hidden){chatUp(false);chatBtnSync();return;}
  const L=Array.isArray(view.chat)?view.chat:[],ul=$('chatList'),anonW=srvT()?!SRV.compte:role==='watch'&&!C.name,r=replay(view,view.moves,view.result);
  if(CH.seen<0||chatShown())CH.seen=chatMsgs();
  const u=chatUnread();$('chatSum').textContent=u?t('chatN',{n:u}):t('chat');
  $('chatForm').hidden=anonW||!!C.refused;$('chatName').hidden=!anonW;$('chatName').textContent=t(srvT()?'ac_chat':'chatName');$('chatIn').placeholder=t('chatPh');
  const op=r.over||anaNet()||(view.match&&!view.started),h=$('chatHint'),hk=op?'':role==='watch'?'chatHintW':view.watchers>0?'chatHintP':'';h.hidden=!hk;if(hk)h.textContent=t(hk);
  chatBtnSync();const key=L.length+'|'+(L.length?JSON.stringify(L[L.length-1]):'')+'|'+lang;if(CH.key===key)return;CH.key=key;ul.textContent='';
  if(!L.length){const li=document.createElement('li');li.className='hint';li.textContent=t('chatEmpty');ul.appendChild(li);}
  for(const x of L){const li=document.createElement('li');
    if(x.k){const a={...(x.a||{})};if(a.why)a.why=a.v&&GAME.whyText?GAME.whyText(a.why,a.v):t(a.why,a.v);   // v: the reason's values (a server table: Diagonal Blocks, Ponte)
    li.className='log';li.textContent=t(x.k,a);ul.appendChild(li);continue;}
    const a=document.createElement('b');a.className='nm';a.style.setProperty('--nh',x.c!=null?CHATHUES[x.c%CHATHUES.length]:chatHue(x.n));a.textContent=x.n;li.appendChild(a);
    if(x.w){const o=document.createElement('span');o.className='obs';o.textContent=' ('+t('chatW')+')';li.appendChild(o);li.className='w';}
    li.append(lang==='fr'?'\u00a0: ':': ',x.m);ul.appendChild(li);}
  ul.scrollTop=ul.scrollHeight;}
const nmClean=v=>String(v||'').replace(/\s+/g,' ').trim().slice(0,24);

// --- guest / spectator ---
let C={};   // {code,cid,name,conn,retry}
function clientStart(raw,nm,asWatch){const code=cleanCode(raw);if(code.length<4){$('joinErr').textContent=t('codeShort');return;}
  clearTimeout(C.t);clearTimeout(C.ct);CH={seen:-1,key:''};C={hold:null,code,host:PID(code),play:!asWatch,name:nm,cid:MYID,retry:0,lostSince:0};if(NETF.code!==code)Object.assign(NETF,{code,n:0,fail:false});
  $('joinErr').textContent='';setHash((asWatch?'watch-':'join-')+codeShow(code));
  role='watch';mySeat=netSeat=-1;view=null;showGame();AN.free=false;AN.pt=null;status(t('st_conn'));clientWait();netProbe();if(NETW.st==='bad')netShow();
  const sv=LS.get(netKey('guest',code),null);   // last position seen as a guest: shown at once, and used to take over if the host does not come back
  if(!asWatch&&sv&&sv.code===code&&sv.cid){MYID=sv.cid;C.cid=MYID;}   // the identity this game knows (another tab of this browser may have given this one another)
  if(!asWatch&&sv&&sv.code===code&&sv.view&&!sv.view.result){role='guest';mySeat=netSeat=sv.seat;view={...sv.view,recvAt:Date.now()};C.lostSince=Date.now();renderGame();}
  {const pd=LS.get(netKey('pending',code),null);if(!asWatch&&pd&&pd.code===code&&view&&view.moves.length===pd.n){C.pending={n:pd.n,code:pd.mv,at:Date.now(),sent:0};pendView();sending=true;renderGame();}}
  const me=newPeer();peer=me;const c0=C;me.on('open',()=>{if(peer===me&&C===c0)clientConnect();});
  me.on('call',c=>{if(peer===me&&V.with)voiceIncoming(c);else{try{c.close();}catch(e){}}});   // a table's call only
  me.on('error',e=>{if(peer!==me)return;if(e.type==='peer-unavailable'){clientLost();if(!view&&C.none)clientNone();}
    else if(e.type==='network'||e.type==='server-error'||e.type==='socket-error'){status(t('st_noMm'));clientRetry();}});
  me.on('disconnected',()=>setTimeout(()=>{try{if(!me.destroyed)me.reconnect();}catch(e){}},1500));}
// no table answers the code: said after about twenty seconds, with Retry and Home; the attempts go on meanwhile
function clientWait(){const c1=C;C.none=false;clearTimeout(C.nt);C.nt=setTimeout(()=>{if(C===c1&&!view&&!C.stop){C.none=true;clientNone();}},20000);}
function clientNone(){if(netWarn()){netShow();return;}status(t('st_none'),'',[{label:t('retry'),primary:true,on:()=>{clientWait();status(t('st_conn'));clearTimeout(C.t);C.t=null;if(peer&&peer.open)clientConnect();else clientRetry();}},{label:t('home'),on:()=>$('homeBtn').onclick()}]);}
function clientConnect(){if(C.stop||!peer||!peer.open)return;const conn=peer.connect(C.host,{reliable:true});C.conn=conn;clearTimeout(C.ct);
  C.ct=setTimeout(()=>{if(C.conn===conn&&!conn.open){if(!iceUp(conn)&&conn.peerConnection&&conn.peerConnection.remoteDescription)clientNetFail();clientLost();}},7000);
  conn.on('error',e=>{if(e&&e.type==='negotiation-failed'&&!(C.conn&&C.conn.open))clientNetFail(true);});   // the checks failed: no way between the two
  conn.on('open',()=>{clearTimeout(C.ct);C.retry=0;NETF.n=0;if(NETF.fail){NETF.fail=false;netShow();}conn.send({t:'hello',role:C.play?'play':'watch',cid:C.cid,inst:INST,name:C.name,ask:!!C.ask,s:mySeat>=0&&view?(C.pending&&C.pending.base||view):null});C.lastSeen=Date.now();
    if(C.pending){C.pending.sent=Date.now();conn.send({t:'move',n:C.pending.n,code:C.pending.code});}});   // a move confirmed during the cut
  conn.on('data',d=>{if(C.conn===conn)clientOnData(d);});
  conn.on('close',()=>{if(C.conn===conn&&!C.stop)clientLost();});}
// twice the answer came and no way was found (or once the checks failed outright): the link cannot form
function clientNetFail(hard){if(C.stop)return;NETF.n++;if((hard||NETF.n>=2)&&!NETF.fail){NETF.fail=true;netShow();}}
function clientLost(ms){if(C.stop)return;if(V.st!=='off')voiceStop(t('vEnd'),false);C.lostSince=C.lostSince||Date.now();sending=false;if(C.pending)sending=true;
  if(view&&!view.tree&&!view.paused&&view.started&&!view.result){const r=replay(view,view.moves,view.result);
    if(!r.over&&r.st.turn!==mySeat){view.clock=remaining();view.running=false;view.elapsed=0;view.paused=true;view.recvAt=Date.now();}}
  if(view)renderGame();clientRetry(ms);}
// the next attempt: often during the first 15 s, then every 3.5 s; a player takes the table over (not a finished game,
// unless it is a shared analysis)
function clientRetry(ms){if(C.stop)return;if(C.t){if(ms==null)return;clearTimeout(C.t);}C.t=setTimeout(()=>{C.t=null;if(C.stop)return;
  if(role==='guest'&&seatN()>=0&&view&&C.lostSince&&Date.now()-C.lostSince>=NET_TAKE&&(!!view.tree||!replay(view,view.moves,view.result).over)){becomeHost();return;}
  if(peer&&peer.open)clientConnect();else{if(peer&&!peer.destroyed){try{peer.reconnect();}catch(e){}}clientLost();}},ms!=null?ms:C.lostSince&&Date.now()-C.lostSince<15000?NET_RETRY:3500);}
function clientOnData(d){if(!d||typeof d!=='object')return;C.lastSeen=Date.now();if(d.t==='ping'){try{if(C.conn&&C.conn.open)C.conn.send({t:'pong'});}catch(e){}return;}if(d.t==='pong')return;
  // the host is leaving (its page closes or reloads): the guest takes the table over at once, a spectator tries again
  if(d.t==='bye'){const c=C.conn;C.conn=null;try{c&&c.close();}catch(e){}if(role==='guest'&&seatN()>=0)C.lostSince=Date.now()-NET_TAKE;clientLost(250);return;}
  // the seat asked for is held by a player no longer connected: the player there is asked
  if(d.t==='seatWait'){clearTimeout(C.nt);C.none=false;status(t('seat_wait',{n:d.n||'…'}));return;}
  if(d.t==='welcome'){role=d.role;mySeat=netSeat=d.seat;if(view&&view.g0)anaNetView(view.g0);if(d.note)status(d.note);if(C.ask&&role==='guest'){C.ask=false;if(!d.known)nameOv('play');}}
  else if(d.t==='voice'){if(d.from){if(view&&view.tree)voiceOnMsg(d.op,d.from);}else if(role==='guest')voiceOnMsg(d.op);}
  else if(d.t==='reject'){C.stop=true;C.conn=null;clearTimeout(C.t);clearTimeout(C.nt);try{peer.destroy();}catch(e){}clientRefused(d.why);}
  else if(d.t==='state'){sending=false;C.lostSince=0;if(C.pending&&d.game.moves.length>C.pending.n)pendClear();
    if(C.hold&&(d.game.myHold===C.hold.code||d.game.moves.length))C.hold=null;
    showState(C.hold&&!d.game.myHold?{...d.game,myHold:C.hold.code}:d.game);if(C.pending){pendView();sending=true;renderGame();}}
  else if(d.t==='nack'){sending=false;if(C.hold){C.hold=null;if(view)view.myHold=null;resetUi();}if(C.pending){if(C.pending.base)view=C.pending.base;pendClear();}C.nackAt=Date.now();setTimeout(()=>{if(view)renderGame();},5000);status(t('st_nack'));renderGame();}}

// Refused by the table: two players already there (t_refused), a request declined (seat_no) or lapsed (seat_gone):
// « Observer cette partie » and Home; the same player in another tab (t_dup): this page stops, Home only
function clientRefused(why){const code=C.code,dup=why==='t_dup';if(!dup){const sg=LS.get(netKey('guest',code),null);if(sg&&sg.code===code){LS.del(netKey('guest',code));LS.del(netKey('pending',code));}}
  if(V.st!=='off')voiceStop('',false);nameOv('');C.pending=null;C.refused=why;role='watch';mySeat=netSeat=-1;sending=false;if(view)renderGame();else refusedBar();}   // the position shown stays, frozen
function refusedBar(){const code=C.code;status(t(C.refused),'',[C.refused==='t_dup'?null:{label:t('watchThis'),primary:true,on:()=>{const w=nickGet();clientStart(code,w,true);LS.set(K('p2p-watch'),{code,name:w});if(!w)nameOv('watch');}},{label:t('home'),on:()=>$('homeBtn').onclick()}]);}

// ---------- network (the game server: ~/Jeux/serveur/PROTOCOLE.md) ----------
// Step 5 of the server's plan (~/Jeux/serveur/CAHIER-DES-CHARGES.md): a game by link is a table of the game server,
// its referee (moves checked, clocks, absences, chat, rematch, the analysis after the game); the page shows it and
// proposes moves. One WebSocket per page (SRV.ws), opened when a table is wanted; the accounts go over HTTP.
// The server follows the page's address: waya.games → the real one; beta.waya.games, test.waya.games and this computer
// → the trial one (here ?serveur=<address> may name another one, kept in localStorage waya-serveur: a server run on the
// Mac); any other address (a test bench, a file): none, the tables stay peer to peer (the code above). ?noserveur: the
// server taken as unavailable, to try that mode.
// Tables begun before (peer to peer) end the old way: a link whose code the server does not know, or a game this device
// keeps as such (its save), goes to clientStart / hostStart. A new table has no such fallback (decision 13.2 of the plan:
// the page says the server is unavailable, tries again by itself, and offers the computer meanwhile).
// The page's view of a server table is the one of a link game (showState, renderGame): role 'guest' at a seat, 'watch'
// otherwise; C is {stop:true, code, srv:1} (the peer-to-peer client stays still); C.pending, C.hold, C.nackAt as there.
// Reprise (30.11.2026) : l'attente à une table du serveur — le créateur lance, la personne assise valide dans la minute
Object.assign(I18C.fr,{sv_launch:"Lancer la partie",sv_validate:"Valider",sv_seated:"{n} est assis.",sv_seatedAway:"{n} est assis, mais sa page ne répond pas.",sv_waitVal:"En attente de la validation de {n} ({s} s).",
  sv_youSit:"Vous êtes assis. {n} n'a pas encore lancé la partie.",sv_launched:"{n} lance la partie. Validez pour commencer ({s} s).",sv_stand:"Se lever",sv_sit:"S'asseoir",
  sv_notif:"Être prévenu par une notification",srv_leve:"Vous n'avez pas validé à temps : votre place est libérée.",srv_refuse:"Refuser"});
Object.assign(I18C.en,{sv_launch:"Start the game",sv_validate:"Confirm",sv_seated:"{n} is seated.",sv_seatedAway:"{n} is seated, but their page is not answering.",sv_waitVal:"Waiting for {n} to confirm ({s} s).",
  sv_youSit:"You are seated. {n} has not started the game yet.",sv_launched:"{n} is starting the game. Confirm to begin ({s} s).",sv_stand:"Stand up",sv_sit:"Sit down",
  sv_notif:"Notify me on this device",srv_leve:"You did not confirm in time: your seat has been freed.",srv_refuse:"Decline"});
Object.assign(I18C.es,{sv_launch:"Empezar la partida",sv_validate:"Confirmar",sv_seated:"{n} está sentado.",sv_seatedAway:"{n} está sentado, pero su página no responde.",sv_waitVal:"Esperando la confirmación de {n} ({s} s).",
  sv_youSit:"Estás sentado. {n} aún no ha empezado la partida.",sv_launched:"{n} empieza la partida. Confirma para comenzar ({s} s).",sv_stand:"Levantarse",sv_sit:"Sentarse",
  sv_notif:"Avisarme en este dispositivo",srv_leve:"No has confirmado a tiempo: tu sitio queda libre.",srv_refuse:"Rechazar"});
// Reprise (01.12.2026) : le maître du contrôle d'une table d'analyse du serveur
Object.assign(I18C.fr,{an_fige:"Table figée : {n} l'a quittée.",an_noneM:"Personne n'a le contrôle.",an_noneW:"Aucun des deux joueurs n'a encore pris le contrôle."});
Object.assign(I18C.en,{an_fige:"Table frozen: {n} has left it.",an_noneM:"Nobody has control.",an_noneW:"Neither player has taken control yet."});
Object.assign(I18C.es,{an_fige:"Mesa congelada: {n} la ha dejado.",an_noneM:"Nadie tiene el control.",an_noneW:"Ninguno de los dos jugadores ha tomado aún el control."});
const SRV_PROTO=1,SRV_JK='waya-jeton',SRV_CK='waya-compte';
const SRV=(()=>{const o={url:'',block:false,st:'off',ws:null,compte:null,n:0,cb:{},ecart:0,moteurs:null,wait:[],k:0,t:null,cle:'',vue:null,msgs:[],plus:false,down:0,keep:null,note:'',sat:false,salleOn:false,salle:null,inv:[]};
  try{if(typeof WebSocket==='undefined'||typeof fetch==='undefined'||!/^https?:$/.test(location.protocol))return o;
    const h=String(location.hostname||'').toLowerCase(),loc=h==='localhost'||h==='127.0.0.1'||h==='[::1]'||h.endsWith('.localhost');
    let u=h==='waya.games'||h==='www.waya.games'?'https://serveur.waya.games':h==='beta.waya.games'||h==='test.waya.games'||loc?'https://essai.serveur.waya.games':'';
    if(loc){const q=new URLSearchParams(location.search).get('serveur');if(q!==null){if(/^https?:\/\/[\w.:\[\]-]+$/.test(q))LS.set('waya-serveur',q);else LS.del('waya-serveur');}
      const x=LS.get('waya-serveur','');if(x)u=x;}
    o.url=u.replace(/\/+$/,'');o.block=/[?&]noserveur(=|&|$)/.test(location.search);
    const c=LS.get(SRV_CK,null);if(c&&LS.get(SRV_JK,''))o.compte=c;}catch(e){}   // the account last seen, until the server says
  return o;})();
const srvT=()=>!!C.srv&&(role==='guest'||role==='watch');   // this page shows a server table
const regV=()=>typeof REGLES!=='undefined'&&REGLES?REGLES.v:undefined;
const srvOld=()=>!!SRV.moteurs&&SRV.moteurs[GAME.id]!==undefined&&SRV.moteurs[GAME.id]!==regV();   // the page and the server's engine differ
function srvRaw(d){try{if(SRV.ws&&SRV.ws.readyState===1){SRV.ws.send(JSON.stringify(d));return true;}}catch(e){}return false;}
// a request: the server's answer ({t:'ok',…} or {t:'erreur',erreur}), 'reseau' without a connection, 'delai' after 10 s
function srvAsk(d){return new Promise(res=>{if(SRV.st!=='on'){res({t:'erreur',erreur:'reseau'});return;}const ref=++SRV.n;
  SRV.cb[ref]={res,to:setTimeout(()=>{if(SRV.cb[ref]){delete SRV.cb[ref];res({t:'erreur',erreur:'delai'});}},10000)};
  if(!srvRaw({...d,ref})){clearTimeout(SRV.cb[ref].to);delete SRV.cb[ref];res({t:'erreur',erreur:'reseau'});}});}
const srvTab=d=>srvAsk({...d,table:SRV.cle});
// wanted: a table shown, a request waiting for the connection, the home page saying the server is down
const srvWanted=()=>!!SRV.cle||SRV.wait.length>0||!!SRV.keep||SRV.salleOn||!!OW.code;
function srvConnect(){if(!SRV.url||SRV.ws)return;clearTimeout(SRV.t);SRV.t=null;if(SRV.st!=='down')SRV.st='conn';
  if(SRV.block){SRV.t=setTimeout(()=>{SRV.t=null;srvLost(null);},400);return;}
  let ws;try{ws=new WebSocket(SRV.url.replace(/^http/,'ws')+'/ws');}catch(e){srvLost(null);return;}
  SRV.ws=ws;const to=setTimeout(()=>{if(SRV.ws===ws&&SRV.st!=='on'){try{ws.close();}catch(e){}srvLost(ws);}},8000);
  // a connection dead without closing (sleep, network changed): a ping every 5 s once on; 10 s without any message,
  // a ping unanswered for 5 s, and the page connects again (seen: the last message, pend: the first ping unanswered)
  let seen=Date.now(),pend=0,pinged=0;const hb=setInterval(()=>{if(SRV.ws!==ws){clearInterval(hb);return;}if(ws.readyState!==1||SRV.st!=='on')return;const n=Date.now();
    if(pend&&n-pend>=5000&&n-seen>=10000){clearInterval(hb);try{ws.close();}catch(e){}srvLost(ws);return;}
    if(n-pinged>=5000){pinged=n;if(!pend)pend=n;srvRaw({t:'ping'});}},1000);
  ws.onopen=()=>{seen=Date.now();if(SRV.ws===ws)srvRaw({t:'bonjour',v:SRV_PROTO,jeton:LS.get(SRV_JK,'')||undefined});};
  ws.onmessage=e=>{seen=Date.now();pend=0;if(SRV.ws!==ws)return;let d;try{d=JSON.parse(e.data);}catch(x){return;}if(d&&d.t==='bonjour')clearTimeout(to);try{srvOn(d);}catch(x){console.error(x);}};
  ws.onclose=()=>{clearTimeout(to);clearInterval(hb);srvLost(ws);};ws.onerror=()=>{};}
// the connection fails or falls: the requests waiting are answered, the next attempt is set (0.5 s, then up to 5 s)
function srvLost(ws){if(ws&&SRV.ws!==ws)return;SRV.ws=null;const was=SRV.st;SRV.st='down';if(!SRV.down)SRV.down=Date.now();
  for(const k of Object.keys(SRV.cb)){const c=SRV.cb[k];delete SRV.cb[k];clearTimeout(c.to);c.res({t:'erreur',erreur:'reseau'});}
  const w=SRV.wait;SRV.wait=[];for(const f of w)try{f(false);}catch(e){}
  if(srvWanted()&&!SRV.t){SRV.t=setTimeout(()=>{SRV.t=null;if(srvWanted())srvConnect();},Math.min(5000,500*2**Math.min(SRV.k++,4)));}
  if(was==='on'&&srvT()&&SRV.vue)srvShow();else srvUi();}
// f(true) once the server has said bonjour, f(false) if this attempt fails (the attempts go on while wanted)
function srvReady(f){if(SRV.st==='on'){f(true);return;}SRV.wait.push(f);srvConnect();}
const srvRetry=()=>{SRV.k=0;clearTimeout(SRV.t);SRV.t=null;srvConnect();srvUi();};
function srvOn(d){
  if(d.ref!==undefined&&SRV.cb[d.ref]&&(d.t==='ok'||d.t==='erreur'||d.t==='mesParties'||d.t==='partie'||d.t==='ordi'||d.t==='pong'||d.t==='joueur'||d.t==='invitations')){const c=SRV.cb[d.ref];delete SRV.cb[d.ref];clearTimeout(c.to);c.res(d);if(d.t!=='erreur'||d.quoi!=='bonjour')return;}
  if(typeof d.heure==='number')SRV.ecart=d.heure-Date.now();
  if(d.t==='avis'){if(typeof WH!=='undefined')WH.avis(d);return;}   // somebody sat down at my table, my turn elsewhere (common/entete.js)
  if(d.t==='presents'){if(typeof WH!=='undefined')WH.presents(d.n);return;}
  if(d.t==='bonjour'){SRV.st='on';SRV.k=0;SRV.down=0;SRV.moteurs=d.moteurs||{};SRV.vocal=!!d.vocal;SRV.vocalQui=d.vocalQui||'tous';srvCompte(d.compte);if(typeof WH!=='undefined'&&typeof d.presents==='number')WH.presents(d.presents);
    const w=SRV.wait;SRV.wait=[];for(const f of w)try{f(true);}catch(e){}
    if(SRV.keep){SRV.keep=null;acctMsg(t('srv_back'));}
    if(!d.compte)SRV.inv=[];if(SRV.salleOn)srvRaw({t:'salle',jeu:GAME.id,ordi:true});if(OW.code)srvRaw({t:'ordi',code:OW.code});
    if(SRV.cle&&SRV.note!=='srv_ailleurs')srvRejoin();srvUi();return;}   // a page sent away (« ailleurs »): « Reprendre ici » only
  if(d.t==='erreur'){if(d.quoi==='bonjour'){if(d.erreur==='non_connecte'){LS.del(SRV_JK);srvCompte(null);}
      else if(d.erreur==='protocole'){SRV.block=true;SRV.note='srv_version';try{SRV.ws&&SRV.ws.close();}catch(e){}srvUi();}}return;}
  if(d.t==='compte'){srvCompte(d.compte);return;}
  if(d.t==='ferme'){LS.del(SRV_JK);srvCompte(null);return;}   // blocked, deleted, signed out elsewhere: the server closes
  if(d.t==='salle'){SRV.salle=d;salleRender();return;}
  if(d.t==='invitations'){SRV.inv=d.liste||[];if(typeof WH!=='undefined')WH.inv(SRV.inv.length);salleRender();endInvRender();return;}
  if(d.t==='vocal'){svOn(d);return;}
  if(d.t==='ordi'){if(d.code===OW.code)ordiShow(d.partie);return;}   // the game against the computer watched (ordiWatch)
  if(!SRV.cle||d.table!==SRV.cle)return;
  if(d.t==='table'){const {t:_,table,heure,msgs,msgsPlus,...v}=d;SRV.vue=v;SRV.msgs=(msgs||[]).slice();SRV.plus=!!msgsPlus;SRV.note=SRV.note==='srv_ailleurs'?'':SRV.note;srvShow();
    if(C.pending&&v.coups.length===C.pending.n)srvMove(C.pending.n,C.pending.code);   // a move kept during the cut
    if(C.hold&&!v.monCoup&&!v.coups.length)srvMove(0,C.hold.code);
    srvSit();return;}
  if(d.t==='maj'){const V=SRV.vue;if(!V)return;const {t:_,table,heure,ajout,...m}=d,was=(V.sieges||[]).map(x=>x&&x.nom);Object.assign(V,m);
    if(typeof WH!=='undefined'&&V.moi>=0&&!V.fin){const o=1-V.moi,nm=V.sieges&&V.sieges[o]&&V.sieges[o].nom;
      if(m.sieges&&!V.demarree&&nm&&nm!==was[o]&&SRV.compte&&V.proprio===SRV.compte.nom)WH.avis({quoi:'assis',code:SRV.cle,jeu:GAME.id,nom:nm,ici:true});
      else if(ajout&&ajout.coups&&V.demarree)setTimeout(()=>{try{if(view&&mySeat>=0&&replay(view,view.moves,view.result).st.turn===mySeat&&!view.result)WH.avis({quoi:'trait',code:SRV.cle,jeu:GAME.id,nom:nm,ici:true});}catch(e){}},0);}
    if(ajout)for(const k of Object.keys(ajout)){const a=ajout[k];V[k]=(Array.isArray(V[k])?V[k]:[]).slice(0,a.de).concat(a.l);}
    srvShow();if(m.demarree===false||m.sieges)srvSit();return;}
  if(d.t==='msgs'){const L=SRV.msgs,ids=new Set(L.map(x=>x.id));for(const x of d.msgs||[])if(!ids.has(x.id))L.push(x);L.sort((a,b)=>a.id-b.id);if(d.avant)SRV.plus=!!d.msgsPlus;if(SRV.vue)srvShow();return;}
  if(d.t==='ailleurs'){SRV.note='srv_ailleurs';srvShow();return;}
  if(d.t==='leve'){SRV.sat=true;srvFlash('srv_leve',10000);srvShow();return;}   // not confirmed within the minute: the seat is free again
  if(d.t==='refuse'){SRV.sat=true;if(SRV.vue&&SRV.vue.prive)SRV.note='srv_refused';else srvFlash('srv_refused',8000);srvShow();return;}
  if(d.t==='fermee'){SRV.note='srv_fermee';const c=SRV.cle;SRV.cle='';srvSaveDel(c);srvShow();return;}}
// the account: shown on the home page and at the table; null signed out
function srvCompte(c){if(typeof WH!=='undefined')WH.compte(c||null);const was=JSON.stringify(SRV.compte);SRV.compte=c?{id:c.id,nom:c.nom,muet:c.muet||0}:null;
  if(c)LS.set(SRV_CK,{id:c.id,nom:c.nom});else LS.del(SRV_CK);if(was!==JSON.stringify(SRV.compte)){acctRender();if(view&&!$('game').hidden)renderGame();}}
function srvUi(){acctRender();if(view&&!$('game').hidden)renderGame();else if(srvT()&&!view)srvWaitBar();}
// HTTP: /compte/… with the token when there is one; {ok:false, erreur:'reseau'} when the server does not answer
function srvPost(p,b){if(SRV.block||!SRV.url)return Promise.resolve({ok:false,erreur:'reseau'});const j=LS.get(SRV_JK,''),h={'Content-Type':'application/json'};if(j)h.Authorization='Bearer '+j;
  return fetch(SRV.url+p,{method:'POST',headers:h,body:JSON.stringify(b||{})}).then(r=>r.json().catch(()=>({ok:false,erreur:'serveur'}))).catch(()=>({ok:false,erreur:'reseau'}));}
// signed in or out: the connection says bonjour again (the server takes the page out of its tables; srvRejoin brings it back)
function srvHello(){if(SRV.st==='on')srvRaw({t:'bonjour',v:SRV_PROTO,jeton:LS.get(SRV_JK,'')||undefined});}
function srvSignOut(){const p=srvPost('/compte/deconnexion',{});LS.del(SRV_JK);srvCompte(null);p.then(()=>srvHello());}

// --- a table of the server ---
// open the table of code (a link, the code typed, « Parties en cours »): as a player (the players' code) or a spectator
function srvLink(code,play){code=cleanCode(code);try{stopAI();}catch(e){}navAt=null;clearTimeout(C.t);clearTimeout(C.ct);clearTimeout(C.nt);try{peer&&peer.destroy();}catch(e){}peer=null;
  C={stop:true,code,srv:1,play:!!play};SRV.cle=code;SRV.vue=null;SRV.msgs=[];SRV.note='';SRV.sat=false;CH={seen:-1,key:''};sending=false;
  role='watch';mySeat=netSeat=-1;view=null;AN.free=false;AN.pt=null;nameOv('');setHash((play?'join-':'watch-')+codeShow(code));showGame();status(t('srv_conn'));
  if(SRV.st==='on')srvRejoin();else srvReady(ok=>{if(!ok&&SRV.cle===code&&!SRV.vue)srvWaitBar();});}
// no table yet: connecting, or the server down (it tries again by itself)
function srvWaitBar(){if(SRV.note){srvNoteBar();return;}if(SRV.st==='on'||SRV.st==='conn'&&!SRV.down){status(t('srv_conn'));return;}
  status(t('srv_down'),'',[{label:t('retry'),primary:true,on:srvRetry},{label:t('srv_ai'),on:srvToAi},{label:t('home'),on:()=>$('homeBtn').onclick()}]);}
function srvToAi(){SRV.cle='';C={};try{LS.set(K('mode'),'ai');}catch(e){}if(COQKIND==='match'){coqPost({t:'leave'});return;}setHash('');location.reload();}
function srvRejoin(){const code=SRV.cle;if(!code)return;srvAsk({t:'rejoindre',table:code}).then(r=>{if(SRV.cle!==code||r.t==='ok')return;const e=r.erreur;
  if(e==='reseau'||e==='delai')return;   // the connection fell: it comes back by itself
  if(e==='table_inconnue'&&!SRV.vue){srvToP2P(code,C.play);return;}   // a table begun before the server (§ 4.9 of the plan)
  if(e==='prive'&&!SRV.compte){SRV.note='srv_priveIn';acctOpen('sit',()=>{SRV.note='';},true);}
  else SRV.note=e==='prive'?'srv_prive':e==='refuse'?'srv_refused':e==='table_inconnue'?'srv_gone':e==='version'?'srv_version':e==='trop_vite'?'srv_tropVite':'srv_err';
  SRV.errK=e;if(view&&!$('game').hidden)renderGame();else srvNoteBar();});}
function srvNoteBar(){const k=SRV.note;status(t(k,{e:SRV.errK||''}),'',[k==='srv_ailleurs'?{label:t('srv_here'),primary:true,on:()=>{SRV.note='';srvRejoin();}}:null,
  k==='srv_priveIn'?{label:t('ac_open'),primary:true,on:()=>acctOpen('sit',()=>{SRV.note='';},true)}:null,k==='srv_version'?{label:t('srv_reload'),primary:true,on:()=>location.reload()}:null,
  {label:t('home'),on:()=>$('homeBtn').onclick()}]);}
// the old way, for a code the server does not know (as init and joinClick did)
function srvToP2P(code,play){SRV.cle='';SRV.vue=null;C={};if(typeof Peer==='undefined'){status(t('noPeer'));return;}
  if(play){clientStart(code,nickGet()||t('p2'),false);C.ask=HT.want=true;return;}
  const wr=LS.get(K('p2p-watch'),null);if(wr&&wr.code===code){clientStart(code,wr.name||'',true);return;}clientStart(code,'',true);nameOv('watch');}
// arrived by the players' link, not seated, the game not begun: sit down (an account first), or watch
function srvSit(){const v=SRV.vue;if(!v||!C.play||SRV.sat||v.moi>=0||!v.code||v.anOnly||v.demarree||v.fin||v.match)return;   // (a match: its players are seated by the server)
  if(!SRV.compte){if(!LS.get(SRV_JK,'')){SRV.sat=true;acctOpen('sit',()=>{SRV.sat=false;},true);}return;}
  if(srvOld()){SRV.note='srv_version';srvShow();return;}
  const free=[0,1].some(s=>!v.sieges[s]||(!v.sieges[s].present&&v.sieges[s].nom!==v.proprio));
  SRV.sat=true;if(!free){srvFlash('t_refused',8000);return;}
  HT.want=true;srvTab({t:'asseoir'}).then(r=>{if(r.t==='erreur'&&r.erreur!=='reseau'&&r.erreur!=='delai')srvFlash(r.erreur==='refuse'?'srv_refused':'t_refused',8000);});}
// a short note in the bar (a refusal…), for ms (4 s by default)
function srvFlash(k,ms,v){SRV.flash={k,v:v||{},at:Date.now(),ms:ms||4000};if(view)renderGame();setTimeout(()=>{if(view)renderGame();},(ms||4000)+100);}
// the text of a refusal of the server (te_<key>, or the key itself)
const srvErrTxt=(e,v)=>I18N.en['te_'+e]!==undefined?t('te_'+e,{...(v||{}),d:v&&v.jusqua?srvDate(v.jusqua):''}):t('te_autre',{e});
// the server's reasons → the page's (replay(): the result when the moves do not end the game)
const SRV_WHY={time:'w_time',resign:'w_resign',agree:'w_agree',claim:'w_claim',abandon:'w_abandon',efface:'w_efface',arret:'w_arret'};
const srvWhy=w=>SRV_WHY[w]||(I18N.en[w]!==undefined?w:'w_stop');   // a reason unknown to the page (a game's own reasons are its keys): « game stopped »
// the server's view of the table → the page's view of a link game
function srvView(){const v=SRV.vue,now=Date.now(),sn=now+SRV.ecart,on=SRV.st==='on'&&SRV.note!=='srv_ailleurs';
  const S=v.sieges||[null,null],pres=s=>!!(S[s]&&S[s].present),h=v.horloge;let run=on&&!!h&&h.marche>=0;
  const clock=h?h.reste.slice():[0,0];if(h&&h.marche>=0&&!run)clock[h.marche]=Math.max(0,clock[h.marche]-(sn-h.depuis));   // frozen where the connection fell
  const g={size:GAME.size,...GAME.rules(v.regles||{}),tc:v.tc||null,first:'host',names:S.map(s=>s?s.nom||t('srv_noName'):''),moves:(v.coups||[]).slice(),ct:Array.isArray(v.ct)?v.ct.slice():null,
    clock,running:run,runSeat:run?h.marche:undefined,elapsed:run?Math.max(0,sn-h.depuis):0,result:v.fin?{winner:v.fin.w,reason:v.fin.why}:null,
    started:!!v.demarree,goIn:v.depart&&!v.demarree?Math.max(0,v.depart-sn):null,ready:(v.pret||[false,false]).slice(),lance:v.lance||null,held:(v.tient||[false,false]).slice(),myHold:v.monCoup||null,
    rematch:v.revanche||null,draw:v.nulle||null,guestOn:on&&pres(0)&&pres(1),watchers:v.spectateurs?v.spectateurs.n:0,wnames:v.spectateurs?[...v.spectateurs.noms,...Array(Math.max(0,v.spectateurs.n-v.spectateurs.noms.length)).fill('')]:[],   // '' : without an account (« Anonyme »)
    
    wcode:v.wcode||null,code:v.code||null,anOnly:!!v.anOnly,prive:!!v.prive,proprio:v.proprio||null,
    match:v.match?{code:v.match.code||v.match.wcode,k:v.match.k,j1:v.match.j1,seats:(v.match.roles||[null,null]).slice(),chosen:!!v.match.choisi,res:MATCH&&MATCH.srv?MATCH.res:{}}:null,th:[null,null],ver:v.coups?v.coups.length:0,
    srv:{sieges:S,ajournee:v.ajournee||null,relance:v.relance,moi:v.moi},chat:srvChat(S),an:null};
  if(v.an){const a=v.an;g.an={tree:a.arbre,path:(a.chemin||[]).slice(),ctl:a.mainId==null?null:a.mainId,req:(a.demandes||[]).map(x=>x.id),ev:a.ev||null,own:a.proprio,ownN:a.proprioNom||'',fige:!!a.fige,
    who:(a.qui||[]).map(x=>({id:x.id,n:x.nom||'',s:x.siege})),busy:[]};}
  // the clocks stopped: the game adjourned, the connection down, or the absent player's turn (unless their clock was restarted)
  const r=replay(g,g.moves,g.result),turn=r.st.turn;
  g.paused=g.started&&!v.fin&&!g.anOnly&&(!!v.ajournee||!on||(!r.over&&!simHold(g,r)&&!pres(turn)&&v.relance!==turn));
  return g;}
// the chat and the log, as the page keeps them: {n, w, m, c (the seat's colour)} or {k, a}
function srvChat(S){const nm=S.map(s=>s&&s.nom);return SRV.msgs.map(x=>{if(x.k){const a={...(x.v||{})};
    if((x.k==='wins'||x.k==='draw')&&a.t&&MATCH&&MATCH.srv&&a.t!==MTK+1)return {k:x.k==='wins'?'m_lgWin':'m_lgDraw',a:{n:a.n||'',k:a.t}};   // another table of the match: its game's reasons are not this page's
   if(a.why)a.why=srvWhy(a.why);return {k:x.k,a};}
  const n=x.n||t('srv_noName'),s=x.w?-1:nm.indexOf(x.n);return s>=0?{n,w:0,m:x.m,c:s}:{n,w:x.w?1:0,m:x.m};});}
// A table of a Mochalunt match on the server (step 8, PROTOCOLE.md § 2 quater): the match is the server's and the
// coquille's (mochalunt.html, which follows it and puts each table in its frame); the page reads it from the table's view
// (v.match) into MATCH ({srv:1, …}, the record's shape, so that the match card, the choice of seat and the frame over the
// board are those of the peer-to-peer tables) and keeps nothing of it. Opened out of the match's coquille: to it.
function srvMatch(){const v=SRV.vue,m=v&&v.match;if(!m){if(MATCH&&MATCH.srv){MATCH=null;MTK=-1;MTW='';}return false;}
  if(COQKIND!=='match'){location.replace('mochalunt.html#'+(m.code?'join-'+m.code:'watch-'+m.wcode));return true;}   // (in the site's coquille: its frame)
  const me=v.moi>=0?m.roles[v.moi]:null,res={};for(const k in m.res||{}){const x=m.res[k];res[k]={w:x.w,why:SRV_WHY[x.why]||x.why,partie:x.partie,names:{c:m.joueurs.c||'',i:m.joueurs.i||''}};}
  MATCH={srv:1,code:m.code||m.wcode,wcode:m.wcode,j1:m.j1,me,name:me?m.joueurs[me]||'':'',names:{c:m.joueurs.c||'',i:m.joueurs.i||''},res,next:m.suivante,fin:m.fin,
    prog:(m.prog||[]).map(g=>({id:g.jeu,page:g.page,name:g.nom,tc:g.tc,rules:g.regles,factice:!!g.factice,depart:!!g.depart})),id:m.id||null,test:!!m.test,depart:m.depart||null,issue:m.issue||null};   // the games, their pages and clocks: the match's prog (step M4)
  MTK=m.k;MTW=me?'t':'w';
  if(srvMatch.k!==m.k){srvMatch.k=m.k;coqPost({t:'ready',k:m.k,kind:MTW,title:document.title,srv:1});}
  return false;}
function srvShow(){if(!SRV.vue)return;if(srvMatch())return;const v=SRV.vue,g=srvView();role=v.moi>=0?'guest':'watch';mySeat=netSeat=v.moi;
  sending=false;if(C.pending&&g.moves.length>C.pending.n)pendClear();if(C.hold&&(g.myHold===C.hold.code||g.moves.length))C.hold=null;
  showState(C.hold&&!g.myHold?{...g,myHold:C.hold.code}:g);if(C.pending){pendView();sending=true;renderGame();}
  srvSave();srvTimer();}
// a move proposed: shown at once (pendView), kept until the server takes it; refused: the position comes back
function srvMove(n,code){srvTab({t:'coup',n,code}).then(r=>{if(r.t==='ok'||r.erreur==='reseau'||r.erreur==='delai'||!srvT())return;
  sending=false;if(C.hold){C.hold=null;if(view)view.myHold=null;resetUi();}if(C.pending){if(C.pending.base)view=C.pending.base;pendClear();}
  C.nackAt=Date.now();setTimeout(()=>{if(view)renderGame();},5000);srvShow();});}
function srvSend(code){const n=view.moves.length;
  if(simHold(view,replay(view,view.moves,view.result))){C.hold={code};view={...view,myHold:code};showState(view);srvMove(0,code);return;}
  sending=true;C.pending={n,code,at:Date.now(),sent:Date.now()};pendView();renderGame();srvMove(n,code);}
// an action at the table; a refusal said in the bar for a few seconds
function srvDo(d){srvTab(d).then(r=>{if(r.t!=='erreur'||r.erreur==='reseau')return;if(r.erreur==='compte_requis'){acctOpen('chat');return;}
  srvFlash('',4000,{txt:srvErrTxt(r.erreur,r)});if(SRV.vue)srvShow();});}   // (an analysis move shown at once: put back)
// the absences (§ 4.3 of the plan): the next time something changes in the bar (a command becomes possible)
function srvTimer(){clearTimeout(srvTimer.t);const v=SRV.vue;if(!v||v.fin||!v.demarree||v.moi<0)return;const o=1-v.moi,a=v.sieges[o]&&v.sieges[o].absent,sn=Date.now()+SRV.ecart;
  const at=[a&&a.arret?a.arret+SRV_D.relance:0,a?a.depuis+SRV_D.ajourner:0,a?a.depuis+SRV_D.reclamer:0,v.ajournee?v.ajournee.depuis+SRV_D.reclamer:0].filter(x=>x>sn);
  if(a&&a.arret&&a.arret+SRV_D.relance>sn)at.push(sn+1000);   // the seconds before « Relancer »
  if(at.length)srvTimer.t=setTimeout(()=>{if(srvT()&&view)renderGame();srvTimer();},Math.min(2**31-1,Math.max(200,Math.min(...at)-sn+50)));}
const SRV_D={relance:40e3,ajourner:120e3,reclamer:24*3600e3};   // the server's delays (lib/tables.js)
const srvDate=ms=>new Intl.DateTimeFormat(lang==='fr'?'fr-FR':lang==='es'?'es-ES':'en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(ms-SRV.ecart));
const srvLeft=ms=>{const s=Math.max(1,Math.ceil(ms/1000));return s<120?t('srv_s',{s}):t('srv_min',{m:Math.ceil(s/60)});};
// the bar of a server table, over the game's own message: the connection, a note, the game adjourned, the absent opponent
function srvBar(r){const v=SRV.vue;if(!v)return;const S=barLast,sn=Date.now()+SRV.ecart,me=v.moi,nm=s=>(view.names[s]||t(s?'p2':'p1'));
  if(SRV.note){srvNoteBar();return;}
  if(SRV.st!=='on'){if(r.over&&!anaNet())return;const long=SRV.down&&Date.now()-SRV.down>30000&&!r.over;status(t(r.over?'srv_downA':'srv_lost')+(long?t('srv_sgf'):''),'',[{label:t('retry'),on:srvRetry}]);return;}
  {const f=SRV.flash;if(f&&Date.now()-f.at<f.ms){status(f.k?t(f.k):f.v.txt,'',S.btns);return;}}
  if(r.over||!v.demarree||v.anOnly)return;
  if(v.ajournee){const can=me>=0&&v.ajournee.par===me&&!v.match,at=v.ajournee.depuis+SRV_D.reclamer;
    status(t('ab_ajournee')+(can&&sn<at?t('ab_reclamerAt',{d:srvDate(at)}):''),'',can&&sn>=at?[{label:t('ab_reclamer'),on:()=>srvDo({t:'reclamer'})}]:null);return;}
  if(me<0){const s=[0,1].find(q=>v.sieges[q]&&v.sieges[q].absent);if(s!==undefined&&view.paused)status(t('ab_away',{n:nm(s)})+t('ab_clock'));return;}
  const o=1-me,a=v.sieges[o]&&v.sieges[o].absent;if(!a||r.st.turn!==o||simHold(view,r))return;   // their turn, they are away
  const B=[],tx=[t('ab_away',{n:nm(o)})];
  if(v.relance===o)tx.push(t('ab_relanced'));else if(view.tc){tx.push(t('ab_clock'));const at=a.arret?a.arret+SRV_D.relance:0;
    if(at&&sn>=at)B.push({label:t('ab_relance'),primary:true,on:()=>srvDo({t:'relancer'})});else if(at)tx.push(t('ab_relanceIn',{t:srvLeft(at-sn)}));}
  {const at=a.depuis+SRV_D.ajourner;if(sn>=at)B.push({label:t('ab_ajourner'),on:()=>srvDo({t:'ajourner'})});else tx.push(t('ab_ajournerIn',{t:srvLeft(at-sn)}));}
  if(!v.match){const at=a.depuis+SRV_D.reclamer;if(sn>=at)B.push({label:t('ab_reclamer'),on:()=>srvDo({t:'reclamer'})});else if(at-sn<12*3600e3||sn-a.depuis>3600e3)tx.push(t('ab_reclamerAt',{d:srvDate(at)}));}
  status(tx.join(''),'',B);}
// the creator, before the start: decline the person seated in front, or close the table (frame over the board)
function srvOwnBtns(){const v=SRV.vue;if(!srvT()||!v||v.demarree||v.anOnly||!SRV.compte)return [];const B=[],own=v.proprio===SRV.compte.nom;
  if(v.match)return B;   // a match of the tournament: its players are seated by the server (the creator deletes the match and creates it again, MOCHALUNT.md § 2.3)
  if(v.moi<0){if(C.play&&v.code&&SRV.sat&&v.sieges.some(x=>!x))B.push({label:t('sv_sit'),on:()=>{SRV.sat=false;srvSit();}});return B;}   // stood up (or made to): sit down again
  if(!own){B.push({label:t('sv_stand'),on:()=>{SRV.sat=true;srvDo({t:'lever'});}});return B;}
  if(v.sieges[1-v.moi])B.push({label:t('srv_refuse'),on:()=>srvDo({t:'refuser'})});
  B.push({label:t('srv_close'),on:()=>{if(confirm(t('srv_closeQ')))srvDo({t:'fermer'});}});
  if(!v.sieges[1-v.moi]&&typeof WH!=='undefined'&&WH.notifState()==='default')B.push({label:t('sv_notif'),on:()=>WH.notifAsk().then(()=>{if(view)renderGame();})});
  return B;}
// A server table before its start (not a match's): the creator sets the conditions and launches; the one seated confirms
// within a minute, or is made to stand (the server). What this page says and offers: {msg, start (the main button's label, '')}
function srvPre(){const v=SRV.vue;if(!srvT()||!v||v.demarree||v.anOnly||v.match||v.fin||!v.sieges)return null;
  const me=v.moi,sp=v.sieges.findIndex(x=>x&&x.nom===v.proprio),own=me>=0&&me===sp,S=sp<0?null:v.sieges[1-sp],lance=!!(v.pret&&sp>=0&&v.pret[sp]),
    left=v.lance?Math.max(0,Math.ceil((v.lance.fin-(Date.now()+SRV.ecart))/1000)):0,nO=S?S.nom||t('srv_noName'):'',nP=v.proprio||'';
  let msg='',start='';
  if(own){if(S){if(lance)msg=t('sv_waitVal',{n:nO,s:left});else if(S.present){msg=t('sv_seated',{n:nO});start=t('sv_launch');}else msg=t('sv_seatedAway',{n:nO});}}
  else if(me>=0){if(lance){msg=t('sv_launched',{n:nP,s:left});start=t('sv_validate');}else msg=t('sv_youSit',{n:nP});}
  return {msg,start,lance};}
// « Parties en cours »: a server table where this player sits, kept on this device (K('srv-<code>')) to come back to it
function srvSave(){const v=SRV.vue;if(!v||v.moi<0||v.anOnly||!view||!SRV.cle)return;const k=K('srv-'+SRV.cle),g=view.g0||view;
  LS.set(k,{code:SRV.cle,seat:v.moi,view:{size:g.size,...GAME.rules(g),names:g.names.slice(),tc:g.tc,moves:g.moves.slice(),result:g.result||null},...saveStamp(k,g.moves.length)});}
function srvSaveDel(c){if(c)LS.del(K('srv-'+c));}
// a new table: with an account, the server up and the page's engine the server's; the table comes by its link (srvLink)
function srvCreate(){acctMsg('');if(!SRV.compte&&!LS.get(SRV_JK,'')){acctOpen('create',srvCreate);return;}
  const fv=$('cFirst').value,tc=tcRead('cTc',K('tc')),regles=GAME.form('c'),prive=!!($('cPriv')&&$('cPriv').checked),btn=$('createForm').querySelector('button[type=submit]');
  if(btn)btn.disabled=true;acctMsg(t('srv_conn'));
  srvReady(ok=>{if(btn)btn.disabled=false;if(!ok){srvDownHome(srvCreate);return;}
    if(!SRV.compte){acctMsg('');acctOpen('create',srvCreate);return;}
    if(srvOld()){acctMsg(t('srv_version'),[{label:t('srv_reload'),primary:true,on:()=>location.reload()}]);return;}
    srvAsk({t:'creer',jeu:GAME.id,v:regV(),regles,tc,prive,siege:fv==='me'?0:fv==='opp'?1:'hasard'}).then(r=>{
      if(r.t!=='ok'){if(r.erreur==='reseau'||r.erreur==='delai'){srvDownHome(srvCreate);return;}if(r.erreur==='compte_requis'){acctMsg('');acctOpen('create',srvCreate);return;}
        if(r.erreur==='version'){acctMsg(t('srv_version'),[{label:t('srv_reload'),primary:true,on:()=>location.reload()}]);return;}acctMsg(srvErrTxt(r.erreur,r));return;}
      acctMsg('');HT.want=true;srvLink(r.code,true);});});}
// the home page, the server down: said with Retry and the computer; it tries again by itself (srvWanted: SRV.keep)
function srvDownHome(again){SRV.keep=again||true;acctMsg(t('srv_down'),[{label:t('retry'),primary:true,on:()=>{acctMsg(t('srv_conn'));if(typeof again==='function')again();else srvRetry();}},
  {label:t('srv_ai'),on:()=>{SRV.keep=null;acctMsg('');const ms=$('modeSel');if([...ms.options].some(o=>o.value==='ai')){ms.value='ai';LS.set(K('mode'),'ai');}homeStep('play');}}]);
  if(!SRV.t&&!SRV.ws)srvLost(null);}
// a table of analysis opened from an analysis on one screen (an account needed)
function srvAnOpen(){if(!SRV.compte&&!LS.get(SRV_JK,'')){acctOpen('an',srvAnOpen);return;}
  const nm=s=>role==='ai'?(s===meS()?(SRV.compte&&SRV.compte.nom)||t('you'):t('computer')):seatName(s),d={t:'analyser',jeu:GAME.id,v:regV(),regles:GAME.rules(view),arbre:view.tree,chemin:view.moves.slice(),noms:[nm(0),nm(1)]};
  status(t('srv_conn'));
  srvReady(ok=>{if(!ok){status(t('srv_down'),'',[{label:t('retry'),primary:true,on:srvAnOpen}]);return;}if(!SRV.compte){acctOpen('an',srvAnOpen);return;}
    srvAsk(d).then(r=>{if(r.t!=='ok'){status(r.erreur==='reseau'||r.erreur==='delai'?t('srv_down'):r.erreur==='version'?t('srv_version'):srvErrTxt(r.erreur,r));return;}
      stopAI();hintMv=null;srvLink(r.code,false);setTimeout(()=>{if($('inviteBox'))$('inviteBox').open=true;},300);});});}

// --- the account: a card on the home page (link games) and a frame over the page to sign in or create one ---
function acctUi(){if(!SRV.url||$('acctBox'))return;const cf=$('createForm');if(!cf)return;
  const mk=(tg,a,par,txt)=>{const e=document.createElement(tg);for(const k in a)if(k==='hidden')e.hidden=a[k];else e.setAttribute(k,a[k]);if(txt)e.textContent=txt;if(par)par.appendChild(e);return e;};
  const box=mk('div',{class:'form acctbox',id:'acctBox',hidden:true});cf.before(box);
  {const jl=$('jName')&&$('jName').closest('label');if(jl)jl.hidden=true;}   // the name is the account's (an old code asks it over the board)
  mk('p',{class:'hint',id:'acctTxt'},box);const bx=mk('div',{class:'confirm'},box);mk('button',{type:'button',id:'acctBtn'},bx).onclick=()=>acctOpen('create');
  if(typeof slTx==='function'){const a=mk('a',{id:'acctPage',class:'acctlink',href:'compte.html'},box);
    a.addEventListener('click',()=>{if(typeof WH!=='undefined'&&WH.compteHref)a.href=WH.compteHref();});}   // back to this page once signed in
  mk('p',{class:'hint err',id:'acctMsg',hidden:true},box);mk('div',{class:'confirm',id:'acctMsgB',hidden:true},box);
  // the private table (§ 4.2): before the button
  const sb=cf.querySelector('button[type=submit]'),lb=mk('label',{class:'toggle',for:'cPriv'});mk('input',{type:'checkbox',id:'cPriv'},lb);lb.append(' ');mk('span',{id:'cPrivT'},lb);sb.before(lb);
  const ph=mk('p',{class:'hint',id:'cPrivTxt'});lb.after(ph);
  // a private game against the computer (06.12.2026): not in the salle, nor in the site's history; its player alone
  // sees it on his page. For a signed-in player only (a visitor's games are never shown); the choice is kept
  {const af=$('aiForm'),ab=af&&af.querySelector('button[type=submit]');if(ab){const la=mk('label',{class:'toggle',for:'aPriv',id:'aPrivL'}),ci=mk('input',{type:'checkbox',id:'aPriv'},la);la.append(' ');mk('span',{id:'aPrivT'},la);ab.before(la);
    ci.checked=!!LS.get('waya-ordi-prive',false);ci.onchange=()=>LS.set('waya-ordi-prive',ci.checked);}}
  // the frame
  const ov=mk('form',{class:'nameov acctov',id:'acctOv',hidden:true,novalidate:''},document.body),cd=mk('div',{class:'card',role:'dialog','aria-labelledby':'acT'},ov);
  mk('h2',{id:'acT'},cd);mk('p',{class:'hint',id:'acWhy'},cd);const fm=mk('div',{class:'form'},cd);
  const fld=(id,ty,ac,ml)=>{const l=mk('label',{for:id,id:id+'L'},fm);mk('span',{id:id+'T'},l);mk('input',{id,type:ty,class:'txt',autocomplete:ac,maxlength:ml,spellcheck:'false',autocapitalize:'off'},l);return l;};
  fld('acNom','text','username','24');fld('acMdp','password','current-password','200');fld('acMail','email','email','200');mk('p',{class:'hint',id:'acMailTxt'},fm);
  mk('p',{class:'hint err',id:'acErr',hidden:true},cd);
  const b1=mk('div',{class:'confirm'},cd);mk('button',{type:'submit',class:'primary',id:'acGo'},b1);mk('button',{type:'button',id:'acSwap'},b1);
  const ln=mk('p',{class:'hint aclinks'},cd);const fg=mk('a',{href:'#',id:'acForgot'},ln);mk('span',{id:'acSep'},ln,' · ');const da=mk('a',{id:'acData',target:'_blank',rel:'noopener',href:SRV.url+'/donnees'},ln);
  const b2=mk('div',{class:'confirm'},cd);mk('button',{type:'button',id:'acNo'},b2);
  ov.onsubmit=e=>{e.preventDefault();acctGo();};$('acSwap').onclick=()=>{AC.mode=AC.mode==='login'?'create':'login';acctOvRender();};
  $('acNo').onclick=()=>acctClose(true);fg.onclick=e=>{e.preventDefault();acctForgot();};
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('acctOv').hidden){e.preventDefault();e.stopImmediatePropagation();acctClose(true);}},true);
  da.textContent='';acctRender();}
const AC={mode:'login',why:'',after:null,watch:false};
// open the frame: why 'create' (a new table), 'sit' (a table by its link: watch without an account is offered), 'chat', 'an'
function acctOpen(why,after,watch){if(!$('acctOv'))acctUi();if(!$('acctOv'))return;AC.why=why;AC.after=after||null;AC.watch=!!watch;AC.mode=LS.get(SRV_CK,null)||LS.get('waya-vu',false)?'login':'create';
  $('acErr').hidden=true;$('acMdp').value='';if(!$('acNom').value)$('acNom').value=(LS.get(SRV_CK,null)||{}).nom||'';acctOvRender();$('acctOv').hidden=false;sheet(false);chatUp(false);setTimeout(()=>{try{($('acNom').value?$('acMdp'):$('acNom')).focus();}catch(e){}},30);}
function acctClose(cancel){$('acctOv').hidden=true;const f=AC.after;AC.after=null;if(!cancel&&f)f();}
function acctOvRender(){if(!$('acctOv'))return;const cr=AC.mode==='create',set=(id,k)=>{$(id).textContent=t(k);};
  set('acT',cr?'ac_createT':'ac_loginT');$('acWhy').textContent=t('ac_why_'+AC.why);
  // refonte (parcours 1): at a table by its link, who is waiting and for what, first
  {const v=SRV.vue;if(AC.why==='sit'&&v&&v.proprio&&!v.demarree)$('acWhy').textContent=t('rf_waits',{n:v.proprio,g:t('title'),tc:typeof slTc==='function'?slTc(v.tc,lang):v.tc?tcLabel({id:'',base:v.tc.base,inc:v.tc.inc}):t('tc_none')})+' '+t('ac_why_sit');}set('acNomT',cr?'ac_nom':'ac_nomMail');$('acNom').maxLength=cr?24:120;set('acMdpT','ac_mdp');set('acMailT','ac_mail');
  $('acMailL').hidden=!cr;$('acMailTxt').hidden=!cr;$('acMailTxt').textContent=t('ac_mailTxt')+' '+t('ac_nomTxt');$('acMdp').setAttribute('autocomplete',cr?'new-password':'current-password');
  set('acGo',cr?'ac_goCreate':'ac_goLogin');set('acSwap',cr?'ac_toLogin':'ac_toCreate');set('acForgot','ac_forgot');$('acForgot').hidden=$('acSep').hidden=cr;set('acData','ac_data');set('acNo',AC.watch?'ac_watch':'cancel');}
function acctErr(k,v){const e=$('acErr');e.textContent=k?t(k,v):'';e.hidden=!k;e.classList.add('err');}
function acctGo(){const nom=$('acNom').value.trim(),mdp=$('acMdp').value,mail=$('acMail').value.trim(),cr=AC.mode==='create';if(!nom||!mdp){acctErr('ace_vide');return;}
  $('acGo').disabled=true;acctErr('');
  srvPost(cr?'/compte/creer':'/compte/connexion',cr?{nom,mdp,email:mail||undefined}:{nom,mdp}).then(r=>{$('acGo').disabled=false;
    if(!r||!r.ok){const e=r&&r.erreur||'serveur';acctErr(I18N.en['ace_'+e]!==undefined?'ace_'+e:'ace_autre',{m:Math.ceil((r&&r.secondes||60)/60),e});return;}
    LS.set(SRV_JK,r.jeton);LS.set('waya-vu',true);$('acMdp').value='';srvCompte(r.compte);srvHello();acctClose(false);});}
function acctForgot(){const nom=$('acNom').value.trim();if(!nom){acctErr('ac_forgotNom');return;}
  srvPost('/compte/oubli',nom.includes('@')?{email:nom}:{nom}).then(r=>{acctErr(r&&r.ok?'ac_forgotSent':'ace_reseau');if(r&&r.ok)$('acErr').classList.remove('err');});}   // the link sent: not in red
// the card on the home page: who is signed in (or that an account is needed), and a message (the server down…) with its buttons
function acctRender(){salleRender();invAcctRender();formGate();const b=$('acctBox');if(!b)return;const c=SRV.compte;
  if($('acctPage'))$('acctPage').textContent=slTx('sl_compte',null,lang);
  // signed in: nothing here (the account button of the header has the name and « Se déconnecter »); otherwise why an account, and the button
  b.classList.toggle('in',!!c);$('acctTxt').hidden=$('acctBtn').parentNode.hidden=!!c;if($('acctPage'))$('acctPage').hidden=!!c;
  $('acctTxt').textContent=c?'':t('ac_need');$('acctBtn').textContent=t('ac_open');$('acctBtn').className='primary';
  if($('cPrivT')){$('cPrivT').textContent=t('cPriv');$('cPrivTxt').textContent=t('cPrivTxt');}
  if($('aPrivL')){$('aPrivT').textContent=t('aPriv');$('aPrivL').hidden=!(c||LS.get(SRV_JK,''));}
  if($('acctOv')&&!$('acctOv').hidden)acctOvRender();}
function acctMsg(txt,btns){const m=$('acctMsg'),bx=$('acctMsgB');if(!m)return;m.textContent=txt||'';m.hidden=!txt;bx.textContent='';bx.hidden=!(btns&&btns.length);
  for(const x of btns||[]){const e=document.createElement('button');e.type='button';e.textContent=x.label;if(x.primary)e.className='primary';e.onclick=x.on;bx.appendChild(e);}}

// --- the salle of this game (step 6: ~/Jeux/serveur/PROTOCOLE.md § 2 bis), on the home page, and the invitations ---
// common/salle.js draws the lists (salleDessin) and has their texts (slTx); without it (or without a server), nothing.
// The page subscribes while its home is shown (salleStart from init) and stops when a game is shown (showGame).
const salleOk=()=>!!SRV.url&&typeof salleDessin==='function'&&COQKIND!=='match';
function salleStart(){if(!salleOk()||SRV.salleOn)return;SRV.salleOn=true;salleUi();srvReady(ok=>{if(ok&&SRV.salleOn)srvRaw({t:'salle',jeu:GAME.id,ordi:true});});}
function salleStop(){if(!SRV.salleOn)return;SRV.salleOn=false;srvRaw({t:'salleFin'});if($('salleBox'))$('salleBox').hidden=true;}
function salleUi(){if($('salleBox')||!$('homeMain'))return;const b=document.createElement('div');b.className='sub sallebox';b.id='salleBox';b.hidden=true;
  b.innerHTML='<div class="salleHead"><h2 id="salleT"></h2><span class="salleLinks"><a id="salleAll" href="salle.html"></a></span></div><div id="salleL"></div>';
  const j=$('joinD');if(j)j.after(b);else $('homeMain').appendChild(b);}
function salleRender(){const b=$('salleBox');if(!b||!salleOk())return;b.hidden=!SRV.salleOn||!SRV.salle&&!SRV.inv.length;if(b.hidden)return;b.classList.add('rfSalle');
  $('salleT').textContent=slTx('sl_title',null,lang);const a=$('salleAll');a.textContent=slTx('sl_salle',null,lang);a.href='salle.html#'+GAME.id;
  const N=salleDessin($('salleL'),{salle:SRV.salle,invitations:SRV.inv},{lang,jeu:GAME.id,now:Date.now()+SRV.ecart,
    rules:x=>{try{return GAME.rulesTxt?GAME.rulesTxt(GAME.rules(x.regles||{})):'';}catch(e){return '';}},
    go:(q,x)=>{if(q==='partie'){srvPartie(x.id);return;}if(x.ordi){ordiWatch(x.ordi);return;}if(q==='assis'||q==='mienne'){HT.want=true;srvLink(x.code,true);return;}srvLink(x.wcode,false);},
    inv:(op,x)=>{if(op==='bloquer'){srvPost('/compte/bloquer',{nom:x.de});return;}
      srvAsk({t:'invitation',id:x.id,op}).then(r=>{if(op!=='oui'||r.t!=='ok'){if(r.t==='erreur')acctMsg(r.erreur==='table_inconnue'?slTx('sl_gone',null,lang):srvErrTxt(r.erreur,r));return;}
        const play=r.quoi==='jouer'&&String(r.cle).length===7;if(r.jeu===GAME.id){if(play)HT.want=true;srvLink(r.cle,play);}else location.href=slHref('inv',{...x,cle:r.cle,quoi:r.quoi});});}});
  // refonte: an empty salle is one line and the link to the salle (no list of « Aucune… »)
  if(!N){const l=$('salleL');l.textContent='';const p=document.createElement('p');p.className='hint salleEmpty';p.textContent=t('rf_salleEmpty')+' ';const a=document.createElement('a');a.href='salle.html#'+GAME.id;a.textContent=slTx('sl_salleAll',null,lang);p.appendChild(a);l.appendChild(p);$('salleT').parentNode.hidden=true;}
  else $('salleT').parentNode.hidden=false;
  // the « En ligne » card says how many tables of this game wait for an opponent (not mine)
  {const tl=document.querySelector('.accTile[data-mode="link"]');if(tl){let e=tl.querySelector('.accLive');const me=SRV.compte&&SRV.compte.nom,n=((SRV.salle&&SRV.salle.attente)||[]).filter(x=>x.createur!==me).length;
    if(!e){e=document.createElement('em');e.className='accLive';tl.querySelector('b').after(e);}e.hidden=!n;e.textContent=n===1?t('rf_wait1'):t('rf_waitN',{n});}}}
setInterval(()=>{if(SRV.salleOn)salleRender();},30000);   // the ages (« depuis 4 min »)
// « Inviter un compte », at a server table where this account is (the key it came in by: the players' or the spectators')
function invAcctRender(){const ib=$('inviteBox');if(!ib||typeof slTx!=='function')return;let w=$('invAcct');
  const on=srvT()&&!!SRV.compte&&!!SRV.vue;
  if(!w){if(!on)return;w=document.createElement('form');w.id='invAcct';w.className='form invacct';w.noValidate=true;
    w.innerHTML='<label for="invNom"><span id="invNomT"></span><input id="invNom" class="txt" maxlength="24" autocomplete="off" spellcheck="false" autocapitalize="off"></label><div class="confirm"><button type="submit" id="invGo"></button></div><p class="hint" id="invMsg"></p>';
    ib.appendChild(w);w.onsubmit=e=>{e.preventDefault();const nom=$('invNom').value.trim();if(!nom)return;$('invGo').disabled=true;
      srvTab({t:'inviter',nom}).then(r=>{$('invGo').disabled=false;const m=$('invMsg');m.classList.toggle('err',r.t==='erreur');
        if(r.t==='ok'){$('invNom').value='';m.textContent=slTx('iv_sent',{n:r.nom||nom},lang)+' '+slTx('iv_txt',null,lang);}
        else m.textContent=SALLE_TXT.en['ive_'+r.erreur]!==undefined?slTx('ive_'+r.erreur,null,lang):r.erreur==='reseau'||r.erreur==='delai'?t('srv_down'):srvErrTxt(r.erreur,r);});};}
  w.hidden=!on;if(!on)return;$('invNomT').textContent=slTx('iv_label',null,lang);$('invGo').textContent=slTx('iv_go',null,lang);
  if(ib.lastElementChild!==w)ib.appendChild(w);}
// a game kept by the server (#partie-<id>: a player's page, the salle), opened for analysis at its first position, as a
// file is (sgfLoad): read only, a move played anywhere adds a variation
// #partie-o<id> (id: 'o<id>'): a game against the computer kept by the server: a public one for all, a private one for its
// player and the administrator (06.12.2026; before, the administrator alone); p.ordi {siege (the player's), niveau}
function srvPartie(id){if(!SRV.url)return;salleStop();stopAI();navAt=null;role='file';mySeat=-1;C={stop:true};setHash('partie-'+id);
  view=null;showGame();status(slTx('pa_load',null,lang));
  srvReady(ok=>{if(!ok){status(t('srv_down'),'',[{label:t('retry'),primary:true,on:()=>srvPartie(id)},{label:t('home'),on:()=>$('homeBtn').onclick()}]);return;}
    srvAsk(typeof id==='string'?{t:'partie',ordi:+id.slice(1)}:{t:'partie',id}).then(r=>{if(r.t!=='partie'||!r.partie){status(r.erreur==='reseau'||r.erreur==='delai'?t('srv_down'):slTx('pa_gone',null,lang),'',[{label:t('home'),on:()=>$('homeBtn').onclick()}]);return;}
      const p=r.partie;if(p.jeu!==GAME.id){location.replace(slHref('partie',p));return;}
      const rules=GAME.rules(p.regles||{}),codes=p.coups||[],tree={c:[]};let n=tree;for(const m of codes){const x={m,c:[]};n.c.push(x);n=x;}
      const rr=GAME.replay(rules,codes),f=p.fin||{},result=rr.over?null:{winner:f.w,reason:SRV_WHY[f.why]||f.why};
      const names=(p.joueurs||[]).map((x,i)=>p.ordi&&i!==p.ordi.siege?t('computer')+(GAME.levels&&GAME.levels[p.ordi.niveau]?' ('+lvName(p.ordi.niveau)+')':''):x||t(p.ordi?(i?'p2':'p1'):'srv_noName'));   // (a visitor against the computer has no name)
      view={...soloView(rules,null),names,customNames:[true,true],moves:[],tree,gameResult:result,result:null};navAt=null;
      resetUi();hintMv=null;showGame();renderGame();});});}

// #ordi-<code>: a game against the computer in progress, watched (request of Thibault, 06.12.2026): the server sends it
// at each move ({t:'ordi'}, PROTOCOLE.md); read only, as a kept game (srvPartie): the board follows the last move,
// unless one has gone back or into a variation (kept while the game's line still passes there). Once over, the address
// becomes that of the kept game (#partie-o<n°>).
const OW={code:''};
function ordiWatch(code){if(!SRV.url)return;salleStop();stopAI();navAt=null;role='file';mySeat=-1;C={stop:true};OW.code=code;setHash('ordi-'+code);
  view=null;showGame();status(slTx('pa_load',null,lang));const home={label:t('home'),on:()=>$('homeBtn').onclick()};
  srvReady(ok=>{if(OW.code!==code)return;if(!ok){status(t('srv_down'),'',[{label:t('retry'),primary:true,on:()=>ordiWatch(code)},home]);return;}
    srvAsk({t:'ordi',code}).then(r=>{if(OW.code!==code)return;if(r.t!=='ordi'||!r.partie){OW.code='';status(r.erreur==='reseau'||r.erreur==='delai'?t('srv_down'):slTx('pa_gone',null,lang),'',[home]);return;}ordiShow(r.partie);});});}
function ordiShow(p){if(role!=='file'||!OW.code||location.hash!=='#ordi-'+OW.code)return;
  if(!p){OW.code='';view=null;status(slTx('pa_gone',null,lang),'',[{label:t('home'),on:()=>$('homeBtn').onclick()}]);return;}   // deleted by its player
  if(p.jeu!==GAME.id){location.replace(slHref('regarder',{jeu:p.jeu,ordi:p.code}));return;}
  const rules=GAME.rules(p.regles||{}),codes=p.coups||[],tree={c:[]};let n=tree;for(const m of codes){const x={m,c:[]};n.c.push(x);n=x;}
  const f=p.fin,rr=f?GAME.replay(rules,codes):null,result=f&&!rr.over?{winner:f.w,reason:SRV_WHY[f.why]||f.why}:null;
  const names=(p.joueurs||[]).map((x,i)=>i!==p.ordi.siege?t('computer')+(GAME.levels&&GAME.levels[p.ordi.niveau]?' ('+lvName(p.ordi.niveau)+')':''):x||t(i?'p2':'p1'));
  const was=view&&view.ordiLive?view:null;let path=codes.slice();
  if(was){const old=anaMainLine(),cur=was.moves;if(!(cur.length===old.length&&cur.every((m,i)=>m===old[i]))){let k=0;while(k<cur.length&&k<codes.length&&cur[k]===codes[k])k++;path=cur.slice(0,k);}}
  view={...soloView(rules,null),names,customNames:[true,true],moves:path,tree,gameResult:result,result:null,ordiLive:true};
  if(!was){navAt=null;resetUi();hintMv=null;showGame();}else hintMv=null;
  renderGame();
  if(f&&p.id){OW.code='';srvRaw({t:'ordi',code:null});setHash('partie-'+p.id);}}

// ---------- game view ----------
function showGame(){salleStop();replayForget();$('setup').hidden=true;$('game').hidden=false;$('status').hidden=true;document.documentElement.classList.add('ingame');}
function showSetup(msg){replayForget();if(OW.code){OW.code='';srvRaw({t:'ordi',code:null});}SRV.cle='';SRV.vue=null;if(V.st!=='off'&&!V.coq)voiceStop('',true);V.note='';nameOv('');role=null;view=null;mySeat=netSeat=-1;AN.free=false;AN.pt=null;setHash('');$('game').hidden=true;sheet(false);document.documentElement.classList.remove('ingame');$('setup').hidden=false;saveRender();$('joinErr').textContent=msg||'';if(msg&&$('joinD'))$('joinD').open=true;status(msg||'');}
function showState(g){const prevLen=view?view.moves.join(','):null,prevRes=view?JSON.stringify(view.result):'',prevSeat=view?view.mySeatSeen:-2;
  view={...g,recvAt:Date.now(),mySeatSeen:mySeat};anEvents(g);if(g.an)anaNetView(g);else AN.free=false;
  guestSave();
  if(prevLen!==view.moves.join(',')||prevRes!==JSON.stringify(view.result)||prevSeat!==mySeat)resetUi();
  if(prevRes&&prevRes!=='null'&&!g.result&&!g.moves.length)sheet(false);   // a rematch begins: the board, not the panel
  renderGame();}
// The guest's copy of the game (every state received, and every second while the clocks run): shown at once on return,
// and used to take over if the host does not come back
function guestSave(){if(role!=='guest'||seatN()<0||!view||C.srv)return;const g=view.g0||view;   // a shared analysis: the game, not the position shown
  const k=netKey('guest',C.code);if(g.result&&!g.match)LS.del(k);else LS.set(k,{code:C.code,cid:C.cid,seat:seatN(),name:C.name,savedAt:Date.now(),view:{...g,an:null,running:false,elapsed:0,clock:remaining(),paused:!!view.started,guestOn:false,watchers:0,wnames:[]},...saveStamp(k,g.moves.length)});}
function resetUi(){ui=GAME.newUi();}
// Simultaneous phase between two devices: both players choose at once (the moves list is still empty)
const netSim=r=>(role==='host'||role==='guest'||role==='watch')&&!anaNet()&&simHold(view,r);
// The position as the player to act sees it: in a simultaneous network phase, with the turn set to my seat
const meSt=r=>netSim(r)&&mySeat>=0?{...r.st,turn:mySeat}:r.st;
// The clocks after each move (games with a clock): g.ct[i] = both times left once move i was played, increment added
// (by the host, or the page face to face); shared in the state, ignored by an older page; null: not known (a game begun
// before ct, or a move kept through a takeover). The last k moves recorded with the clocks as they are now.
function ctRec(g,k=1){if(!g.tc)return;const n=g.moves.length,a=(Array.isArray(g.ct)?g.ct:[]).slice(0,Math.max(0,n-k));
  while(a.length<n-k)a.push(null);for(let i=0;i<k;i++)a.push(g.clock.slice());g.ct=a;}
// The clocks shown, frozen, when the board does not show the game as it goes: a step back through the moves (navAt), or
// the analysis of a finished game. On the game's moves, the times left when the move shown was played (the start: the
// main time); off them (a variation), those of the position where the variation leaves the game; the game's last
// position: its final clocks. null: the clocks of the game in progress (remaining).
function clockShown(){if(!view||!view.tc)return null;const g=view.g0||view;let k,L;
  if(ana()){L=view.g0?view.g0.moves.length:view.gameLen??anaMainLine().length;const m=anaMainLine();k=0;while(k<view.moves.length&&k<m.length&&view.moves[k]===m[k])k++;k=Math.min(k,L);}
  else if(navAt!==null){k=navAt;L=g.moves.length;}else return null;
  if(k>=L)return g.clock.slice();if(k<=0)return [g.tc.base,g.tc.base];
  const e=Array.isArray(g.ct)?g.ct[k-1]:null;return Array.isArray(e)?e.slice():g.clock.slice();}
function remaining(){const c=view.clock.slice();if(view.tc&&view.running&&!view.result){const r=replay(view,view.moves,view.result);if(!r.over&&!simHold(view,r))c[view.runSeat??r.st.turn]-=view.elapsed+(Date.now()-view.recvAt);}return c;}
const fmt=ms=>{ms=Math.max(0,ms);const s=Math.ceil(ms/1000),m=Math.floor(s/60);return m+':'+String(s%60).padStart(2,'0');};
function isMyTurn(r){const ready=!!view.started&&!view.paused;return mySeat>=0&&!r.over&&(netSim(r)?!view.myHold:r.st.turn===mySeat)&&!sending&&!!view.names[1-mySeat]&&ready;}

// Navigation through the moves: for everyone once the game is over, for spectators at any time.
// navAt=null follows the game live; otherwise the board shows the position after navAt moves.
let navAt=null,navKey=null,navVal=null;
const canNav=r=>!!view&&!ana()&&(!!r.over||(mySeat<0&&role==='watch')||role==='file'||role==='test');
function navPos(k){const key=view.moves.slice(0,k).join(',');if(key!==navKey){const keep=[memoKey,memoVal];navVal=replay(view,view.moves.slice(0,k),null);navKey=key;[memoKey,memoVal]=keep;}return navVal;}
function navGo(k){const n=view.moves.length;navAt=k===null||k>=n?null:Math.max(0,k);resetUi();renderGame();}
// ---------- analysis: a tree of variations ----------
// In Libre play, for a loaded game, and for a game on one screen once it is over (face to face, against the computer), a
// move played from any position of the tree adds a variation there (or follows the one that has it already).
// view.tree: {c:[{m:code,c:[…]},…]}, the first child being the main line and the others in their order of creation (or
// of the SGF file); view.moves: the path to the position shown, which is always the live one here (navAt stays null);
// view.gameResult: the game's own result (resignation, time, agreement), holding only at the end of the main line.
// The line shown is that path, then the first child at each branching.
const ana=()=>!!view&&(role==='test'||role==='file'||((role==='local'||role==='ai')&&!!view.tree)||anaNet());
const meS=()=>role==='ai'&&view&&view.tree?view.names.indexOf('me'):seatN();   // against the computer: the player, whoever moves in the analysis
function anaInit(){const root={c:[]};let n=root;for(const m of view.moves){const x={m,c:[]};n.c.push(x);n=x;}view.tree=root;view.gameResult=view.result||null;view.gameLen=view.moves.length;
  if(role==='ai'){view.aiGame=view.moves.slice();ocSend();}}   // against the computer: the game as it ended, for an undo (aiEnd); its copy to the server (ocSend)
function anaNode(p){let n=view.tree;for(const m of p){n=n&&n.c.find(x=>x.m===m);}return n||null;}
function anaLine(){const p=view.moves.slice();let n=anaNode(p);while(n&&n.c.length){n=n.c[0];p.push(n.m);}return p;}
function anaMain(p){let n=view.tree;for(const m of p){if(!n.c.length||n.c[0].m!==m)return false;n=n.c[0];}return !n.c.length;}
function anaSet(p){if(anaNet()){anaNetSet(p);return;}if(busy==='hint')stopAI();view.moves=p;view.result=anaMain(p)?view.gameResult||null:null;view.draw=null;hintMv=null;
  const r=GAME.replay(view,p);mySeat=r.st.turn;resetUi();renderGame();}
function anaGo(k){const L=anaLine();anaSet(L.slice(0,Math.max(0,Math.min(k,L.length))));}
const anaHasAlt=(L,j)=>j>=1&&anaNode(L.slice(0,j-1)).c.length>1;   // the j-th move of the line has variations
// the previous / next branching on the line: a move with variations (or the start / the end)
function anaBr(dir){const L=anaLine(),k=view.moves.length;
  if(dir<0){for(let j=k-1;j>=1;j--)if(anaHasAlt(L,j))return anaGo(j);return anaGo(0);}
  for(let j=k+1;j<=L.length;j++)if(anaHasAlt(L,j))return anaGo(j);anaGo(L.length);}
// the other variations of the move shown (up: the previous one, down: the next one)
function anaSib(d){const p=view.moves,k=p.length;if(!k)return;const par=anaNode(p.slice(0,k-1)),i=par.c.findIndex(x=>x.m===p[k-1])+d;
  if(i<0||i>=par.c.length)return;anaSet(p.slice(0,k-1).concat(par.c[i].m));}
// for the boards: the codes of the other variations of the move shown, and the switch to one of them
function anaAlts(){if(!ana()||!view.moves.length)return [];const p=view.moves,par=anaNode(p.slice(0,-1));return par?par.c.map(x=>x.m).filter(m=>m!==p[p.length-1]):[];}
function anaAltGo(code){if(!ana()||!view.moves.length)return;anaSet(view.moves.slice(0,-1).concat(code));}
function anaPlay(code){const n=anaNode(view.moves);if(!n)return;if(anaNet()){anaNetSet(view.moves.concat(code));return;}if(!n.c.some(x=>x.m===code))n.c.push({m:code,c:[]});anaSet(view.moves.concat(code));}
// The main line (the first child at each branching)
function anaMainLine(){const p=[];let n=view.tree;while(n.c.length){n=n.c[0];p.push(n.m);}return p;}
// ---------- chance during a game: a draw written in the moves (GAME.tirage; Entropy, 01.12.2026) ----------
// A game whose engine declares tirage(st) has positions where chance moves, not a player (Entropy: a counter drawn from
// the bag before each placement): tirage(st) gives the outcomes [{code, poids}], or null when no draw is due. At a server
// table the server draws and sends the outcome in the moves, like a move (serveur 0.14.0). On this device (against the computer, on this screen, analysis, a file),
// renderGame calls tirFill: the outcome, drawn by weight, is written in the moves like a move of its own (« *R »), so that a
// reload, the move list and the navigation give the same game. Draw k of a game takes a number fixed by the game's seed
// (view.seed, kept with the game) and k: an undo, then the same or another move, draws the same outcome again (undoing
// never draws anew); the computer is never shown the seed, so it never knows the next draw. In an analysis, a position
// that awaits a draw and already has its continuation is left as it is (stepping back through the moves stops there).
// Nothing here runs for a game without tirage.
const tirDue=st=>{if(typeof GAME.tirage!=='function'||!st)return null;const T=GAME.tirage(st);return T&&T.length?T:null;};
// move i of a list is a draw (the position before it awaits one)
const tirAt=(moves,i)=>typeof GAME.tirage==='function'&&!!tirDue(GAME.replay(view,moves.slice(0,i)).st);
// a number in [0, 1) for draw k of the game with this seed (a 32-bit mix), then the outcome it picks, by weight
function tirU(seed,k){let h=(seed^Math.imul(k+1,0x9e3779b1))>>>0;for(let i=0;i<2;i++){h=Math.imul(h^h>>>16,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);h=(h^h>>>16)>>>0;}return h/4294967296;}
function tirPick(T,u){const s=T.reduce((a,o)=>a+o.poids,0);let x=u*s;for(const o of T){x-=o.poids;if(x<0)return o.code;}return T[T.length-1].code;}
// the draw due at the end of the moves of a game on this device: written, then the board drawn again (true); else false
function tirFill(){if(typeof GAME.tirage!=='function'||!view||!['ai','local','test','file'].includes(role)||anaNet()||srvT()||navAt!==null||view.result)return false;
  if(ana()){const n=anaNode(view.moves);if(!n||n.c.length)return false;}
  const r=GAME.replay(view,view.moves);if(r.over)return false;const T=tirDue(r.st);if(!T)return false;
  if(typeof view.seed!=='number'){const a=new Uint32Array(1);crypto.getRandomValues(a);view.seed=a[0];}
  const code=tirPick(T,tirU(view.seed,view.moves.length));
  if(ana()){anaPlay(code);return true;}   // (anaPlay draws the board again)
  view.moves=view.moves.concat([code]);if(role==='local'){if(view.tc)ctRec(view);testTurn();}else renderGame();return true;}
// ---------- the shared analysis: a game by link, once over ----------
// The finished game becomes a table of analysis for everyone there (players and spectators). The host keeps it in
// g.an = {tree (as view.tree), path (the position shown), ctl (the id of the one who has control: a page's PeerJS id,
// the host's being PID(code); null: nobody), req (the ids asking for it), ev ({n,k,by,to,from}: the last change of
// control, k: touch | give | take | drop | left)}; every state carries it, with own (the host's id) and who (those
// there: {id,n (name, '' anonymous),s (seat, -1 spectator)}). One person at a time has control: their moves, variations
// and steps through the tree are everyone's at once (each page sends {t:'an',op:'set',p: path}, the host checks it).
// Nobody has control when the game ends: the first to touch the board (a move, a step through the moves) takes it.
// Whoever has it gives it to someone there (a button on their line in the card « Table d'analyse »); the others ask
// for it (op ask, in the bar of the one who has it and of the host: Decline / Give control); the host, the table's
// owner, takes it back at any time (op take). Without control, a step through the moves goes alone (AN.free: the
// board stops following) until « Back to live ». A takeover (becomeHost) gives the table, and its ownership, to the
// new host; a host's reload keeps only its own control. Mochalunt tables have none (the match goes on).
// Choices of the steering session (24.11.2026), made without Thibault: the owner is the host; nobody has control at
// the end, the first to touch takes it; a button to ask for it; the free walk through the tree.
// Private moves (request of Thibault, 25.11.2026): without control, anyone at the table walks the tree on their own
// (AN.free) and plays their own moves there. Those are private variations, kept on this page only (AN.pt, a tree by the
// moves' codes: a private move equal to a public one at the same place is the same node), merged with the shared tree
// for the view (their nodes marked pv) and shown as such in the moves' list and the bar. « Back to live » keeps them.
// Whatever is shown publicly joins the shared tree: on getting control (given, taken back, taken by a first touch), the
// position on this page becomes the public one, and the path to it (private moves included) everyone's. The moves of the
// one in control reach everyone's tree; a private walk stays where it is. Choices of the steering session, made without
// Thibault: equal moves are one node; a spectator during a game in progress has no private analysis (no table yet).
const AN={free:false,fp:null,evN:null,note:null,reqK:'',pt:null};
// the view's tree: the shared one, with my private nodes grafted (pv: 1) when I have any
function anMerge(shared){if(!AN.pt)return shared;const out=JSON.parse(JSON.stringify(shared));
  const add=(d,s)=>{for(const x of s.c){let y=d.c.find(z=>z.m===x.m);if(!y){y={m:x.m,c:[],pv:1};d.c.push(y);}add(y,x);}};add(out,AN.pt);return out;}
function anGraft(p){if(!AN.pt)AN.pt={c:[]};let n=AN.pt;for(const m of p){let x=n.c.find(y=>y.m===m);if(!x){x={m,c:[]};n.c.push(x);}n=x;}}
const anPriv=p=>{if(!anaNet()||!AN.pt)return false;const n=anaNode(p);return !!(n&&n.pv);};
const anaNet=()=>!!view&&!!view.tree&&(role==='host'||role==='guest'||role==='watch');
const seatN=()=>anaNet()?netSeat:mySeat;   // my seat at the table (the network's), whatever the analysis does to mySeat
const anMe=()=>srvT()?(SRV.compte?SRV.compte.id:''):role==='host'?H.peerId:(peer&&peer.id)||'';
// the table's owner (the host; at a server table, the account the server names)
const anOwn=()=>{if(!srvT())return role==='host';const a=anA();return !!a&&a.own!=null&&a.own===anMe();};
// may ask for control: at a server table, an account, and at the analysis of a public game the players only
const anMay=()=>!srvT()||!!SRV.compte&&!!view&&(!!view.anOnly||!!view.prive||seatN()>=0);
const anA=()=>view&&view.g0&&view.g0.an||null;
// A server table (decision of Thibault, 01.12.2026): one master of the analysis (a.own, the server names him): he alone
// takes control, gives it to whom he likes and takes it back. An analysis table opened as such: its creator. A game
// over: the first of its two players who takes control, and he stays so; the other player may take his place only once
// he has left the table. The master away, the table is frozen (a.fige).
const anFige=()=>{const a=anA();return srvT()&&!!a&&!!a.fige;};
const anClaim=()=>{const a=anA();return srvT()&&!!a&&!!SRV.compte&&!view.anOnly&&seatN()>=0&&a.own!==anMe()&&(a.own==null||!!a.fige);};   // I may become the master
const anAct=()=>{const a=anA();if(!a)return false;const me=anMe();if(!srvT())return (!a.ctl||a.ctl===me)&&anMay();return anOwn()||anClaim()||a.ctl===me&&!a.fige;};   // what I do on the board is the table's
const anCan=()=>{const a=anA();return !!a&&(srvT()?anAct():!a.ctl||a.ctl===anMe());};   // I may act on the board
const anName=(a,id)=>{const w=a&&(a.who||[]).find(x=>x.id===id);return w&&w.n?w.n:t('anon');};
function anTreeHas(tree,p){let n=tree;for(const m of p){n=n&&n.c.find(x=>x.m===m);if(!n)return false;}return true;}
// the view of a shared analysis from the state g: the position followed (the live one, or my own walk)
function anaNetView(g){const a=g.an;if(a.ctl&&a.ctl===anMe())AN.free=false;const tree=anMerge(a.tree);let p=a.path;if(AN.free){if(AN.fp&&anTreeHas(tree,AN.fp))p=AN.fp;else AN.free=false;}
  view={...g,recvAt:Date.now(),mySeatSeen:view?view.mySeatSeen:mySeat,g0:g,tree,moves:p.slice(),gameResult:g.result||null,draw:null};
  view.result=anaMain(p)?view.gameResult:null;}
// a path set on this page (anaSet): sent to the host and shown at once when I may act, my own walk otherwise
function anaNetSet(p){const a=anA();if(!a)return;const me=anMe();if(busy==='hint')stopAI();hintMv=null;
  if(!anAct()){if(!anTreeHas(a.tree,p))anGraft(p);AN.free=true;AN.fp=p.slice();anaNetView(view.g0);resetUi();renderGame();return;}
  AN.free=false;if(role==='host'&&!srvT()){anOp(me,{op:'set',p});return;}
  if(srvT()){if(SRV.st!=='on')return;srvDo({t:'an',op:'set',p});}else{if(!(C.conn&&C.conn.open))return;C.conn.send({t:'an',op:'set',p});}
  anaNetView({...view.g0,an:{...a,ctl:me,path:p.slice()}});resetUi();renderGame();}   // a new move: grafted on this copy of the tree (renderGame)
function anLive(){AN.free=false;if(view&&view.g0)anaNetView(view.g0);resetUi();renderGame();}
function anSend(d){if(srvT()){if(d.op!=='busy')srvDo({t:'an',...d});return;}if(role==='host')anOp(anMe(),d);else if(C.conn&&C.conn.open)C.conn.send({t:'an',...d});}
// what changed in control since the last state: « Vous avez le contrôle » (or taken back) for a few seconds, a tone
// for a request to the one who can answer it
function anEvents(g){const a=g.an;if(!a){AN.evN=null;AN.note=null;AN.reqK='';AN.busy=false;AN.pick=false;return;}const ev=a.ev,n=ev?ev.n:0,me=anMe();
  if(AN.evN!==null&&n!==AN.evN&&ev){
    if(ev.to===me){if(ev.by!==me){AN.note={k:'an_you',at:Date.now()};tone(660,.18,.05);}
      // control is mine: the position on my screen becomes the public one (shown at once, sent to the host)
      const fp=AN.free&&AN.fp?AN.fp.slice():null;AN.free=false;
      if(fp&&a.ctl===me&&fp.join(',')!==a.path.join(',')){g.an={...a,path:fp};setTimeout(()=>{const b=anA();if(b&&b.ctl===me)anSend({op:'set',p:fp});},0);}}
    else if(ev.from===me&&ev.by!==me&&ev.k==='take')AN.note={k:'an_taken',n:anName(a,ev.by),at:Date.now()};
    if(AN.note)setTimeout(()=>{if(view&&!$('game').hidden)renderGame();},4100);}
  AN.evN=n;const rk=(a.ctl===me||anOwn())?a.req.filter(x=>x!==me).join(','):'';if(rk&&rk!==AN.reqK&&rk.length>AN.reqK.length)tone(520,.12,.05);AN.reqK=rk;}
// --- host ---
// the game is over (not a match table): the table opens, its tree the game itself, nobody in control
function anOpen(g){if(!g||g.an||g.match||!g.started||!replay(g,g.moves,g.result).over)return;
  const root={c:[]};let n=root;for(const m of g.moves){const x={m,c:[]};n.c.push(x);n=x;}g.an={tree:root,path:g.moves.slice(),ctl:null,req:[],ev:null};}
function anWho(){const g=H.game,me=seatN(),L=[{id:H.peerId,n:(g.anOnly?g.hostName:g.names[me])||'',s:me}];
  for(const c of H.conns||[])if(c.open&&c.peer&&!L.some(x=>x.id===c.peer))L.push({id:c.peer,n:c===H.guestConn&&c.seat>=0?g.names[c.seat]||'':c.wname||'',s:c===H.guestConn?c.seat:-1});
  return L;}
function anPublic(g){const a=g.an;return a?{tree:a.tree,path:a.path.slice(),ctl:a.ctl,req:a.req.slice(),ev:a.ev,own:H.peerId,who:anWho(),busy:(a.busy||[]).slice()}:null;}
// a path asked for: each move already in the tree, or legal (added there, under its canonical code); null: refused
function anPath(g,p){if(!Array.isArray(p)||p.length>2000)return null;const out=[];let n=g.an.tree;
  for(const m0 of p){if(typeof m0!=='string'||m0.length>400)return null;let x=n.c.find(y=>y.m===m0);
    if(!x){const r=GAME.replay(g,out);if(r.over)return null;let cc=null;try{cc=GAME.legal(r.st,m0,g);}catch(e){}
      if(!cc){const r2=GAME.replay(g,out.concat(m0));if(r2.log.length!==out.length+1||r2.over&&r2.over.why==='w_bad')return null;cc=m0;}   // a phase legal() does not cover (simultaneous first moves)
      x=n.c.find(y=>y.m===cc);if(!x){x={m:cc,c:[]};n.c.push(x);}}
    out.push(x.m);n=x;}
  return out;}
function anOp(id,d){const g=H.game,a=g&&g.an;if(!a||!d||typeof d!=='object'||!id)return;const own=id===H.peerId,isC=!!a.ctl&&a.ctl===id,here=x=>anWho().some(w=>w.id===x);
  const setCtl=(to,k)=>{if(a.ctl===to)return;a.ev={n:((a.ev&&a.ev.n)||0)+1,k,by:id,to,from:a.ctl};a.ctl=to;a.req=a.req.filter(x=>x!==to);
    if(to){const w=anWho().find(x=>x.id===to);hostLog(w&&w.n?'lg_ctl':'lg_ctlA',{n:w&&w.n||''},true);}else hostLog('lg_ctlNone',null,true);};
  if(d.op==='set'){const p=a.ctl&&!isC?null:anPath(g,d.p);if(p){if(!a.ctl)setCtl(id,'touch');a.path=p;}}   // refused: the state sent again puts the page right
  else if(d.op==='ask'){if(isC)return;if(!a.ctl)setCtl(id,'touch');else if(!a.req.includes(id))a.req.push(id);}
  else if(d.op==='unask')a.req=a.req.filter(x=>x!==id);
  else if(d.op==='give'){if(!(isC||own)||typeof d.to!=='string'||!here(d.to))return;setCtl(d.to,'give');}
  else if(d.op==='no'){if(!(isC||own))return;a.req=a.req.filter(x=>x!==d.to);}
  else if(d.op==='take'){if(!own)return;setCtl(id,'take');}
  else if(d.op==='drop'){if(!isC)return;setCtl(null,'drop');}
  else if(d.op==='busy'){if(!a.busy)a.busy=[];a.busy=a.busy.filter(x=>x!==id);if(d.on)a.busy.push(id);}
  else return;
  hostBroadcast();}
// someone leaves the table (their last link): their control goes to nobody, their request lapses (hostDrop broadcasts)
function anLeft(conn){const a=H.game&&H.game.an;if(!a||!conn.peer||[...H.conns].some(c=>c!==conn&&c.open&&c.peer===conn.peer))return;
  a.req=a.req.filter(x=>x!==conn.peer);
  if(a.busy&&a.busy.includes(conn.peer)){a.busy=a.busy.filter(x=>x!==conn.peer);if(V.with===conn.peer)voiceOnMsg('bye',conn.peer);
    for(const c of H.conns)if(c!==conn&&c.open&&a.busy.includes(c.peer))try{c.send({t:'voice',op:'bye',from:conn.peer});}catch(e){}}   // their call ends (ignored by the others)
  if(a.ctl===conn.peer){a.ev={n:((a.ev&&a.ev.n)||0)+1,k:'left',by:conn.peer,to:null,from:a.ctl};a.ctl=null;hostLog('lg_ctlNone',null,true);}}
// the guest takes the table over: it keeps control if it had it (its id becomes the host's), nobody else does
function anTaken(a,old,nw){return {tree:a.tree,path:(a.path||[]).slice(),ctl:a.ctl&&a.ctl===old?nw:null,req:[],ev:null,busy:[]};}
// --- a table opened from an analysis on one screen (decision of Thibault, 25.11.2026) ---
// A game read from a file (« #sgf= » too), Libre play, a game over against the computer or face to face: the invitation
// section (« Inviter à analyser ») opens the analysis as a table. This page becomes its host and owner, with control; the
// table has no seats (g.anOnly: everyone joins by the spectators' link, the chat is everyone's); the rest is as above.
const anPre=()=>!!view&&!anaNet()&&ana()&&['file','test','local','ai'].includes(role)&&(!!SRV.url||typeof Peer!=='undefined');
function anHostOpen(){if(!anPre())return;if(SRV.url){srvAnOpen();return;}stopAI();hintMv=null;
  const nm=s=>role==='ai'?(s===meS()?nickGet()||t('you'):t('computer')):seatName(s),path=view.moves.slice(),main=anaMainLine();
  const g={size:view.size,...GAME.rules(view),tc:null,first:'host',names:[nm(0),nm(1)],moves:main,clock:[0,0],running:false,result:view.gameResult||null,
    started:true,ready:[true,true],th:[null,null],paused:false,ver:0,chat:[],endLog:true,anOnly:true,hostName:nickGet()||'',
    an:{tree:JSON.parse(JSON.stringify(view.tree)),path,ctl:null,req:[],ev:null}};
  H.code=newCode(7);H.wcode=null;H.guestCid=null;H.game=g;H.turnStart=Date.now();g.an.ctl=PID(H.code);   // the opener has control
  hostStart(null);hostBroadcast();$('inviteBox').open=true;}
// --- the card « Table d'analyse » (side panel) and the bar ---
function anUi(){if($('anCard')||!$('endCard'))return;
  const mk=(tag,id,cls,par)=>{const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(tag==='button')e.type='button';par.appendChild(e);return e;};   // no innerHTML: the test pages' DOM has none
  const d=document.createElement('details');d.id='anCard';d.className='ancard';d.open=true;d.hidden=true;
  mk('summary','anSum','',d);mk('p','anCtlTxt','hint',d);mk('p','anPickTxt','hint',d).hidden=true;mk('ul','anWho','anwho',d);const bx=mk('div','anBtns','confirm',d);mk('button','anMainB','',bx);
  mk('button','anGiveB','',bx).hidden=true;mk('select','anGiveS','',bx).hidden=true;   // « Donner le contrôle » : à la seule autre personne, ou à choisir dans un menu
  mk('button','anVoiceB','',bx).onclick=()=>{AN.pick=!AN.pick;renderGame();};
  $('endCard').after(d);
  // an analysis on one screen (a file, Libre play, a game over against the computer or face to face): the invitation
  // section offers to open it as a table
  const ib=$('inviteBox');if(ib){const o=mk('div','anOpenBox','',ib);o.hidden=true;mk('p','anOpenTxt','hint',o);mk('button','anOpenB','primary',mk('div','','confirm',o)).onclick=anHostOpen;}}
function anRender(r){const box=$('anCard');if(!box)return;if($('anOpenTxt')&&anPre()){$('anOpenTxt').textContent=t(SRV.url?'an_openTxtS':'an_openTxt');$('anOpenB').textContent=t('an_open');}const a=anaNet()?anA():null;box.hidden=!a;if(!a)return;
  const me=anMe(),own=anOwn(),isC=!!a.ctl&&a.ctl===me,asked=a.req.includes(me);
  $('anSum').textContent=t('an_title');{const sv=srvT(),fz=anFige()&&!anClaim();$('anCtlTxt').textContent=sv&&fz?t('an_fige',{n:a.ownN||t('anon')}):!a.ctl?(sv?t(a.own==null&&!anClaim()?'an_noneW':'an_noneM'):t('an_none')):isC?t('an_you'):t('an_by',{n:anName(a,a.ctl)});}
  // The card stays short whatever the number of people at the table (a remark of Thibault, 01.12.2026): who has control is
  // said in one line; « Donner le contrôle » is one button — « Donner le contrôle à <nom> » when there is only one other
  // person, else a menu to choose from (those who ask for it are marked). The list of names only shows while choosing
  // whom to invite to a voice call.
  const busy=a.busy||[],pick=!!AN.pick&&V.st==='off'&&voiceOk()&&voiceAll(),ul=$('anWho'),key=JSON.stringify([a.who,me,lang,busy,pick]);
  ul.hidden=!pick;
  if(ul.dataset.k!==key){ul.dataset.k=key;ul.textContent='';
    if(pick)for(const w of a.who||[]){if(w.id===me||busy.includes(w.id))continue;const li=document.createElement('li');
      const nm=document.createElement('span');nm.className='nm';nm.textContent=anName(a,w.id);li.appendChild(nm);
      const b=document.createElement('button');b.type='button';b.className='primary';b.textContent=t('an_vCall');b.title=t('an_vCallTo',{n:anName(a,w.id)});b.setAttribute('aria-label',b.title);b.onclick=()=>voiceInvite(w.id);li.appendChild(b);
      ul.appendChild(li);}}
  {const cand=(srvT()?own:isC||own)?(a.who||[]).filter(w=>w.id!==me&&w.id!==a.ctl):[],gb=$('anGiveB'),gs=$('anGiveS');
    if(gb&&gs){gb.hidden=cand.length!==1;gs.hidden=cand.length<2;
      if(cand.length===1){const to=cand[0].id;gb.textContent=t('an_giveTo',{n:anName(a,to)});gb.onclick=()=>anSend({op:'give',to});}
      if(cand.length>1){const gk=JSON.stringify([cand.map(w=>w.id),a.req,lang]);
        if(gs.dataset.k!==gk){gs.dataset.k=gk;gs.textContent='';gs.setAttribute('aria-label',t('an_give'));
          const o0=document.createElement('option');o0.value='';o0.textContent=t('an_give')+'…';gs.appendChild(o0);
          cand.forEach((w,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=anName(a,w.id)+(a.req.includes(w.id)?' · '+t('an_reqTag'):'');gs.appendChild(o);});
          gs.value='';gs.onchange=()=>{const w=cand[Number(gs.value)];gs.value='';if(w)anSend({op:'give',to:w.id});};}}}}
  // one command: take it (nobody has it), give it back (I have it), take it back (the owner), ask for it / cancel the request
  // (a server table: the master takes or takes back, never « gives back »; a player who may become the master takes; the
  // one he lent control to gives it back; the others ask him — nothing while the table is frozen or has no master yet)
  const B=$('anMainB'),sv=srvT(),cl=anClaim(),[k,op]=sv?(own?(isC?['','']:[a.ctl?'an_take':'an_takeFree','take']):cl?['an_takeFree','take']:isC?['an_drop','drop']:anFige()||a.own==null?['','']:asked?['an_unask','unask']:['an_ask','ask'])
    :!a.ctl?['an_takeFree','ask']:isC?['an_drop','drop']:own?['an_take','take']:asked?['an_unask','unask']:['an_ask','ask'];
  B.hidden=sv?!k:!isC&&!own&&!anMay();B.textContent=k?t(k):'';B.className=!a.ctl||op==='take'||op==='ask'&&!asked&&a.ctl?'primary':'';B.onclick=()=>anSend({op});
  // « Inviter au vocal »: the lines offer « Inviter » (a call at a time: not while I am in one; the busy ones marked)
  const nOth=(a.who||[]).filter(w=>w.id!==me).length,others=nOth>0,vb=$('anVoiceB');vb.hidden=!voiceOk()||!voiceAll()||V.st!=='off'||!others||nOth<2&&seatN()>=0;   // (a player with the opponent alone: « Proposer le vocal », under the chat, already does it)
  if(!others||V.st!=='off')AN.pick=false;
  vb.textContent=t(AN.pick?'cancel':'an_vInv');vb.className=AN.pick?'':'';$('anPickTxt').hidden=!pick;$('anPickTxt').textContent=t('an_vPick');
  if($('anOpenTxt')){$('anOpenTxt').textContent=t(SRV.url?'an_openTxtS':'an_openTxt');$('anOpenB').textContent=t('an_open');}}
// the bar: a request to answer (who has control, and the owner), my own walk, someone else's control; else the game's
// own message, with « Vous avez le contrôle » before it for a few seconds
function anBar(r){const a=anA();if(!a)return;const me=anMe(),own=anOwn(),isC=!!a.ctl&&a.ctl===me,S=barLast,asked=a.req.includes(me);
  const req=a.req.filter(x=>x!==me&&(a.who||[]).some(w=>w.id===x));
  const askB=own||anClaim()?{label:t(a.ctl?'an_take':'an_takeFree'),primary:true,on:()=>anSend({op:'take'})}:!anMay()||srvT()&&(anFige()||a.own==null)?null:asked?{label:t('an_unask'),on:()=>anSend({op:'unask'})}:{label:t('an_ask'),primary:true,on:()=>anSend({op:'ask'})};
  if((srvT()?own:isC||own)&&req.length){const q=req[0];status(t('an_reqAsk',{n:anName(a,q)}),'turn',[{label:t('decline'),on:()=>anSend({op:'no',to:q})},{label:t('an_give'),primary:true,on:()=>anSend({op:'give',to:q})}]);return;}
  if(AN.free){status(t((anPriv(view.moves)?'an_priv':'an_free')+(a.ctl?'':'N'),{n:anName(a,a.ctl)}),'',[{label:t('an_live'),primary:true,on:anLive},askB?{...askB,primary:false}:null]);return;}
  if(a.ctl&&!isC){const tk=AN.note&&AN.note.k==='an_taken'&&Date.now()-AN.note.at<4000;status((tk?t('an_taken',{n:AN.note.n}):t(asked?'an_asked':'an_by',{n:anName(a,a.ctl)}))+(r.over&&S.txt?' '+S.txt:''),r.over?S.cls:'',askB?[askB]:null);return;}
  if(AN.note&&Date.now()-AN.note.at<4000)status(t(AN.note.k,{n:AN.note.n||''})+(S.txt?' '+S.txt:''),S.cls||'turn',S.btns);}
// Players' names: on one device « Player 1/2 »; against the computer « You » / « The computer »
// names typed in an analysis or read from a file (customNames: true, or one flag per seat; a loaded game read only: its own names)
const nmCustom=s=>{const c=view.customNames;return role==='file'&&c===undefined||c===true||Array.isArray(c)&&!!c[s];};
// a seat without a typed name: its side's colour when the game has one (GAME.seatCol(s): an i18n key, or null while the
// colour is not settled yet, e.g. before a swap), else « Player 1 / 2 »
const seatDef=s=>t((GAME.seatCol&&view&&GAME.seatCol(s))||(s===0?'p1':'p2'));
// one screen (face to face, analysis): a status names the seat to act, « Clair — bille a1 choisie… » (decision of 15.11.2026)
const soloWho=(s,txt)=>(solo()||anaNet())&&txt?seatName(s)+t('sepN')+txt.charAt(0).toLowerCase()+txt.slice(1):txt;
// a text naming a seat and its colour ({name}, {c}): the colour once only when it is the seat's name (« Noir », not « Noir (noir) »)
function tN(k,v){if(v&&v.c&&v.name&&String(v.name).toLowerCase()===String(v.c).toLowerCase())return t(k,{...v,c:'\u0000'}).replace(/\s*\(\u0000\)/,'').replace('\u0000','');return t(k,v);}
const seatName=s=>solo()||role==='file'?((role==='test'||role==='file')&&nmCustom(s)&&view.names[s]||seatDef(s)):role==='ai'?(s===meS()?t('you'):t('computer')):(view.names[s]||seatDef(s));

// A player's name, editable in place (nothing shows it but the text cursor): Enter or leaving the field keeps it
function nameEdit(sp,p){sp.className='nmEdit';sp.contentEditable='plaintext-only';sp.spellcheck=false;sp.title=t('editName');
  sp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();sp.blur();}if(e.key==='Escape'){sp.textContent=seatName(p);sp.blur();}};
  sp.onblur=()=>{const v=sp.textContent.replace(/\s+/g,' ').trim().slice(0,24);if(!view)return;view.names=view.names.slice();view.names[p]=v||t(p?'p2':'p1');
    const c=view.customNames;view.customNames=[0,1].map(q=>q===p?!!v:c===true||role==='file'&&c===undefined||Array.isArray(c)&&!!c[q]);if(role==='test')LS.set(TK(),view);renderGame();};}
function renderGame(){if(!view)return;pendSeen();if(role==='ai'||role==='local'){if(!saveWrite())return;ocLive();}else if(role==='test')LS.set(TK(),view);
  if(!view.tree&&(role==='test'||role==='file'||((role==='local'||role==='ai')&&replay(view,view.moves,view.result).over)))anaInit();   // a game on one screen, once over: analysis
  if(ana()&&!anaNode(view.moves)){let n=view.tree;for(const m of view.moves){let x=n.c.find(y=>y.m===m);if(!x){x={m,c:[]};n.c.push(x);}n=x;}}   // a path set from outside: grafted on the tree
  if(tirFill())return;   // a draw due (GAME.tirage): written in the moves, the board drawn by that call
  const r=replay(view,view.moves,view.result),A=ana();if(A){navAt=null;mySeat=r.st.turn;}
  if(!canNav(r)||navAt!==null&&navAt>=view.moves.length)navAt=null;
  const d=navAt===null?r:navPos(navAt),turn=d.st.turn;
  flip=!solo()&&role!=='file'&&meS()===1;   // on one device the board stays put: the players adapt
  const mine=navAt===null&&isMyTurn(r),ns=netSim(r),ms=meSt(r);
  const myTurnNow=!A&&mySeat>=0&&!!view.started&&!view.paused&&!r.over&&r.st.turn===mySeat;if(myTurnNow&&!lastMine&&view.moves.length)tone(660,.18,.05);lastMine=myTurnNow;
  const o=GAME.board({r,d,mine,ms});htAuto();
  {const L=A?anaLine():view.moves,n=L.length,k=A?view.moves.length:navAt===null?n:navAt,on=A||canNav(r);$('nav').hidden=!on;
    for(const id of ['navBrP','navBrN','navAltU','navAltD'])if($(id))$(id).hidden=!A;
    if(on){$('navPos').textContent=t('nav_pos',{k,n});$('navFirst').disabled=$('navPrev').disabled=k===0;$('navNext').disabled=$('navLast').disabled=k>=n;
      if(A&&$('navBrP')){$('navBrP').disabled=k===0;$('navBrN').disabled=k>=n;
        const par=k?anaNode(view.moves.slice(0,k-1)):null,i=par?par.c.findIndex(x=>x.m===view.moves[k-1]):-1;
        $('navAltU').disabled=!par||i<=0;$('navAltD').disabled=!par||i<0||i>=par.c.length-1;}}}
  const nm=seatName;
  // The bar under the board: the only place for the move commands.
  // Nothing engaged: Undo last move / Hint (where the game allows them) · something engaged: Reset (drops the whole move
  // being prepared), with the game's own commands · move complete: Reset + Confirm · suggestion shown: Play this move +
  // Dismiss · waiting states: the message only.
  const prep=GAME.preparing(),RST={label:t('reset'),on:GAME.cancel};
  const hintPre=busy==='hint'&&!thinkAny();   // a hint asked for, its sign not shown yet (AI_SHOW_MS): the bar as before the click
  const undoB=canUndo()&&(!A||aiEnd())&&(!busy||hintPre)&&undoOk(r)?{label:t('undo'),short:t('undoS'),on:hintPre?()=>{hintOff();doUndo();}:doUndo}:null;
  const hintB=canHint()&&(!busy||hintPre)&&mine&&(!GAME.hintable||GAME.hintable(o))?{label:t('hint'),on:hintPre?()=>{}:doHint}:null;
  const idle=[undoB,hintB];
  if(r.over){const q=GAME.quietWhy&&GAME.quietWhy(r.over.why)?'Q':'';   // the game's own reasons left out (GAME.quietWhy)
    status(r.over.w<0?t('draw'+q,{why:t(r.over.why)}):r.over.w===meS()&&!solo()&&role!=='file'?t('youWin'+q,{why:t(r.over.why)}):t('wins'+q,{n:nm(r.over.w),why:t(r.over.why)}),'win',navAt===null?[undoB]:null);}
  else if(busy==='hint'&&thinkAny())status(t(aiSlow?'hintSlow':'hintBusy'),'turn',[{label:t('dismiss'),on:hintOff},{label:t('hintNow'),on:hintNowOk,think:true}]);   // the hint's button, where it was: a second press shows the best move so far
  else if(role==='ai'&&busy==='ai')status(t(aiSlow?'aiSlow':'st_aiThinking'),'',aiSlow?[{label:t('playNow'),primary:true,on:playNow}]:null);
  else if(role==='ai'&&aiErr===view.moves.length&&navAt===null&&r.st.turn!==mySeat)status(t(GAME.levels&&GAME.levels[level]&&GAME.levels[level].algo==='nn'?'st_nnFailed':'st_aiFailed'),'',[{label:t('retry'),primary:true,on:()=>aiStep()},undoB]);   // the computer could not play (aiStep); a network level: its network did not load (the pages no longer fall back on a weaker search)
  else if(!view.started&&(role==='host'||role==='guest'||role==='watch'))status('');   // before the game: the frame over the board says it all
  else if(role==='host'&&!view.names[1-mySeat])status(t(view.match?'m_waitOpp':'st_waitOpp'));
  else if(view.paused&&view.started)status(role==='host'?t('st_pausedHost',{n:nm(1-mySeat)}):mySeat>=0?t('st_pausedGuest'):t('st_pausedWatch'));
  else if(!view.started&&typeof view.goIn==='number')status(t('sf_go'));   // as the frame over the board
  else if(!view.started&&view.match&&!view.match.chosen&&MATCH&&view.names[0]&&view.names[1]){const ch=mChooser(view.match,MTK),cs=view.match.seats.indexOf(ch);status(MATCH.me===ch&&mySeat>=0?t('m_chooseYou'):t('m_choosing',{n:view.names[cs]||'…'}));}
  else if(!view.started&&srvPre()&&srvPre().msg)status(srvPre().msg);   // a server table: as the frame over the board
  else if(!view.started)status(mySeat<0?t('st_waitBoth'):(view.ready&&view.ready[mySeat]?t('st_waitClick',{n:nm(1-mySeat)}):t('st_bothHere')));
  else if(mine&&hintOn())status(t('hint_move',{m:GAME.describe(hintMv,ms)}),'turn',[{label:t('hintPlay'),short:t('hintPlayS'),primary:true,on:hintPlay},{label:t('dismiss'),on:hintOff}]);
  else if(mine&&ui.pending){let [msg,ok]=GAME.pendText?GAME.pendText(ui.pending,ms):[t('pend_mv',{m:GAME.describe(ui.pending,ms)}),t('confirmMv')];
    if(againOn())msg=t(PA.touch?'pend_againT':'pend_again');
    status(msg,'turn',[...(GAME.noReset&&GAME.noReset(ui.pending)?[]:[RST]),...(GAME.pendBtns?GAME.pendBtns(ui.pending,ms):[]),{label:ok,primary:true,on:()=>{if(ui.pending)send(ui.pending);}}]);}
  else if(sending)quiet();
  else if(ns&&mySeat>=0&&view.myHold)status(t('st_simWait'));
  else if(ns&&mySeat<0)status(t('st_simWatch'));
  else if(mine)GAME.turnStatus({r,o,ms,prep,idle,undoB,RST});
  else if(navAt===null){if(!(GAME.waitStatus&&GAME.waitStatus({r,ns})))status(t('st_turn',{n:nm(r.st.turn)}));}
  else quiet();
  // the offers, over the bar's own message, its buttons kept (a move being prepared): a rematch I offered (waiting,
  // declined); a draw offered to me (Decline / Accept), or by me (waiting, declined), until the next move
  {const S=barLast,dv=view.draw,rm=view.rematch;
    if(r.over){const me=seatN();if(me>=0&&rm&&rm.from===me&&(role==='host'||role==='guest')&&!view.match&&(rm.st==='ask'||rm.st==='no'))status(S.txt+' '+t(rm.st==='ask'?'rm_wait':'rm_no',{n:nm(1-me)}),S.cls,S.btns);}
    else if(dv&&!A&&navAt===null&&mySeat>=0){const keep=mine&&role!=='local';
      if(dv.st==='ask'&&(role==='local'||dv.from!==mySeat))status(t('drawAsk',{n:nm(dv.from)})+(keep?' '+S.txt:''),'turn',[{label:t('decline'),on:()=>drawSend('no')},{label:t('accept'),primary:!(keep&&S.btns.length),on:()=>drawSend('yes')},...(keep?S.btns:[])]);
      else if(dv.st==='ask'||dv.st==='no'&&(role==='local'||dv.from===mySeat))status(t(dv.st==='ask'?'drawWait':'drawNo',{n:nm(1-dv.from)})+(mine?' '+S.txt:''),mine?S.cls:'',mine?S.btns:[]);}}
  if(role==='guest'&&C.pending&&C.pending.shown&&!r.over)status(t('st_waitHost'));
  else if(role==='guest'&&C.nackAt&&Date.now()-C.nackAt<5000&&!r.over)status(t('st_nack'),'',mine&&prep?[RST]:null);
  else if(role==='watch'&&C.lostSince&&!C.stop)status(t('st_lostWatch'));
  if(view.started&&!r.over){const w=netWarn();if(w)status(w,'',netBtns());}   // the network lets no link form (before the game: the frame says it)
  if(A&&anaNet())anBar(r);
  if(srvT())srvBar(r);   // the server table: the connection, a note, the absences
  if(V.st==='in'&&(seatN()>=0||V.with))status(t('vInvite',{n:vNm()}),'turn',[{label:t('decline'),on:()=>voiceAnswer(false)},{label:t('accept'),primary:true,on:()=>voiceAnswer(true)}]);
  if(C.refused&&role==='watch')refusedBar();
  if(role==='host'&&H.seatReq&&seatN()>=0)status(t('seat_ask',{n:nm(H.seatReq.s)}),'turn',[{label:t('decline'),on:()=>seatAnswer(false)},{label:t('accept'),primary:true,on:()=>seatAnswer(true)}]);
  const wide=window.matchMedia(WIDE).matches&&!BAND;$('playersTop').hidden=wide;$('playersSide').hidden=!wide;
  const editing=!!document.activeElement&&document.activeElement.classList.contains('nmEdit');   // a name being typed: the cards stay
  if(!editing){$('playersTop').textContent='';$('playersSide').textContent='';}const host=wide?$('playersSide'):$('playersTop');
  if(!editing)for(const p of [0,1]){const el=document.createElement('div');el.className='player c'+p+(!r.over&&!d.over&&(ns&&navAt===null?!(view.held&&view.held[p]):turn===p)?' active':'');el.id='pl'+p;
    const h=document.createElement('div');h.className='who';h.innerHTML=`<span class="dot c${p}"></span>`;const sn=srvT()&&!view.anOnly&&view.srv&&view.srv.sieges&&view.srv.sieges[p]&&view.srv.sieges[p].nom,nmx=document.createElement(sn?'a':'span');nmx.textContent=nm(p);h.appendChild(nmx);
    if(sn){nmx.className='nmLink';nmx.href='joueur.html#'+encodeURIComponent(sn);nmx.title=sn;if(COQKIND==='match'||srvT()&&view.started&&!r.over){nmx.target='_blank';nmx.rel='noopener';}}   // an account: its player page (a game on: in a new tab)
    if(V.st==='on'&&p!==seatN()){const vi=document.createElement('span');vi.className='vmic';vi.textContent='🎙';vi.title=t('vOn',{n:nm(p)});h.appendChild(vi);}
    if(role==='ai'&&busy==='ai'&&thinkAny()&&p!==mySeat){el.classList.add('thinking');if(aiShow)h.appendChild(thinkDots());if(aiBar&&aiBarOn)el.appendChild(thinkBar());}   // the computer is thinking
    if(role==='test'||role==='file')nameEdit(nmx,p);
    const ck=document.createElement('div');ck.className='clock';ck.id='clock'+p;if(!view.tc)ck.hidden=true;else if(view.tc.inc)ck.dataset.inc=t('tc_inc',{s:view.tc.inc/1e3});
    el.append(h,ck);if(GAME.playerCard)GAME.playerCard(el,p,d);host.appendChild(el);}
  if(BAND)requestAnimationFrame(fitCards);
  if(BAND==='haut'){if(bandOn()){if(bandMsg.parentNode!==host||bandMsg.nextElementSibling)host.appendChild(bandMsg);}else bandMsg.remove();bandSync();}
  tick();lockBoard();
  // side panel: settings only (level of the computer and its opinion, against the computer only: hints use GAME.hintLevel)
  // SGF export: always against the computer, in Libre play and for a loaded game; in a competitive game (face to face,
  // by link) only once it is over
  const sgfOk=role==='ai'||role==='test'||role==='file'||A||!!r.over||srvT()&&SRV.st!=='on'&&!!SRV.down&&Date.now()-SRV.down>30000;   // the server gone for long: the game can be kept
  if($('sgfExpBox'))$('sgfExpBox').hidden=!sgfOk;
  $('myCard').hidden=!($('myCard').querySelector('#cbOn')||role==='ai'||solo()||sgfOk||(!A&&mySeat>=0&&!r.over&&view.names[1-mySeat]&&view.started));
  if($('aiBox'))$('aiBox').hidden=role!=='ai';
  $('resignBox').hidden=A||!!r.over||mySeat<0||!$('resignAsk').hidden;
  if($('drawBtn')){const dv=view.draw,pl=!A&&!r.over&&!!view.started&&mySeat>=0&&navAt===null&&(role==='ai'||role==='local'||((role==='host'||role==='guest')&&!!view.names[1-mySeat]));
    const myAsk=!!dv&&dv.st==='ask'&&dv.from===mySeat&&role!=='local';
    $('drawBtn').hidden=!pl||!!dv;
    const note=!pl||!dv?'':myAsk?t('drawWait',{n:nm(1-mySeat)}):dv.st==='no'&&(role==='local'||dv.from===mySeat)?t('drawNo',{n:nm(1-dv.from)}):'';
    $('drawNote').textContent=note;$('drawNote').hidden=!note;}
  if(role==='ai'){if(r.over)aiInfo=null;$('aiInfo').textContent=aiInfo?t(aiInfo.k,{d:aiInfo.d}):'';$('aiInfo').hidden=!aiInfo;}   // no empty line under the level
  if(view.match)mRender(r);else if($('mCard'))$('mCard').hidden=true;
  sfRender(r);
  {const ib=$('inviteBox'),waiting=seatN()>=0&&(!view.names[1-seatN()]||!view.started),wC=srvT()?role==='watch'&&!!(view.wcode||view.anOnly&&view.code):role==='watch'&&!!C.code&&codeWatch(C.code);
    // always there in a network game, folded once it has started: a match gives its own pages' links, a spectator only the spectators' link
    const invOn=!(role==='ai'||solo()||role==='file'||(view.match?MTW==='v':!(role==='host'||(seatN()>=0&&C.code)||wC))),pre=anPre();ib.hidden=!invOn&&!pre;$('invPart').hidden=!invOn;if($('anOpenBox'))$('anOpenBox').hidden=!pre;
    {const k=pre||view.anOnly?'an_invite':waiting?'invite':'codes',sm=$('inviteSum');if(sm.dataset.i18n!==k||sm.textContent!==t(k)){sm.dataset.i18n=k;sm.textContent=t(k);}}
    if(invOn){if(view.match)fillMatch();else if(srvT()){if(view.anOnly)fillWatch(view.code);else if(seatN()>=0)fillCodes(view.code);else fillWatch(view.wcode);}else if(view.match)fillMatch();else if(role==='watch')fillWatch(C.code);else if(role!=='host'&&C.code)fillCodes(C.code,true);}
    const prom=waiting&&!view.match;   // a match: the links stay folded, under the match's card
    if(prom!==ib.classList.contains('prominent')){ib.classList.toggle('prominent',prom);ib.open=prom;}
    if(view.match&&$('mCard')){if($('mCard').nextElementSibling!==ib)$('mCard').after(ib);}else
    // waiting: open at the top of the column; once folded, below the commands
    if(prom){const sc=$('sideScroll');if(sc){if(sc.firstElementChild!==ib)sc.prepend(ib);}else if(ib.previousElementSibling!==$('playersSide'))$('playersSide').after(ib);}else if(ib.nextElementSibling!==$('movesBox'))$('movesBox').before(ib);
    invAcctRender();}
  {const wl=$('watchLine'),net=role==='host'||role==='guest'||role==='watch';
    if(net){const ws=Array.isArray(view.wnames)?view.wnames:[],n=view.watchers||0;
      const items=n?ws.map(x=>x||t('anon')).sort((a,b)=>a.localeCompare(b)):[];
      const txt=!n?t('noSpect'):t('watchersT',{n})+(lang==='fr'?'\u00a0: ':': ')+items.join(', ');if(wl.textContent!==txt)wl.textContent=txt;}}
  anRender(r);chatRender();voiceRender();chatFit();chatMode();
  $('endCard').hidden=!r.over&&role!=='file'&&!(A&&(role==='local'||role==='ai'||anaNet()));   // the analysis of a game over keeps the way to a new one   // a game read from a file: always the way back home
  {const me=seatN(),pl=me>=0&&(role==='host'||role==='guest'||role==='ai'||solo()),rm=role==='ai'||solo()?null:view.rematch,opp=view.names[1-me]||t(me?'p1':'p2');
    const away=srvT()?!view.guestOn:role==='host'?!view.guestOn:role==='guest'&&!(C.conn&&C.conn.open);   // the opponent gone after the end: no rematch for now
    const asked=!!rm&&rm.st==='ask',mineRm=!!rm&&rm.from===me,txt=asked?(mineRm?t('rm_wait',{n:opp}):t('rm_ask',{n:opp})):rm&&rm.st==='no'&&mineRm?t('rm_no',{n:opp}):away&&r.over?t('rm_away',{n:opp}):'';
    $('rmTxt').textContent=txt;$('rmTxt').hidden=!pl||!txt;$('rmBox').hidden=!pl||asked;$('rmAsk').hidden=!pl||!asked||mineRm;$('rmWait').hidden=!pl||!asked||!mineRm;
    $('newGame').disabled=srvT()?!view.guestOn:role==='host'?!view.guestOn:role==='guest'?!(C.conn&&C.conn.open):false;
    if(view.match)for(const id of ['rmTxt','rmBox','rmAsk','rmWait'])$(id).hidden=true;
    // a rematch offered to me: also in a frame over the board, until answered or closed (it stays in the end card)
    const recv=pl&&asked&&!mineRm&&!view.match;if(!recv)RMX.shut=false;
    if($('rmOv')){$('rmOv').hidden=!recv||RMX.shut;if(recv){$('rmOvTxt').textContent=t('rm_ask',{n:opp});$('rmOvNo').textContent=t('decline');$('rmOvYes').textContent=t('accept');$('rmOvX').title=t('close');$('rmOvX').setAttribute('aria-label',t('close'));}}}   // a match: the next table instead of a rematch
  // the same position for the third time: a frame over the board for each player (once per position: REPX.seen), with the
  // warning that the next time is a draw; Keep playing closes it, Offer a draw sends the draw offer to the other
  if($('repOv')){if(!view.moves.length)REPX.seen=null;   // a new game (a rematch keeps the address)
    const key=repKey(),on=r.rep===REP_DRAW-1&&!r.over&&!A&&navAt===null&&mySeat>=0&&!!view.started&&!view.draw&&REPX.seen!==key&&
      (role==='ai'||role==='local'||(role==='host'||role==='guest')&&!!view.names[1-mySeat]);
    $('repOv').hidden=!on;if(on){$('repOvTxt').textContent=t('rep_ask');$('repOvWarn').textContent=t('rep_warn');$('repOvNo').textContent=t('rep_no');$('repOvYes').textContent=t('drawOffer');}}
  if(view.match)$('endCard').hidden=true;   // and no way home (« Accueil ») during a match: the match card leads on
  endInvRender();
  const ol=$('log');ol.textContent='';
  // analysis: the whole line (the path, then the first child at each branching); a move with variations: ◆ and their number
  const AL=A?anaLine():null,rl=A&&AL.length>view.moves.length?GAME.replay(view,AL):r;
  const nv=A||canNav(r),cur=A?view.moves.length:navAt===null?r.log.length:navAt,go=A?anaGo:navGo;
  rl.log.forEach((e,j)=>{const li=document.createElement('li');if(nv){li.className='go'+(j+1===cur?' cur':'');li.onclick=()=>go(j+1);}const a=document.createElement('span');a.className='n';a.textContent=GAME.logNum?GAME.logNum(j,e):(j+1)+'.';
    if(A&&anPriv(AL.slice(0,j+1))){li.classList.add('priv');li.title=t('an_privT');}
    if(A){const par=anaNode(AL.slice(0,j));if(par&&par.c.length>1){const x=document.createElement('span');x.className='alt';x.textContent='◆'+par.c.length;x.title=t('altN',{n:par.c.length});a.appendChild(x);}}
    const b=document.createElement('span');b.textContent=nm(e.p);b.style.overflow='hidden';b.style.textOverflow='ellipsis';b.style.whiteSpace='nowrap';
    const c=document.createElement('span'),cn=GAME.logNode&&GAME.logNode(e,rl);if(cn)c.append(cn);else c.textContent=GAME.logText?GAME.logText(e,r):e.txt;li.append(a,b,c);const ds=GAME.logDesc&&GAME.logDesc(e);if(ds){const x=document.createElement('span');x.className='desc';x.textContent=ds;li.appendChild(x);}ol.appendChild(li);});
  const ce=ol.querySelector('.cur');if(ce&&(navAt!==null||A)){const a=ce.getBoundingClientRect(),b=ol.getBoundingClientRect();if(a.top<b.top)ol.scrollTop+=a.top-b.top;else if(a.bottom>b.bottom)ol.scrollTop+=a.bottom-b.bottom;}else ol.scrollTop=ol.scrollHeight;sheetAttn();}
// Players' cards in the side panel: wide screens, and landscape phones (board and panel side by side)
const WIDE='(min-width:821px), (orientation:landscape) and (max-height:500px)';
const BAND=document.documentElement.dataset.band||'',bandOn=()=>!!BAND&&window.matchMedia(WIDE).matches;
const bandMsg=document.createElement('div');bandMsg.className='bandmsg';bandMsg.setAttribute('aria-live','polite');
function bandSync(fresh){const n=$('notice');if(!n||BAND!=='haut')return;const on=bandOn(),m=n.querySelector('.msg');
  if(!on){if(bandMsg.firstChild&&!m){const x=bandMsg.firstChild;n.prepend(x);}bandMsg.textContent='';return;}
  bandMsg.className='bandmsg '+[...n.classList].filter(c=>c!=='notice'&&c!=='has-btns'&&c!=='rows2'&&c!=='short').join(' ');
  if(m||fresh){bandMsg.textContent='';if(m)bandMsg.appendChild(m);}n.classList.toggle('empty',!n.querySelector('.btns'));}
// Game view layout: html.ingame = a fixed-height app (no page scroll); html.wide = two columns (the WIDE query). Otherwise
// (phones, portrait) the side panel is a bottom sheet, opened with « ⋯ » (html.sheet), closed by the backdrop, Escape,
// « ⋯ » again or a swipe down.
const mqWide=window.matchMedia(WIDE),isWide=()=>mqWide.matches;
function sheet(on){const R=document.documentElement,was=R.classList.contains('sheet');on=!!on&&!isWide()&&!$('game').hidden;
  if(on)chatUp(false);
  R.classList.toggle('sheet',on);$('sheetBg').hidden=!on;$('optBtn').setAttribute('aria-expanded',on?'true':'false');if(!on)sheetAttn.auto=false;
  if(on!==was&&view&&!$('chatBox').hidden){chatRender();sheetAttn();}
  if(on&&!was){$('side').scrollTop=0;$('side').focus({preventScroll:true});}
  if(!on&&was&&$('side').contains(document.activeElement))$('optBtn').focus({preventScroll:true});}
// Wide: the action bar (#notice) goes into the side panel under the players' cards (the panel's fixed top part); otherwise
// back under the board (after the move navigation). The same element moves, nothing is duplicated.
function chatDock(w){const b=$('chatBox'),sd=$('side'),sc=$('sideScroll');if(!b||!sd||!sc)return;
  if(!b.querySelector('.chatgrip')){const g=document.createElement('div');g.className='chatgrip';g.setAttribute('aria-hidden','true');b.prepend(g);
    g.onpointerdown=e=>{if(!isWide())return;e.preventDefault();g.setPointerCapture(e.pointerId);const y0=e.clientY,h0=b.offsetHeight;
      g.onpointermove=ev=>{CH.h=h0+(y0-ev.clientY);chatFit();};
      g.onpointerup=g.onpointercancel=()=>{g.onpointermove=null;LS.set('games-chath',Math.round(CH.h));};};}
  if(w){if(b.parentNode!==sd)sd.appendChild(b);}else{const bw=document.querySelector('.boardwrap');if(bw&&b.parentNode!==bw)bw.appendChild(b);b.open=true;}chatFit();}
// the list takes what the docked frame's height leaves
function chatFit(){const b=$('chatBox'),l=$('chatList');if(!b||!l)return;
  if(!isWide())return;   // phones: chatSize
  if(!b.open||b.hidden){if(l.style.height)l.style.height='';return;}
  const sd=$('side'),mx=Math.max(180,(sd?sd.clientHeight:600)-110);if(CH.h==null)CH.h=+LS.get('games-chath',0)||Math.round((sd?sd.clientHeight:600)*.5);
  const H=CH.h=Math.min(mx,Math.max(260,CH.h)),st=l.scrollTop,end=l.scrollHeight-l.clientHeight-st<4;
  const rest=b.offsetHeight-l.offsetHeight,px=Math.max(110,H-rest)+'px';if(l.style.height!==px)l.style.height=px;l.scrollTop=end?l.scrollHeight:st;}
// cards in the band: when a name does not fit, the game's information gets more compact, step by step (classes fit1,
// fit2, drawn by the game's CSS), until the name fits or the steps run out
function fitCards(){for(const el of document.querySelectorAll('#playersTop > .player')){const w=el.querySelector('.who');if(!w)continue;
  el.classList.remove('fit1','fit2');for(const k of ['fit1','fit2']){if(w.scrollWidth<=w.clientWidth+1)break;el.classList.add(k);}}}
window.addEventListener('resize',()=>{if(BAND)fitCards();});
function layoutMode(){const w=isWide();chatDock(w);document.documentElement.classList.toggle('wide',w);if(w){sheet(false);chatUp(false);}
  const n=$('notice'),at=w&&!BAND?$('playersSide'):$('nav');document.documentElement.classList.toggle('band',w&&!!BAND);if(n&&at&&n.previousElementSibling!==at)at.after(n);}
// Not wide: the board's area gets a fixed height, so that the action bar can grow up to --barMax under it without the
// board ever changing size (the room the bar does not use stays empty). Games that lay out the board themselves
// (GAME.ownLayout) are left alone.
function lockBoard(){const ba=document.querySelector('.boardwrap .boardarea'),bw=ba&&ba.parentNode,n=$('notice'),cb=$('chatBox'),R=document.documentElement;
  if(!ba||!n||typeof getComputedStyle!=='function')return;
  if(GAME.ownLayout){chatMode();return;}   // (the page sets the board's area and html.pchat itself)
  if(isWide()||$('game').hidden||n.parentNode!==bw||!bw.clientHeight){if(ba.style.height){ba.style.height='';ba.style.flex='';}R.classList.remove('pchat');chatMode();return;}
  const gap=parseFloat(getComputedStyle(bw).rowGap)||0,max=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--barMax'))||112;
  let h=bw.clientHeight-max,k=0;
  for(const c of bw.children){if(c===ba||c===cb||c.hidden||getComputedStyle(c).display==='none'||getComputedStyle(c).position==='absolute')continue;k++;if(c!==n)h-=c.offsetHeight;}
  const hpx=Math.max(120,Math.floor(h-gap*k));let px=hpx+'px';if(ba.style.height!==px){ba.style.flex='none';ba.style.height=px;}
  // the chat (phones in portrait, a network game): the board's area shrinks to the board itself, the chat takes the rest
  // under the action bar; the board keeps exactly its size. No room for one line: « 💬 » in the header instead.
  let on=false;
  if(chatNet()&&cb&&cb.parentNode===bw){const bd=ba.querySelector('.board'),bh=bd?Math.ceil(bd.getBoundingClientRect().height):hpx;
    // GAME.chatBoard (below 1): the board may give up that share of its height to the chat (a board with few, large cells)
    const k=Math.min(1,GAME.chatBoard||1),bk=Math.floor(bh*k);
    if(bh<=hpx&&hpx-bk+max-n.offsetHeight-gap>=CHAT_LINE){on=true;px=bk+'px';if(ba.style.height!==px)ba.style.height=px;}}
  R.classList.toggle('pchat',on);chatMode();}
// Phones in portrait: the chat's look follows the room it has (data-cm: full, line or none), « 💬 » in the header when it
// is not seen; opened over the board with a touch (chatUp)
const CHAT_LINE=30,CHAT_FULL=90;
const chatNet=()=>(role==='host'||role==='guest'||role==='watch')&&!!view;
function chatMode(){const b=$('chatBox');if(!b)return;const R=document.documentElement,was=b.dataset.cm||'';
  const h=R.classList.contains('pchat')&&!b.hidden&&!isWide()?b.clientHeight:0,m=h>=CHAT_FULL?'full':h>=CHAT_LINE?'line':'none';
  chatSize();if(m===was)return;b.dataset.cm=m;chatSize();if(view&&!b.hidden&&!isWide()){chatRender();sheetAttn();}chatBtnSync();
  if(m!=='none'){const l=$('chatList');l.scrollTop=l.scrollHeight;}}
// the list takes the frame's height less the rest (the children of a <details> are not flex items, so it is measured)
function chatSize(){const b=$('chatBox'),l=$('chatList');if(!b||!l||isWide())return;const R=document.documentElement;let px='';
  if(!b.hidden&&(R.classList.contains('chatup')||R.classList.contains('pchat')&&b.dataset.cm==='full')){const cs=getComputedStyle(b);let h=b.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
    for(const c of b.children){if(c===l||c.hidden||getComputedStyle(c).display==='none')continue;const m=getComputedStyle(c);h-=c.offsetHeight+parseFloat(m.marginTop)+parseFloat(m.marginBottom);}
    px=Math.max(0,Math.floor(h))+'px';}
  if(l.style.height!==px){const end=l.scrollHeight-l.clientHeight-l.scrollTop<4;l.style.height=px;if(end)l.scrollTop=l.scrollHeight;}}
function chatBtnSync(){const c=$('chatBtn'),b=$('chatBox');if(!c||!b)return;const R=document.documentElement;
  const on=!isWide()&&!$('game').hidden&&!b.hidden&&!R.classList.contains('chatup')&&(!R.classList.contains('pchat')||b.dataset.cm==='none');
  c.hidden=!on;const u=on?chatUnread():0;c.dataset.n=u?String(u):'';c.title=u?t('chatN',{n:u}):t('chat');c.setAttribute('aria-label',c.title);}
function chatUp(on){const R=document.documentElement,b=$('chatBox');on=!!on&&!!b&&!b.hidden&&!isWide()&&!!$('game')&&!$('game').hidden;
  if(on===R.classList.contains('chatup'))return;R.classList.toggle('chatup',on);if($('chatBg'))$('chatBg').hidden=!on;
  if(on)sheet(false);chatRender();sheetAttn();chatBtnSync();chatSize();const l=$('chatList');if(l)l.scrollTop=l.scrollHeight;
  if(!on&&b.contains(document.activeElement))document.activeElement.blur();}
// Board coordinates, shared by all the games (games-coords, default on): html.nocoords when off. The game reads coordsOn
// when it draws (labels left out, a tighter viewBox) and sets --board-ar for html.nocoords.
let coordsOn=LS.get('games-coords',true)!==false;
function coordsSet(on){coordsOn=!!on;document.documentElement.classList.toggle('nocoords',!coordsOn);}
// Cards that must not be missed (invitation while waiting, Start, end of game): on phones, the sheet opens by itself when
// one appears (once), except the end of game (decision of Thibault, 13.11.2026: the board stays in view; « ⋯ » says the
// rest), and « ⋯ » carries a dot while one is shown.
// A sheet opened this way closes by itself once those cards are all gone (the game starts, a rematch begins): the board
// is what matters then. A sheet the player opened or closed is left alone (sheet() clears the flag on close).
function sheetAttn(){const ids=['inviteBox','endCard','mNext'].filter(id=>$(id)&&!$(id).hidden&&(id!=='inviteBox'||$(id).classList.contains('prominent')));
  $('optBtn').classList.toggle('attn',ids.length>0||V.st==='in');
  if(!$('nameOv').hidden)return;   // the name first: the sheet would cover the frame over the board
  if(!$('startCard').hidden&&$('startCard').dataset.stage!=='wait'){if(sheetAttn.auto&&!isWide())sheet(false);return;}   // Start is framed on the board: nothing to cover it
  const prev=sheetAttn.prev||[],fresh=ids.filter(id=>!prev.includes(id));sheetAttn.prev=ids;
  if(isWide())return;
  if(!ids.length&&prev.length&&sheetAttn.auto){sheet(false);return;}
  if(!fresh.some(id=>id!=='endCard'))return;sheetAttn.auto=true;sheet(true);}
let audioCtx=null,lastMine=false;
let sndOn=true,sndVol=50;
function sndSave(){try{localStorage.setItem(K('sound'),JSON.stringify({on:sndOn,vol:sndVol}));}catch(e){}}
function sndBind(){try{const o=JSON.parse(localStorage.getItem(K('sound'))||'{}');if(typeof o.on==='boolean')sndOn=o.on;if(typeof o.vol==='number')sndVol=o.vol;}catch(e){}
  const c=$('sndOn'),r=$('sndVol');c.checked=sndOn;r.value=sndVol;r.disabled=!sndOn;
  c.addEventListener('change',()=>{sndOn=c.checked;r.disabled=!sndOn;sndSave();if(sndOn)tone(660,.18,.05);});
  r.addEventListener('input',()=>{sndVol=+r.value;sndSave();});r.addEventListener('change',()=>tone(660,.18,.05));}
function tone(f,d,v){if(!sndOn||sndVol<=0)return;v=Math.max(.0002,(v||.05)*sndVol/50);try{if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+d+.02);}catch(e){}}
// the clock's countdown, on my device only while my clock runs: two beeps at 10 s, one at 5, 4, 3, 2, and a longer, higher one at 1
let cdSec=null;
function countdown(myRunning,ms){if(!myRunning){cdSec=null;return;}const s=Math.max(0,Math.ceil(ms/1000));
  if(cdSec!==null&&s<cdSec){if(cdSec>10&&s<=10){tone(520,.22,.05);setTimeout(()=>tone(520,.22,.05),260);}else if(s>=1&&s<=5)tone(s===1?1175:880,s===1?.32:.09,.05);}
  cdSec=s;}
function tick(){if(view&&typeof view.goIn==='number'&&!view.started)sfRender(replay(view,view.moves,view.result));
  if(!view||!view.tc)return;const r=replay(view,view.moves,view.result),fz=clockShown(),rem=fz||remaining();
  const sim=simHold(view,r),live=!fz&&view.running&&!r.over&&!view.result&&!sim;countdown(mySeat>=0&&live&&(view.runSeat??r.st.turn)===mySeat,rem[Math.max(0,mySeat)]);
  for(const p of [0,1]){const el=$('clock'+p);if(!el)continue;el.textContent=fmt(rem[p]);
    const run=live&&(view.runSeat??r.st.turn)===p;el.className='clock '+(run?'run':'idle')+(rem[p]<60000?' low':'');}}

// ---------- the frame over the board, from the opening of a game by link to its start ----------
// One card (#startCard), at both players and at the spectators, for each step in turn: waiting for the opponent, the
// choice of seat (a Mochalunt table), « Démarrer la partie », then « La partie commence » and 3, 2, 1, one second each.
// The host keeps the countdown's time; each device counts from what was left when the state was sent (view.goIn).
let sfBigWas='';
function sfRender(r){const sc=$('startCard');if(!sc||!view)return;const net=role==='host'||role==='guest'||role==='watch';
  const on=net&&!r.over&&!view.started;sc.hidden=!on;if(!on){sc.dataset.stage='';clearTimeout(sfRender.t);return;}
  const nm=seatName,pl=mySeat>=0,m=view.match,both=!!(view.names[0]&&view.names[1])&&(srvT()?!!view.guestOn:role==='guest'?!!(C.conn&&C.conn.open)&&!C.lostSince:!!view.guestOn),ch=m&&!m.chosen?mChooser(m,MTK):null;   // both connected
  const goLeft=typeof view.goIn==='number'?view.recvAt+view.goIn-Date.now():null;
  const stage=goLeft!==null?'go':!both?'wait':ch?'choose':'start';sc.dataset.stage=stage;
  const me=stage==='choose'&&pl&&!!MATCH&&MATCH.me===ch&&MTW!=='v',rd=pl&&!!(view.ready&&view.ready[mySeat]);
  let msg='',big='';
  if(stage==='wait')msg=netWarn()||t(pl?'sf_waitOpp':'sf_waitPl');
  else if(stage==='choose'){if(!me)msg=t('sf_choosing',{n:view.names[m.seats.indexOf(ch)]||'…'});}
  else if(stage==='start'){if(!pl)msg=t('sf_waitPl');   // a spectator is not told who has clicked
    else if(rd)msg=t('st_waitClick',{n:nm(1-mySeat)});else if(view.ready&&view.ready[1-mySeat])msg=t('sf_clicked',{n:nm(1-mySeat)});}
  else if(goLeft>3000)msg=t('sf_go');else big=String(Math.max(1,Math.ceil(goLeft/1000)));
  const P=stage==='go'||stage==='choose'?null:srvPre();if(P&&P.msg)msg=P.msg;   // a server table: the creator launches, the one seated confirms
  if(P&&P.lance&&P.start&&htOpen())setTimeout(htClose,0);   // launched while « Comment jouer » is open: the card closes, the confirmation shows
  clearTimeout(sfRender.t);if(P&&P.lance)sfRender.t=setTimeout(()=>{if(view)sfRender(replay(view,view.moves,view.result));},1000);   // (the seconds left to confirm)
  if(stage==='go'&&goLeft>0)sfRender.t=setTimeout(()=>{if(view)sfRender(replay(view,view.moves,view.result));},goLeft%1000+15);   // on the second, not on the next tick
  const set=(id,x)=>{const e=$(id);if(!e)return;if(e.textContent!==x)e.textContent=x;e.hidden=!x;};
  set('sfT','');set('sfMsg',msg);   // no title: the line says the step
  set('sfBig',big);
  if(big!==sfBigWas&&$('sfBig')){const b=$('sfBig');b.classList.remove('pop');if(big){void b.offsetWidth;b.classList.add('pop');}sfBigWas=big;}
  // the seat chosen at a Mochalunt table, under the main line: « Tybalt joue Or » (not during the countdown)
  let cl='';if(m&&m.chosen&&stage==='start'){const c=mChooser(m,MTK),s=m.seats.indexOf(c);if(s>=0)cl=t('m_plays',{n:view.names[s]||'…',s:t(s===0?'mq_p1':'mq_p2')});}
  set('sfChoice',cl);
  if($('mAsk')){$('mAsk').hidden=!me;if(me){const sw=!!(GAME.swapRule&&GAME.swapRule(view));set('mQ',t('mq_q'));set('mC1',t('mq_1'));set('mC2',t('mq_2'));
    set('mC1s',sw?t('mq_1s'):'');set('mC2s',sw?t('mq_2s'):'');}}
  set('startTxt','');
  const sb=$('startBtn'),sbL=P&&P.start?P.start:t('startBtn');if(sb.parentElement)sb.parentElement.hidden=!(P?!!P.start:stage==='start'&&pl&&!rd);
  {let x=$('sfSrv');if(!x&&sb.parentElement){x=document.createElement('div');x.id='sfSrv';x.className='confirm';sb.parentElement.after(x);}   // the creator of a server table: decline, close
    if(x){const B=stage==='go'?[]:srvOwnBtns(),k=B.map(b=>b.label).join('|')+lang;if(x.dataset.k!==k){x.dataset.k=k;x.textContent='';for(const b of B){const e=document.createElement('button');e.type='button';e.textContent=b.label;e.onclick=b.on;x.appendChild(e);}}x.hidden=!B.length;}}sb.disabled=false;if(sb.textContent!==sbL)sb.textContent=sbL;}

// ---------- second click (charte B10, C14) ----------
// A one-step move awaiting confirmation (GAME.again) is played by a second click on it: the page calls pendAgain(). A click
// less than PA_GAP ms after the move was prepared is ignored (a double click by mistake). A click that leaves the move
// unchanged and is not the second click (an illegal point, the page's background) drops it; the commands keep it.
const PA_GAP=350;const PA={mv:null,t:0,hit:false,before:null,touch:!!(typeof window.matchMedia==='function'&&window.matchMedia('(hover: none)').matches)};
const againOn=()=>!!(view&&ui&&ui.pending&&GAME.again&&GAME.again(ui.pending));
function pendSeen(){if(ui&&ui.pending!==PA.mv){PA.mv=ui.pending;PA.t=Date.now();}}   // when the move awaiting confirmation appeared
function pendAgain(){PA.hit=true;if(!againOn()||sending||Date.now()-PA.t<PA_GAP)return;send(ui.pending);}
function againUi(){
  document.addEventListener('pointerdown',e=>{PA.touch=e.pointerType==='touch';PA.hit=false;PA.before=againOn()?ui.pending:null;},true);
  document.addEventListener('click',e=>{const b=PA.before;PA.before=null;if(!b||PA.hit||!ui||ui.pending!==b||sending)return;
    if(e.target.closest&&e.target.closest('button,a,input,select,label,textarea,summary,#notice,dialog,[contenteditable]'))return;
    if(GAME.preparing())GAME.cancel();else{ui.pending=null;renderGame();}});}
// ---------- sending a move ----------
function send(mv){if(sending)return;ui.pending=null;const code=GAME.enc(mv),n=view.moves.length;
  if(ana()){anaPlay(code);return;}
  if(role==='host'){hostMove(mySeat,n,code,null);return;}
  if(role==='ai'){aiPlay(code);return;}
  if(role==='test'){testPlay(code);return;}
  if(role==='local'){localPlay(code);return;}
  if(srvT()){srvSend(code);return;}
  const on=!!(C.conn&&C.conn.open);   // no table now (a cut): the move is kept and goes as soon as it answers (or this page takes the table over)
  // simultaneous phase: the move goes to the host, which keeps it hidden; shown here as mine, validated
  if(simHold(view,replay(view,view.moves,view.result))){C.hold={code,sent:on?Date.now():0};view={...view,myHold:code};if(on)C.conn.send({t:'move',n:0,code});showState(view);return;}
  sending=true;C.pending={n,code,at:Date.now(),sent:on?Date.now():0};pendView();LS.set(netKey('pending',C.code),{code:C.code,n,mv:code});
  if(on)C.conn.send({t:'move',n,code});renderGame();}
// A move sent by the guest is shown at once on top of the host's position, until the host confirms it (or refuses it).
function pendView(){if(!C.pending||!view||view.moves.length!==C.pending.n)return;const rem=remaining();C.pending.base=view;
  view={...view,moves:view.moves.concat([C.pending.code]),clock:rem,elapsed:0,recvAt:Date.now(),runSeat:mySeat};}
function pendClear(){C.pending=null;LS.del(netKey('pending',C.code));}

// ---------- computer opponent ----------
// The search runs in a worker built from the game's source (GAME.aiSrc), so the page stays responsive.
// A level is an amount of work (depth, simulations, positions searched), never a time (decision of Thibault, 15.11.2026):
// no clock stops a search, so a level plays the same on every device and a slow one only takes longer. Past AI_SLOW_MS
// the bar says so and offers « Play now » (a suggestion: « Show now »): the best move found so far, which the worker
// reports as it goes (the game's search calls aiBest({move,score,depth}), defined in the worker below; a message
// {id,p} to the page), or, when nothing was reported yet, the answer of the game's first level, asked at once.
// A forced move is told to the search's caller (cb0's second argument), for the copy of the game the server keeps (ocForce):
// n, the visits behind the move reported (the search leaves them in the worker's __aiN before it calls aiBest: common/ai.js
// for mcts, the pages' network searches; __aiT: the visits that search aimed at, when it is not the level's sims), out of
// sur; d, the depth reached, out of ds (a search by depth); bas: nothing was reported, the first level answered.
const AI_SLOW_MS=10000;
let worker=null,pool=[],reqId=0,cbs={},prog={},busy='',aiInfo=null,hintMv=null,aiLast=null;   // aiLast: the computer's last search (draw offers)
let aiErr=-1;   // the computer could not play at this move (two searches without a move): a message, the game left usable
Object.assign(I18C.fr,{st_nnFailed:"Ce niveau n'a pas pu se charger : vérifiez la connexion, puis réessayez."});
Object.assign(I18C.en,{st_nnFailed:"This level could not load: check your connection, then try again."});
Object.assign(I18C.es,{st_nnFailed:"Este nivel no ha podido cargarse: comprueba la conexión y vuelve a intentarlo."});
let aiSlow=false,slowT=0,aiNow=null;   // the search in flight has passed AI_SLOW_MS · its timer · what « Play now » does
// The sign that the computer is thinking (decisions of Thibault, 05.12.2026): three dots in the computer's card, and for
// a level that counts in simulations (nn, mcts: more than one) a thin bar, the simulations done out of those aimed at
// (the worker's reports: n out of t, else the level's sims). A search in several stretches (Slither, Ponte: two
// half-moves) fills the bar once per stretch. A hint: the same on its button, which then shows the best move found so
// far (playNow); Dismiss drops the search.
// When it shows: by the time the answer is expected to take, the mean time of the searches of the same setting on this
// device (a sliding mean, kept per game: K('ai-ms')). Expected past AI_DOTS_MS: the dots from the start of the search;
// past AI_SHOW_MS: the bar too, from the start. Expected sooner: nothing (no blinking at the small levels), unless the
// search does pass AI_SHOW_MS. Not measured yet (the first search of a setting on this device): the search itself is
// the measure, the dots once it passes AI_DOTS_MS, the bar once it passes AI_SHOW_MS. The first search of a page also
// starts the worker and loads the network: its time counts only past AI_COLD_MS, and until another is measured ([ms], then ms).
const AI_SHOW_MS=500,AI_DOTS_MS=200,AI_COLD_MS=2000;
let aiShow=false,aiBarOn=false,showT=0,barT=0,aiT0=0,aiWarm=false,aiBar=null;   // the dots are shown · the bar is · their timers · the search's start · {n,t} when the search in flight counts simulations
const thinkPct=()=>aiBar&&aiBar.t>0?Math.max(0,Math.min(100,100*aiBar.n/aiBar.t)):0;
function thinkOff(){clearTimeout(showT);clearTimeout(barT);aiShow=aiBarOn=false;aiBar=null;}
function thinkOn(key){const v=(LS.get(K('ai-ms'),null)||{})[key],ms=Array.isArray(v)?(v[0]>=AI_COLD_MS?v[0]:undefined):v,known=typeof ms==='number';aiT0=performance.now();
  aiShow=known&&ms>=AI_DOTS_MS;aiBarOn=known&&ms>=AI_SHOW_MS&&!!aiBar;
  if((aiShow||aiBarOn)&&view&&busy)renderGame();
  if(!aiShow)showT=setTimeout(()=>{aiShow=true;if(view&&busy)renderGame();},known?AI_SHOW_MS:AI_DOTS_MS);
  if(!aiBarOn&&aiBar)barT=setTimeout(()=>{aiBarOn=true;if(view&&busy)renderGame();},AI_SHOW_MS);}
function thinkTook(key){const m=LS.get(K('ai-ms'),null)||{},d=performance.now()-aiT0;const w=aiWarm;aiWarm=true;if(!w&&m[key]!==undefined)return;m[key]=w?Math.round(typeof m[key]==='number'?.6*m[key]+.4*d:d):[Math.round(d)];LS.set(K('ai-ms'),m);}
const thinkAny=()=>aiShow||aiBarOn;
const hintNowOk=()=>{if(performance.now()-aiT0>=AI_SHOW_MS)playNow();};   // not on a double click: the search has hardly begun
function thinkDots(){const d=document.createElement('span');d.className='thinkDots';d.setAttribute('role','img');d.setAttribute('aria-label',t('st_aiThinking'));d.append(document.createElement('i'),document.createElement('i'),document.createElement('i'));return d;}
function thinkBar(){const b=document.createElement('span'),i=document.createElement('i');b.className='thinkBar';b.dataset.p=i.style.width=thinkPct()+'%';b.appendChild(i);return b;}
// a report of the search: the bars follow, without a new render (a bar that goes back, a new stretch: at once, no slide)
function thinkTell(p){if(!aiBar||!p||typeof p.n!=='number'||!(p.n>=0))return;aiBar.n=p.n;if(typeof p.t==='number'&&p.t>0)aiBar.t=p.t;if(!aiBarOn)return;
  const w=thinkPct();for(const b of document.querySelectorAll('.thinkBar')){const i=b.firstChild,back=w<parseFloat(b.dataset.p||'0');if(back){i.style.transition='none';i.style.width=w+'%';void i.offsetWidth;i.style.transition='';}else i.style.width=w+'%';b.dataset.p=w+'%';}}
// GAME.wasm {id, v}: the game has a precompiled engine, wasm/<id>.wasm with its glue wasm/<id>.js (version v, for the
// cache). The worker loads it first (synchronously, as Arimaa loads Sharp), with common/wasm.js; the game's aiSrc then
// searches with self.WASM.search(pos,opt) when it is there and gives a move, else with its own JS engine. Any failure
// (no wasm in this browser, a file missing, file://) leaves self.WASM null: the JS engine plays, nothing is shown.
const WASM_V=1;   // common/wasm.js
function wasmSrc(){const w=GAME.wasm;if(!w)return '';
  const u=f=>{try{return JSON.stringify(new URL(f,location.href).href);}catch(e){return '""';}},q='?v='+w.v;
  return `self.WASM=null;try{importScripts(${u('common/wasm.js?v='+WASM_V)},${u('wasm/'+w.id+'.js'+q)});
const x=new XMLHttpRequest();x.open('GET',${u('wasm/'+w.id+'.wasm'+q)},false);x.responseType='arraybuffer';x.send();
if(x.status===200&&x.response)self.WASM=WasmMoteur(x.response,Glue[${JSON.stringify(w.id)}]);}catch(e){self.WASM=null;}
`;}
function makeWorker(){const src=wasmSrc()+GAME.aiSrc()+`
let __aiId=0;self.aiBest=(r,id)=>{if(r&&r.move!=null){const n=r.n!==undefined?r.n:self.__aiN,t=r.t!==undefined?r.t:self.__aiT;self.__aiN=self.__aiT=undefined;
  self.postMessage({id:id===undefined?__aiId:id,p:{move:r.move,score:r.score,depth:r.depth,n:typeof n==='number'?n:undefined,t:typeof t==='number'?t:undefined,mode:typeof r.mode==='string'?r.mode:undefined}});}};
self.onmessage=e=>{const m=e.data;__aiId=m.id;self.__aiRoot=null;const r=aiSearch(m.st,m.opt);self.postMessage({id:m.id,r:r&&{move:r.move,score:r.score,depth:r.depth,forced:r.forced,policy:r.policy,mode:typeof r.mode==='string'?r.mode:undefined,root:self.__aiRoot||undefined}});};`;
  const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
  w.onmessage=e=>{const d=e.data;if(d.p){if(prog[d.id])prog[d.id](d.p);return;}const cb=cbs[d.id];delete cbs[d.id];delete prog[d.id];if(cb)cb(d.r);};
  // a worker that fails (its script, a file missing, memory): the workers are dropped, the searches waiting answer null
  w.onerror=()=>{const c=cbs;killAI();for(const k in c)try{c[k](null);}catch(x){console.error(x);}};return w;}
function killAI(){if(worker)worker.terminate();worker=null;for(const w of pool)w.terminate();pool=[];cbs={};prog={};}
function stopAI(){killAI();clearTimeout(slowT);aiSlow=false;aiNow=null;thinkOff();busy='';}
// Several cores (a level's opt.par: a number of workers, or 'auto' for the cores the browser reports less one, at most 8):
// root parallelism for mcts. Each worker searches the whole budget with its own random numbers (opt.rootOut: common/ai.js
// leaves its root visits in __aiRoot); the visits are added up by move, the most visited is played (drawn by
// visits^(1/temp) when opt.temp); a worker that chose it answers, else one is asked to play it (opt.rootPick). A search
// that made no single mcts call at its root (opening, forced move, several sub-searches) gives worker 0's answer.
const parN=o=>o.algo!=='mcts'||!o.par?1:o.par==='auto'?Math.max(1,Math.min(8,((typeof navigator!=='undefined'&&navigator.hardwareConcurrency)||2)-1)):Math.max(1,o.par|0);
// tell (optional): given, as the workers report, the report with the most visits (one worker's tree: its move, its visits)
function askPar(msg,k,cb,tell){while(pool.length<k)pool.push(makeWorker());const o={...msg.opt,par:0,rootOut:true},R=[],P=[];let left=k;
  const done=()=>{const ok=R.every(r=>r&&r.root&&!r.root.multi);if(!ok){cb(R[0]);return;}
    const M=new Map();for(const r of R)for(const c of r.root.R){const e=M.get(c.k)||{k:c.k,n:0,w:0,pv:0};e.n+=c.n;e.w+=c.w;if(c.pv)e.pv=c.pv;M.set(c.k,e);}
    let L=[...M.values()];if(o.solve){const W=L.filter(c=>c.pv===1);if(W.length)L=W;else{const nl=L.filter(c=>c.pv!==-1);if(nl.length)L=nl;else{cb(R[0]);return;}}}
    L.sort((a,b)=>b.n-a.n);let x=L[0];
    if(o.temp){const ws=L.map(c=>Math.pow(c.n,1/o.temp));let t=Math.random()*ws.reduce((a,b)=>a+b,0);for(let i=0;i<L.length;i++){t-=ws[i];if(t<=0){x=L[i];break;}}}
    const q=x.n?x.w/x.n:.5,score=o.solve&&x.pv?x.pv*1000:Math.log(Math.max(1e-3,q)/Math.max(1e-3,1-q))*(o.scale||3);
    const depth=Math.max(...R.map(r=>r.depth||0)),r=R.find(r=>r.root.k===x.k);
    if(r){cb({...r,score,depth,root:undefined});return;}
    const id=++reqId;cbs[id]=p=>cb(p&&{...p,score,depth,root:undefined});pool[0].postMessage({st:msg.st,opt:{...o,rootOut:false,rootPick:x.k},id});};
  for(let i=0;i<k;i++){const id=++reqId;cbs[id]=r=>{R[i]=r;if(--left===0)done();};
    if(tell)prog[id]=p=>{P[i]=p;let b=null;for(const x of P)if(x&&(!b||(x.n||0)>(b.n||0)))b=x;tell(b);};pool[i].postMessage({st:msg.st,opt:o,id});}}
function ask(st,opt,cb0){const xo=GAME.aiOpt?GAME.aiOpt(view):{};opt={...opt,...xo};const msg={st:GAME.aiPos(st),opt};
  let best=null,over=false,now=false;const cb=(r,f)=>{if(over)return;over=true;if(!now&&r)thinkTook(tk);clearTimeout(slowT);aiSlow=false;aiNow=null;thinkOff();cb0(r,f);};
  const num=x=>typeof x==='number'&&x>=0?Math.round(x):undefined,sur=num(opt.sims)!==undefined?num(opt.sims):opt.algo==='mcts'?2000:undefined;
  clearTimeout(slowT);aiSlow=false;slowT=setTimeout(()=>{if(over||!aiNow)return;aiSlow=true;if(view)renderGame();},AI_SLOW_MS);
  const tk=(opt.algo||'')+'|'+(sur!==undefined?sur:num(opt.depth)!==undefined?'d'+num(opt.depth):'');thinkOff();aiBar=(opt.algo==='nn'||opt.algo==='mcts')&&sur>1?{n:0,t:sur}:null;thinkOn(tk);
  // « Play now »: the search is dropped; its best move so far, or the first level's answer
  aiNow=()=>{if(over)return;now=true;killAI();clearTimeout(slowT);aiSlow=false;aiNow=null;thinkOff();
    if(best){const n=num(best.n);cb(best,n!==undefined?{n,sur:num(best.t)!==undefined?num(best.t):sur}:{d:num(best.depth),ds:num(opt.depth)});return;}
    const lo=GAME.levels&&Object.values(GAME.levels).find(o=>!o.random&&!o.mix);if(view)renderGame();   // lo: the lowest level that only searches (not the random one, nor those mixed with random moves)
    try{worker=makeWorker();const id=++reqId;cbs[id]=r=>cb(r,{bas:true,n:0,sur});worker.postMessage({st:msg.st,opt:{...lo,...xo},id});}catch(e){worker=null;cb(null);}};
  const k=parN(opt);if(k>1&&typeof Worker!=='undefined'){try{askPar(msg,k,cb,p=>{best=p;thinkTell(p);});return;}catch(e){for(const w of pool)w.terminate();pool=[];}}
  try{if(!worker)worker=makeWorker();msg.id=++reqId;cbs[msg.id]=cb;prog[msg.id]=p=>{best=p;thinkTell(p);};worker.postMessage(msg);}
  catch(e){worker=null;aiNow=null;setTimeout(()=>{let r=null;try{r=GAME.aiSearch(st,opt);}catch(x){console.error(x);}cb(r);},30);}}   // no worker (some file:// setups): search on the page
function playNow(){if(aiNow)aiNow();}
const AK=()=>K('ai-'+SGID);   // this tab's game against the computer, kept across a reload (one save per game)
const aiView=st=>GAME.aiView?GAME.aiView(st):st;
function startAI(seat,rules){stopAI();navAt=null;role='ai';mySeat=seat;C.stop=true;SGID=gidNew();setHash('ai-'+SGID);
  if(!MATCH&&COQKIND!=='match'&&PAGE)LS.set('waya-dernier',{jeu:GAME.id,page:PAGE,lv:GAME.levels&&GAME.levels[level]?lvName(level):''});
  view={size:GAME.size,...rules,tc:null,names:seat===0?['me','ai']:['ai','me'],first:seat===0?'me':'ai',moves:[],clock:[0,0],running:false,elapsed:0,result:null,guestOn:true,watchers:0,started:true,ready:[true,true],paused:false,recvAt:Date.now()};
  view.ordi=ocNew();resetUi();aiInfo=null;hintMv=null;showGame();renderGame();aiStep();}
// The games against the computer are kept by the server (decision of Thibault, 03.12.2026), to judge the real strength of
// each level: view.ordi counts the take-backs and hints of the game (kept with it across a reload); at the game's first
// end (anaInit: a win, a loss, a draw, a resignation) one message goes, once, without a word on the page whatever the
// answer (no server, offline, refused). Not sent: a game whose level changed on the way, a game from before this.
// view.ordi.forces (04.12.2026): the computer's moves the player forced with « Play now », [{i (the move's index in
// view.moves), n, sur, d, ds, bas}] (see ask); a forced move taken back is dropped (doUndo). A game begun before this has
// no list: nothing is said to the server, which keeps « unknown ».
// view.ordi.mode (05.12.2026): a level with two settings (a batched one for a fast graphics card, LEVELS gpu) says which
// played: the mode its searches answered ('lots' or 'simple'), 'mixte' when the game saw both; sent in reglage.mode.
function ocNew(){let k='';try{k=crypto.randomUUID();}catch(e){k='';}   // (randomUUID: no draw from the generator the computer's moves use)
  return {cle:k,niv:level,t0:Date.now(),repris:0,indices:0,forces:[],envoye:false,prive:!LS.get(SRV_JK,'')||!!LS.get('waya-ordi-prive',false)};}
function ocForce(i,f){const o=view&&role==='ai'&&view.ordi;if(!o||o.envoye||!f||!Array.isArray(o.forces))return;
  const x={i};for(const k of ['n','sur','d','ds'])if(typeof f[k]==='number')x[k]=f[k];if(f.bas)x.bas=true;o.forces=o.forces.filter(y=>y.i<i).concat([x]);}
function ocMode(m){const o=view&&role==='ai'&&view.ordi;if(!o||o.envoye||typeof m!=='string')return;o.mode=o.mode===undefined||o.mode===m?m:'mixte';}
function ocAdd(k){const o=view&&role==='ai'&&view.ordi;if(o&&!o.envoye)o[k]++;}
function ocSend(){const o=view.ordi;if(!o||o.envoye)return;o.envoye=true;clearTimeout(OCL.t);
  if(!o.cle||o.mix||o.niv!==level||!GAME.levels||!GAME.levels[level]||regV()===undefined){ocDrop(o);return;}
  try{const res=view.result,me=meS(),lv=GAME.levels[level];
    srvPost('/ordi/partie',{cle:o.cle,jeu:GAME.id,v:regV(),regles:GAME.rules(view),niveau:String(level),rang:lvKeys().indexOf(level),
      reglage:{...JSON.parse(JSON.stringify(lv)),...(typeof o.mode==='string'&&{mode:o.mode})},siege:me,coups:view.moves.slice(),abandon:!!res&&res.reason==='resign'&&res.winner!==me,
      nulle:!!res&&res.reason==='agree',repris:o.repris,indices:o.indices,
      forces:Array.isArray(o.forces)?o.forces.filter(x=>x.i<view.moves.length):undefined,prive:o.prive!==false,duree:Math.max(0,Math.round((Date.now()-o.t0)/1000))}).then(r=>{if(!r||!r.ok)ocDrop(o);}).catch(()=>{});}catch(e){}}
// The game in progress, to the server at each move (requests of Thibault, 06.12.2026 and 07.12.2026): a signed-in player
// only, against the computer and face to face (view.garde {cle, rev}), at most once every 2 s (the server takes 40 a
// minute). The server keeps it, with no limit of number or time, until it ends or is deleted (« Supprimer »): « Reprendre »
// on the site's home opens it on any device (#garde-<code>, gdOpen). Against the computer, a public game is also in the
// salle and can be watched (#ordi-<code>). rev: the server's count of the game's saves; a save from a tab or device behind
// it changes nothing and that page takes the server's game (gdAdopt). Nothing more once a game against the computer has
// ended (ocSend: the server keeps it in the history); a game face to face that ends is deleted from the server.
const OCL={t:null,at:0,sig:'',q:'',busy:false};
function gdO(){return (view&&(role==='ai'?view.ordi:role==='local'?view.garde:null))||null;}
function gdOk(o){if(!o||!o.cle||!LS.get(SRV_JK,'')||regV()===undefined)return false;
  return role==='ai'?!o.envoye&&!!GAME.levels&&!!GAME.levels[level]:role==='local'&&!o.fini;}
function ocLive(){const o=gdO();if(!o||!o.cle)return;const n=view.moves.length,q=o.cle+n+':'+(n?view.moves[n-1]:'')+(view.result?':R':'');if(q===OCL.q)return;OCL.q=q;
  if(role==='local'&&!o.fini&&!unfinished(view)){o.fini=true;clearTimeout(OCL.t);if(o.rev&&LS.get(SRV_JK,''))srvPost('/ordi/cours',{cle:o.cle,supprime:true}).catch(()=>{});return;}
  if(!gdOk(o))return;clearTimeout(OCL.t);OCL.t=setTimeout(ocLiveGo,Math.max(0,2000-(Date.now()-OCL.at)));}
// what the page keeps besides the moves, for another device (the server gives it back to this player only, 16 KB at most)
function gdEtat(){const v={...view},o={...gdO()};for(const k of ['moves','tree','aiGame','ordi','garde','recvAt','elapsed','watchers','analysis'])delete v[k];
  for(const k of ['cle','code','rev','envoye','fini'])delete o[k];if(role==='local')v.clock=remaining();
  const e={view:v,o};if(JSON.stringify(e).length>15000)delete v.ct;if(JSON.stringify(e).length>15000)e.view={tc:v.tc||null,clock:v.clock};return e;}
function ocLiveGo(){OCL.t=null;const o=gdO();if(!gdOk(o))return;if(OCL.busy){OCL.t=setTimeout(ocLiveGo,500);return;}
  const sig=o.cle+'|'+view.moves.join(',');if(sig===OCL.sig)return;OCL.sig=sig;OCL.at=Date.now();
  try{const b={cle:o.cle,jeu:GAME.id,v:regV(),regles:GAME.rules(view),coups:view.moves.slice(),etat:gdEtat(),rev:o.rev};
    if(role==='ai')Object.assign(b,{niveau:String(level),rang:lvKeys().indexOf(level),siege:meS(),prive:o.prive!==false});else b.mode='face';
    OCL.busy=true;srvPost('/ordi/cours',b).then(r=>{OCL.busy=false;if(gdO()!==o)return;
      if(r&&r.ok&&r.perime&&r.partie)gdAdopt(r.partie);
      else if(r&&r.ok){if(r.code)o.code=r.code;if(r.rev){o.rev=r.rev;saveWrite();}}
      else if(r&&r.erreur==='trop_vite')OCL.sig='';}).catch(()=>{OCL.busy=false;});}catch(e){OCL.busy=false;}}
// a game deleted (or that will not be sent): out of the server's games
function ocDrop(o){if(o&&o.cle&&(o.code||o.rev)&&LS.get(SRV_JK,''))srvPost('/ordi/cours',{cle:o.cle,supprime:true}).catch(()=>{});}
// a game kept by the server, as this device's save under id ('ai' or 'local'); the page's own fields first, the server's
// moves and its rev
function gdSave(p,id){const e=p.etat&&typeof p.etat==='object'?p.etat:{},v0=e.view&&typeof e.view==='object'?e.view:{},o0=e.o&&typeof e.o==='object'?e.o:{},
    g={...o0,cle:p.cle,code:p.code,rev:p.rev};
  if(p.mode==='face'){const v={...soloView(p.regles,v0.tc||null),...v0,moves:p.coups.slice(),result:null,garde:g,elapsed:0,recvAt:0};
    LS.set(K('local-'+id),{view:v,at:p.maj,an:p.coups.length});return 'local';}
  const seat=p.siege===1?1:0,v={size:GAME.size,...p.regles,tc:null,names:seat===0?['me','ai']:['ai','me'],first:seat===0?'me':'ai',clock:[0,0],running:false,elapsed:0,
    guestOn:true,watchers:0,started:true,ready:[true,true],paused:false,...v0,moves:p.coups.slice(),result:null,recvAt:Date.now(),
    ordi:{repris:0,indices:0,forces:[],t0:Date.now(),niv:p.niveau,...g,envoye:false,prive:p.prive}};
  LS.set(K('ai-'+id),{view:v,mySeat:seat,level:p.niveau,at:p.maj,an:p.coups.length});return 'ai';}
// this page was behind the server (another tab or device played on): the server's game, where it stands
function gdAdopt(p){OCL.sig=p.cle+'|'+p.coups.join(',');if(gdSave(p,SGID)==='ai')aiResume(SGID);else localResume(SGID);status(t('gd_ailleurs'));}
// #garde-<code>: a game kept by the server, from the site's home; this device's save of it when it is not behind
function gdOpen(code){const L=saveList(),cleOf=e=>e.v&&(e.v.ordi||e.v.garde)||{},loc0=L.find(e=>(e.mode==='ai'||e.mode==='local')&&cleOf(e).code===code);
  const go=(md,id)=>{if(!(md==='ai'?aiResume(id):localResume(id)))setHash('');};
  if(!LS.get(SRV_JK,'')||!SRV.url){if(loc0)go(loc0.mode,loc0.id);else setHash('');return;}
  srvPost('/ordi/gardees',{code}).then(r=>{const p=r&&r.ok&&r.partie;
    if(!p||p.jeu!==GAME.id){if(loc0&&r&&r.erreur==='reseau')go(loc0.mode,loc0.id);else{setHash('');status(t('te_introuvable'));}return;}
    const loc=L.find(e=>(e.mode==='ai'||e.mode==='local')&&cleOf(e).cle===p.cle),id=loc?loc.id:gidNew();
    const behind=!loc||(cleOf(loc).rev||0)<p.rev;if(behind)OCL.sig=p.cle+'|'+p.coups.join(',');go(behind?gdSave(p,id):loc.mode,id);});}
// Free play ('test'): one person plays both sides on this device, with take-back and hints, no clock; the seat follows
// the side to move and the board stays put.
const TK=()=>K('test');   // the game on this device, kept across a reload
const soloView=(rules,tc)=>({size:GAME.size,...rules,tc:tc||null,names:[t('p1'),t('p2')],first:'me',moves:[],clock:[tc?tc.base:0,tc?tc.base:0],running:false,elapsed:0,result:null,guestOn:true,watchers:0,started:true,ready:[true,true],paused:false,recvAt:Date.now()});
function startTest(rules){stopAI();navAt=null;role='test';mySeat=0;C.stop=true;setHash('test');
  view=soloView(rules,null);LS.set(TK(),view);
  resetUi();hintMv=null;showGame();renderGame();}
function testTurn(){if(role==='test')LS.set(TK(),view);const r=replay(view,view.moves,view.result);if(!r.over)mySeat=r.st.turn;resetUi();renderGame();}
function testPlay(code){if(view.result)return;view.moves=view.moves.concat([code]);hintMv=null;testTurn();}
function testUndo(){if(!view.moves.length)return;stopAI();view.moves=view.moves.slice(0,-1);view.result=null;hintMv=null;testTurn();}
// Face to face ('local'): two players on this device, no take-back, no hint, the board stays put; an optional chess clock.
// view.clock holds each side's time at view.recvAt; while view.running, the side to move's clock runs from then
// (remaining() does the subtraction, as for the link games). On each confirmed move the mover's time is taken off and the
// increment added; at zero the side to move loses on time. No clock runs where GAME.clockOff says so.
// Saved at every render, every second and when the page goes away with the times left (elapsed 0); a reload restores
// those times and the clock goes on from the moment the page is back (the time of the reload itself is not counted).
const LK=()=>K('local-'+SGID);
const localRuns=st=>!!view.tc&&!view.result&&!(GAME.clockOff&&GAME.clockOff(view,st));
function startLocal(rules,tc){stopAI();navAt=null;role='local';mySeat=0;C.stop=true;SGID=gidNew();setHash('local-'+SGID);
  view=soloView(rules,tc);view.running=localRuns(GAME.replay(view,[]).st);view.garde={cle:ocNew().cle};
  resetUi();hintMv=null;showGame();renderGame();}
function localSave(){if(role!=='local'||!view||!saveGuard(LK()))return;LS.set(LK(),{view:{...view,clock:remaining(),elapsed:0,recvAt:0},...saveStamp(LK(),view.moves.length)});SV.mine[LK()]=saveSig(view);}
// stop the clocks where they are (the game ends)
function localFreeze(){if(!view.tc)return;view.clock=remaining();view.running=false;view.elapsed=0;view.recvAt=Date.now();}
function localPlay(code){if(view.result)return;const r=replay(view,view.moves,view.result);if(r.over)return;const s=r.st.turn;
  if(view.tc){const rem=remaining();if(view.running){if(rem[s]<=0){localFlag();return;}rem[s]+=view.tc.inc;}view.clock=rem;}
  view.draw=drawAfter(view.draw,s);view.moves=view.moves.concat([code]);ctRec(view);const r2=replay(view,view.moves,null);
  view.running=!r2.over&&localRuns(r2.st);view.elapsed=0;view.recvAt=Date.now();testTurn();}
function localFlag(){const r=replay(view,view.moves,view.result);if(r.over)return;const tt=r.st.turn;localFreeze();view.clock[tt]=0;
  view.result={winner:1-tt,reason:'time'};resetUi();renderGame();}
let localTick=0;
// Home: "Create a game", then the opponent (link, computer, face to face, free play), then that choice's options
let homeK='',homeFromPop=false,liveGame=()=>false,gameHref='',leaveOk=false;
// Home, one card: '' (Play, Analyse, the game to resume, the codes) · 'play' (the game mode, then its options; the name for
// a link or the computer) · 'ana' (create a game in free play, or load an SGF file) · 'free' · 'load'
// Each step further in (a card, then Create / Load) is an entry in the browser's history ({hs: the step, m: the mode}):
// Back comes back to the step before, Forward goes again (homeFrom, from popstate or from the page started again)
const homeDepth=k=>!k?0:k==='free'||k==='load'?2:1;
function homeHist(k){const st={hs:k,m:$('modeSel').value};
  try{history.replaceState(st,'',location.href);}catch(e){}}   // (one panel, common/accueil.js: the opponent chosen is kept for a return from a game, not a step of the history)
function homeFrom(st){const k=st&&typeof st.hs==='string'?st.hs:'',ms=$('modeSel');if(st&&st.m&&[...ms.options].some(o=>o.value===st.m))ms.value=st.m;homeFromPop=true;try{homeStep(k);}finally{homeFromPop=false;}}
function homeBack(){if(history.state&&history.state.hs){history.back();return;}homeStep(homeK==='free'||homeK==='load'?'ana':'');}
function homeStep(k){if(!homeFromPop)homeHist(k);homeK=k;const mode=$('modeSel').value,play=k==='play';
  $('homeMain').hidden=k!=='';$('newHead').hidden=k==='';$('anaPick').hidden=k!=='ana';
  $('modeWrap').hidden=$('modeTxt').hidden=!play;$('modeTxt').textContent=mode==='ai'&&GAME.levels?lvSimple():tS('m_'+mode+'Txt');lvMore(play&&mode==='ai');$('nameWrap').hidden=!(play&&(mode==='link'&&!SRV.url||mode==='ai')&&!acctNom());if($('acctBox')){$('acctBox').hidden=!(play&&mode==='link');acctRender();}
  const F={link:'createForm',ai:'aiForm',face:'faceForm'};for(const x in F)if($(F[x]))$(F[x]).hidden=!(play&&mode===x);formGate();
  $('testForm').hidden=k!=='free';$('loadForm').hidden=k!=='load';if(k==='load')$('sgfErr').textContent='';
  const h=$('newTitle');h.dataset.i18n={play:'playGo',ana:'analyse',free:'a_free',load:'a_load'}[k]||'playGo';h.textContent=t(h.dataset.i18n);}
// Refonte: creating a table asks for the account first (the form comes once signed in), with the game server
function formGate(){if(homeK==='play'&&acctNom()&&$('nameWrap'))$('nameWrap').hidden=true;   // signed in meanwhile: no nickname asked
  const f=$('createForm');if(!f||homeK!=='play'||$('modeSel').value!=='link')return;f.hidden=!!SRV.url&&!SRV.compte;}
// The levels of « Ordinateur »: a simple sentence first (the lowest three to discover, the strongest), the detail folded under it
function lvSimple(){const n=lvKeys().length-1;return n<1?aiHelp():t('rf_lvSimple',{b:Math.min(2,n),n});}
function lvMore(on){let d=$('lvMore');if(!on){if(d)d.hidden=true;return;}if(!d){d=document.createElement('details');d.id='lvMore';d.className='lvmore';d.innerHTML='<summary></summary><p class="hint"></p>';$('modeTxt').after(d);}
  d.hidden=false;d.querySelector('summary').textContent=t('rf_lvMore');d.querySelector('p').textContent=aiHelp();}
// Arriving by a link for the first time: the page connects at once and a frame over the board asks for a name, the
// saved one by default ('play': the name the opponent sees, sent to the host once chosen; 'watch': a name or none,
// remembered so that a reload comes back straight to the game). '' hides it.
function nameOv(kind){const ov=$('nameOv');ov.dataset.k=kind;ov.hidden=!kind;if(!kind)return;const w=kind==='watch';
  const set=(id,k)=>{$(id).dataset.i18n=k;$(id).textContent=t(k);};
  set('nameOvT',w?'watchT':'invitedT');set('nameOvTxt',w?'watchTxt':'invitedTxt');set('nameOvGo',w?'watch':'play');$('nameOvAnon').hidden=!w;
  const n=$('nameOvIn');n.value=nickGet();if(!htOpen()){n.focus();n.select();}}
function nameOvDone(anon){const ov=$('nameOv'),w=ov.dataset.k==='watch',v=anon?'':nmClean($('nameOvIn').value);ov.hidden=true;
  if(v)nickSet(v);
  if(w){C.name=v;LS.set(K('p2p-watch'),{code:C.code,name:v});if(C.conn&&C.conn.open)C.conn.send({t:'wname',name:v});}
  else if(v){C.name=v;if(C.conn&&C.conn.open)C.conn.send({t:'name',name:v});guestSave();}
  if(view)renderGame();}
function aiPlay(code){if(view.result)return;view.draw=null;view.moves=view.moves.concat([code]);resetUi();hintMv=null;aiInfo=null;renderGame();aiStep();}
// again: the second try (a search without a move, or its worker failing: once more with a new worker, then a message)
function aiStep(again){if(role!=='ai'||busy||ana()||HT.hold)return;const r=replay(view,view.moves,view.result);if(r.over||r.st.turn===mySeat)return;
  const n=view.moves.length,t0=Date.now();busy='ai';aiErr=-1;renderGame();
  ask(aiView(r.st),GAME.levels[level],(res,forced)=>{const wait=Math.max(0,400-(Date.now()-t0));setTimeout(()=>{if(role!=='ai'||view.moves.length!==n||busy!=='ai')return;busy='';
    if(!res||!res.move){if(!again){killAI();aiStep(true);return;}aiErr=n;renderGame();return;}ocForce(n,forced);ocMode(res.mode);aiInfo=GAME.evalInfo(res,r.st);aiLast=res;view.draw=null;view.moves=view.moves.concat([GAME.enc(res.move)]);renderGame();aiStep();},wait);});}
// Undo last move: free play takes back one move; against the computer, back to my last turn before my last move
// Against the computer, the game over (its analysis, shown at the game's last position): Undo still offered; it leaves the
// analysis (its variations dropped) and takes back as during the game, or cancels a resignation alone; the game goes on.
const aiEnd=()=>role==='ai'&&!!view.tree&&Array.isArray(view.aiGame)&&view.moves.length===view.aiGame.length&&view.moves.every((m,i)=>m===view.aiGame[i]);
const undoOk=r=>role==='test'?view.moves.length>0:role==='ai'?(view.tree?!!view.gameResult||r.log.some((e,i)=>e.p===meS()&&!tirAt(view.moves,i)):r.log.some((e,i)=>e.p===mySeat&&!tirAt(view.moves,i))):false;   // (a draw is no move of mine)
function doUndo(){if(!view||!canUndo()||GAME.preparing())return;replayForget();if(role==='test'){testUndo();return;}
  if(view.tree?!aiEnd():!view.moves.length)return;ocAdd('repris');
  if(view.tree){if(!aiEnd())return;stopAI();mySeat=meS();const res=view.gameResult;delete view.tree;delete view.gameResult;delete view.aiGame;
    if(res&&!replay(view,view.moves,null).over){view.result=null;view.draw=null;aiLast=null;resetUi();aiInfo=null;hintMv=null;renderGame();aiStep();return;}}   // a resignation: cancelled alone
  stopAI();const m=view.moves.slice();
  const turnAt=k=>replay(view,m.slice(0,k),null).st.turn;let k=m.length;
  while(k>0){k--;if(turnAt(k)===mySeat&&!tirAt(m,k))break;}   // (a position awaiting a draw is not my turn: GAME.tirage)
  if(turnAt(k)!==mySeat)k=0;
  if(view.ordi&&Array.isArray(view.ordi.forces))view.ordi.forces=view.ordi.forces.filter(x=>x.i<k);   // a forced move taken back counts no more
  view.moves=m.slice(0,k);view.result=null;view.draw=null;aiLast=null;resetUi();aiInfo=null;hintMv=null;renderGame();aiStep();}
// Hint: looked for by the computer (GAME.hintLevel), then shown on the board like a move awaiting confirmation; Play
// this move plays it at once, Dismiss (or a click on the board) drops it.
const hintOn=()=>!!hintMv&&!busy;
function doHint(){if(!view||!canHint()||busy)return;const r=replay(view,view.moves,view.result);if(!isMyTurn(r)||GAME.preparing())return;ocAdd('indices');const n=view.moves.length;busy='hint';hintMv=null;renderGame();
  ask(aiView(r.st),GAME.hintLevel,res=>{if(busy!=='hint')return;busy='';if(view.moves.length===n&&res&&res.move&&(!GAME.hintOk||GAME.hintOk(res.move))){hintMv=res.move;resetUi();}renderGame();});}
function hintOff(){if(busy==='hint')stopAI();hintMv=null;if(ui)ui.hover=null;renderGame();}
function hintPlay(){const mv=hintMv;if(!mv||busy)return;hintMv=null;resetUi();send(mv);}
const aiFirst=()=>{const v=$('aFirst').value;return v==='me'?0:v==='ai'?1:Math.random()<.5?0:1;};   // seat of the player

// ---------- invitation codes ----------
function fillCodes(code,guest){code=code||H.code;linkOnly(false);const web=/^https?:$/.test(location.protocol),base=location.href.split('#')[0];
  if(!guest&&!srvT()&&H.game&&H.game.anOnly){fillWatch(H.wcode);return;}   // a table opened from an analysis: the spectators' link only
  if($('codePBox'))$('codePBox').hidden=false;$('codeC').value=codeShow(code);$('linksBox').hidden=!web;$('fileNote').hidden=web;$('oppLink').hidden=!!guest;$('hostNote').hidden=!!guest||srvT();
  const wc=guest||srvT()?view&&view.wcode:H.wcode;
  if($('codeWC')){$('codeWC').value=codeShow(wc);$('codeWBox').hidden=!wc;}
  if(web){$('codeP').value=base+'#join-'+codeShow(code);$('codeW').value=wc?base+'#watch-'+codeShow(wc):'';if($('watchLinkBox'))$('watchLinkBox').hidden=!wc;}}
// a spectator: the code they came with, if it is the spectators' one (an older link gave the players' code: nothing shown)
function fillWatch(wc){const web=/^https?:$/.test(location.protocol);linkOnly(false);if($('codePBox'))$('codePBox').hidden=true;$('oppLink').hidden=true;$('hostNote').hidden=true;
  if($('codeWC')){$('codeWC').value=codeShow(wc);$('codeWBox').hidden=false;}$('linksBox').hidden=!web;$('fileNote').hidden=web;
  if(web){$('codeW').value=location.href.split('#')[0]+'#watch-'+codeShow(wc);if($('watchLinkBox'))$('watchLinkBox').hidden=false;}}
// a Mochalunt table: the match's links (mochalunt.html), not the table's codes; a spectator only gets the spectators' one
function linkOnly(on){for(const id of ['codePBox','codeWBox'])if($(id))$(id).classList.toggle('linkonly',on);}
function fillMatch(){const web=/^https?:$/.test(location.protocol),base=location.href.split('#')[0].replace(/[^/]*$/,'')+'mochalunt.html';
  const pl=!!MATCH.me;for(const id of ['codePBox','codeWBox'])if($(id)){$(id).hidden=!(web&&(id==='codeWBox'||pl));$(id).classList.add('linkonly');}   // the match's two codes (PROTOCOLE.md § 2 quater)
  $('hostNote').hidden=true;$('linksBox').hidden=!web;$('fileNote').hidden=web;$('oppLink').hidden=!pl;
  $('codeP').value=pl?base+'#join-'+MATCH.code:'';$('codeW').value=base+'#watch-'+MATCH.wcode;if($("watchLinkBox"))$("watchLinkBox").hidden=false;}

// ---------- start screen ----------
function joinClick(asWatch){
  // a code or a whole link, read as on the site's home page (common/codes.js): a wrong one is said under the buttons,
  // another game's code or a Mochalunt link opens its page; a spectators' code (or link) watches
  const r=codeRead($('jCode').value);if(r.e){$('joinErr').textContent=t(r.e);return;}const w=asWatch||!!r.w;
  const nm=nmClean($('jName').value);if(nm)nickSet(nm);if(r.m||r.g.id!==GAME.id){location.href=codeHref(r.m?r:{...r,w});return;}
  if(SRV.url&&!p2pKept(r.c,w)){srvLink(r.c,!w);return;}   // the game server (a code it does not know: the old way, srvToP2P)
  if(typeof Peer==='undefined'){status(t('noPeer'));return;}clientStart(r.c,w?nm:nm||t('p2'),w);if(w&&C.code)LS.set(K('p2p-watch'),{code:C.code,name:nm});}
// this device keeps the game of code as a peer-to-peer one (begun before the game server): it ends that way
function p2pKept(code,w){const sg=LS.get(netKey('guest',code),null),sh=LS.get(netKey('host',code),null),wr=LS.get(K('p2p-watch'),null);return !!(sg&&sg.code===code||sh&&sh.code===code||w&&wr&&wr.code===code);}
// ---------- SGF: export of the game shown, reading of a file (read only) ----------
// The file: (;FF[4]CA[UTF-8]AP[…]GM[…]SZ[…]GN[…]DT[…]PB[…]PW[…]RE[…]XG[game id]XV[2]XR[rules, JSON] ;B[…];W[…]…). B and W are
// seat 0 and seat 1 (Pente: the stone colours), their values the game's notation (GAME.sgf). XG, XV and XR are private
// properties (the SGF lets readers skip them), and so are the page's own (GAME.sgfHead). XV[2]: the values are the
// notation; a file of the site without XV (written before 16.11.2026) holds the page's move codes, and is still read.
const AP='tybaltp.github.io/games';
const sgfEsc=v=>String(v).replace(/\\/g,'\\\\').replace(/\]/g,'\\]');
function sgfName(s){if(role==='ai')return s===meS()?nickGet()||t('you'):t('computer')+' ('+lvName(level)+')';return solo()||role==='file'?seatName(s):view.names[s]||t(s===0?'p1':'p2');}
// The whole tree of an analysis: the main line first, each branching as (;…)(;…) in the tree's order; the header (players,
// result) is the main line's. A move gives one node or more (GAME.sgf.nodes: those of a line, the move's are the ones its
// line adds to the line before it).
function sgfText(){const A=ana(),main=A?anaMainLine():view.moves,r=replay(view,main,A?view.gameResult||null:view.result),G=GAME.sgf,bs=G&&G.black?G.black(r.st):0;
  const pad=n=>String(n).padStart(2,'0'),d=new Date(),dt=view.sgfDT||d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const col=s=>s===bs?'B':'W',o=r.over;
  const re=!o?'':o.w<0?'0':col(o.w)+'+'+(o.why==='w_resign'?'R':o.why==='w_time'?'T':'');
  const head={FF:4,CA:'UTF-8',AP,GM:G&&G.gm,SZ:G&&(typeof G.sz==='function'?G.sz(view):G.sz),GN:t('title'),DT:dt,PB:sgfName(bs),PW:sgfName(1-bs),RE:re,XG:GAME.id,XV:'2',XR:JSON.stringify(GAME.rules(view)),...(GAME.sgfHead?GAME.sgfHead(view):{})};
  const node=o=>';'+Object.keys(o).filter(k=>o[k]!==undefined&&o[k]!=='').map(k=>k+'['+sgfEsc(o[k])+']').join('');
  const nodesOf=p=>{const rr=GAME.replay(view,p);return G&&G.nodes?G.nodes(rr,{...view,moves:p}):rr.log.map((e,j)=>({[(e.p===undefined?j%2:e.p)===0?'B':'W']:G&&G.val?G.val(p[j],GAME.replay(view,p.slice(0,j)).st,e,view):p[j]}));};
  const cnt=new Map(),count=p=>{const k=p.join(',');if(!cnt.has(k))cnt.set(k,nodesOf(p).length);return cnt.get(k);};
  const mv=(p,m)=>{const q=p.concat(m),all=nodesOf(q);cnt.set(q.join(','),all.length);return '\n'+all.slice(count(p)).map(node).join('\n');};
  const tree=A?view.tree:(()=>{const root={c:[]};let n=root;for(const m of view.moves){const x={m,c:[]};n.c.push(x);n=x;}return root;})();
  const emit=(n,p)=>{let out='';while(n.c.length===1){const x=n.c[0];out+=mv(p,x.m);p=p.concat(x.m);n=x;}
    for(const x of n.c.length>1?n.c:[])out+='\n('+mv(p,x.m).slice(1)+emit(x,p.concat(x.m))+')';return out;};
  return '('+node(head)+emit(tree,[])+')\n';}
// The button shows that the tap was taken (« Exporting… », then « saved » for two seconds): on a phone the download
// prompt can come late, and nothing else tells the player that something happened
function sgfExport(){if(!view)return;const b=$('sgfExp');if(b&&b.disabled)return;
  if(b){b.disabled=true;b.textContent=t('sgfBusy');}
  const a=document.createElement('a'),d=new Date(),pad=n=>String(n).padStart(2,'0');
  a.href=URL.createObjectURL(new Blob([sgfText()],{type:'application/x-go-sgf'}));
  a.download=GAME.id+'-'+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'-'+pad(d.getHours())+pad(d.getMinutes())+'.sgf';
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);
  if(b)setTimeout(()=>{b.textContent=t('sgfDone');setTimeout(()=>{b.disabled=false;b.textContent=t('sgfExport');},2000);},400);}
// An SGF text: its first game tree, {nodes:[{PROP:[values]}],vars:[trees]}
function sgfParse(txt){let i=0;const n=txt.length,ws=()=>{while(i<n&&/\s/.test(txt[i]))i++;};
  function tree(){ws();if(txt[i]!=='(')throw 'tree';i++;const out={nodes:[],vars:[]};
    for(;;){ws();const c=txt[i];if(c===undefined)throw 'end';
      if(c===';'){i++;const nd={};for(;;){ws();const m=/^[A-Za-z]+/.exec(txt.slice(i,i+40));if(!m)break;const id=m[0].replace(/[a-z]/g,'');i+=m[0].length;const vals=[];
          for(;;){ws();if(txt[i]!=='[')break;i++;let v='';while(i<n&&txt[i]!==']'){if(txt[i]==='\\'){i++;if(txt[i]==='\n'){i++;continue;}}v+=txt[i++];}if(i>=n)throw 'value';i++;vals.push(v);}
          if(id)nd[id]=vals;}
        if(out.vars.length)throw 'char';out.nodes.push(nd);}
      else if(c==='('){out.vars.push(tree());}
      else if(c===')'){i++;return out;}
      else throw 'char';}}
  return tree();}
// A file read: checked against the rules, then shown read only, from its first position
function sgfLoad(txt){let T;try{T=sgfParse(String(txt).replace(/^\uFEFF/,''));}catch(e){return t('sgfBad');}
  // every line of the tree, from the root node to a leaf, in the file's order (the first one: the main line)
  const lines=[],walk=(x,pre)=>{const q=pre.concat(x.nodes);if(!x.vars.length){lines.push(q);return;}for(const y of x.vars)walk(y,q);};walk(T,[]);
  if(lines.length>5000)return t('sgfBad');
  const root=lines[0][0]||{},v=k=>root[k]&&root[k][0],G=GAME.sgf;
  if(v('XG')?v('XG')!==GAME.id:!(G&&(G.gm&&+v('GM')===G.gm||G.accept&&G.accept(root))))return v('XG')?t('sgfOther',{g:(Object.values(CODE_GAMES).find(x=>x.id===v('XG'))||{n:v('XG')}).n}):t('sgfBad');
  let rules={};try{rules=JSON.parse(v('XR')||'{}');}catch(e){}rules=GAME.rules(rules);
  if(!v('XG')&&G&&G.rulesOf)try{rules=GAME.rules(G.rulesOf(root,rules));}catch(e){return t('sgfBad');}
  // old: a file of the site written before the notation (XG, no XV): its values are the page's move codes
  const old=!!v('XG')&&!v('XV'),raw=body=>body.map(nd=>(nd.B||nd.W||[])[0]).filter(x=>x!==undefined);
  const conv=body=>{const cs=[];for(const nd of body){const x=(nd.B||nd.W||[])[0];if(x===undefined)continue;const c=G.code(x,GAME.replay(rules,cs).st,rules);if(c==null)throw {n:cs.length+1};cs.push(c);}return cs;};
  const tree={c:[]};let codes=null;
  for(const ln of lines){const body=ln.slice(1);let cs;try{cs=G&&G.codes?G.codes(body,{old,root,rules}):G&&G.code&&!old?conv(body):raw(body);}catch(e){return e&&e.n?t('sgfMove',{n:e.n}):t('sgfBad');}
    const rr=GAME.replay(rules,cs);if(rr.over&&rr.over.why==='w_bad')return t('sgfMove',{n:rr.log.length+1});
    let n=tree;for(const m of cs){let x=n.c.find(y=>y.m===m);if(!x){x={m,c:[]};n.c.push(x);}n=x;}if(!codes)codes=cs;}
  const r=GAME.replay(rules,codes);
  const bs=G&&G.black?G.black(r.st):0,names=[],cn=[];names[bs]=v('PB')||t('p1');names[1-bs]=v('PW')||t('p2');cn[bs]=!!v('PB');cn[1-bs]=!!v('PW');   // a name not in the file: « Player 1 » in the language shown
  const re=/^([BW])\+([RT])/i.exec(v('RE')||''),result=r.over?null:re?{winner:re[1].toUpperCase()==='B'?bs:1-bs,reason:re[2].toUpperCase()==='T'?'time':'resign'}:/^(0|draw)$/i.test(v('RE')||'')?{winner:-1,reason:'agree'}:null;
  // unfinished: Libre play from the main line's last position (both sides, hints); finished: from the first position.
  // Both are analyses: a move played anywhere adds a variation.
  if(!r.over&&!result){stopAI();navAt=null;role='test';C.stop=true;setHash('test');
    view={...soloView(rules,null),names,customNames:cn,moves:codes,tree,gameResult:null};LS.set(TK(),view);hintMv=null;showGame();testTurn();return '';}
  stopAI();role='file';mySeat=-1;C.stop=true;setHash(/^#sgf=/.test(location.hash)?location.hash.slice(1):'file');   // #file: so that Back comes back to the game's home
  view={...soloView(rules,null),names,customNames:cn,moves:[],tree,gameResult:result,result:null,sgfDT:v('DT')||''};navAt=null;
  resetUi();hintMv=null;showGame();renderGame();return '';}
// The two commands, added to every page: « Load a game » under « Create a game », « Export the game (SGF) » under the moves
function sgfUi(){
  // at the end of the options
  if(!$('sgfExp')&&$('myCard')){const d=document.createElement('div');d.className='confirm';d.id='sgfExpBox';d.hidden=true;
    const b=document.createElement('button');b.type='button';b.id='sgfExp';b.dataset.i18n='sgfExport';b.textContent=t('sgfExport');b.onclick=sgfExport;d.appendChild(b);$('myCard').appendChild(d);}
  // the draw offer, beside Resign at the top of the options
  if(GAME.drawOffer&&!$('drawBtn')&&$('resign')){const b=document.createElement('button');b.type='button';b.id='drawBtn';b.hidden=true;b.textContent=t('drawOffer');
    b.onclick=()=>drawSend('ask');$('resign').before(b);
    const p=document.createElement('p');p.className='hint';p.id='drawNote';p.hidden=true;$('resignAsk').after(p);}}
// A saved game still to play: no result (resignation, time, agreement) and not over on the board either
function unfinished(g){if(!g||g.result)return false;try{return !GAME.replay(g,g.moves||[]).over;}catch(e){return false;}}
// ---------- Games in progress (« Parties en cours », on the home page) ----------
// Each game against the computer, face to face or by link has its own save: K('ai-<id>') {view,mySeat,level,at,an},
// K('local-<id>') {view,at,an}, K('p2p-host-<code>'), K('p2p-guest-<code>') (and K('p2p-pending-<code>')). A Mochalunt table
// keeps the single K('p2p-host'), K('p2p-guest'), K('p2p-pending') (its match page reads them) and is not listed; free play
// and a loaded file keep their single K('test'). at: the time of the last move (an: the number of moves then). The address
// names the game (#ai-<id>, #local-<id>, #host-<code>, #join-<code>): a reload, Back, two tabs. The home page lists the
// unfinished ones, the latest first, with no limit of number (request of Thibault, 07.12.2026: « on a un serveur
// maintenant » ; before, five, and the server's tables counted among them). A finished game is not listed; its save stays
// an hour (a reload shows it), then goes; a game never begun (each side has not played) a week.
// Two tabs on one game (audit of 07.12.2026, n° 3): a tab writes its save only over what it wrote or read itself
// (SV.mine, saveGuard); otherwise another tab played on, and this one takes that game (the « storage » event, or at its
// next save).
const SV={on:false,all:false,act:{},mine:{}};
let SGID='';   // this tab's game against the computer or face to face
const gidNew=()=>Date.now().toString(36);   // (the time: no draw from the random numbers)
const netKey=(s,c)=>K('p2p-'+s+(MATCH&&MTW&&!MATCH.srv?'':'-'+c));   // the saves of a link game (a Mochalunt table: the single keys)
// the time of the last move, carried in the save; a new save makes room
function saveStamp(k,n){clearTimeout(SV.sum);SV.sum=setTimeout(()=>{try{sumPut(k);}catch(e){}},0);let a=SV.act[k];if(!a){const o=LS.get(k,null);a=SV.act[k]={n:o?o.an:-1,at:o&&o.at};if(!o)setTimeout(saveCap,0);}
  if(a.n!==n||!a.at){a.n=n;a.at=Date.now();}return {at:a.at,an:n};}
const saveSig=v=>JSON.stringify([v.moves,v.result||null]);
function saveGuard(k){const o=LS.get(k,null),m=SV.mine[k];return !o||!o.view||!Array.isArray(o.view.moves)||m===undefined||saveSig(o.view)===m;}
// this tab's game against the computer or face to face, saved (false: another tab played on, this one now shows its game)
function saveWrite(){if(role==='local'){if(!saveGuard(LK())){localResume(SGID);return false;}localSave();return true;}
  if(role!=='ai')return true;const k=AK();if(!saveGuard(k)){aiResume(SGID);return false;}
  LS.set(k,{view,mySeat,level,...saveStamp(k,view.moves.length)});SV.mine[k]=saveSig(view);return true;}
if(typeof addEventListener==='function')addEventListener('storage',e=>{if(!view||!e.key||e.newValue==null||(role!=='ai'&&role!=='local'))return;const k=role==='ai'?AK():LK();if(e.key!==k)return;
  let o=null;try{o=JSON.parse(e.newValue);}catch(x){}if(!o||!o.view||!Array.isArray(o.view.moves)||saveSig(o.view)===SV.mine[k])return;
  if(role==='ai')aiResume(SGID);else localResume(SGID);});
// the saves of this page made before (one per mode): one game each, kept
function saveMigrate(){const now=Date.now();
  {const o=LS.get(K('ai'),null);if(o&&o.view&&Array.isArray(o.view.moves))LS.set(K('ai-'+gidNew()),{...o,level:LS.get(K('level'),null),at:now,an:o.view.moves.length});LS.del(K('ai'));}
  {const o=LS.get(K('local'),null);if(o&&Array.isArray(o.moves))LS.set(K('local-'+gidNew()),{view:o,at:now,an:o.moves.length});LS.del(K('local'));}
  for(const s of ['host','guest']){const o=LS.get(K('p2p-'+s),null),v=o&&(s==='host'?o.game:o.view);if(!o||!o.code||!v||v.match||!Array.isArray(v.moves))continue;
    LS.set(K('p2p-'+s+'-'+o.code),{...o,at:o.savedAt||now,an:v.moves.length});LS.del(K('p2p-'+s));
    const pd=LS.get(K('p2p-pending'),null);if(pd&&pd.code===o.code){LS.set(K('p2p-pending-'+o.code),pd);LS.del(K('p2p-pending'));}}}
// the saved games, the latest first: {mode ('ai'|'local'|'link'), id (a link game: its code), v (the game), seat, level, at, done, begun, keys}
// begun: each side has played at least once; a game not begun is kept (its tab, its link) but not listed, a week at most
function saveBegun(v){const n=v.moves.length;let seen=0;try{for(let k=0;k<n&&seen!==3;k++)seen|=1<<replay(v,v.moves.slice(0,k),null).st.turn;}catch(e){return n>1;}return seen===3;}
function saveList(){const L=[],by={},pre=GAME.id+'-',ks=[];try{for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i));}catch(e){}
  for(const k of ks){if(!k||!k.startsWith(pre))continue;const m=/^(ai|local)-([a-z0-9]{6,12})$|^p2p-(host|guest)-([a-z0-9]+)$|^srv-([a-z0-9]{7})$/.exec(k.slice(pre.length)),o=m&&LS.get(k,null);if(!o)continue;
    if(m[5]){if(o.view&&Array.isArray(o.view.moves))L.push({mode:'link',id:m[5],v:o.view,srv:true,seat:o.seat,at:o.at||0,keys:[k]});continue;}   // a server table (srvSave)
    if(m[1]){if(o.view&&Array.isArray(o.view.moves))L.push({mode:m[1],id:m[2],v:o.view,seat:o.mySeat,level:o.level,at:o.at||0,keys:[k]});continue;}
    const host=m[3]==='host',v=host?o.game:o.view;if(!v||v.match||!Array.isArray(v.moves))continue;
    const e={mode:'link',id:m[4],v,s:o,host,seat:host?(i=>i>=0?i:v.first==='host'?0:1)((v.th||[]).indexOf(hh(o.cid))):o.seat,at:o.at||o.savedAt||0,keys:[k]},p=by[m[4]];
    if(!p){by[m[4]]=e;L.push(e);}else{p.keys.push(k);if(e.at>p.at)Object.assign(p,e,{keys:p.keys});}}   // host and guest saves of one game: the latest
  for(const e of L){e.done=!unfinished(e.v);e.begun=saveBegun(e.v);}
  return L.sort((a,b)=>b.at-a.at);}
// Refonte (step 5): a summary of each game kept on this device, for the site's home page (« Pour vous »): localStorage
// waya-parties = [{key (its save), jeu, page, mode, href (its address in its page), lv (the level, as shown), opp, n
// (moves), at, done}], the latest 30; written at each save (saveStamp), removed with the save. waya-dernier = the last
// game against the computer ({jeu, page, lv}): « Encore une ? » (page#rejouer).
const PAGE=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
function sumPut(k){if(!GAME||MATCH||COQKIND==='match'||!view||!PAGE)return;const n=view.moves.length;let x=null;
  if(role==='ai'&&k===AK())x={mode:'ai',href:'#ai-'+SGID,lv:GAME.levels&&GAME.levels[level]?lvName(level):'',cle:view.ordi&&view.ordi.cle||undefined};
  else if(role==='local'&&k===LK())x={mode:'local',href:'#local-'+SGID,cle:view.garde&&view.garde.cle||undefined};
  else if((role==='host'||role==='guest')&&!srvT()&&(role==='host'?H.code:C.code)){const me=mySeat>=0?mySeat:0;x={mode:'link',href:'#'+(role==='host'?'host-':'join-')+codeShow(role==='host'?H.code:C.code),opp:(view.names&&view.names[1-me])||''};}
  if(!x)return;let L=LS.get('waya-parties',[]);if(!Array.isArray(L))L=[];L=L.filter(e=>e&&e.key!==k);
  if(n>=2)L.unshift({key:k,jeu:GAME.id,page:PAGE,...x,n,at:Date.now(),done:!unfinished(view)});
  LS.set('waya-parties',L);}
function sumDel(keys){let L=LS.get('waya-parties',[]);if(!Array.isArray(L))return;const n=L.length;L=L.filter(e=>e&&!keys.includes(e.key));if(L.length!==n)LS.set('waya-parties',L);}
function saveDel(e){if(e.mode==='ai'&&e.v&&e.v.ordi&&!e.v.ordi.envoye)ocDrop({...e.v.ordi,code:e.v.ordi.code||'?'});else if(e.mode==='local'&&e.v&&e.v.garde&&!e.v.garde.fini)ocDrop(e.v.garde);for(const k of e.keys)LS.del(k);sumDel(e.keys);if(e.mode==='link')LS.del(K('p2p-pending-'+e.id));}
function saveCap(){const L=saveList();for(const e of L)if(e.done&&Date.now()-e.at>36e5||!e.done&&!e.begun&&Date.now()-e.at>6048e5)saveDel(e);}
function aiResume(id){const sv=LS.get(K('ai-'+id),null);if(!sv||!sv.view||!Array.isArray(sv.view.moves))return false;SV.mine[K('ai-'+id)]=saveSig(sv.view);stopAI();navAt=null;role='ai';SGID=id;mySeat=sv.mySeat;C.stop=true;setHash('ai-'+id);
  if(sv.level&&GAME.levels&&GAME.levels[sv.level]){level=sv.level;for(const x of ['aLevel','gLevel'])if($(x))$(x).value=level;}   // the game's own level
  view={...sv.view,recvAt:Date.now()};resetUi();aiInfo=null;hintMv=null;showGame();renderGame();aiStep();return true;}
function localResume(id){const sv=LS.get(K('local-'+id),null);if(!sv||!sv.view||!Array.isArray(sv.view.moves))return false;SV.mine[K('local-'+id)]=saveSig(sv.view);stopAI();navAt=null;role='local';SGID=id;C.stop=true;setHash('local-'+id);
  view={...sv.view,elapsed:0,recvAt:Date.now()};if(!view.garde)view.garde={cle:ocNew().cle};const r=replay(view,view.moves,view.result);mySeat=r.st.turn;view.running=!r.over&&localRuns(r.st);resetUi();hintMv=null;showGame();renderGame();return true;}
// a link game: as its host (the table again, or the guest of whoever holds it now) or as its guest, the latest save
function saveResume(e){if(e.mode==='ai')aiResume(e.id);else if(e.mode==='local')localResume(e.id);else if(e.srv)srvLink(e.id,true);else if(e.host)hostStart(e.s);else clientStart(e.id,e.s.name||nickGet()||t('p2'),false);}
// the list (#resumeCard): folded at first, its heading tells how many games; one line per game, who and when, the rules, the move
function saveRender(){const box=$('resumeCard');if(!box)return;SV.on=true;saveCap();const L=saveList().filter(e=>!e.done&&e.begun);box.textContent='';box.hidden=!L.length;if(!L.length)return;
  const mk=(tg,cls,txt,par)=>{const x=document.createElement(tg);if(cls)x.className=cls;if(txt)x.textContent=txt;if(par)par.appendChild(x);return x;};
  const hb=mk('button','rsTog','',mk('h2','rsHead','',box));hb.type='button';hb.setAttribute('aria-expanded',SV.all?'true':'false');mk('span','',t('rs_title'),hb);mk('span','rsN',String(L.length),hb);hb.onclick=()=>{SV.all=!SV.all;saveRender();};
  const ul=mk('ul','rsList','',box);ul.hidden=false;const now=new Date(),loc=lang==='fr'?'fr-FR':lang==='es'?'es-ES':'en-GB';   // refonte: the latest one shown at once, the others when unfolded
  L.forEach((e,i)=>{const v=e.v,li=mk('li','','',ul),mi=mk('span','rsInfo','',li),ax=mk('span','rsActs','',li);
    mk('b','',e.mode==='ai'?t('m_ai')+(GAME.levels&&GAME.levels[e.level]?' · '+lvName(e.level):''):e.mode==='local'?t('m_face'):[t('rs_link'),v.names&&v.names[1-e.seat]].filter(Boolean).join(' · '),mi);
    const d=new Date(e.at),o={day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'};if(d.getFullYear()!==now.getFullYear())o.year='numeric';
    mk('span','',[new Intl.DateTimeFormat(loc,o).format(d),GAME.rulesTxt?GAME.rulesTxt(GAME.rules(v)):'',v.tc?tcLabel({id:'',base:v.tc.base,inc:v.tc.inc}):'',t('rs_move',{n:v.moves.length})].filter(Boolean).join(' · '),mi);
    mk('button','primary',t('resumeBtn'),ax).onclick=()=>saveResume(e);
    // Delete: a second click confirms it (the button says so for a few seconds)
    const del=mk('button','',t('rs_del'),ax);del.onclick=()=>{if(del.classList.contains('rsSure')){saveDel(e);saveRender();return;}
      del.classList.add('rsSure');del.textContent=t('rs_delOk');setTimeout(()=>{del.classList.remove('rsSure');del.textContent=t('rs_del');},4000);};
    for(const b of ax.children)b.type='button';li.hidden=i>0&&!SV.all;});}
function init(){GAME.home();saveMigrate();saveRender();
  status('');
  if(!/^#(ai|local|sgf=|test|file|m[twv]-|join-|watch-|host-|partie-|ordi-|garde-|rejouer|decouvrir)/.test(location.hash))salleStart();   // the salle of this game, on its home
  // Refonte: the direct addresses of the site's home page (PROPOSITION.md § 3): #creer (the form « En ligne »), #ordi (the
  // form « Ordinateur »), #rejouer (a new game against the computer, with the settings kept), #decouvrir (the same at the
  // lowest level, with « Comment jouer »)
  {const h=location.hash.slice(1),md={creer:'link',ordi:'ai','creer-link':'link','creer-ai':'ai','creer-face':'face','creer-ana':'ana'}[h],ms=$('modeSel');
    if(md){try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}if(md==='ana')homeStep('ana');else if([...ms.options].some(o=>o.value===md)){ms.value=md;LS.set(K('mode'),md);homeStep('play');}return;}
    if((h==='rejouer'||h==='decouvrir')&&GAME.levels&&$('aiForm')&&!(codeMine().off||[]).includes('ai')){try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
      if(h==='decouvrir'){level=lvKeys()[0];for(const x of ['aLevel','gLevel'])if($(x))$(x).value=level;HT.want=true;startAI(0,GAME.form('a'));}
      else startAI(aiFirst(),GAME.form('a'));return;}}
  {const mp=/^#partie-(o?\d+)$/.exec(location.hash);if(mp&&SRV.url){srvPartie(mp[1][0]==='o'?mp[1]:+mp[1]);return;}}
  {const mo=/^#ordi-([0-9a-f]{12})$/.exec(location.hash);if(mo&&SRV.url){ordiWatch(mo[1]);return;}}
  {const mg=/^#garde-([0-9a-f]{12})$/.exec(location.hash);if(mg){gdOpen(mg[1]);return;}}
  // #ai-<id>, #local-<id>: that game; #ai, #local (older addresses): the latest of that mode
  {const m=/^#(ai|local)(?:-([a-z0-9]{6,12}))?$/.exec(location.hash);if(m){const id=m[2]||(saveList().find(e=>e.mode===m[1])||{}).id;if(id&&(m[1]==='ai'?aiResume(id):localResume(id)))return;setHash('');}}
  // #sgf=<file>: a game file of the site (a relative path on this server) opened for analysis, at its first position (24.11.2026)
  // (decoded, a relative path only: no « : », « \ », « % », « .. » nor leading « / », and the same site once resolved)
  {const ms=/^#sgf=([\w\-./%]+\.sgf)$/.exec(location.hash);let u='';try{u=ms?decodeURIComponent(ms[1]):'';if(!/^[^/:\\%?#][^:\\%?#]*$/.test(u)||u.includes('..')||new URL(u,location.href).origin!==location.origin)u='';}catch(e){u='';}if(u){
    fetch(u).then(r=>{if(!r.ok)throw 0;return r.text();}).then(tx=>{const e=sgfLoad(tx);if(e)status(e);}).catch(()=>status(t('sgfBad')));return;}}
  if(location.hash==='#file')setHash('');
  if(!location.hash&&history.state&&history.state.hs){const st=history.state;setTimeout(()=>{if(!location.hash&&!role&&!view)homeFrom(st);},0);}   // back from a game: its panel   // a file loaded by hand is not kept: the game's home
  if(location.hash==='#test'){const sv=LS.get(TK(),null);startTest(GAME.rules(sv||{}));if(sv&&sv.moves){view={...sv,names:sv.customNames?sv.names:view.names};testTurn();}return;}
  {const mm=/^#m([twv])-([a-z0-9]+)-(\d+)$/.exec(location.hash);if(mm&&mStart(mm[1],mm[2],+mm[3]))return;}
  const m=/^#(join|watch|host)-([a-z0-9-]+)$/.exec(location.hash);if(!m)return;m[2]=cleanCode(m[2]);const saved=LS.get(netKey('host',m[2]),null),sg=LS.get(netKey('guest',m[2]),null);
  if(m[1]==='host'){if(saved&&saved.code===m[2]&&saved.game){hostStart(saved);return;}m[1]='join';}
  $('jCode').value=codeShow(m[2]);
  // a code that is not this game's (none of the site's, or another game's: its page), unless it is the game this player was in
  if(!(sg&&sg.code===m[2])){const r=codeRead(m[2]);if(r.e){setHash('');$('joinD').open=true;$('joinErr').textContent=t(r.e);return;}if(r.g.id!==GAME.id){location.replace(codeHref({...r,w:r.w||m[1]==='watch'}));return;}}
  // the game server first, unless this device keeps the game as a peer-to-peer one (§ 4.9 of the plan)
  if(SRV.url&&!p2pKept(m[2],m[1]==='watch')){srvLink(m[2],m[1]==='join'&&!codeWatch(m[2]));return;}
  if(typeof Peer==='undefined'){status(t('noPeer'));return;}
  // a player comes back to their game at once; on a first visit the name is asked over the board (known to the host: not asked)
  if(m[1]==='join'){const back=!!(sg&&sg.code===m[2]);clientStart(m[2],back&&sg.name||nickGet()||t('p2'),false);if(!back)C.ask=HT.want=true;return;}
  const wr=LS.get(K('p2p-watch'),null);if(wr&&wr.code===m[2]){clientStart(m[2],wr.name||'',true);return;}
  clientStart(m[2],'',true);nameOv('watch');}

// ---------- Refonte: the account in the header, the invitations at the end of a game ----------
// The site's header (common/entete.js; its look: common/site.css), the same on every page of the site: « waya / <game> »,
// the menu, who is online, theme, language, the account. It replaces the header written in the page; the page's own
// buttons (full screen, the chat, « ⋯ ») stay, after it. Leaving a game in progress by the logo, the game's name or the
// menu asks first. In a match's coquille the links open in the match's page (its parent).
// This game's entry in common/codes.js (beta: shown with a « beta » label; off: the opponents not offered yet)
const codeMine=()=>typeof CODE_GAMES!=='undefined'&&Object.values(CODE_GAMES).find(g=>g.id===GAME.id)||{};
function siteHeader(){if(typeof WH==='undefined')return;const h=document.querySelector('.wrap>header');if(!h||h.classList.contains('wh'))return;
  const keep=[...h.children].filter(e=>e.tagName!=='H1'&&!e.classList.contains('seg')),stay=()=>liveGame()&&!confirm(t('leaveQ'));
  WH.build(h,{game:{name:t('title'),beta:!!codeMine().beta,href:location.pathname.split('/').pop(),on:e=>{e.preventDefault();if(stay())return;$('homeBtn').click();}},
    go:()=>!stay(),target:COQKIND==='match'?'_parent':''});
  for(const e of keep)h.appendChild(e);
  if(!SRV.url){const w=h.querySelector('.wa');if(w)w.hidden=true;}}
// An invitation received during a game does not interrupt it: it is shown at the end (question 6), in the end card
function endInvRender(){const ec=$('endCard');if(!ec)return;let w=$('endInv');const L=(SRV.inv||[]).filter(x=>!x.vu);
  // a game that did not need the server (the computer, face to face), over, for a signed-in account: connect now, to hear of its invitations
  if(view&&!ec.hidden&&SRV.url&&SRV.st!=='on'&&!SRV.endAsk&&LS.get(SRV_JK,'')&&COQKIND!=='match'){SRV.endAsk=true;srvReady(()=>{});}
  const on=!!view&&!ec.hidden&&L.length>0&&typeof slTx==='function'&&!view.match;
  if(!w){if(!on)return;w=document.createElement('div');w.id='endInv';w.className='endinv';ec.prepend(w);}
  w.hidden=!on;if(!on)return;w.textContent='';const x=L[0],mo=x.jeu==='mochalunt';
  const p=document.createElement('p');p.className='hint';p.textContent=slTx(mo?(x.quoi==='jouer'?'sl_invMatch':'sl_invMatchW'):x.reprise?'sl_invReprise':x.quoi==='jouer'?'sl_invJouer':x.quoi==='analyse'?'sl_invAnalyse':'sl_invRegarder',{n:x.de},lang)+' · '+slGame(x.jeu).n;w.appendChild(p);
  const c=document.createElement('div');c.className='confirm';w.appendChild(c);
  const no=document.createElement('button');no.type='button';no.textContent=t('rf_later');no.onclick=()=>{x.vu=true;endInvRender();};c.appendChild(no);
  const ok=document.createElement('button');ok.type='button';ok.className='primary';ok.textContent=slTx('sl_accept',null,lang);c.appendChild(ok);
  ok.onclick=()=>{if(liveGame()&&!confirm(t('leaveQ')))return;srvAsk({t:'invitation',id:x.id,op:'oui'}).then(r=>{if(r.t!=='ok'){p.textContent=r.erreur==='table_inconnue'?slTx('sl_gone',null,lang):srvErrTxt(r.erreur,r);return;}
    location.href=slHref('inv',{...x,cle:r.cle,quoi:r.quoi});});};}

// ---------- La coquille : this page inside the match's page (mochalunt.html, <page>.html?coquille#m…) ----------
// The coquille keeps what goes on from table to table: its own link between the two players, the voice (the microphone and
// the call are the coquille's, so a new table does not cut them), the score and the way to the next table. The page keeps
// its game, its table (PeerJS), its chat. Messages (postMessage, same origin): to the coquille ready {k,kind,title},
// go {k,kind} (the next table, or the result), leave, voice {op,v} (ask, cancel, yes, no, hang, mute, vol); from it
// voice {st,note,muted,mic,link,ok} (shown in the voice box as V) and ring.
// The coquille around this page: 'match' (mochalunt.html), 'site' (index.html), '' (none); the parent says it (COQ_SHELL)
const COQKIND=(()=>{try{if(!window.parent||window.parent===window)return '';const k=window.parent.COQ_SHELL;return k==='match'||k==='site'?k:/[?&]coquille(&|$)/.test(location.search)?'match':'';}catch(e){return '';}})();
const ENCOQ=!!COQKIND;
const coqV=()=>ENCOQ&&!anaNet()&&!srvT();   // the players' voice goes through the coquille (a shared analysis table keeps its own calls)
// what the coquille needs for the voice: the link game's table (its code, my seat, the other's name; code null: none)
// and whether this page shows the voice box (if not, the coquille shows the call in its own bar)
let coqK='';
function coqTell(pl){if(!ENCOQ)return;const net=(role==='host'||role==='guest')&&seatN()>=0&&!anaNet()&&!!view&&!srvT(),code=net?(role==='host'?H.code:C.code)||null:null,o=net?vNm():'';
  const k=[code,seatN(),o,!!pl].join('|');if(k===coqK)return;coqK=k;coqPost({t:'table',code,seat:seatN(),other:o,vbox:!!pl});}   // the seat: the same whoever hosts
let CV={ok:false,link:false,relay:false};   // the coquille's voice: possible here (a player), the link to the other player up, that link relayed (no voice)
function coqPost(m){if(!ENCOQ)return;try{window.parent.postMessage({coq:1,...m},location.origin&&location.origin!=='null'?location.origin:'*');}catch(e){}}
function coqVoice(op,v){coqPost({t:'voice',op,v});}
if(ENCOQ)window.addEventListener('message',e=>{if(e.source!==window.parent||!e.data||e.data.coq!==2)return;const d=e.data;
  if(d.t==='voice'){const rw=!!CV.relay;CV={ok:!!d.ok,link:!!d.link,relay:!!d.relay};const was=V.st;
    // a server table's call (step 7): the coquille holds it once tied (d.srv), the page the offer before; the call over
    // (the coquille back to off), this page says so and tells the server
    if(d.srv||V.coq){if(!d.srv&&V.coq){V={st:'off',note:d.note?t(d.note,{n:vNm()}):''};voiceUi();return;}
      const prl=!!V.rl;V={...(V.coq?V:{}),st:d.st||'off',srv:1,coq:1,sid:d.srv.id,nom:d.srv.nom||V.nom||'',note:d.note?t(d.note,{n:d.srv.nom||''}):'',muted:!!d.muted,stream:d.mic?true:null,rl:!!d.srv.rl};
      if(V.st==='on'&&V.rl!==prl)srvRaw({t:'vocal',op:'etat',id:V.sid,relais:V.rl});if(was!==V.st||view)voiceUi();return;}
    if(V.srv||srvT())return;
    V={st:d.st||'off',note:d.note?t(d.note,{n:vNm()}):'',muted:!!d.muted,stream:d.mic?true:null};
    if(was!==V.st||view||rw!==CV.relay)voiceUi();}
  else if(d.t==='srvbye'){if(d.id)srvRaw({t:'vocal',op:'bye',id:d.id});}
  else if(d.t==='ring')tone(520,.12,.05);});

// ---------- Mochalunt matches (see mochalunt.html; PROTOCOLE.md § 2 quater, MOCHALUNT.md) ----------
// A match: the same two players over the tables of its programme, one game each, played in order. It is the server's:
// a table of a match reads it from its view (srvMatch) into MATCH {srv, code, wcode, j1 ('c' the creator, 'i' the other:
// the match's Player 1), me ('c'|'i', null for a spectator), names {c,i}, res {k: {w ('c'|'i'|'d'), why, partie}},
// prog [{id, page, name, tc, rules, factice, depart}] (the match's copy of its round), id (its identity in the
// tournament), test, depart, issue}. At each table the match's Player 1 of that table (j1 at tables 0, 2, 4; the other
// at 1, 3) chooses their seat, then both start. The matches of 2026 (peer to peer, #mt-… #mw-… #mv-…) no longer exist.
const mPlan=rec=>(rec&&rec.prog)||[];
const mOther=r=>r==='c'?'i':'c';
const mChooser=(m,k)=>k%2===0?m.j1:mOther(m.j1);   // who chooses their seat at table k
let MATCH=null,MTK=-1,MTW='';   // the match record, this table's index, the hash kind (t, w, v)
// the score, by role: 1 a win, ½ a draw
function mScore(rec){const p={c:0,i:0},P=mPlan(rec);for(const k in rec.res||{}){if(P[k]&&P[k].depart&&!(rec.depart&&rec.depart.compte))continue;const w=rec.res[k].w;if(w==='d'){p.c+=.5;p.i+=.5;}else if(w)p[w]+=1;}return p;}
const mNum=x=>String(x).replace('.',lang==='en'?'.':',');
// the next table (k) or the result: the coquille's (mochalunt.html), which follows the match
function mGo(k,kind){coqPost({t:'go',k,kind});}
function mChooseSend(c){if(htOpen())return;if(MATCH&&MATCH.srv)srvDo({t:'choisir',c});}
// The match card (side panel): the table, the score, the seat choice, the tables (finished ones open read only)
function mRender(r){const card=$('mCard');if(!card)return;const m=view&&view.match;card.hidden=!m||!MATCH;if(card.hidden)return;
  const P=mPlan(MATCH),sc=mScore(MATCH),nmOf=ro=>MATCH.id&&MATCH.id.noms&&MATCH.id.noms[ro]||MATCH.names&&MATCH.names[ro]||(ro===MATCH.me&&MATCH.name)||'…';   // the names of the tournament
  $('mHead').textContent=t('m_table',{k:MTK+1,n:P.length,g:P[MTK]?P[MTK].name:''});
  if($('mId')){const sl=typeof slMid==='function',x=sl&&MATCH.id?slMid(MATCH.id,lang):'';$('mId').textContent=x+(MATCH.test&&sl?(x?' · ':'')+slTx('mt_testTag',null,lang):'');$('mId').hidden=!$('mId').textContent;}   // its identity in the tournament
  $('mScore').textContent=t('m_score',{a:nmOf(MATCH.j1),x:mNum(sc[MATCH.j1]),y:mNum(sc[mOther(MATCH.j1)]),b:nmOf(mOther(MATCH.j1))});
  const ch=mChooser(m,MTK),both=!!(view.names[0]&&view.names[1]),mine=MATCH.me===ch&&mySeat>=0,ask=MTW!=='v'&&!m.chosen&&!view.started&&both;
  $('mAsk').hidden=!(ask&&mine);   // the others read who is choosing in the status bar
  const ul=$('mList');ul.textContent='';ul.style.gridTemplateRows='repeat('+Math.ceil(P.length/2)+',auto)';   // two columns: 1-3 | 4-5
  P.forEach((G,k)=>{const li=document.createElement('li'),res=MATCH.res[k];li.className=k===MTK?'cur':'';
    const lk=!!(res&&k!==MTK&&res.partie&&G.page),a=document.createElement(lk?'a':'span');a.textContent=(k+1)+'. '+G.name;if(lk){a.href=G.page+'.html#partie-'+res.partie;a.target='_blank';a.rel='noopener';   // another table: always in a new tab
      a.onclick=e=>{e.preventDefault();window.open(a.href,'_blank','noopener');};}
    const s2=document.createElement('span');s2.className='mres';s2.textContent=res?(res.w==='d'?t('m_drawn'):res.w?t('m_won',{n:nmOf(res.w)}):typeof slTx==='function'?slTx('mt_why_'+res.why,null,lang):''):k===MTK?t('m_live'):'';li.append(a,s2);ul.appendChild(li);});
  const last=MTK>=P.length-1;$('mNext').hidden=!(r.over&&MTW!=='v');$('mNext').textContent=t(last?'m_result':MATCH.me?'m_next':'m_follow');}
// the choice of seat (#mAsk) goes into the frame over the board (#startCard, coreStart)
function mUi(){if(!$('startCard')||$('mCard'))return;
  const mk=(tg,a,par)=>{const e=document.createElement(tg);for(const k in a)if(k==='hidden')e.hidden=a[k];else e.setAttribute(k,a[k]);if(par)par.appendChild(e);return e;};
  const c=mk('div',{class:'card mcard',id:'mCard',hidden:true});mk('h2',{id:'mHead'},c);mk('p',{class:'hint',id:'mId',hidden:true},c);mk('p',{class:'mscore',id:'mScore'},c);
  const ask=mk('div',{id:'mAsk',hidden:true},c);mk('p',{class:'sfmsg',id:'mQ'},ask);const cf=mk('div',{class:'confirm'},ask);
  const o1=mk('div',{class:'mqopt'},cf),o2=mk('div',{class:'mqopt'},cf);   // under each button, a line on the swap (GAME.swapRule)
  const c1=mk('button',{type:'button',class:'primary',id:'mC1'},o1),c2=mk('button',{type:'button',class:'primary',id:'mC2'},o2);mk('small',{id:'mC1s',hidden:true},o1);mk('small',{id:'mC2s',hidden:true},o2);
  const nx=mk('button',{type:'button',class:'primary',id:'mNext',hidden:true},mk('div',{class:'confirm'},c));
  mk('ol',{class:'mlist',id:'mList'},c);
  $('endCard').before(c);
  c1.onclick=()=>mChooseSend(1);c2.onclick=()=>mChooseSend(2);
  nx.onclick=()=>mGo(MTK+1,MATCH.me?'t':'w');
  mTexts();}
function mTexts(){if(!$('mQ'))return;$('mQ').textContent=t('mq_q');$('mC1').textContent=t('mq_1');$('mC2').textContent=t('mq_2');}
// The hash of a table of a 2026 match (#mt-… #mw-… #mv-…, peer to peer): it no longer exists (decision 28)
function mStart(){MATCH=null;status(t('m_unknown'));return true;}

// ---------- start-up: called by the page once GAME is defined ----------
// ---------- « Comment jouer » (GAME.howto) ----------
// A card over the board, opened on a new game (unless « Ne plus montrer » was ticked: kept
// in localStorage, losing it only brings the card back). GAME.howto.n pages, each with an animation (GAME.howto.scene)
// that loops while the page is shown. Arrows, dots or the keyboard (← →) to browse. Its own button (« Passer »,
// « C'est parti ») or Échap closes it, not a click beside it; a change of language or theme translates or recolours it
// (the language and theme buttons stay above the grey). The button after « Règles en bref » opens it again.
// It opens on a new game only (HT.want: the forms of the home page, a first arrival by a link, a new Mochalunt table),
// never on a reload, a game resumed or a rematch. While it is open on a new game (HT.hold) the game waits: no Start
// button or choice of seat by link, no clock face to face, no first move of the computer; closing it starts the game.
const HT={k:0,tok:null,want:false,hold:false};
// GAME.howto.off: the card exists but is not shown (no button, never opens by itself); #howto in the address opens it
function htOn(){return !!GAME.howto&&(!GAME.howto.off||/(^|[#&?])howto\b/.test(location.hash+location.search));}
const htKey=()=>(GAME.howto&&GAME.howto.key)||K('howto-off');
function htOff(){try{return localStorage.getItem(htKey())==='1';}catch(e){return false;}}
function htSetOff(v){try{if(v)localStorage.setItem(htKey(),'1');else localStorage.removeItem(htKey());}catch(e){}}
function htBox(){if(HT.no||!htOn())return null;let b=$('howto');if(b)return b;b=document.createElement('div');b.id='howto';b.className='howto';b.hidden=true;
  if(GAME.howto.titled)b.classList.add('titled');b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-labelledby','htT');
  b.innerHTML='<div class="htcard"><div class="hthead"><b id="htT"></b><span id="htN"></span></div><svg id="htSvg" viewBox="0 0 240 180" aria-hidden="true"></svg>'+
    '<p id="htTxt" aria-live="polite"></p><div class="htnav"><button type="button" id="htPrev">‹</button><span class="htdots" id="htDots"></span><button type="button" id="htNext">›</button></div>'+
    '<div class="htfoot"><label><input type="checkbox" id="htNever"><span id="htNeverL"></span></label><button type="button" id="htSkip"></button></div></div>';
  document.body.appendChild(b);
  if(!$('htPrev')||!window.requestAnimationFrame){HT.no=true;return null;}   // a page without a full DOM (the regression tests): no card
  $('htPrev').onclick=()=>htGo(HT.k-1);$('htNext').onclick=()=>htGo(HT.k+1);$('htSkip').onclick=htClose;
  $('htNever').onchange=e=>htSetOff(e.target.checked);
  for(let k=0;k<GAME.howto.n;k++){const d=document.createElement('i');d.onclick=()=>htGo(k);$('htDots').appendChild(d);}
  window.addEventListener('keydown',e=>{if(b.hidden)return;if(document.querySelector('.langdd .menu:not([hidden])'))return;   // Échap closes the language menu first
    const k={ArrowLeft:-1,ArrowRight:1}[e.key];
    if(k||e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(k)htGo(HT.k+k);else htClose();}},true);
  new MutationObserver(()=>{if(!b.hidden)htGo(HT.k);}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});   // texts drawn in the animation too
  return b;}
function htText(){const N=GAME.howto.n;$('htT').textContent=t('ht_title');$('htN').textContent=(HT.k+1)+' / '+N;$('htTxt').innerHTML=t('ht_'+(HT.k+1),GAME.howto.vars&&GAME.howto.vars());
  $('htNeverL').textContent=t('ht_never');$('htPrev').setAttribute('aria-label',t('ht_prev'));$('htNext').setAttribute('aria-label',t('ht_next'));
  $('htPrev').disabled=HT.k===0;$('htNext').disabled=HT.k===N-1;
  const last=HT.k===N-1;$('htSkip').textContent=t(last?'ht_done':'ht_skip');$('htSkip').classList.toggle('primary',last);
  Array.from($('htDots').children).forEach((d,k)=>d.classList.toggle('on',k===HT.k));}
function htShow(k){const b=htBox();if(!b)return;b.hidden=false;document.documentElement.classList.add('htshown');$('htNever').checked=htOff();htGo(k||0);$('htNext').focus();}
function htGo(k){if(k<0||k>=GAME.howto.n)return;HT.k=k;htText();htAnim(k);}
function htClose(){const b=$('howto');if(!b||b.hidden)return;b.hidden=true;document.documentElement.classList.remove('htshown');if(HT.tok)HT.tok.live=false;HT.tok=null;if(HT.hold){HT.hold=false;htBegin();}}
const htOpen=()=>{const b=$('howto');return !!b&&!b.hidden;};
// never by itself at a spectator (a game by link, a Mochalunt table or one looked back on): the button of « Règles en bref » only;
// by link, only before the start (a player arriving in a game already started is not shown it)
function htAuto(){if(!HT.want||!htOn()||!view||role==='watch'||mySeat<0||(MATCH&&!MATCH.me))return;HT.want=false;if((role==='host'||role==='guest')&&view.started)return;
  if(htOff()&&!GAME.howto.off||!htBox())return;HT.hold=true;
  if(role==='local'&&view.running){view.clock=remaining();view.running=false;view.elapsed=0;view.recvAt=Date.now();}   // face to face: no clock before it is closed
  htShow(0);}
// the card closed: the new game starts (face to face, the clock; against the computer, its first move)
function htBegin(){if(!view)return;if(role==='local'&&!view.result){const r=replay(view,view.moves,view.result);view.running=!r.over&&localRuns(r.st);view.elapsed=0;view.recvAt=Date.now();}
  renderGame();if(role==='ai')aiStep();if($('nameOv')&&!$('nameOv').hidden){$('nameOvIn').focus();$('nameOvIn').select();}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.htbtn')){e.preventDefault();htShow(0);}});
// GAME.howto.titled: short texts, « <b>Action</b>Instruction », the action on its own line, all centred (games.css);
// <span class="bt">Label</span> draws a button's name as the page's buttons.
// GAME.howto.vars(), if given, fills the {name} slots of the texts (read each time a page is drawn).
// The kit handed to GAME.howto.scene(k,A): A.svg (the card's picture, its viewBox 240 × 180 unless the scene sets it),
// A.el(tag,attrs,parent), A.frame(), A.wait(ms), A.tween(o,x,y,ms) (eased), A.mover(g) (o.set(x,y) translates g),
// A.cursor(x,y) (a mouse pointer, a mover), A.click(cu) (a click felt under it), A.goTo(cu,x,y,ms) (the pointer's tip
// just beside x,y). The promises reject once the page changes: the scene stops there.
function htAnim(k){if(HT.tok)HT.tok.live=false;const tok={live:true};HT.tok=tok;const svg=$('htSvg');
  const dead={},NS='http://www.w3.org/2000/svg';
  const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const x in a)e.setAttribute(x,a[x]);if(p)p.appendChild(e);return e;};
  const frame=()=>new Promise((res,rej)=>requestAnimationFrame(()=>tok.live?res():rej(dead)));
  const wait=ms=>new Promise((res,rej)=>setTimeout(()=>tok.live?res():rej(dead),ms));
  async function tween(o,x,y,ms){const x0=o.x,y0=o.y,t0=performance.now();
    for(;;){await frame();const u=Math.min(1,(performance.now()-t0)/ms),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;o.set(x0+(x-x0)*e,y0+(y-y0)*e);if(u>=1)return;}}
  function mover(g){const o={g,x:0,y:0,set(x,y){o.x=x;o.y=y;g.setAttribute('transform','translate('+x+','+y+')');}};return o;}
  function cursor(x,y){const g=el('g',{},svg),o=mover(g);
    el('path',{d:'M0 0 L0 19 L5 14.5 L8.5 22 L11.5 20.8 L8 13.5 L14.5 13.5 Z',fill:'#fff',stroke:'#111','stroke-width':1.4,'stroke-linejoin':'round'},g);o.set(x,y);return o;}
  async function click(cu){const c=el('circle',{cx:cu.x,cy:cu.y,r:4,fill:'none',stroke:'#fff','stroke-width':2}),t0=performance.now();svg.insertBefore(c,cu.g);
    cu.g.firstChild.setAttribute('transform','scale(.88)');
    for(;;){await frame();const u=Math.min(1,(performance.now()-t0)/320);c.setAttribute('r',4+14*u);c.setAttribute('opacity',1-u);if(u>=1)break;}
    cu.g.firstChild.removeAttribute('transform');c.remove();}
  const goTo=(cu,x,y,ms)=>tween(cu,x+4,y+6,ms||650);
  const A={svg,el,frame,wait,tween,mover,cursor,click,goTo};
  (async()=>{try{for(;;){svg.textContent='';svg.setAttribute('viewBox','0 0 240 180');await GAME.howto.scene(k,A);}}catch(e){if(e!==dead)throw e;}})();}

// A rule option of the home forms kept from one game to the next (decision of 15.11.2026: every option but « Qui
// commence »): the fields c/a/f/t+suffix ('Adv' → cAdv, aAdv, fAdv, tAdv) show the value saved in K(key), def at first,
// and a change in one of them is saved and shown in the others. Checkboxes and selects.
function formKeep(suffix,key,def){const F=['c','a','f','t'].map(p=>$(p+suffix)).filter(Boolean),box=e=>e.type==='checkbox';
  const set=v=>F.forEach(e=>{if(box(e))e.checked=v===true;else e.value=String(v);});
  let v=LS.get(K(key),def);if(F.length&&!box(F[0])&&F[0].options&&![...F[0].options].some(o=>o.value===String(v)))v=def;set(v);
  F.forEach(e=>e.addEventListener('change',()=>{const x=box(e)?e.checked:e.value;LS.set(K(key),x);set(x);}));}
// « Signaler un défaut » (decision of 15.11.2026): a link at the end of Options; a click opens an email filled in with the
// game, the mode, the level, the site's version (the ?v= of the shared files), the device and, when they fit in a mailto
// link, the moves of the game shown. The address is put together at the click, never written out in the page.
function reportMail(){const ver=f=>{const e=document.querySelector('[src*="common/'+f+'"],[href*="common/'+f+'"]'),m=e&&/[?&]v=(\d+)/.exec(e.getAttribute('src')||e.getAttribute('href'));return m?m[1]:'?';};
  const L=[t('rp_body'),'','','— '+t('rp_info')+' —',t('title')+' ('+GAME.id+')'];
  L.push(t('rp_mode')+': '+(view?role+(role==='ai'&&level?' · '+lvName(level)+' ('+level+')':'')+(mySeat>=0?' · seat '+mySeat:''):t('rp_none')));
  if(view){try{L.push('rules: '+JSON.stringify(GAME.rules(view)));}catch(e){}if(view.result)L.push('result: '+JSON.stringify(view.result));}
  if(GAME.engine)L.push(engTxt());
  L.push('site: core v'+ver('core.js')+' · css v'+ver('games.css')+' · '+location.pathname.split('/').pop());
  L.push(navigator.userAgent);L.push(innerWidth+'×'+innerHeight+' @'+(devicePixelRatio||1)+' · '+lang+' · '+(document.documentElement.dataset.theme||'auto'));
  const addr=['contact','waya.games'].join(String.fromCharCode(64));   // l'adresse du site (décision de Thibault, 04.12.2026)
  const url=b=>'mailto:'+addr+'?subject='+encodeURIComponent(t('rp_subj',{g:t('title')}))+'&body='+encodeURIComponent(b.join('\n'));
  const mv=view&&view.moves&&view.moves.length?view.moves.join(' '):'';
  if(mv){const w=url(L.concat([t('rp_moves')+' ('+view.moves.length+'): '+mv]));if(w.length<=1900)return w;L.push(t('rp_moves')+' ('+view.moves.length+'): '+t('rp_long'));}
  return url(L);}
function reportUi(){const box=$('myCard');if(!box||$('reportLink'))return;const p=document.createElement('p');p.className='rpline';
  const a=document.createElement('a');a.id='reportLink';a.href='#';a.dataset.i18n='report';a.onclick=e=>{e.preventDefault();location.href=reportMail();};p.appendChild(a);box.appendChild(p);
  // a phone held sideways: one line asking to turn it (games.css shows it; no layout for landscape yet, decision of 15.11.2026)
  const r=document.createElement('div');r.id='rotateMsg';r.className='rotatemsg';const q=document.createElement('p');q.dataset.i18n='turnPhone';r.appendChild(q);document.body.appendChild(r);}
function coreStart(){reportUi();againUi();anUi();if(window.ResizeObserver&&$('notice'))new ResizeObserver(()=>fitBtns()).observe($('notice'));I18N={fr:{...I18C.fr,...GAME.i18n.fr},en:{...I18C.en,...GAME.i18n.en},es:{...I18C.es,...(GAME.i18n.es||{})}};sgfUi();
  if(!hintsAny())for(const l in I18N)I18N[l].a_freeTxt=I18N[l].a_freeTxtN;   // « Nouvelle analyse »: no « suggestions » in a game without hints
  if(GAME.levels){GAME.levelDefault=lvDefault();level=LS.get(lvKey(),null);if(!GAME.levels[level])level=GAME.levelDefault;}   // GAME.levelDefault: the page's, or the rule's
  siteHeader();applyStatic();
  document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;try{localStorage.setItem('games-lang',JSON.stringify(lang));localStorage.setItem('volo-lang',JSON.stringify(lang));}catch(e){}applyStatic();acctRender();if(view)renderGame();else status('');});
  MYID=pickTabId(GAME.id,LS.get(K('p2p-cid'),null));
  mUi();acctUi();
  // « Démarrer la partie » : un cadre centré sur le plateau, pas une carte de la colonne
  {const sc=$('startCard'),bd=sc&&document.querySelector('#game .board');
    const h=sc&&[...sc.children].find(e=>e.tagName==='H2');
    if(h){const mk=(tg,id,cls)=>{const e=document.createElement(tg);e.id=id;if(cls)e.className=cls;e.hidden=true;return e;};
      h.removeAttribute('data-i18n');h.id='sfT';h.after(mk('div','sfBig','sfbig'),mk('p','sfMsg','sfmsg'));   // its steps: sfRender
      if($('mAsk'))$('sfMsg').after($('mAsk'));$('startTxt').before(mk('p','sfChoice','hint'));}
    if(bd){const ov=document.createElement('div');ov.className='startov';ov.appendChild(sc);bd.appendChild(ov);}}   // and a match's choice of seat
  // a rematch offered to me: a frame over the board (renderGame), with a cross to close it without answering
  {const bd=document.querySelector('#game .board');if(bd){const o=document.createElement('div');o.className='rmov';o.id='rmOv';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-labelledby','rmOvTxt');
    o.innerHTML='<div class="card"><button type="button" class="rmx" id="rmOvX">×</button><p class="sfmsg" id="rmOvTxt"></p><div class="confirm"><button type="button" id="rmOvNo"></button><button type="button" class="primary" id="rmOvYes"></button></div></div>';bd.appendChild(o);
    $('rmOvX').onclick=()=>{RMX.shut=true;o.hidden=true;};$('rmOvNo').onclick=()=>rmSend('no');$('rmOvYes').onclick=()=>{sheet(false);rmSend('yes');};
    // the third repetition (renderGame)
    const q=document.createElement('div');q.className='rmov';q.id='repOv';q.hidden=true;q.setAttribute('role','dialog');q.setAttribute('aria-labelledby','repOvTxt');q.setAttribute('aria-describedby','repOvWarn');
    q.innerHTML='<div class="card"><p class="sfmsg" id="repOvTxt"></p><p class="hint" id="repOvWarn"></p><div class="confirm"><button type="button" id="repOvNo"></button><button type="button" class="primary" id="repOvYes"></button></div></div>';bd.appendChild(q);
    const seen=()=>{REPX.seen=repKey();q.hidden=true;};
    $('repOvNo').onclick=()=>{seen();renderGame();};$('repOvYes').onclick=()=>{seen();drawSend('ask');renderGame();};}}
  resetUi();
  // host: periodic save, flag fall
  setInterval(()=>{if(role==='guest'&&view&&view.running&&++saveTick%5===0)guestSave();   // the clocks, every second
    if(role!=='host'||!H.game)return;if(++saveTick%5===0)hostSave();if(H.game.result||!H.game.running||H.game.paused||!H.game.tc)return;const g=H.game,r=replay(g,g.moves,g.result);if(r.over||simHold(g,r))return;
    const tt=r.st.turn;if(g.clock[tt]-(Date.now()-H.turnStart)<=0){g.clock[tt]=0;g.result={winner:1-tt,reason:'time'};hostBroadcast();}},200);
  // Heartbeat: host and guest ping each other every second (each answers at once, NET_*); after 3 s without any
  // message, the guest (or spectator) treats the connection as lost, and the host treats the guest as away.
  setInterval(()=>{const now=Date.now();
    if(role==='host'&&H.conns){for(const c of H.conns)if(c.open){try{c.send({t:'ping'});}catch(e){}}
      const gc=H.guestConn;if(gc&&gc.lastSeen&&now-gc.lastSeen>NET_SILENT){try{gc.close();}catch(e){}hostDrop(gc);}
      // at a shared analysis, a silent spectator leaves the table too (their control, their call)
      if(H.game&&H.game.an)for(const c of [...H.conns])if(c!==gc&&c.lastSeen&&now-c.lastSeen>NET_SILENT){try{c.close();}catch(e){}hostDrop(c);}}
    else if((role==='guest'||role==='watch')&&C.conn&&C.conn.open&&!C.stop){try{C.conn.send({t:'ping'});}catch(e){}
      if(C.lastSeen&&now-C.lastSeen>NET_SILENT){const c=C.conn;C.conn=null;try{c.close();}catch(e){}clientLost();}}},NET_PING);
  // guest: resend until confirmed; after 1.5 s, say that the move waits for the host
  setInterval(()=>{if(role==='guest'&&C.hold&&C.conn&&C.conn.open&&Date.now()-C.hold.sent>3000){C.hold.sent=Date.now();try{C.conn.send({t:'move',n:0,code:C.hold.code});}catch(e){}}
    if(role!=='guest'||!C.pending||!view)return;const now=Date.now();
    if(C.conn&&C.conn.open&&now-C.pending.sent>3000){C.pending.sent=now;try{C.conn.send({t:'move',n:C.pending.n,code:C.pending.code});}catch(e){}}
    if(!C.pending.shown&&now-C.pending.at>1500){C.pending.shown=true;renderGame();}},1000);
  // face to face: flag fall, periodic save
  setInterval(()=>{if(role!=='local'||!view||!view.tc||!view.running||view.result)return;const r=replay(view,view.moves,view.result);if(r.over)return;
    if(remaining()[r.st.turn]<=0)localFlag();else if(++localTick%5===0)localSave();},200);
  window.addEventListener('pagehide',localSave);
  window.addEventListener('pagehide',netBye);window.addEventListener('pageshow',e=>{if(e.persisted&&(role==='host'||role==='guest'||role==='watch'))location.reload();});   // back from the cache: connect again
  coordsSet(coordsOn);
  if($('coordOn')){const c=$('coordOn');c.checked=coordsOn;c.addEventListener('change',()=>{coordsSet(c.checked);LS.set('games-coords',coordsOn);if(view)renderGame();else GAME.home();});}
  if(mqWide.addEventListener)mqWide.addEventListener('change',layoutMode);else mqWide.addListener(layoutMode);layoutMode();
  $('optBtn').onclick=()=>sheet(!document.documentElement.classList.contains('sheet'));
  // Touch screens whose browser allows it (Android; not the iPhone): a button in the header puts the page in full screen,
  // without the address bar and the browser's bottom bar; a second tap (or the back gesture) leaves it
  {const D=document,R=D.documentElement,can=D.fullscreenEnabled&&R.requestFullscreen&&window.matchMedia&&window.matchMedia('(pointer:coarse)').matches;
    if(can){const b=D.createElement('button');b.type='button';b.className='fsbtn';b.id='fsBtn';b.setAttribute('data-i18n-t','fullscreen');b.title=t('fullscreen');
      b.innerHTML='<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 5.5v-4h4M10.5 1.5h4v4M14.5 10.5v4h-4M5.5 14.5h-4v-4"/></svg>';
      b.onclick=()=>{if(D.fullscreenElement)D.exitFullscreen().catch(()=>{});else R.requestFullscreen({navigationUI:'hide'}).catch(()=>{});};
      D.addEventListener('fullscreenchange',()=>b.classList.toggle('on',!!D.fullscreenElement));
      $('optBtn').before(b);}}
  // The header holds one line (games.css): when the title lacks room it drops its subtitle (« online »), then « games / » for
  // « ‹ », then shrinks down to --h1min; the CSS ellipsis comes last. Rerun when the header's width, its buttons, the
  // language or the view (html classes) change.
  {const D=document,R=D.documentElement,h=D.querySelector('header'),h1=h&&h.querySelector('h1');
    if(h1){const over=()=>h1.scrollWidth>h1.clientWidth;
      const fit=()=>{h.classList.remove('hnosub','hshort');h1.style.fontSize='';
        if(!over())return;h.classList.add('hnosub');if(!over())return;h.classList.add('hshort');if(!over())return;
        const rem=parseFloat(getComputedStyle(R).fontSize)||16,lo=(parseFloat(getComputedStyle(h1).getPropertyValue('--h1min'))||1.15)*rem;
        let f=parseFloat(getComputedStyle(h1).fontSize);
        for(let i=0;i<3&&over()&&f>lo;i++){f=Math.max(lo,Math.floor(f*h1.clientWidth/h1.scrollWidth*10)/10);h1.style.fontSize=f+'px';}};
      fit();
      if(window.ResizeObserver){const ro=new ResizeObserver(fit);ro.observe(h);for(const e of h.children)if(e!==h1)ro.observe(e);
        new MutationObserver(ms=>{for(const m of ms)for(const e of m.addedNodes)if(e.nodeType===1&&e.parentNode===h)ro.observe(e);fit();})
          .observe(h,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});}
      else window.addEventListener('resize',fit);
      new MutationObserver(fit).observe(R,{attributes:true,attributeFilter:['class','lang']});
      if(D.fonts&&D.fonts.ready)D.fonts.ready.then(fit);}}
  $('sheetBg').onclick=()=>sheet(false);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.documentElement.classList.contains('sheet')){e.preventDefault();e.stopImmediatePropagation();sheet(false);}},true);
  {const s=$('side');let y0=null;
    s.addEventListener('touchstart',e=>{y0=document.documentElement.classList.contains('sheet')&&s.scrollTop<=0&&e.touches.length===1?e.touches[0].clientY:null;},{passive:true});
    s.addEventListener('touchend',e=>{if(y0!==null&&s.scrollTop<=0&&e.changedTouches[0].clientY-y0>70)sheet(false);y0=null;},{passive:true});}
  // sounds: the browser lets a page play only after a gesture; a context made before one (a move, the clock) stays
  // suspended, so each gesture wakes it (Mochalunt: each table is a new page, opened without a click)
  for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,()=>{try{if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});}catch(e){}},true);
  setInterval(tick,250);
  window.addEventListener('resize',()=>{if(view)renderGame();});
  $('resign').onclick=()=>{$('resignBox').hidden=true;$('resignAsk').hidden=false;};
  $('resignNo').onclick=()=>{$('resignBox').hidden=false;$('resignAsk').hidden=true;};
  $('resignYes').onclick=()=>{$('resignBox').hidden=false;$('resignAsk').hidden=true;
    if(role==='ai'||solo()){if(!view.result){if(role==='local')localFreeze();view.result={winner:1-mySeat,reason:'resign'};stopAI();hintMv=null;resetUi();renderGame();}return;}
    if(srvT()){srvDo({t:'abandon'});return;}
    if(role==='host'){if(!H.game.result&&H.game.started){H.game.result={winner:1-mySeat,reason:'resign'};hostBroadcast();}}else if(C.conn&&C.conn.open)C.conn.send({t:'resign'});else status(t('st_noHost2'));};
  $('startBtn').onclick=()=>{if(htOpen())return;if(srvT())srvDo({t:'pret'});else if(role==='host')hostReady(mySeat);else if(C.conn&&C.conn.open)C.conn.send({t:'start'});else status(t('st_noHost2'));};
  $('newGame').onclick=()=>{if(role==='ai'){startAI(1-meS(),GAME.rules(view));return;}if(role==='test'){startTest(GAME.rules(view));return;}
    if(role==='local'){startLocal(GAME.rules(view),view.tc);return;}rmSend('ask');};
  $('rmYes').onclick=()=>{sheet(false);rmSend('yes');};$('rmNo').onclick=()=>rmSend('no');$('rmCancel').onclick=()=>rmSend('cancel');
  $('navFirst').onclick=()=>ana()?anaGo(0):navGo(0);
  $('navPrev').onclick=()=>ana()?anaGo(view.moves.length-1):navGo((navAt===null?view.moves.length:navAt)-1);
  $('navNext').onclick=()=>ana()?anaGo(view.moves.length+1):navGo(navAt===null?null:navAt+1);
  $('navLast').onclick=()=>ana()?anaGo(Infinity):navGo(null);
  if($('navBrP')){$('navBrP').onclick=()=>anaBr(-1);$('navBrN').onclick=()=>anaBr(1);$('navAltU').onclick=()=>anaSib(-1);$('navAltD').onclick=()=>anaSib(1);}
  document.addEventListener('keydown',e=>{if(!view||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||'')||e.target&&e.target.isContentEditable)return;   // a name being typed: its keys
    if(e.key==='Escape'&&(hintMv||busy==='hint')){hintOff();return;}
    if(e.key==='Escape'&&GAME.preparing()){GAME.cancel();return;}
    if($('nav').hidden)return;
    // ← → move by move (with Shift: start, end), Home End; analysis: ↑ ↓ the branchings, with Shift the variations of the move shown
    if(e.altKey||e.ctrlKey||e.metaKey)return;const sh=e.shiftKey,ky=e.key;
    if(ana()){const k=view.moves.length,f={ArrowLeft:()=>anaGo(sh?0:k-1),ArrowRight:()=>anaGo(sh?Infinity:k+1),Home:()=>anaGo(0),End:()=>anaGo(Infinity),
        ArrowUp:()=>sh?anaSib(-1):anaBr(-1),ArrowDown:()=>sh?anaSib(1):anaBr(1)}[ky];if(!f)return;e.preventDefault();f();return;}
    const n=view.moves.length,k=navAt===null?n:navAt,go={ArrowLeft:sh?0:k-1,ArrowRight:sh?null:k+1,Home:0,End:null}[ky];if(go===undefined)return;e.preventDefault();navGo(go);});
  // Home: leave the game and come back to the game's own start page
  const gameOff=()=>{try{stopAI();}catch(e){}netBye();C.stop=true;clearTimeout(C.t);try{peer&&peer.destroy();}catch(e){}peer=null;wpeerStop();};
  $('homeBtn').onclick=()=>{if(COQKIND==='match'){coqPost({t:'leave'});return;}gameOff();setHash('');location.reload();};
  // Back (or Forward) between the game's home and a game: the page starts again at that address (a game is taken up from its save)
  // leaving a game in progress by Back: asked first (the game's address is put back, then left once it is confirmed)
  window.addEventListener('popstate',e=>{if(MTW)return;if(!location.hash&&!role&&!view){homeFrom(e.state);return;}
    if(!leaveOk&&gameHref&&location.href!==gameHref&&liveGame()){try{history.pushState(null,'',gameHref);}catch(x){}if(confirm(t('leaveQ'))){leaveOk=true;history.back();}return;}
    gameOff();location.reload();});
  // Header breadcrumb: games -> the index; game name -> this game's start page; confirm before leaving a game in progress
  // (by link or in free play: against the computer or face to face, the game waits in « Parties en cours »)
  // a game in progress: a player's (a table, the computer, face to face), begun and not over
  liveGame=()=>{if(!view||mySeat<0||$('game').hidden||!$('endCard').hidden)return false;if(role==='ai'||role==='local')return view.moves.length>0&&!replay(view,view.moves,view.result).over;
    return (role==='host'||role==='guest')&&!!view.started&&!replay(view,view.moves,view.result).over;};
  // (the header's links — the logo, the game's name, the menu — ask before leaving such a game: siteHeader)
  if($('testForm'))$('testForm').addEventListener('submit',e=>{e.preventDefault();HT.want=true;startTest(GAME.form('t'));});
  if($('faceForm'))$('faceForm').addEventListener('submit',e=>{e.preventDefault();const tc=tcRead('fTc',K('local-tc'));HT.want=true;
    startLocal(GAME.form('f'),tc);});
  $('playBtn').onclick=()=>homeStep('play');$('anaBtn').onclick=()=>homeStep('ana');
  $('newBack').onclick=homeBack;
  document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>homeStep(b.dataset.pick));
  // the game mode: the modes this game has (no computer without its AI), the last one chosen
  {const ms=$('modeSel'),opts=()=>[...ms.children].map(o=>o.getAttribute('value'));if(!$('aiForm'))for(const o of [...ms.children])if(o.getAttribute('value')==='ai')ms.removeChild(o);
    for(const o of [...ms.children])if((codeMine().off||[]).includes(o.getAttribute('value')))ms.removeChild(o);   // an opponent not offered yet for this game (common/codes.js, off)
    // a visitor without an account (with the game server): the computer first, or this screen for a game without one;
    // a player online needs an account
    const anon=!!SRV.url&&!acctNom(),lm=anon?(opts().includes('ai')?'ai':'face'):LS.get(K('mode'),'link');if(opts().includes(lm))ms.value=lm;
    ms.onchange=()=>{LS.set(K('mode'),ms.value);homeStep('play');};}
  $('loadForm').addEventListener('submit',e=>{e.preventDefault();const x=$('sgfFile').files&&$('sgfFile').files[0];if(!x){$('sgfErr').textContent=t('sgfNoFile');return;}
    x.text().then(txt=>{const er=sgfLoad(txt);$('sgfErr').textContent=er||'';});});
  $('chatForm').onsubmit=e=>{e.preventDefault();chatSend();};$('chatName').onclick=()=>{sheet(false);chatUp(false);if(srvT()){acctOpen('chat');return;}nameOv('watch');};
  $('voiceAsk').onclick=voiceAsk;$('voiceCancel').onclick=()=>{if(V.srv){svCancel();return;}if(coqV()){coqVoice('cancel');return;}if(V.st==='out'){voiceSend('cancel');V={st:'off',note:''};voiceUi();}};
  $('voiceYes').onclick=()=>voiceAnswer(true);$('voiceNo').onclick=()=>voiceAnswer(false);$('voiceMute').onclick=voiceMute;$('voiceHang').onclick=()=>{if(coqV()){coqVoice('hang');return;}voiceStop(t('vEnd'),true);};
  {const r=$('voiceVol');r.value=voiceVol();r.addEventListener('input',()=>{LS.set('games-voicevol',+r.value);if(coqV()||V.coq)coqVoice('vol',+r.value);if(V.audio)V.audio.volume=(+r.value)/100;});}
  $('chatBox').addEventListener('toggle',()=>{if(view){chatRender();sheetAttn();}chatFit();});
  {const cb=document.createElement('button');cb.type='button';cb.id='chatBtn';cb.className='chatbtn';cb.textContent='💬';cb.hidden=true;$('optBtn').before(cb);cb.onclick=()=>chatUp(true);
    const bg=document.createElement('div');bg.className='sheetbg chatbg';bg.id='chatBg';bg.hidden=true;bg.onclick=()=>chatUp(false);document.body.appendChild(bg);
    const b=$('chatBox');$('chatSum').addEventListener('click',e=>{if(isWide())return;e.preventDefault();chatUp(!document.documentElement.classList.contains('chatup'));});
    b.addEventListener('click',e=>{if(isWide()||document.documentElement.classList.contains('chatup')||e.target.closest('summary,form,button,input'))return;chatUp(true);});
    window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.documentElement.classList.contains('chatup')){e.preventDefault();e.stopImmediatePropagation();chatUp(false);}},true);
    if(typeof ResizeObserver==='function')new ResizeObserver(()=>chatMode()).observe(b);
    // phones: writing opens the chat over the board (the field under the board would be under the keyboard), and the
    // open chat sits on the keyboard: --kb (the keyboard's height) and --vvh (the visible height), from the visual viewport
    const up=()=>{if(!isWide()&&!document.documentElement.classList.contains('chatup'))chatUp(true);};
    $('chatIn').addEventListener('pointerdown',up);$('chatIn').addEventListener('focus',up);
    $('chatIn').addEventListener('blur',()=>setTimeout(()=>{if(!isWide()&&document.activeElement!==$('chatIn')&&(scrollX||scrollY))scrollTo(0,0);},150));
    const vv=window.visualViewport;if(vv){const kb=()=>{const R=document.documentElement,k=Math.max(0,Math.round(R.clientHeight-vv.height-vv.offsetTop));   // (the layout viewport: Chrome on Android shrinks innerHeight with the keyboard)
      R.style.setProperty('--kb',k+'px');R.style.setProperty('--vvh',Math.round(vv.height)+'px');
      R.style.setProperty('--vvb',Math.round(vv.offsetTop+vv.height)+'px');R.classList.add('vv');   // the bottom of what is seen: the open chat stands on it
      if(R.classList.contains('chatup')){chatSize();const l=$('chatList');if(l&&k)l.scrollTop=l.scrollHeight;}};
      vv.addEventListener('resize',kb);vv.addEventListener('scroll',kb);kb();}}window.addEventListener('resize',()=>chatFit());
  $('nameOv').onsubmit=e=>{e.preventDefault();nameOvDone(false);};$('nameOvAnon').onclick=()=>nameOvDone(true);
  if(GAME.levels){for(const id of ['aLevel','gLevel'])if($(id))$(id).addEventListener('change',e=>{level=e.target.value;LS.set(lvKey(),level);if(e.target.id==='gLevel'&&role==='ai'&&view&&view.ordi&&!view.tree)view.ordi.mix=true;$('aLevel').value=level;$('gLevel').value=level;});
    if($('aiForm'))$('aiForm').addEventListener('submit',e=>{e.preventDefault();const nm=$('hName').value.trim();if(nm&&!acctNom())nickSet(nm);HT.want=true;startAI(aiFirst(),GAME.form('a'));});}
  document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{const inp=$(b.dataset.copy);inp.select();
    const ok=()=>{b.textContent=t('copied');setTimeout(()=>b.textContent=t(b.dataset.i18n||'copy'),1500);};
    try{navigator.clipboard.writeText(inp.value).then(ok,()=>{try{document.execCommand('copy');ok();}catch(e){}});}catch(e){try{document.execCommand('copy');ok();}catch(e2){}}});
  $('hName').value=nickGet();$('jName').value=nickGet();
  $('createForm').addEventListener('submit',e=>{e.preventDefault();if(SRV.url){srvCreate();return;}if(typeof Peer==='undefined'){status(t('noPeer'));return;}
    const typed=$('hName').value.trim(),nm=typed||t('p1');if(typed)nickSet(typed);   // no name typed: « Player 1 » for this game only, the saved nickname stays
    const fv=$('cFirst').value,first=fv==='me'?'host':fv==='opp'?'guest':(Math.random()<.5?'host':'guest');const tc=tcRead('cTc',K('tc'));
    const names=first==='host'?[nm,'']:['',nm];
    const th=[null,null];th[first==='host'?0:1]=hh(MYID);
    Object.assign(H,{code:newCode(7),wcode:newCode(9),guestCid:null,game:{size:GAME.size,...GAME.form('c'),hold:null,tc,first,names,moves:[],clock:[tc?tc.base:0,tc?tc.base:0],running:false,result:null,started:false,ready:[false,false],th,paused:false,ver:0}});
    H.turnStart=Date.now();HT.want=true;hostStart(null);});
  $('joinForm').addEventListener('submit',e=>{e.preventDefault();joinClick(false);});$('jCode').addEventListener('input',()=>{$('joinErr').textContent='';});
  $('jWatch').onclick=()=>joinClick(true);
  init();sndBind();}
