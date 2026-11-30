// ===== La salle, les invitations, les pages de joueur et la page du compte (common/salle.js) =====
// Étape 6 du serveur de parties (~/Jeux/serveur/CAHIER-DES-CHARGES.md § 5, PROTOCOLE.md § 2 bis).
// - salleDessin(box, d, o) : les listes de la salle (invitations, mes parties, tables qui attendent, parties en cours,
//   finies dans l'heure), dessinées dans box ; d = {salle (le message « salle » du serveur), invitations (liste)} ;
//   o = {lang, jeu (GAME.id : la salle d'un jeu), go(quoi, x) (un clic ; par défaut : l'adresse de la page du jeu),
//   inv(op, x) (une invitation : 'oui' | 'non' | 'bloquer')}. Les pages des jeux l'appellent depuis common/core.js.
// - WAYA : la liaison des pages qui n'ont pas de jeu (salle.html, compte.html, joueur.html) : l'adresse du serveur
//   (la même règle que core.js : waya.games → le vrai ; beta, test et ce Mac → l'essai ; ?serveur= sur le Mac ;
//   ?noserveur), le jeton du compte (waya-jeton, commun aux pages), les demandes HTTP et la WebSocket.
// - slTx(k, v) : les textes de ces pages, en fr, en et es (une clé absente en es retombe sur l'anglais).
// - Refonte (29.11.2026) : les lignes « une couleur = un jeu » (slLine, SL_JEUX : la carte et la phrase de chaque jeu),
//   la salle en deux parts (o.part : 'jouer' | 'observer'), une partie finie (slFinie) ; l'en-tête commun (WH,
//   common/entete.js) apprend le compte et le nombre d'invitations de chaque connexion.
// Il faut common/codes.js (CODE_GAMES : le nom et la page de chaque jeu).
const SALLE_TXT={
 fr:{sl_tabJouer:"Jouer",sl_tabObs:"Observer",sl_ai:"Contre l'ordinateur, sans compte",sl_create:"Créer une table",sl_waitNone2:"Aucune table n'attend un adversaire pour l'instant.",sl_liveNone2:"Aucune partie en cours pour l'instant.",
  sl_doneT:"Parties finies",sl_fJeu:"Jeu",sl_fJoueur:"Joueur",sl_fJoueurPh:"Début du nom",sl_more:"Plus anciennes",sl_doneNone2:"Aucune partie finie ne correspond.",sl_review:"Revoir",sl_invReprise:"{n} vous invite à reprendre votre partie",sl_online:"en ligne",sl_allSee:"Tout voir ({n})",sl_salleAll:"Toute la salle →",
  sl_title:"Salle",sl_lede:"Les tables publiques du site, en direct : s'asseoir à une table qui attend, observer une partie, revoir une partie finie.",
  sl_mtable:"table {k} / {n}",sl_mgames:"{n} jeux",sl_invMatch:"{n} vous invite à un match Mochalunt",sl_invMatchW:"{n} vous invite à suivre un match Mochalunt",
  jo_matchs:"Matchs Mochalunt",jo_mscore:"score {x} – {y}",jo_mdone:"match terminé",jo_mclosed:"match clos",jo_mlive:"en cours",jo_review:"Revoir",jo_follow:"Suivre",
  sl_all:"Tous les jeux",sl_filter:"Jeu",sl_home:"← Jeux",sl_salle:"Salle commune",sl_compte:"Mon compte",sl_inv:"Invitations",sl_mine:"Mes parties en cours et ajournées",
  sl_wait:"Tables qui attendent un adversaire",sl_live:"Parties en cours",sl_done:"Parties finies dans l'heure",
  sl_waitNone:"Aucune table n'attend un adversaire.",sl_liveNone:"Aucune partie en cours.",sl_doneNone:"Aucune partie finie dans l'heure.",
  sl_sit:"S'asseoir",sl_watch:"Observer",sl_an:"Analyser",sl_resume:"Reprendre",sl_open:"Ouvrir",sl_accept:"Accepter",sl_decline:"Refuser",sl_block:"Ne plus recevoir de {n}",
  sl_blockQ:"Ne plus recevoir d'invitations de {n} ? (Cela se défait dans « Mon compte ».)",
  sl_invJouer:"{n} vous invite à jouer",sl_invRegarder:"{n} vous invite à observer une partie",sl_invAnalyse:"{n} vous invite à une table d'analyse",
  sl_since:"depuis {t}",sl_ago:"il y a {t}",sl_min:"{m} min",sl_h:"{h} h",sl_now:"à l'instant",sl_moves:"{n} coups",sl_move1:"1 coup",sl_spect:"{n} spectateurs",sl_spect1:"1 spectateur",
  sl_noclock:"sans pendule",sl_tc:"{m} min + {s} s",sl_vs:"contre {n}",sl_alone:"seul à la table",sl_adj:"ajournée",sl_waiting:"en attente",sl_private:"privée",
  sl_wins:"{n} gagne",sl_draw:"nulle",sl_noName:"compte effacé",sl_why_resign:"abandon",sl_why_time:"au temps",sl_why_agree:"d'un commun accord",sl_why_claim:"victoire réclamée",
  sl_why_abandon:"close après 7 jours",sl_why_efface:"compte effacé",
  sl_conn:"Connexion au serveur de parties…",sl_down:"Serveur de parties indisponible. Nouvel essai en cours…",sl_none:"Pas de serveur de parties à cette adresse.",
  sl_as:"Connecté : {n}",sl_out:"Pas connecté.",sl_signin:"Se connecter",sl_needAcct:"Connectez-vous pour voir vos invitations et vos parties ajournées.",
  sl_err:"Refusé par le serveur ({e}).",sl_gone:"Cette table n'existe plus.",
  // la page d'un joueur
  jo_title:"Joueur",jo_find:"Voir la page de",jo_go:"Voir",jo_none:"Aucun compte ne porte ce nom.",jo_since:"Compte créé le {d}.",jo_public:"{n} parties publiques.",jo_public1:"1 partie publique.",jo_public0:"Aucune partie publique.",
  jo_live:"En cours",jo_games:"Parties",jo_gamesNone:"Aucune partie gardée pour l'instant.",jo_more:"Parties plus anciennes",jo_privNote:"Une partie privée n'est visible que de ses deux joueurs.",
  jo_mine:"C'est votre page.",jo_admin:"Administrer ce compte ›",
  // la page du compte
  mt_title:"Mochalunt",mt_wip:"En construction.",co_title:"Mon compte",co_lede:"Votre compte de joueur en ligne : nom, e-mail, mot de passe, invitations, effacement.",
  co_signin:"Se connecter",co_create:"Créer un compte",co_nom:"Nom",co_mdp:"Mot de passe",co_mail:"E-mail (facultatif)",
  co_mailTxt:"L'e-mail sert seulement à retrouver le compte : sans lui, un mot de passe oublié fait perdre le compte.",co_nomTxt:"3 à 24 caractères : lettres, chiffres, tiret. C'est le nom que les autres voient.",
  co_goLogin:"Se connecter",co_goCreate:"Créer le compte",co_toCreate:"Pas encore de compte ? En créer un",co_toLogin:"Déjà un compte ? Se connecter",co_forgot:"Mot de passe oublié ?",
  co_forgotNom:"Écrivez d'abord le nom du compte (ou son e-mail).",co_forgotSent:"Si ce compte a un e-mail, un lien vient d'y partir (valable une heure).",
  co_as:"Connecté : {n}",co_out:"Se déconnecter",co_page:"Ma page de joueur",co_data:"Ce que le site garde (page « Données »)",
  co_renameT:"Changer de nom",co_renameTxt:"Possible une fois tous les 3 mois ; l'ancien nom reste réservé 3 mois. Changer seulement les majuscules ou les accents : à tout moment.",co_newNom:"Nouveau nom",co_renameGo:"Changer de nom",
  co_renamed:"Votre nom est maintenant {n}.",co_mailT:"E-mail",co_mailNow:"E-mail confirmé : {m}",co_mailWait:"En attente de confirmation : {m}. Ouvrez le lien de l'e-mail qui vient de partir (valable 24 h).",co_mailResend:"Renvoyer l'e-mail",co_mailSent:"E-mail de confirmation renvoyé.",coe_trop_d_envois:"5 e-mails de confirmation par jour au plus : réessayez demain.",coe_rien_a_confirmer:"Cette adresse est déjà confirmée.",co_mailNone:"Pas d'e-mail : un mot de passe oublié ferait perdre le compte.",co_newMail:"Nouvel e-mail",
  co_mdpNow:"Mot de passe actuel",co_mailGo:"Mettre à jour mon e-mail",co_mailDel:"Retirer mon e-mail",co_mailDelQ:"Retirer votre e-mail ? Un mot de passe oublié fera alors perdre le compte.",co_mailEmpty:"Écrivez la nouvelle adresse.",co_mailGone:"E-mail retiré.",co_mailDone:"Un e-mail de confirmation vient de partir à cette adresse.",co_mdpT:"Mot de passe",co_newMdp:"Nouveau mot de passe (8 caractères au moins)",co_mdpGo:"Changer le mot de passe",co_mdpDone:"Mot de passe changé.",
  co_blockT:"Invitations",co_blockTxt:"Vous ne recevez plus d'invitations de ces comptes :",co_blockNone:"Vous recevez les invitations de tous les comptes.",co_unblock:"Les recevoir de nouveau",
  co_blockAdd:"Ne plus recevoir d'invitations de",co_blockGo:"Bloquer",
  co_delT:"Effacer mon compte",co_delTxt:"Nom, e-mail, mot de passe et messages sont effacés. Vos parties restent chez vos adversaires, sous « compte effacé ». On ne peut pas revenir en arrière.",
  co_delGo:"Effacer définitivement mon compte",co_delQ:"Effacer votre compte {n} ? On ne peut pas revenir en arrière.",co_deleted:"Votre compte est effacé.",
  coe_vide:"Écrivez le nom et le mot de passe.",coe_identifiants:"Nom ou mot de passe incorrect.",coe_nom_invalide:"Nom refusé : 3 à 24 caractères, lettres, chiffres ou tiret.",coe_nom_pris:"Ce nom est déjà pris.",
  coe_nom_recent:"Vous avez changé de nom récemment : prochain changement possible le {d}.",coe_mdp_court:"Mot de passe trop court : 8 caractères au moins.",coe_mdp_long:"Mot de passe trop long.",
  coe_email_invalide:"Adresse e-mail invalide.",coe_trop_de_comptes:"Trop de comptes créés depuis cette adresse : réessayez dans une heure.",coe_attente:"Trop d'essais ratés : réessayez dans {m} min.",
  coe_bloque:"Ce compte est bloqué.",coe_reseau:"Le serveur de parties ne répond pas.",coe_compte_inconnu:"Aucun compte ne porte ce nom.",coe_soi_meme:"C'est votre propre compte.",coe_autre:"Refus du serveur ({e}).",
  // à la table (core.js)
  iv_label:"Inviter un compte",iv_go:"Inviter",iv_sent:"Invitation envoyée à {n}.",iv_txt:"Elle l'attend dans ses invitations, sur le site.",
  ive_compte_inconnu:"Aucun compte ne porte ce nom.",ive_soi_meme:"C'est votre propre compte.",ive_trop_d_invitations:"20 invitations par jour au plus : réessayez demain.",ive_muet:"Vous ne pouvez pas inviter pour l'instant.",
  pa_load:"Ouverture de la partie…",pa_gone:"Cette partie n'existe pas, ou elle est privée."},
 en:{sl_tabJouer:"Play",sl_tabObs:"Watch",sl_ai:"Against the computer, no account needed",sl_create:"Create a table",sl_waitNone2:"No table is waiting for an opponent right now.",sl_liveNone2:"No game in progress right now.",
  sl_doneT:"Finished games",sl_fJeu:"Game",sl_fJoueur:"Player",sl_fJoueurPh:"Start of the name",sl_more:"Older ones",sl_doneNone2:"No finished game matches.",sl_review:"Review",sl_invReprise:"{n} invites you to resume your game",sl_online:"online",sl_allSee:"See all ({n})",sl_salleAll:"The whole lobby →",
  sl_title:"Lobby",sl_lede:"The site's public tables, live: sit at a table waiting for an opponent, watch a game, replay a finished one.",
  sl_mtable:"table {k} / {n}",sl_mgames:"{n} games",sl_invMatch:"{n} invites you to a Mochalunt match",sl_invMatchW:"{n} invites you to follow a Mochalunt match",
  jo_matchs:"Mochalunt matches",jo_mscore:"score {x} – {y}",jo_mdone:"match over",jo_mclosed:"match closed",jo_mlive:"in progress",jo_review:"Review",jo_follow:"Follow",
  sl_all:"All games",sl_filter:"Game",sl_home:"← Games",sl_salle:"Main lobby",sl_compte:"My account",sl_inv:"Invitations",sl_mine:"My games in progress and adjourned",
  sl_wait:"Tables waiting for an opponent",sl_live:"Games in progress",sl_done:"Games finished in the last hour",
  sl_waitNone:"No table is waiting for an opponent.",sl_liveNone:"No game in progress.",sl_doneNone:"No game finished in the last hour.",
  sl_sit:"Sit down",sl_watch:"Watch",sl_an:"Analyse",sl_resume:"Resume",sl_open:"Open",sl_accept:"Accept",sl_decline:"Decline",sl_block:"No more from {n}",
  sl_blockQ:"Stop receiving invitations from {n}? (This can be undone in « My account ».)",
  sl_invJouer:"{n} invites you to play",sl_invRegarder:"{n} invites you to watch a game",sl_invAnalyse:"{n} invites you to a table of analysis",
  sl_since:"for {t}",sl_ago:"{t} ago",sl_min:"{m} min",sl_h:"{h} h",sl_now:"just now",sl_moves:"{n} moves",sl_move1:"1 move",sl_spect:"{n} spectators",sl_spect1:"1 spectator",
  sl_noclock:"no clock",sl_tc:"{m} min + {s} s",sl_vs:"against {n}",sl_alone:"alone at the table",sl_adj:"adjourned",sl_waiting:"waiting",sl_private:"private",
  sl_wins:"{n} wins",sl_draw:"draw",sl_noName:"deleted account",sl_why_resign:"resignation",sl_why_time:"on time",sl_why_agree:"by agreement",sl_why_claim:"win claimed",
  sl_why_abandon:"closed after 7 days",sl_why_efface:"account deleted",
  sl_conn:"Connecting to the game server…",sl_down:"Game server unavailable. Trying again…",sl_none:"No game server at this address.",
  sl_as:"Signed in: {n}",sl_out:"Not signed in.",sl_signin:"Sign in",sl_needAcct:"Sign in to see your invitations and your adjourned games.",
  sl_err:"Refused by the server ({e}).",sl_gone:"This table no longer exists.",
  jo_title:"Player",jo_find:"See the page of",jo_go:"See",jo_none:"No account has this name.",jo_since:"Account created on {d}.",jo_public:"{n} public games.",jo_public1:"1 public game.",jo_public0:"No public game.",
  jo_live:"In progress",jo_games:"Games",jo_gamesNone:"No game kept yet.",jo_more:"Older games",jo_privNote:"A private game is visible only to its two players.",
  jo_mine:"This is your page.",jo_admin:"Administer this account ›",
  mt_title:"Mochalunt",mt_wip:"Under construction.",co_title:"My account",co_lede:"Your account for playing online: name, email, password, invitations, deletion.",
  co_signin:"Sign in",co_create:"Create an account",co_nom:"Name",co_mdp:"Password",co_mail:"Email (optional)",
  co_mailTxt:"The email is only used to recover the account: without it, a forgotten password loses the account.",co_nomTxt:"3 to 24 characters: letters, digits, hyphen. The name the others see.",
  co_goLogin:"Sign in",co_goCreate:"Create the account",co_toCreate:"No account yet? Create one",co_toLogin:"Already have an account? Sign in",co_forgot:"Forgot your password?",
  co_forgotNom:"First write the account's name (or its email).",co_forgotSent:"If this account has an email, a link has just been sent to it (valid for one hour).",
  co_as:"Signed in: {n}",co_out:"Sign out",co_page:"My player page",co_data:"What the site keeps (« Data » page)",
  co_renameT:"Change name",co_renameTxt:"Possible once every 3 months; the former name stays reserved for 3 months. Changing only capitals or accents: at any time.",co_newNom:"New name",co_renameGo:"Change name",
  co_renamed:"Your name is now {n}.",co_mailT:"Email",co_mailNow:"Confirmed email: {m}",co_mailWait:"Awaiting confirmation: {m}. Open the link in the email just sent (valid for 24 h).",co_mailResend:"Resend the email",co_mailSent:"Confirmation email sent again.",coe_trop_d_envois:"5 confirmation emails a day at most: try again tomorrow.",coe_rien_a_confirmer:"This address is already confirmed.",co_mailNone:"No email: a forgotten password would lose the account.",co_newMail:"New email",
  co_mdpNow:"Current password",co_mailGo:"Update my email",co_mailDel:"Remove my email",co_mailDelQ:"Remove your email? A forgotten password will then lose the account.",co_mailEmpty:"Type the new address.",co_mailGone:"Email removed.",co_mailDone:"A confirmation email has just been sent to this address.",co_mdpT:"Password",co_newMdp:"New password (8 characters at least)",co_mdpGo:"Change the password",co_mdpDone:"Password changed.",
  co_blockT:"Invitations",co_blockTxt:"You no longer receive invitations from these accounts:",co_blockNone:"You receive invitations from every account.",co_unblock:"Receive them again",
  co_blockAdd:"Stop receiving invitations from",co_blockGo:"Block",
  co_delT:"Delete my account",co_delTxt:"Name, email, password and messages are deleted. Your games stay with your opponents, under « deleted account ». This cannot be undone.",
  co_delGo:"Delete my account for good",co_delQ:"Delete your account {n}? This cannot be undone.",co_deleted:"Your account is deleted.",
  coe_vide:"Write the name and the password.",coe_identifiants:"Wrong name or password.",coe_nom_invalide:"Name refused: 3 to 24 characters, letters, digits or hyphen.",coe_nom_pris:"This name is already taken.",
  coe_nom_recent:"You changed your name recently: next change possible on {d}.",coe_mdp_court:"Password too short: 8 characters at least.",coe_mdp_long:"Password too long.",
  coe_email_invalide:"Invalid email address.",coe_trop_de_comptes:"Too many accounts created from this address: try again in an hour.",coe_attente:"Too many failed attempts: try again in {m} min.",
  coe_bloque:"This account is blocked.",coe_reseau:"The game server is not answering.",coe_compte_inconnu:"No account has this name.",coe_soi_meme:"This is your own account.",coe_autre:"Refused by the server ({e}).",
  iv_label:"Invite an account",iv_go:"Invite",iv_sent:"Invitation sent to {n}.",iv_txt:"It waits in their invitations, on the site.",
  ive_compte_inconnu:"No account has this name.",ive_soi_meme:"This is your own account.",ive_trop_d_invitations:"20 invitations a day at most: try again tomorrow.",ive_muet:"You cannot invite for now.",
  pa_load:"Opening the game…",pa_gone:"This game does not exist, or it is private."},
 es:{sl_tabJouer:"Jugar",sl_tabObs:"Observar",sl_ai:"Contra el ordenador, sin cuenta",sl_create:"Crear una mesa",sl_waitNone2:"Ninguna mesa espera a un adversario por ahora.",sl_liveNone2:"Ninguna partida en curso por ahora.",
  sl_doneT:"Partidas terminadas",sl_fJeu:"Juego",sl_fJoueur:"Jugador",sl_fJoueurPh:"Comienzo del nombre",sl_more:"Más antiguas",sl_doneNone2:"Ninguna partida terminada coincide.",sl_review:"Revisar",sl_invReprise:"{n} te invita a reanudar vuestra partida",sl_online:"en línea",sl_allSee:"Ver todo ({n})",sl_salleAll:"Toda la sala →",
  sl_title:"Sala",sl_lede:"Las mesas públicas del sitio, en directo: sentarse en una mesa que espera, observar una partida, volver a ver una partida terminada.",
  sl_mtable:"mesa {k} / {n}",sl_mgames:"{n} juegos",sl_invMatch:"{n} te invita a un encuentro Mochalunt",sl_invMatchW:"{n} te invita a seguir un encuentro Mochalunt",
  jo_matchs:"Encuentros Mochalunt",jo_mscore:"marcador {x} – {y}",jo_mdone:"encuentro terminado",jo_mclosed:"encuentro cerrado",jo_mlive:"en curso",jo_review:"Revisar",jo_follow:"Seguir",
  sl_all:"Todos los juegos",sl_filter:"Juego",sl_home:"← Juegos",sl_salle:"Sala común",sl_compte:"Mi cuenta",sl_inv:"Invitaciones",sl_mine:"Mis partidas en curso y aplazadas",
  sl_wait:"Mesas que esperan a un adversario",sl_live:"Partidas en curso",sl_done:"Partidas terminadas en la última hora",
  sl_waitNone:"Ninguna mesa espera a un adversario.",sl_liveNone:"Ninguna partida en curso.",sl_doneNone:"Ninguna partida terminada en la última hora.",
  sl_sit:"Sentarse",sl_watch:"Observar",sl_an:"Analizar",sl_resume:"Reanudar",sl_open:"Abrir",sl_accept:"Aceptar",sl_decline:"Rechazar",sl_block:"No recibir más de {n}",
  sl_blockQ:"¿Dejar de recibir invitaciones de {n}? (Se puede deshacer en « Mi cuenta ».)",
  sl_invJouer:"{n} te invita a jugar",sl_invRegarder:"{n} te invita a observar una partida",sl_invAnalyse:"{n} te invita a una mesa de análisis",
  sl_since:"desde hace {t}",sl_ago:"hace {t}",sl_min:"{m} min",sl_h:"{h} h",sl_now:"ahora mismo",sl_moves:"{n} jugadas",sl_move1:"1 jugada",sl_spect:"{n} espectadores",sl_spect1:"1 espectador",
  sl_noclock:"sin reloj",sl_tc:"{m} min + {s} s",sl_vs:"contra {n}",sl_alone:"solo en la mesa",sl_adj:"aplazada",sl_waiting:"en espera",sl_private:"privada",
  sl_wins:"gana {n}",sl_draw:"tablas",sl_noName:"cuenta borrada",sl_why_resign:"abandono",sl_why_time:"por tiempo",sl_why_agree:"de común acuerdo",sl_why_claim:"victoria reclamada",
  sl_why_abandon:"cerrada tras 7 días",sl_why_efface:"cuenta borrada",
  sl_conn:"Conectando con el servidor de partidas…",sl_down:"Servidor de partidas no disponible. Reintentando…",sl_none:"No hay servidor de partidas en esta dirección.",
  sl_as:"Sesión iniciada: {n}",sl_out:"Sin sesión iniciada.",sl_signin:"Iniciar sesión",sl_needAcct:"Inicia sesión para ver tus invitaciones y tus partidas aplazadas.",
  sl_err:"Rechazado por el servidor ({e}).",sl_gone:"Esta mesa ya no existe.",
  jo_title:"Jugador",jo_find:"Ver la página de",jo_go:"Ver",jo_none:"Ninguna cuenta tiene este nombre.",jo_since:"Cuenta creada el {d}.",jo_public:"{n} partidas públicas.",jo_public1:"1 partida pública.",jo_public0:"Ninguna partida pública.",
  jo_live:"En curso",jo_games:"Partidas",jo_gamesNone:"Todavía no hay partidas guardadas.",jo_more:"Partidas más antiguas",jo_privNote:"Una partida privada solo la ven sus dos jugadores.",
  jo_mine:"Es tu página.",jo_admin:"Administrar esta cuenta ›",
  mt_title:"Mochalunt",mt_wip:"En construcción.",co_title:"Mi cuenta",co_lede:"Tu cuenta para jugar en línea: nombre, correo, contraseña, invitaciones, borrado.",
  co_signin:"Iniciar sesión",co_create:"Crear una cuenta",co_nom:"Nombre",co_mdp:"Contraseña",co_mail:"Correo (opcional)",
  co_mailTxt:"El correo solo sirve para recuperar la cuenta: sin él, olvidar la contraseña hace perder la cuenta.",co_nomTxt:"De 3 a 24 caracteres: letras, cifras, guion. Es el nombre que ven los demás.",
  co_goLogin:"Iniciar sesión",co_goCreate:"Crear la cuenta",co_toCreate:"¿Todavía no tienes cuenta? Crear una",co_toLogin:"¿Ya tienes cuenta? Iniciar sesión",co_forgot:"¿Has olvidado la contraseña?",
  co_forgotNom:"Escribe primero el nombre de la cuenta (o su correo).",co_forgotSent:"Si esta cuenta tiene correo, se acaba de enviar un enlace (válido una hora).",
  co_as:"Sesión iniciada: {n}",co_out:"Cerrar sesión",co_page:"Mi página de jugador",co_data:"Lo que guarda el sitio (página « Datos »)",
  co_renameT:"Cambiar de nombre",co_renameTxt:"Posible una vez cada 3 meses; el nombre anterior queda reservado 3 meses. Cambiar solo mayúsculas o acentos: en cualquier momento.",co_newNom:"Nuevo nombre",co_renameGo:"Cambiar de nombre",
  co_renamed:"Tu nombre es ahora {n}.",co_mailT:"Correo",co_mailNow:"Correo confirmado: {m}",co_mailWait:"Pendiente de confirmación: {m}. Abre el enlace del correo que acaba de salir (válido 24 h).",co_mailResend:"Reenviar el correo",co_mailSent:"Correo de confirmación reenviado.",coe_trop_d_envois:"5 correos de confirmación al día como máximo: vuelve a intentarlo mañana.",coe_rien_a_confirmer:"Esta dirección ya está confirmada.",co_mailNone:"Sin correo: olvidar la contraseña haría perder la cuenta.",co_newMail:"Correo nuevo",
  co_mdpNow:"Contraseña actual",co_mailGo:"Actualizar mi correo",co_mailDel:"Quitar mi correo",co_mailDelQ:"¿Quitar tu correo? Olvidar la contraseña hará entonces perder la cuenta.",co_mailEmpty:"Escribe la dirección nueva.",co_mailGone:"Correo quitado.",co_mailDone:"Acaba de salir un correo de confirmación a esta dirección.",co_mdpT:"Contraseña",co_newMdp:"Nueva contraseña (8 caracteres como mínimo)",co_mdpGo:"Cambiar la contraseña",co_mdpDone:"Contraseña cambiada.",
  co_blockT:"Invitaciones",co_blockTxt:"Ya no recibes invitaciones de estas cuentas:",co_blockNone:"Recibes las invitaciones de todas las cuentas.",co_unblock:"Volver a recibirlas",
  co_blockAdd:"Dejar de recibir invitaciones de",co_blockGo:"Bloquear",
  co_delT:"Borrar mi cuenta",co_delTxt:"Se borran el nombre, el correo, la contraseña y los mensajes. Tus partidas quedan para tus adversarios, como « cuenta borrada ». No se puede deshacer.",
  co_delGo:"Borrar mi cuenta definitivamente",co_delQ:"¿Borrar tu cuenta {n}? No se puede deshacer.",co_deleted:"Tu cuenta está borrada.",
  coe_vide:"Escribe el nombre y la contraseña.",coe_identifiants:"Nombre o contraseña incorrectos.",coe_nom_invalide:"Nombre rechazado: de 3 a 24 caracteres, letras, cifras o guion.",coe_nom_pris:"Este nombre ya está cogido.",
  coe_nom_recent:"Has cambiado de nombre hace poco: próximo cambio posible el {d}.",coe_mdp_court:"Contraseña demasiado corta: 8 caracteres como mínimo.",coe_mdp_long:"Contraseña demasiado larga.",
  coe_email_invalide:"Correo no válido.",coe_trop_de_comptes:"Demasiadas cuentas creadas desde esta dirección: vuelve a intentarlo dentro de una hora.",coe_attente:"Demasiados intentos fallidos: vuelve a intentarlo dentro de {m} min.",
  coe_bloque:"Esta cuenta está bloqueada.",coe_reseau:"El servidor de partidas no responde.",coe_compte_inconnu:"Ninguna cuenta tiene este nombre.",coe_soi_meme:"Es tu propia cuenta.",coe_autre:"Rechazado por el servidor ({e}).",
  iv_label:"Invitar a una cuenta",iv_go:"Invitar",iv_sent:"Invitación enviada a {n}.",iv_txt:"Le espera en sus invitaciones, en el sitio.",
  ive_compte_inconnu:"Ninguna cuenta tiene este nombre.",ive_soi_meme:"Es tu propia cuenta.",ive_trop_d_invitations:"20 invitaciones al día como máximo: vuelve a intentarlo mañana.",ive_muet:"No puedes invitar por ahora.",
  pa_load:"Abriendo la partida…",pa_gone:"Esta partida no existe, o es privada."}};
// the page's language (the one the site keeps, games-lang), or the one given
let SLANG=(()=>{try{return JSON.parse(localStorage.getItem('games-lang'));}catch(e){return null;}})()||(l=>l.startsWith('fr')?'fr':l.startsWith('es')?'es':'en')(navigator.language||'fr');
function slTx(k,v,l){const L=SALLE_TXT[l||SLANG]||SALLE_TXT.en;let s=L[k];if(s===undefined)s=SALLE_TXT.en[k];if(s===undefined)return k;
  if(v)s=s.replace(/\{(\w+)\}/g,(m,n)=>v[n]!==undefined?v[n]:m);return s;}
const slGame=id=>Object.values(typeof CODE_GAMES!=='undefined'?CODE_GAMES:{}).find(g=>g.id===id)||{id,n:id,page:id};
const slCode=c=>typeof codeShow==='function'?codeShow(c):c;
const slAge=(ms,l)=>{const m=Math.floor(Math.max(0,ms)/60e3);return m<1?null:m<120?slTx('sl_min',{m},l):slTx('sl_h',{h:Math.floor(m/60)},l);};
const slTc=(tc,l)=>tc?slTx('sl_tc',{m:tc.base/60e3,s:tc.inc/1e3},l):slTx('sl_noclock',null,l);
const slMoves=(n,l)=>n===1?slTx('sl_move1',null,l):slTx('sl_moves',{n},l);
// the end of a game in a line: « Alice gagne (abandon) », « nulle »
function slFin(f,J,l){if(!f)return '';const why=slTx('sl_why_'+f.why,null,l),w=why.startsWith('sl_why_')?'':' ('+why+')';
  if(f.w<0)return slTx('sl_draw',null,l)+w;return slTx('sl_wins',{n:J[f.w]||slTx('sl_noName',null,l)},l)+w;}
// the address of a table or a game, in its game's page
function slHref(quoi,x){const p=slGame(x.jeu).page+'.html';
  if(quoi==='partie')return p+'#partie-'+x.id;
  if(quoi==='assis'||quoi==='mienne')return p+'#join-'+slCode(x.code);
  if(quoi==='inv')return p+'#'+(x.quoi==='jouer'&&String(x.cle).length===7?'join-':'watch-')+slCode(x.cle);
  return p+'#watch-'+slCode(x.wcode);}
const slPlayer=n=>'joueur.html#'+encodeURIComponent(n);
// « Une couleur = un jeu » (refonte, 29.11.2026) : each line that speaks of a game carries its colour (the bar on its
// left) and a piece of its card (img/cartes/, light and dark), as the cards of the home page do (common/cards.css).
// SL_JEUX: GAME.id → the class of its card (c-<k>) and its sentence (the one of its page), in fr, en and es.
const SL_JEUX={arimaa:{k:'arimaa',fr:"Menez votre pièce la plus faible au bout du plateau : pousser, tirer, piéger.",en:"Get your weakest piece to the far side: push, pull, trap.",es:"Lleva tu pieza más débil al otro extremo: empujar, tirar, atrapar."},
  ayu:{k:'ayu',fr:"Des pierres éparpillées partout : rassemblez les vôtres.",en:"Stones scattered everywhere: gather yours.",es:"Piedras dispersas por todas partes: reúne las tuyas."},
  dblk:{k:'dblocks',fr:"Posez vos polyominos coin contre coin, couvrez le plus de cases.",en:"Place your polyominoes corner to corner, cover the most squares.",es:"Coloca tus poliominós esquina con esquina y cubre el mayor número de casillas."},
  gyges:{k:'gyges',fr:"Rebondissez jusqu'au but adverse.",en:"Bounce to the opponent's goal.",es:"Rebota hasta la meta adversaria."},
  pente:{k:'pente',fr:"Cinq alignés, ou dix pierres capturées.",en:"Five in a row, or capture ten.",es:"Cinco en línea, o diez piedras capturadas."},
  pdd:{k:'ponte',fr:"Bâtissez des îles et reliez-les par des ponts.",en:"Build islands and link them with bridges.",es:"Construye islas y únelas con puentes."},
  pylos:{k:'pylos',fr:"Bâtissez la pyramide : qui atteint le sommet gagne.",en:"Build the pyramid: whoever reaches the top wins.",es:"Construye la pirámide: quien llega a la cima gana."},
  quarto:{k:'quarto',fr:"Alignez quatre pièces qui partagent une caractéristique, avec la pièce que l'adversaire vous donne.",en:"Line up four pieces sharing a trait, with the piece your opponent hands you.",es:"Alinea cuatro piezas que compartan una característica, con la pieza que te da el adversario."},
  siam:{k:'siam',fr:"Éléphants contre rhinocéros : poussez un rocher hors du plateau.",en:"Elephants against rhinos: push a rock off the board.",es:"Elefantes contra rinocerontes: empuja una roca fuera del tablero."},
  slither:{k:'slither',fr:"Serpentez jusqu'à relier vos bords.",en:"Slither your way to connection.",es:"Serpentea hasta unir tus bordes."},
  tintas:{k:'tintas',fr:"Un pion commun, sept couleurs : collectez-les.",en:"One shared pawn, seven colours: race to collect a set.",es:"Un peón común, siete colores: colecciónalos."},
  volo:{k:'volo',fr:"Réunissez tous vos oiseaux en une seule nuée.",en:"Gather all your birds into a single flock.",es:"Reúne todos tus pájaros en una sola bandada."},
  zertz:{k:'zertz',fr:"Des billes sur un plateau d'anneaux qui rétrécit : collectez-les.",en:"Marbles on a shrinking board of rings: race to collect a set.",es:"Bolas en un tablero de anillos que se encoge: colecciónalas."},
  mochalunt:{k:'mocha',fr:"Un match en plusieurs jeux, entre deux joueurs.",en:"A match over several games, between two players.",es:"Un match en varios juegos, entre dos jugadores."}};
const slCard=id=>(SL_JEUX[id]||{k:''}).k;
const slPhrase=(id,l)=>{const x=SL_JEUX[id];return x?x[l||SLANG]||x.en:'';};
// the styles of the lists (the page's colours: --bg --ink --muted --line --panel --accent; --live: something live)
(function(){if(typeof document==='undefined'||document.getElementById('slCss'))return;const s=document.createElement('style');s.id='slCss';
  const K=['arimaa','ayu','dblocks','gyges','pente','ponte','pylos','quarto','siam','slither','tintas','volo','zertz'],dk=x=>x;
  const img=d=>K.map(k=>dk(d)+' .tk.c-'+k+' .th{background-image:url(img/cartes/'+k+(d?'-dark':'')+'.svg)}').join('');
  s.textContent='.sl{display:grid;gap:18px}.sl h3{margin:0 0 8px;font-size:.98rem;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.sl h3 a{font-weight:500;font-size:.86rem;color:var(--muted);margin-left:auto;text-decoration:none}.sl h3 a:hover{color:var(--accent)}'+
  '.tks{list-style:none;margin:0;padding:0;display:grid;gap:8px}'+
  '.tk{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px 10px 8px 8px;position:relative;overflow:hidden}'+
  '.tk::before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--gacc,var(--accent))}'+
  '.tk .th{width:46px;height:46px;border-radius:9px;flex:none;margin-left:6px;background:var(--gbg,var(--line)) center/cover no-repeat;box-shadow:inset 0 0 0 1px rgb(0 0 0/.25)}'+
  '.tk .tx{min-width:0;flex:1 1 9rem;display:flex;flex-direction:column;line-height:1.3}.tk .tx b{font-weight:650;overflow-wrap:anywhere}.tk .tx b em{font-style:normal;font-family:"Bricolage Grotesque","Avenir Next","Segoe UI",system-ui,sans-serif;font-weight:800}'+
  '.tk .tx>span{color:var(--muted);font-size:.84rem}.tk .tx .on{color:var(--live,#1f8a57);font-weight:650}'+
  '.tk .ac{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;flex:none;margin-left:auto}.tk .ac button,.tk .ac a{font:inherit;font-size:.86rem;font-weight:600;padding:6px 12px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink);cursor:pointer;text-decoration:none;white-space:nowrap}'+
  '.tk .ac .primary{background:var(--ink);color:var(--bg,var(--panel));border-color:var(--ink)}.tk .ac .ghost{border-color:transparent;color:var(--muted);font-weight:500}'+
  '.tk.inv{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 9%,var(--panel))}'+
  '.tk a.slP{color:inherit;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}.tk a.slP:hover{color:var(--accent)}'+
  '.c-mocha{--gacc:var(--accent)}.tk.c-mocha .th{background:var(--line) url(img/mochalunt-2026.webp) center/cover no-repeat}'+
  '.sl .slNone{color:var(--muted);margin:0;background:var(--panel);border:1px dashed var(--line);border-radius:12px;padding:12px 14px;font-size:.93rem}.sl .slNone a{color:var(--ink);font-weight:600}'+
  '@media (max-width:640px){.tk{gap:10px}.tk.inv{flex-wrap:wrap}.tk.inv .tx{flex:1 1 60%}.tk.inv .ac{flex-basis:100%}.tk .ac button,.tk .ac a{padding:7px 10px}}'+
  img('')+'@media (prefers-color-scheme:dark){'+img(':root:not([data-theme="light"])')+':root:not([data-theme="light"]) .tk .th{box-shadow:inset 0 0 0 1px rgb(255 255 255/.25)}}'+img(':root[data-theme="dark"]')+':root[data-theme="dark"] .tk .th{box-shadow:inset 0 0 0 1px rgb(255 255 255/.25)}';
  (document.head||document.documentElement).appendChild(s);})();
// one line: {jeu, title (text or function(b)), sub (texts or nodes), btns [{label, primary, on | href}], cls}
function slLine(ul,x){const mk=(tg,cls,par)=>{const e=document.createElement(tg);if(cls)e.className=cls;if(par)par.appendChild(e);return e;};
  const li=mk('li','tk'+(slCard(x.jeu)?' c-'+slCard(x.jeu):'')+(x.cls?' '+x.cls:''),ul);mk('span','th',li);const tx=mk('span','tx',li),b=mk('b','',tx);
  if(typeof x.title==='function')x.title(b);else b.textContent=x.title;const sp=mk('span','',tx);
  (x.sub||[]).filter(Boolean).forEach((v,k)=>{if(k)sp.append(' · ');if(typeof v==='string')sp.append(v);else sp.appendChild(v);});
  const ac=mk('span','ac',li);for(const y of x.btns||[]){const e=mk(y.href?'a':'button',y.primary?'primary':y.ghost?'ghost':'',ac);e.textContent=y.label;if(y.href)e.href=y.href;else{e.type='button';e.onclick=y.on;}}
  return li;}
// the game's name, as the title of a line begins: « Volo · »
function slGameTitle(b,id){const e=document.createElement('em');e.textContent=slGame(id).n;b.appendChild(e);}
// the lists; d = {salle, invitations}; o = {lang, jeu (a game's page: that game only, its name left out), part ('jouer':
// invitations, mine, waiting tables · 'observer': games in progress, finished in the hour · none: all), go(quoi, x),
// inv(op, x), now (the server's time now), rules(x), none (a sentence where an empty list needs one: 'jouer' and
// 'observer'), create (the « Créer une table » of an empty Jouer)}. Returns the number of lines drawn.
function salleDessin(box,d,o){o=o||{};const l=o.lang||SLANG,s=d&&d.salle,now=o.now||Date.now(),one=!!o.jeu,P=o.part||'';
  const mk=(tg,cls,txt,par)=>{const e=document.createElement(tg);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(par)par.appendChild(e);return e;};
  const go=(quoi,x)=>o.go?o.go(quoi,x):(location.href=slHref(quoi,x));
  // a player's name, linked to their page
  const who=(n,par)=>{if(!n){mk('span','',slTx('sl_noName',null,l),par);return;}const a=mk('a','slP',n,par);a.href=slPlayer(n);};
  const names=(J,par)=>{who(J[0],par);par.append(' – ');who(J[1],par);};
  const head=(b,x)=>{if(!one){slGameTitle(b,x.jeu);b.append(' · ');}};
  let N=0;
  const sec=(k,L,f,cls,none)=>{if(!L.length&&!none)return;const w=mk('section',cls||'','',box);mk('h3','',slTx(k,null,l),w);
    if(!L.length){const p=mk('p','slNone',slTx(none,null,l),w);if(none==='sl_waitNone2'&&o.create){p.append(' ');const a=mk('a','',slTx('sl_create',null,l),p);a.href='#';a.onclick=e=>{e.preventDefault();o.create();};}return;}
    const ul=mk('ul','tks','',w);for(const x of L){f(ul,x);N++;}};
  box.textContent='';box.classList.add('sl');
  const ago=t=>slAge(now-t,l)?slTx('sl_ago',{t:slAge(now-t,l)},l):slTx('sl_now',null,l);
  const mo=x=>x.jeu==='mochalunt';   // a Mochalunt match (step 8): its table and score, not its moves
  if(P!=='observer'){
    // invitations (a signed-in account)
    const inv=(d&&d.invitations)||[];
    sec('sl_inv',inv,(ul,x)=>slLine(ul,{jeu:x.jeu,cls:'inv',title:b=>{b.textContent=slTx(mo(x)?(x.quoi==='jouer'?'sl_invMatch':'sl_invMatchW'):x.reprise?'sl_invReprise':x.quoi==='jouer'?'sl_invJouer':x.quoi==='analyse'?'sl_invAnalyse':'sl_invRegarder',{n:x.de},l);},
      sub:[slGame(x.jeu).n,ago(x.a)],
      btns:[{label:slTx('sl_accept',null,l),primary:true,on:()=>o.inv&&o.inv('oui',x)},{label:slTx('sl_decline',null,l),on:()=>o.inv&&o.inv('non',x)},
       {label:slTx('sl_block',{n:x.de},l),ghost:true,on:()=>{if(confirm(slTx('sl_blockQ',{n:x.de},l))&&o.inv)o.inv('bloquer',x);}}]}));
    if(!s)return N;
    // my tables (an account), private ones too; those whose opponent is online first
    const M=(s.miennes||[]).filter(x=>!one||x.jeu===o.jeu).sort((a,b)=>(b.enLigne?1:0)-(a.enLigne?1:0)||(b.maj||0)-(a.maj||0));
    sec('sl_mine',M,(ul,x)=>slLine(ul,{jeu:x.jeu,title:b=>{head(b,x);b.append(x.adversaire?slTx('sl_vs',{n:x.adversaire},l):slTx('sl_alone',null,l));},
      sub:[x.enLigne?mk('span','on',slTx('sl_online',null,l)):null,x.phase==='attente'?slTx('sl_waiting',null,l):x.ajournee?slTx('sl_adj',null,l):mo(x)?slTx('sl_mtable',{k:x.table,n:x.n},l):slMoves(x.coups,l),mo(x)?'':slTc(x.tc,l),x.prive?slTx('sl_private',null,l):''],
      btns:[{label:slTx('sl_resume',null,l),primary:true,on:()=>go('mienne',x)}]}));
    // the waiting tables, without my own (already in « Mes parties », with « Reprendre »)
    const mine=new Set((s.miennes||[]).map(x=>x.code).filter(Boolean)),me=typeof WH!=='undefined'&&WH.state.compte?WH.state.compte.nom:'';
    sec('sl_wait',(s.attente||[]).filter(x=>!mine.has(x.code)&&!(me&&x.createur===me)),(ul,x)=>slLine(ul,{jeu:x.jeu,title:b=>{head(b,x);who(x.createur,b);},
      sub:[mo(x)?slTx('sl_mgames',{n:x.n},l):o.rules?o.rules(x):'',mo(x)?'':slTc(x.tc,l),slAge(now-x.depuis,l)?slTx('sl_since',{t:slAge(now-x.depuis,l)},l):slTx('sl_now',null,l)],
      btns:[{label:slTx('sl_sit',null,l),primary:true,on:()=>go('assis',x)}]}),'',P==='jouer'?'sl_waitNone2':null);}
  if(!s)return N;
  if(P!=='jouer'){
    sec('sl_live',s.enCours||[],(ul,x)=>slLine(ul,{jeu:x.jeu,title:b=>{head(b,x);names(x.joueurs,b);},
      sub:[mo(x)?slTx('sl_mtable',{k:x.table,n:x.n},l):slMoves(x.coups,l),slTc(x.tc,l),x.spectateurs?(x.spectateurs===1?slTx('sl_spect1',null,l):slTx('sl_spect',{n:x.spectateurs},l)):''],
      btns:[{label:slTx(mo(x)?'jo_follow':'sl_watch',null,l),primary:true,on:()=>go('regarder',x)}]}),'',P==='observer'?'sl_liveNone2':null);
    if(!o.noDone)sec('sl_done',s.finies||[],(ul,x)=>slLine(ul,{jeu:x.jeu,title:b=>{head(b,x);names(x.joueurs,b);},
      sub:[slFin(x.fin,x.joueurs,l),slMoves(x.coups,l),ago(x.finA)],
      btns:[{label:slTx('sl_review',null,l),primary:true,on:()=>go(x.wcode?'regarder':'partie',x)}]}));}
  return N;}
// a finished game (the search of Observer, a player's page): the same line
function slFinie(ul,x,o){o=o||{};const l=o.lang||SLANG,now=o.now||Date.now(),a=slAge(now-x.finA,l);
  return slLine(ul,{jeu:x.jeu,title:b=>{slGameTitle(b,x.jeu);b.append(' · ');const w=n=>{if(!n){b.append(slTx('sl_noName',null,l));return;}const e=document.createElement('a');e.className='slP';e.textContent=n;e.href=slPlayer(n);b.appendChild(e);};w(x.joueurs[0]);b.append(' – ');w(x.joueurs[1]);},
    sub:[slFin(x.fin,x.joueurs,l),slMoves(x.coups,l),now-x.finA<864e5?(a?slTx('sl_ago',{t:a},l):slTx('sl_now',null,l)):new Date(x.finA).toLocaleDateString(l==='fr'?'fr-FR':l==='es'?'es-ES':'en-GB',{day:'numeric',month:'short',year:new Date(x.finA).getFullYear()!==new Date().getFullYear()?'numeric':undefined})],
    btns:[{label:slTx('sl_review',null,l),primary:true,href:slHref(x.wcode?'regarder':'partie',x)}]});}

// ---------- the connection of the pages without a game ----------
const WAYA=(()=>{const o={url:'',block:false};
  try{if(typeof WebSocket==='undefined'||!/^https?:$/.test(location.protocol))return o;
    const h=String(location.hostname||'').toLowerCase(),loc=h==='localhost'||h==='127.0.0.1'||h==='[::1]'||h.endsWith('.localhost');
    let u=h==='waya.games'||h==='www.waya.games'?'https://serveur.waya.games':h==='beta.waya.games'||h==='test.waya.games'||loc?'https://essai.serveur.waya.games':'';
    if(loc){const q=new URLSearchParams(location.search).get('serveur');if(q!==null){if(/^https?:\/\/[\w.:\[\]-]+$/.test(q))localStorage.setItem('waya-serveur',JSON.stringify(q));else localStorage.removeItem('waya-serveur');}
      let x='';try{x=JSON.parse(localStorage.getItem('waya-serveur'))||'';}catch(e){}if(x)u=x;}
    o.url=u.replace(/\/+$/,'');o.block=/[?&]noserveur(=|&|$)/.test(location.search)||/[?&]noserveur(=|&|$)/.test(window.parent!==window?(()=>{try{return window.parent.location.search;}catch(e){return '';}})():'');}catch(e){}
  return o;})();
WAYA.get=k=>{try{const v=localStorage.getItem(k);return v===null?null:JSON.parse(v);}catch(e){return null;}};
WAYA.set=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
WAYA.jeton=()=>WAYA.get('waya-jeton')||'';
// HTTP: {ok:false, erreur:'reseau'} when the server does not answer
WAYA.post=(p,b)=>{if(WAYA.block||!WAYA.url)return Promise.resolve({ok:false,erreur:'reseau'});const h={'Content-Type':'application/json'},j=WAYA.jeton();if(j)h.Authorization='Bearer '+j;
  return fetch(WAYA.url+p,{method:'POST',headers:h,body:JSON.stringify(b||{})}).then(r=>r.json().catch(()=>({ok:false,erreur:'serveur'}))).catch(()=>({ok:false,erreur:'reseau'}));};
// the WebSocket: o.on(message), o.state('conn'|'on'|'down'), o.hello() (after each bonjour: subscribe again…); tries
// again by itself (0.5 s, then up to 5 s). Returns {ask(d) → Promise of the answer, send(d), hello() (bonjour again)}
WAYA.connect=function(op){const X={ws:null,st:'off',n:0,cb:{},k:0,ecart:0,compte:null};
  const raw=d=>{try{if(X.ws&&X.ws.readyState===1){X.ws.send(JSON.stringify(d));return true;}}catch(e){}return false;};
  const lost=ws=>{if(ws&&X.ws!==ws)return;X.ws=null;X.st='down';for(const k of Object.keys(X.cb)){const c=X.cb[k];delete X.cb[k];clearTimeout(c.to);c.res({t:'erreur',erreur:'reseau'});}
    op.state&&op.state('down');setTimeout(open,Math.min(5000,500*2**Math.min(X.k++,4)));};
  function open(){if(!WAYA.url){op.state&&op.state('none');return;}if(WAYA.block){X.st='down';op.state&&op.state('down');setTimeout(open,5000);return;}
    let ws;try{ws=new WebSocket(WAYA.url.replace(/^http/,'ws')+'/ws');}catch(e){lost(null);return;}X.ws=ws;if(X.st!=='down')op.state&&op.state('conn');
    ws.onopen=()=>raw({t:'bonjour',v:1,jeton:WAYA.jeton()||undefined});
    ws.onmessage=e=>{if(X.ws!==ws)return;let d;try{d=JSON.parse(e.data);}catch(x){return;}if(typeof d.heure==='number')X.ecart=d.heure-Date.now();
      if(d.ref!==undefined&&X.cb[d.ref]){const c=X.cb[d.ref];delete X.cb[d.ref];clearTimeout(c.to);c.res(d);if(d.t==='ok'||d.t==='erreur'&&d.quoi!=='bonjour')return;}
      if(typeof WH!=='undefined'){if(d.t==='bonjour'||d.t==='compte')WH.compte(d.compte||null);else if(d.t==='invitations')WH.inv((d.liste||[]).length);else if(d.t==='ferme')WH.compte(null);
        else if(d.t==='salle'&&!d.jeu&&Array.isArray(d.attente)){const me=WH.state.compte&&WH.state.compte.nom;WH.counts(d.attente.filter(x=>x.createur!==me&&x.jeu!=='mochalunt').length,(d.enCours||[]).filter(x=>!me||!(x.joueurs||[]).includes(me)).length);}}   // the common header (common/entete.js)
      if(d.t==='bonjour'){X.st='on';X.k=0;X.compte=d.compte||null;if(d.compte)WAYA.set('waya-compte',{id:d.compte.id,nom:d.compte.nom});else WAYA.set('waya-compte',null);op.state&&op.state('on');op.hello&&op.hello(d);return;}
      if(d.t==='erreur'&&d.quoi==='bonjour'&&d.erreur==='non_connecte'){WAYA.set('waya-jeton',null);WAYA.set('waya-compte',null);}
      if(d.t==='ferme'){WAYA.set('waya-jeton',null);WAYA.set('waya-compte',null);}
      if(d.t==='compte'){X.compte=d.compte;}
      op.on&&op.on(d);};
    ws.onclose=()=>lost(ws);ws.onerror=()=>{};}
  X.ask=d=>new Promise(res=>{if(X.st!=='on'){res({t:'erreur',erreur:'reseau'});return;}const ref='w'+(++X.n);X.cb[ref]={res,to:setTimeout(()=>{if(X.cb[ref]){delete X.cb[ref];res({t:'erreur',erreur:'delai'});}},10000)};
    if(!raw({...d,ref})){clearTimeout(X.cb[ref].to);delete X.cb[ref];res({t:'erreur',erreur:'reseau'});}});
  X.send=raw;X.hello=()=>raw({t:'bonjour',v:1,jeton:WAYA.jeton()||undefined});
  X.now=()=>Date.now()+X.ecart;
  open();return X;};
// the header of the pages without a game: language menu (theme.js adds the theme button), the texts in [data-st]
function slHeader(onLang){document.querySelectorAll('[data-lang]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.lang===SLANG));
  b.onclick=()=>{SLANG=b.dataset.lang;WAYA.set('games-lang',SLANG);WAYA.set('volo-lang',SLANG);slStatic();onLang&&onLang();};});slStatic();}
function slStatic(){document.documentElement.lang=SLANG;document.querySelectorAll('[data-st]').forEach(e=>{e.textContent=slTx(e.dataset.st);});
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===SLANG)));}
