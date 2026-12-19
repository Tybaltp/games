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
  sl_noclock:"sans pendule",sl_aiWho:"Ordinateur, niveau {n}",sl_tc:"{m} min + {s} s",sl_vs:"contre {n}",sl_alone:"seul à la table",sl_adj:"ajournée",sl_waiting:"en attente",sl_private:"privée",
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
  mt_title:"Mochalunt",co_title:"Mon compte",co_lede:"Votre compte de joueur en ligne : nom, e-mail, mot de passe, invitations, effacement.",
  co_signin:"Se connecter",co_create:"Créer un compte",co_nom:"Nom",co_nomMail:"Nom ou e-mail",co_mdp:"Mot de passe",co_mail:"E-mail (facultatif)",
  co_mailTxt:"L'e-mail sert seulement à retrouver le compte : sans lui, un mot de passe oublié fait perdre le compte.",co_nomTxt:"3 à 24 caractères : lettres, chiffres, tiret, espaces. C'est le nom que les autres voient.",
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
  coe_vide:"Écrivez le nom et le mot de passe.",coe_identifiants:"Nom, e-mail ou mot de passe incorrect.",coe_nom_invalide:"Nom refusé : 3 à 24 caractères, lettres, chiffres, tiret ou espaces.",coe_nom_pris:"Ce nom est déjà pris.",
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
  sl_noclock:"no clock",sl_aiWho:"Computer, level {n}",sl_tc:"{m} min + {s} s",sl_vs:"against {n}",sl_alone:"alone at the table",sl_adj:"adjourned",sl_waiting:"waiting",sl_private:"private",
  sl_wins:"{n} wins",sl_draw:"draw",sl_noName:"deleted account",sl_why_resign:"resignation",sl_why_time:"on time",sl_why_agree:"by agreement",sl_why_claim:"win claimed",
  sl_why_abandon:"closed after 7 days",sl_why_efface:"account deleted",
  sl_conn:"Connecting to the game server…",sl_down:"Game server unavailable. Trying again…",sl_none:"No game server at this address.",
  sl_as:"Signed in: {n}",sl_out:"Not signed in.",sl_signin:"Sign in",sl_needAcct:"Sign in to see your invitations and your adjourned games.",
  sl_err:"Refused by the server ({e}).",sl_gone:"This table no longer exists.",
  jo_title:"Player",jo_find:"See the page of",jo_go:"See",jo_none:"No account has this name.",jo_since:"Account created on {d}.",jo_public:"{n} public games.",jo_public1:"1 public game.",jo_public0:"No public game.",
  jo_live:"In progress",jo_games:"Games",jo_gamesNone:"No game kept yet.",jo_more:"Older games",jo_privNote:"A private game is visible only to its two players.",
  jo_mine:"This is your page.",jo_admin:"Administer this account ›",
  mt_title:"Mochalunt",co_title:"My account",co_lede:"Your account for playing online: name, email, password, invitations, deletion.",
  co_signin:"Sign in",co_create:"Create an account",co_nom:"Name",co_nomMail:"Name or email",co_mdp:"Password",co_mail:"Email (optional)",
  co_mailTxt:"The email is only used to recover the account: without it, a forgotten password loses the account.",co_nomTxt:"3 to 24 characters: letters, digits, hyphen, spaces. The name the others see.",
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
  coe_vide:"Write the name and the password.",coe_identifiants:"Wrong name, email or password.",coe_nom_invalide:"Name refused: 3 to 24 characters, letters, digits, hyphen or spaces.",coe_nom_pris:"This name is already taken.",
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
  sl_noclock:"sin reloj",sl_aiWho:"Ordenador, nivel {n}",sl_tc:"{m} min + {s} s",sl_vs:"contra {n}",sl_alone:"solo en la mesa",sl_adj:"aplazada",sl_waiting:"en espera",sl_private:"privada",
  sl_wins:"gana {n}",sl_draw:"tablas",sl_noName:"cuenta borrada",sl_why_resign:"abandono",sl_why_time:"por tiempo",sl_why_agree:"de común acuerdo",sl_why_claim:"victoria reclamada",
  sl_why_abandon:"cerrada tras 7 días",sl_why_efface:"cuenta borrada",
  sl_conn:"Conectando con el servidor de partidas…",sl_down:"Servidor de partidas no disponible. Reintentando…",sl_none:"No hay servidor de partidas en esta dirección.",
  sl_as:"Sesión iniciada: {n}",sl_out:"Sin sesión iniciada.",sl_signin:"Iniciar sesión",sl_needAcct:"Inicia sesión para ver tus invitaciones y tus partidas aplazadas.",
  sl_err:"Rechazado por el servidor ({e}).",sl_gone:"Esta mesa ya no existe.",
  jo_title:"Jugador",jo_find:"Ver la página de",jo_go:"Ver",jo_none:"Ninguna cuenta tiene este nombre.",jo_since:"Cuenta creada el {d}.",jo_public:"{n} partidas públicas.",jo_public1:"1 partida pública.",jo_public0:"Ninguna partida pública.",
  jo_live:"En curso",jo_games:"Partidas",jo_gamesNone:"Todavía no hay partidas guardadas.",jo_more:"Partidas más antiguas",jo_privNote:"Una partida privada solo la ven sus dos jugadores.",
  jo_mine:"Es tu página.",jo_admin:"Administrar esta cuenta ›",
  mt_title:"Mochalunt",co_title:"Mi cuenta",co_lede:"Tu cuenta para jugar en línea: nombre, correo, contraseña, invitaciones, borrado.",
  co_signin:"Iniciar sesión",co_create:"Crear una cuenta",co_nom:"Nombre",co_nomMail:"Nombre o correo",co_mdp:"Contraseña",co_mail:"Correo (opcional)",
  co_mailTxt:"El correo solo sirve para recuperar la cuenta: sin él, olvidar la contraseña hace perder la cuenta.",co_nomTxt:"De 3 a 24 caracteres: letras, cifras, guion, espacios. Es el nombre que ven los demás.",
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
  coe_vide:"Escribe el nombre y la contraseña.",coe_identifiants:"Nombre, correo o contraseña incorrectos.",coe_nom_invalide:"Nombre rechazado: de 3 a 24 caracteres, letras, cifras, guion o espacios.",coe_nom_pris:"Este nombre ya está cogido.",
  coe_nom_recent:"Has cambiado de nombre hace poco: próximo cambio posible el {d}.",coe_mdp_court:"Contraseña demasiado corta: 8 caracteres como mínimo.",coe_mdp_long:"Contraseña demasiado larga.",
  coe_email_invalide:"Correo no válido.",coe_trop_de_comptes:"Demasiadas cuentas creadas desde esta dirección: vuelve a intentarlo dentro de una hora.",coe_attente:"Demasiados intentos fallidos: vuelve a intentarlo dentro de {m} min.",
  coe_bloque:"Esta cuenta está bloqueada.",coe_reseau:"El servidor de partidas no responde.",coe_compte_inconnu:"Ninguna cuenta tiene este nombre.",coe_soi_meme:"Es tu propia cuenta.",coe_autre:"Rechazado por el servidor ({e}).",
  iv_label:"Invitar a una cuenta",iv_go:"Invitar",iv_sent:"Invitación enviada a {n}.",iv_txt:"Le espera en sus invitaciones, en el sitio.",
  ive_compte_inconnu:"Ninguna cuenta tiene este nombre.",ive_soi_meme:"Es tu propia cuenta.",ive_trop_d_invitations:"20 invitaciones al día como máximo: vuelve a intentarlo mañana.",ive_muet:"No puedes invitar por ahora.",
  pa_load:"Abriendo la partida…",pa_gone:"Esta partida no existe, o es privada."}};
// Mochalunt (MOCHALUNT.md § 5 ; étape M4) : la page du tournoi (match.html), la coquille (mochalunt.html), les lignes des
// listes. fr : vouvoiement ; es : tutoiement. Les noms d'équipes et de joueurs restent tels que saisis.
Object.assign(SALLE_TXT.fr,{mt_lede:"Créez, rejoignez et revoyez les matchs du tournoi Mochalunt.",mt_new:"Créer un match",mt_test:"Match de test",mt_testTag:"test",
  mt_ongoing:"Mes matchs en cours",mt_waiting:"Matchs qui attendent un adversaire",mt_done:"Mes matchs finis",mt_rounds:"Les rondes",mt_roundsTxt:"Le programme, les rencontres et les matchs de chaque ronde, ouverts à tous.",
  mt_round:"Ronde {r}",mt_roundL:"Ronde",mt_comp:"Compétition",mt_team:"Par équipe",mt_indiv:"Individuel — {c}",mt_pairing:"Rencontre",mt_board:"Table n°",mt_boardN:"Table {k}",
  mt_players:"Joueurs",mt_iam:"Vous êtes",mt_excl:"Jeu retiré",mt_free:"Options laissées libres",mt_sheet:"Fiche du match",mt_ok:"Valider",mt_change:"Proposer des changements",
  mt_sheetWait:"En attente de l'accord de {n} sur la fiche.",mt_fifth:"Jouer le 5e jeu quand même ?",mt_delete:"Supprimer le match",mt_taken:"déjà créé",mt_takenB:"Table {k} : déjà créé",
  mt_asIs:"terminé en l'état",mt_forfeit:"forfait",mt_extra:"({g} : {x}–{y})",mt_named:"vainqueur désigné : {n}",mt_tooMany:"Vous avez déjà le nombre de matchs permis dans cette ronde.",
  mt_join:"Rejoindre",mt_watch:"Observer",mt_review:"Revoir",mt_resume:"Reprendre",mt_more:"Plus anciens",mt_none:"Aucun pour l'instant.",
  mt_signin:"Connectez-vous pour créer ou rejoindre un match.",mt_signinB:"Se connecter",mt_noRound:"Aucune ronde n'est ouverte pour l'instant.",mt_noPublic:"Aucune ronde n'est publiée pour l'instant.",
  mt_prog:"Le programme",mt_j1:"Joueur 1 du match : {n}.",mt_j1Hint:"Le joueur 1 choisit sa place aux tables {a} ; l'autre aux tables {b}.",mt_and:" et ",mt_create:"Créer le match",mt_choose:"— choisir —",
  mt_yes:"oui",mt_no:"non",mt_proposed:"proposé",mt_fixedT:"Règles fixées",mt_def:"règles par défaut",mt_st_attente:"attend un adversaire",mt_st_fiche:"fiche à valider",mt_st_ajournee:"ajourné",
  mt_st_jeu:"jeu {k} / {n}",mt_st_fini:"fini {s}",mt_pending:"en attente",mt_sheetSt:"fiche",mt_by:"créé par {n}",mt_vs:"contre {n}",mt_tbd:"à jouer",mt_drawn:"nulle",mt_won:"{n} gagne",
  mt_wins:"{n} gagne {s}",mt_tie:"Égalité {s}",mt_sofar:"Score : {a} {s} {b}",mt_resT:"Résultat du match",mt_why_forfait:"forfait",mt_why_ecarte:"jeu écarté",mt_why_factice:"",mt_why_arret:"partie arrêtée",
  mt_facticeT:"Match factice",mt_factice:"Match factice : ce jeu n'existe pas sur le site.",mt_close:"Fermer",mt_gone:"Ce match n'existe plus.",mt_toPage:"Aller à la page Mochalunt",
  mt_testTxt:"Un match de test vérifie une ronde, ouverte ou non : il ne compte pas, il est privé, et se rejoint par son lien, avec un second compte.",
  mt_quit:"Quitter ma place",mt_quitQ:"Quitter votre place dans ce match ? Il attendra un autre adversaire.",mt_deleteQ:"Supprimer ce match ? Ses liens ne marcheront plus ; vous pourrez le recréer.",
  mt_sheetTxt:"Validez la fiche, ou proposez des changements : le match commence quand vous êtes d'accord tous les deux.",mt_sheetBy:"Version proposée par {n}.",mt_changed:"changé",
  mt_send:"Envoyer la proposition",mt_cancel:"Annuler",mt_fifthTxt:"Le vainqueur est connu après quatre jeux : le 5e jeu ({g}) ne comptera pas.",mt_fifthWait:"En attente de la réponse de {n}.",
  mt_yesPlay:"Oui, le jouer",mt_noPlay:"Non, finir le match",mt_waitTxt:"Le match paraît sur la page Mochalunt, où votre adversaire peut le rejoindre. Vous pouvez aussi lui envoyer le lien d'invitation, ou inviter son compte.",
  mt_waitTest:"Match de test : il n'est sur aucune liste. Envoyez le lien d'invitation au second compte, ou invitez-le.",mt_needAcct:"Pour rejoindre ce match, connectez-vous ou créez un compte.",mt_notYet:"Le match n'a pas encore commencé : il attend {s}.",mt_wAdv:"un adversaire",mt_wSheet:"l'accord des deux joueurs sur la fiche",
  mt_invLink:"Lien d'invitation, à envoyer à votre adversaire",mt_watchLink:"Lien pour les observateurs",mt_copy:"Copier",mt_copied:"Copié",mt_copyHand:"Copiez le lien à la main",
  mt_conn:"Connexion au serveur de parties…",mt_down:"Serveur de parties indisponible. Nouvel essai en cours…",mt_err:"Refusé par le serveur ({e}).",mt_prive:"Ce match est privé : on ne le suit qu'avec son lien.",
  mt_closed:"match clos ({w})",mt_tableN:"table {k} / {n}",mt_table:"Table {k}",mt_loading:"Chargement de la table…",mt_back:"← Mochalunt",mt_testOnly:"Match de test : il ne compte pas.",mt_noCount:"ne compte pas",
  mt_eq:"égalité",mt_desig:"à désigner par les organisateurs",mt_noMatch:"pas de match",mt_page:"page {p}",mt_publicL:"Voir les rondes",mt_orgaL:"Administration du tournoi",
  mte_ronde_fermee:"La création de matchs est fermée dans cette ronde.",mte_deja_cree:"Ce match existe déjà.",mte_nom_inconnu:"Ce nom n'est pas dans la rencontre.",mte_regles:"Ces règles ne sont pas permises dans cette ronde.",
  mte_orga_seul:"Réservé aux organisateurs.",mte_trop_de_matchs:"Vous avez déjà le nombre de matchs permis dans cette ronde.",mte_compte_requis:"Connectez-vous d'abord.",mte_introuvable:"Introuvable : la page n'est plus à jour, rechargez-la.",
  mte_fige:"La fiche est déjà figée.",mte_version:"La fiche vient de changer : relisez-la.",mte_deja_commencee:"Le match a déjà commencé.",mte_match_inconnu:"Ce match n'existe plus.",mte_jeu_inconnu:"Un jeu de cette ronde n'est pas sur le serveur.",
  jo_orgaAdd:"Nommer organisateur Mochalunt",jo_orgaDel:"Retirer des organisateurs Mochalunt",jo_orgaIs:"Organisateur Mochalunt."});
Object.assign(SALLE_TXT.en,{mt_lede:"Create, join and review the Mochalunt tournament matches.",mt_new:"Create a match",mt_test:"Test match",mt_testTag:"test",
  mt_ongoing:"My matches in progress",mt_waiting:"Matches waiting for an opponent",mt_done:"My finished matches",mt_rounds:"The rounds",mt_roundsTxt:"Each round's programme, pairings and matches, open to all.",
  mt_round:"Round {r}",mt_roundL:"Round",mt_comp:"Competition",mt_team:"Team",mt_indiv:"Individual — {c}",mt_pairing:"Pairing",mt_board:"Board no.",mt_boardN:"Board {k}",
  mt_players:"Players",mt_iam:"You are",mt_excl:"Game left out",mt_free:"Open options",mt_sheet:"Match sheet",mt_ok:"Accept",mt_change:"Suggest changes",
  mt_sheetWait:"Waiting for {n} to accept the sheet.",mt_fifth:"Play the 5th game anyway?",mt_delete:"Delete the match",mt_taken:"already created",mt_takenB:"Board {k}: already created",
  mt_asIs:"ended as it stood",mt_forfeit:"forfeit",mt_extra:"({g}: {x}–{y})",mt_named:"winner decided: {n}",mt_tooMany:"You already have the number of matches allowed in this round.",
  mt_join:"Join",mt_watch:"Watch",mt_review:"Review",mt_resume:"Resume",mt_more:"Older",mt_none:"None yet.",
  mt_signin:"Sign in to create or join a match.",mt_signinB:"Sign in",mt_noRound:"No round is open at the moment.",mt_noPublic:"No round is published yet.",
  mt_prog:"The programme",mt_j1:"Player 1 of the match: {n}.",mt_j1Hint:"Player 1 chooses their seat at tables {a}; the other at tables {b}.",mt_and:" and ",mt_create:"Create the match",mt_choose:"— choose —",
  mt_yes:"yes",mt_no:"no",mt_proposed:"suggested",mt_fixedT:"Fixed rules",mt_def:"default rules",mt_st_attente:"waiting for an opponent",mt_st_fiche:"sheet to accept",mt_st_ajournee:"adjourned",
  mt_st_jeu:"game {k} / {n}",mt_st_fini:"finished {s}",mt_pending:"waiting",mt_sheetSt:"sheet",mt_by:"created by {n}",mt_vs:"against {n}",mt_tbd:"to play",mt_drawn:"draw",mt_won:"{n} wins",
  mt_wins:"{n} wins {s}",mt_tie:"Tie {s}",mt_sofar:"Score: {a} {s} {b}",mt_resT:"Match result",mt_why_forfait:"forfeit",mt_why_ecarte:"game left out",mt_why_factice:"",mt_why_arret:"game stopped",
  mt_facticeT:"Simulated match",mt_factice:"Simulated match: this game does not exist on the site.",mt_close:"Close",mt_gone:"This match no longer exists.",mt_toPage:"Go to the Mochalunt page",
  mt_testTxt:"A test match checks a round, open or not: it does not count, it is private, and is joined by its link, with a second account.",
  mt_quit:"Leave my seat",mt_quitQ:"Leave your seat in this match? It will wait for another opponent.",mt_deleteQ:"Delete this match? Its links will stop working; you can create it again.",
  mt_sheetTxt:"Accept the sheet, or suggest changes: the match begins when you both agree.",mt_sheetBy:"Version suggested by {n}.",mt_changed:"changed",
  mt_send:"Send the suggestion",mt_cancel:"Cancel",mt_fifthTxt:"The winner is known after four games: the 5th game ({g}) will not count.",mt_fifthWait:"Waiting for {n}'s answer.",
  mt_yesPlay:"Yes, play it",mt_noPlay:"No, end the match",mt_waitTxt:"The match appears on the Mochalunt page, where your opponent can join it. You can also send them the invitation link, or invite their account.",
  mt_waitTest:"Test match: it is on no list. Send the invitation link to the second account, or invite it.",mt_needAcct:"To join this match, sign in or create an account.",mt_notYet:"The match has not begun yet: it is waiting for {s}.",mt_wAdv:"an opponent",mt_wSheet:"both players to agree on the sheet",
  mt_invLink:"Invitation link, to send to your opponent",mt_watchLink:"Link for spectators",mt_copy:"Copy",mt_copied:"Copied",mt_copyHand:"Copy the link by hand",
  mt_conn:"Connecting to the game server…",mt_down:"Game server unavailable. Trying again…",mt_err:"Refused by the server ({e}).",mt_prive:"This match is private: it can only be followed with its link.",
  mt_closed:"match closed ({w})",mt_tableN:"table {k} / {n}",mt_table:"Table {k}",mt_loading:"Loading the table…",mt_back:"← Mochalunt",mt_testOnly:"Test match: it does not count.",mt_noCount:"does not count",
  mt_eq:"tie",mt_desig:"to be decided by the organisers",mt_noMatch:"no match",mt_page:"page {p}",mt_publicL:"See the rounds",mt_orgaL:"Tournament administration",
  mte_ronde_fermee:"Match creation is closed in this round.",mte_deja_cree:"This match already exists.",mte_nom_inconnu:"This name is not in the pairing.",mte_regles:"These rules are not allowed in this round.",
  mte_orga_seul:"Organisers only.",mte_trop_de_matchs:"You already have the number of matches allowed in this round.",mte_compte_requis:"Sign in first.",mte_introuvable:"Not found: the page is out of date, reload it.",
  mte_fige:"The sheet is already settled.",mte_version:"The sheet has just changed: read it again.",mte_deja_commencee:"The match has already begun.",mte_match_inconnu:"This match no longer exists.",mte_jeu_inconnu:"A game of this round is not on the server.",
  jo_orgaAdd:"Make Mochalunt organiser",jo_orgaDel:"Remove from the Mochalunt organisers",jo_orgaIs:"Mochalunt organiser."});
Object.assign(SALLE_TXT.es,{mt_lede:"Crea, únete y revisa los encuentros del torneo Mochalunt.",mt_new:"Crear un encuentro",mt_test:"Encuentro de prueba",mt_testTag:"prueba",
  mt_ongoing:"Mis encuentros en curso",mt_waiting:"Encuentros que esperan un adversario",mt_done:"Mis encuentros terminados",mt_rounds:"Las rondas",mt_roundsTxt:"El programa, los emparejamientos y los encuentros de cada ronda, abiertos a todos.",
  mt_round:"Ronda {r}",mt_roundL:"Ronda",mt_comp:"Competición",mt_team:"Por equipos",mt_indiv:"Individual — {c}",mt_pairing:"Emparejamiento",mt_board:"Mesa n.º",mt_boardN:"Mesa {k}",
  mt_players:"Jugadores",mt_iam:"Eres",mt_excl:"Juego excluido",mt_free:"Opciones libres",mt_sheet:"Ficha del encuentro",mt_ok:"Aceptar",mt_change:"Proponer cambios",
  mt_sheetWait:"Esperando a que {n} acepte la ficha.",mt_fifth:"¿Jugar el 5.º juego de todos modos?",mt_delete:"Eliminar el encuentro",mt_taken:"ya creado",mt_takenB:"Mesa {k}: ya creado",
  mt_asIs:"terminado tal cual",mt_forfeit:"incomparecencia",mt_extra:"({g}: {x}–{y})",mt_named:"ganador designado: {n}",mt_tooMany:"Ya tienes el número de encuentros permitido en esta ronda.",
  mt_join:"Unirse",mt_watch:"Observar",mt_review:"Revisar",mt_resume:"Reanudar",mt_more:"Más antiguos",mt_none:"Ninguno por ahora.",
  mt_signin:"Inicia sesión para crear o unirte a un encuentro.",mt_signinB:"Iniciar sesión",mt_noRound:"Ninguna ronda está abierta por ahora.",mt_noPublic:"Ninguna ronda está publicada por ahora.",
  mt_prog:"El programa",mt_j1:"Jugador 1 del encuentro: {n}.",mt_j1Hint:"El jugador 1 elige su sitio en las mesas {a}; el otro en las mesas {b}.",mt_and:" y ",mt_create:"Crear el encuentro",mt_choose:"— elegir —",
  mt_yes:"sí",mt_no:"no",mt_proposed:"propuesto",mt_fixedT:"Reglas fijadas",mt_def:"reglas por defecto",mt_st_attente:"espera un adversario",mt_st_fiche:"ficha por aceptar",mt_st_ajournee:"aplazado",
  mt_st_jeu:"juego {k} / {n}",mt_st_fini:"terminado {s}",mt_pending:"en espera",mt_sheetSt:"ficha",mt_by:"creado por {n}",mt_vs:"contra {n}",mt_tbd:"por jugar",mt_drawn:"tablas",mt_won:"{n} gana",
  mt_wins:"{n} gana {s}",mt_tie:"Empate {s}",mt_sofar:"Marcador: {a} {s} {b}",mt_resT:"Resultado del encuentro",mt_why_forfait:"incomparecencia",mt_why_ecarte:"juego descartado",mt_why_factice:"",mt_why_arret:"partida detenida",
  mt_facticeT:"Encuentro simulado",mt_factice:"Encuentro simulado: este juego no existe en el sitio.",mt_close:"Cerrar",mt_gone:"Este encuentro ya no existe.",mt_toPage:"Ir a la página Mochalunt",
  mt_testTxt:"Un encuentro de prueba comprueba una ronda, abierta o no: no cuenta, es privado y se une por su enlace, con una segunda cuenta.",
  mt_quit:"Dejar mi sitio",mt_quitQ:"¿Dejar tu sitio en este encuentro? Esperará a otro adversario.",mt_deleteQ:"¿Eliminar este encuentro? Sus enlaces dejarán de funcionar; podrás crearlo de nuevo.",
  mt_sheetTxt:"Acepta la ficha, o propón cambios: el encuentro empieza cuando los dos estéis de acuerdo.",mt_sheetBy:"Versión propuesta por {n}.",mt_changed:"cambiado",
  mt_send:"Enviar la propuesta",mt_cancel:"Cancelar",mt_fifthTxt:"El ganador se conoce tras cuatro juegos: el 5.º juego ({g}) no contará.",mt_fifthWait:"Esperando la respuesta de {n}.",
  mt_yesPlay:"Sí, jugarlo",mt_noPlay:"No, terminar el encuentro",mt_waitTxt:"El encuentro aparece en la página Mochalunt, donde tu adversario puede unirse. También puedes enviarle el enlace de invitación, o invitar a su cuenta.",
  mt_waitTest:"Encuentro de prueba: no está en ninguna lista. Envía el enlace de invitación a la segunda cuenta, o invítala.",mt_needAcct:"Para unirte a este encuentro, inicia sesión o crea una cuenta.",mt_notYet:"El encuentro aún no ha empezado: espera {s}.",mt_wAdv:"a un adversario",mt_wSheet:"el acuerdo de los dos jugadores sobre la ficha",
  mt_invLink:"Enlace de invitación, para enviar a tu adversario",mt_watchLink:"Enlace para los espectadores",mt_copy:"Copiar",mt_copied:"Copiado",mt_copyHand:"Copia el enlace a mano",
  mt_conn:"Conectando con el servidor de partidas…",mt_down:"Servidor de partidas no disponible. Reintentando…",mt_err:"Rechazado por el servidor ({e}).",mt_prive:"Este encuentro es privado: solo se sigue con su enlace.",
  mt_closed:"encuentro cerrado ({w})",mt_tableN:"mesa {k} / {n}",mt_table:"Mesa {k}",mt_loading:"Cargando la mesa…",mt_back:"← Mochalunt",mt_testOnly:"Encuentro de prueba: no cuenta.",mt_noCount:"no cuenta",
  mt_eq:"empate",mt_desig:"lo designan los organizadores",mt_noMatch:"sin encuentro",mt_page:"página {p}",mt_publicL:"Ver las rondas",mt_orgaL:"Administración del torneo",
  mte_ronde_fermee:"La creación de encuentros está cerrada en esta ronda.",mte_deja_cree:"Este encuentro ya existe.",mte_nom_inconnu:"Este nombre no está en el emparejamiento.",mte_regles:"Estas reglas no están permitidas en esta ronda.",
  mte_orga_seul:"Solo para los organizadores.",mte_trop_de_matchs:"Ya tienes el número de encuentros permitido en esta ronda.",mte_compte_requis:"Inicia sesión primero.",mte_introuvable:"No encontrado: la página no está al día, recárgala.",
  mte_fige:"La ficha ya está fijada.",mte_version:"La ficha acaba de cambiar: vuelve a leerla.",mte_deja_commencee:"El encuentro ya ha empezado.",mte_match_inconnu:"Este encuentro ya no existe.",mte_jeu_inconnu:"Un juego de esta ronda no está en el servidor.",
  jo_orgaAdd:"Nombrar organizador de Mochalunt",jo_orgaDel:"Quitar de los organizadores de Mochalunt",jo_orgaIs:"Organizador de Mochalunt."});
// Textes de la reprise (30.11.2026) : les titres du menu, des états vides en une ligne, le code d'invitation.
Object.assign(SALLE_TXT.fr,{sl_tJoin:"Rejoindre",sl_tWatch:"Observer",sl_waitNone3:"Aucune table en attente.",sl_liveNone3:"Aucune partie en cours.",sl_doneNone3:"Aucune partie finie.",
  sl_codeL:"Code d'invitation",sl_codeGo:"Ouvrir",sl_codeBad:"Ce code n'est pas reconnu.",sl_seated:"{n} est assis",sl_whoT:"En ligne",sl_whoNone:"Personne d'autre en ligne.",
  mt_constr:"En construction.",cr_title:"Créer",cr_jeu:"Jeu",cr_pick:"Choisir un jeu",cr_adv:"Adversaire",cr_link:"Un joueur en ligne",cr_ai:"L'ordinateur",cr_face:"Sur cet écran",cr_ana:"Aucun (analyse)",
  jo_age:"{n} ans",jo_colJeu:"Jeu",jo_colN:"Parties",jo_colV:"Victoires",jo_colD:"Nulles",jo_colP:"Victoires (%)",jo_total:"Total",jo_fContre:"Adversaire",jo_sinceS:"Inscrit le {d}",co_profT:"Profil",co_profTxt:"Facultatif. Ce que vous remplissez paraît sur votre page de joueur ; votre année de naissance n'y paraît pas, seulement votre âge.",co_pays:"Pays",co_paysNone:"Non indiqué",co_naiss:"Année de naissance",co_pronom:"Pronom",co_profGo:"Enregistrer",co_profOk:"Profil enregistré.",coe_profil_invalide:"Un champ du profil n'est pas valable."});
Object.assign(SALLE_TXT.en,{sl_tJoin:"Join",sl_tWatch:"Watch",sl_waitNone3:"No table waiting.",sl_liveNone3:"No game in progress.",sl_doneNone3:"No finished game.",
  sl_codeL:"Invitation code",sl_codeGo:"Open",sl_codeBad:"This code is not recognised.",sl_seated:"{n} is seated",sl_whoT:"Online",sl_whoNone:"Nobody else online.",
  mt_constr:"Under construction.",cr_title:"Create",cr_jeu:"Game",cr_pick:"Choose a game",cr_adv:"Opponent",cr_link:"A player online",cr_ai:"The computer",cr_face:"On this screen",cr_ana:"None (analysis)",
  jo_age:"{n} years old",jo_colJeu:"Game",jo_colN:"Games",jo_colV:"Wins",jo_colD:"Draws",jo_colP:"Wins (%)",jo_total:"Total",jo_fContre:"Opponent",jo_sinceS:"Joined on {d}",co_profT:"Profile",co_profTxt:"Optional. What you fill in is shown on your player page; your year of birth is not shown there, only your age.",co_pays:"Country",co_paysNone:"Not given",co_naiss:"Year of birth",co_pronom:"Pronoun",co_profGo:"Save",co_profOk:"Profile saved.",coe_profil_invalide:"A field of the profile is not valid."});
Object.assign(SALLE_TXT.es,{sl_tJoin:"Unirse",sl_tWatch:"Observar",sl_waitNone3:"Ninguna mesa en espera.",sl_liveNone3:"Ninguna partida en curso.",sl_doneNone3:"Ninguna partida terminada.",
  sl_codeL:"Código de invitación",sl_codeGo:"Abrir",sl_codeBad:"Este código no se reconoce.",sl_seated:"{n} está sentado",sl_whoT:"En línea",sl_whoNone:"Nadie más en línea.",
  mt_constr:"En construcción.",cr_title:"Crear",cr_jeu:"Juego",cr_pick:"Elegir un juego",cr_adv:"Adversario",cr_link:"Un jugador en línea",cr_ai:"El ordenador",cr_face:"En esta pantalla",cr_ana:"Ninguno (análisis)",
  jo_age:"{n} años",jo_colJeu:"Juego",jo_colN:"Partidas",jo_colV:"Victorias",jo_colD:"Tablas",jo_colP:"Victorias (%)",jo_total:"Total",jo_fContre:"Adversario",jo_sinceS:"Registrado el {d}",co_profT:"Perfil",co_profTxt:"Opcional. Lo que rellenes aparece en tu página de jugador; tu año de nacimiento no aparece, solo tu edad.",co_pays:"País",co_paysNone:"No indicado",co_naiss:"Año de nacimiento",co_pronom:"Pronombre",co_profGo:"Guardar",co_profOk:"Perfil guardado.",coe_profil_invalide:"Un campo del perfil no es válido."});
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
// a game against the computer in a list (06.12.2026): x.niveau {cle, rang, siege (the player's)}; the other side is
// the computer, named with its level (« Ordinateur, niveau 4 », the number of the game page's list)
const slIsAi=(x,i)=>!!x&&!!x.niveau&&i!==x.niveau.siege;
const slAiName=(x,l)=>slTx('sl_aiWho',{n:x.niveau.rang},l);
const slJ=(x,l)=>(x.joueurs||[]).map((n,i)=>slIsAi(x,i)?slAiName(x,l):n);
// the address of a table or a game, in its game's page; a game against the computer in progress: #ordi-<code>
function slHref(quoi,x){const p=slGame(x.jeu).page+'.html';
  if(quoi==='partie')return p+'#partie-'+x.id;
  if(x.ordi)return p+'#ordi-'+x.ordi;
  if(quoi==='assis'||quoi==='mienne')return p+'#join-'+slCode(x.code);
  if(quoi==='inv')return p+'#'+(x.quoi==='jouer'&&String(x.cle).length===7?'join-':'watch-')+slCode(x.cle);
  return p+'#watch-'+slCode(x.wcode);}
const slPlayer=n=>'joueur.html#'+encodeURIComponent(n);
// ---------- Mochalunt: a match in a list (MOCHALUNT.md § 2; step M4) ----------
// its identity in the tournament (« Ronde 3 · Par équipe · France – Angleterre · Table 2 »), the two names of the
// tournament (side a of the pairing first), its score with a 5th game played without counting apart (« 2,5–1,5 (Tintas :
// 0–1) », side a first, or the role first), its state
const SL_CAT={open:'Open',women:'Women',senior:'Senior',junior:'Junior'};
const slMcomp=(c,l)=>c==='equipes'?slTx('mt_team',null,l):slTx('mt_indiv',{c:SL_CAT[c]||c},l);
function slMid(id,l,o){if(!id)return '';o=o||{};return [o.noRound?'':slTx('mt_round',{r:id.ronde},l),o.noComp?'':slMcomp(id.competition,l),o.noPair?'':id.a+' – '+id.b,id.tab&&!o.noTab?slTx('mt_boardN',{k:id.tab},l):''].filter(Boolean).join(' · ');}
const slMo=r=>r==='c'?'i':'c';
const slMa=m=>{const id=m.id||{};if(!id.a)return 'c';return (id.equipes?id.equipes.c===id.a:(id.noms||{}).c===id.a)?'c':'i';};   // the role on side a
function slMnames(m){const a=slMa(m),N=(m.id&&m.id.noms)||{},J=m.joueurs||{};return [N[a]||J[a]||'',N[slMo(a)]||J[slMo(a)]||''];}
const slNum=(x,l)=>String(x).replace('.',(l||SLANG)==='en'?'.':',');
const slMjeu=j=>/^x-/.test(j||'')?j.slice(2).split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' '):codeN(slGame(j));   // a game's name (x-…: a simulated game)
function slMscore(m,l,nm,first){const a=first||slMa(m),b=slMo(a),s=m.score||{c:0,i:0};let t=slNum(s[a]||0,l)+'–'+slNum(s[b]||0,l);
  const n=m.n||(m.jeux||[]).length,r=m.res&&m.res[n-1];
  if(m.depart&&m.depart.compte===false&&r&&r.w){const p={c:0,i:0};if(r.w==='d')p.c=p.i=.5;else p[r.w]=1;const j=(m.jeux||[])[n-1]||'';
    t+=' '+slTx('mt_extra',{g:nm?nm(j,n-1):m.noms&&m.noms[n-1]||slMjeu(j),x:slNum(p[a],l),y:slNum(p[b],l)},l);}
  return t;}
function slMstate(m,l){const ph=m.phase,id=m.id||{},N=id.noms||m.joueurs||{};
  if(ph==='attente')return slTx('mt_st_attente',null,l);if(ph==='fiche')return slTx('mt_st_fiche',null,l);
  if(ph==='finie'){const f=m.fin||{},w=f.why==='etat'?slTx('mt_asIs',null,l):f.why==='forfait'?slTx('mt_forfeit',null,l):'',v=m.issue&&m.issue.vainqueur;
    return slTx('mt_st_fini',{s:slMscore(m,l)},l)+(w?' ('+w+')':'')+(v?' · '+slTx('mt_named',{n:N[v]||''},l):'');}
  const k=slTx('mt_st_jeu',{k:(m.k||0)+1,n:m.n},l);return m.ajournee||ph==='ajournee'?slTx('mt_st_ajournee',null,l)+' · '+k:k;}
// where a match opens: the coquille (to play or watch), its result once over
const slMhref=m=>'mochalunt.html#'+(m.phase==='finie'?'res-'+(m.code||m.wcode):m.code?'join-'+m.code:'watch-'+m.wcode);
// « Une couleur = un jeu » (refonte, 29.11.2026) : each line that speaks of a game carries its colour (the bar on its
// left) and a piece of its card (img/cartes/, light and dark), as the cards of the home page do (common/cards.css).
// SL_JEUX: GAME.id → the class of its card (c-<k>) and its sentence (the one of its page), in fr, en and es.
const SL_JEUX={arimaa:{k:'arimaa',fr:"Menez votre pièce la plus faible au bout du plateau : pousser, tirer, piéger.",en:"Get your weakest piece to the far side: push, pull, trap.",es:"Lleva tu pieza más débil al otro extremo: empujar, tirar, atrapar."},
  ayu:{k:'ayu',fr:"Des pierres éparpillées partout : rassemblez les vôtres.",en:"Stones scattered everywhere: gather yours.",es:"Piedras dispersas por todas partes: reúne las tuyas."},
  amazons:{k:'amazons',fr:"Enfermez les amazones adverses : jouez le dernier.",en:"Shut in the opposing amazons: make the last move.",es:"Encierra a las amazonas contrarias: haz la última jugada."},
  circleoflife:{k:'circleoflife',fr:"Faites évoluer vos espèces, mangez celles de l’adversaire.",en:"Evolve your species, eat your opponent’s.",es:"Haz evolucionar tus especies, cómete las del adversario."},
  loa:{k:'loa',fr:"Rassemblez tous vos pions en un seul groupe.",en:"Gather all your pieces into a single group.",es:"Reúne todas tus piezas en un solo grupo."},
  dblk:{k:'dblocks',fr:"Posez vos polyominos coin contre coin, couvrez le plus de cases.",en:"Place your polyominoes corner to corner, cover the most squares.",es:"Coloca tus poliominós esquina con esquina y cubre el mayor número de casillas."},
  echecs:{k:'echecs',fr:"Mettez le roi adverse en échec et mat.",en:"Checkmate your opponent’s king.",es:"Da jaque mate al rey contrario."},
  entropy:{k:'entropy',fr:"L’Ordre aligne des palindromes de couleurs, le Chaos l’en empêche.",en:"Order lines up colour palindromes, Chaos gets in the way.",es:"El Orden alinea palíndromos de colores, el Caos se lo impide."},
  neutreeko:{k:'neutreeko',fr:"Alignez vos trois pions, qui glissent jusqu’au bout de leur course.",en:"Line up your three pieces, which slide as far as they can go.",es:"Alinea tus tres piezas, que se deslizan hasta el final de su recorrido."},
  fanorona:{k:'fanorona',fr:"Prenez tous les pions adverses, en vous approchant d’eux ou en vous en éloignant.",en:"Capture all your opponent’s pieces, by moving towards them or away from them.",es:"Captura todas las piezas contrarias, acercándote a ellas o alejándote de ellas."},
  neutron:{k:'neutron',fr:"Poussez le neutron sur votre rangée, ou laissez l’adversaire sans coup.",en:"Push the neutron onto your own row, or leave your opponent without a move.",es:"Lleva el neutrón a tu propia fila, o deja al adversario sin jugada."},
  gyges:{k:'gyges',fr:"Rebondissez jusqu'au but adverse.",en:"Bounce to the opponent's goal.",es:"Rebota hasta la meta adversaria."},
  hnefatafl:{k:'hnefatafl',fr:"Menez le roi à un coin, ou prenez-le.",en:"Lead the king to a corner, or capture him.",es:"Lleva al rey a una esquina, o captúralo."},
  gomoku:{k:'gomoku',fr:"Alignez cinq pierres.",en:"Line up five stones.",es:"Alinea cinco piedras."},
  hex:{k:'hex',fr:"Reliez vos deux bords par une chaîne de pierres.",en:"Link your two edges with a chain of stones.",es:"Une tus dos bordes con una cadena de piedras."},
  bluestone:{k:'bluestone',fr:"Reliez un même groupe au plus de pierres bleues possible ; un groupe enfermé qui n’en touche pas quatre est pris.",en:"Link a single group to as many blue stones as you can; an enclosed group that cannot reach four is captured.",es:"Une un mismo grupo al mayor número de piedras azules; un grupo encerrado que no alcanza cuatro se captura."},
  nex:{k:'nex',fr:"Reliez vos deux bords ; les pierres neutres ne relient rien, et chacun peut les reprendre.",en:"Link your two edges; neutral stones link nothing, and either player may take them over.",es:"Une tus dos bordes; las piedras neutras no unen nada, y cualquiera puede tomarlas."},
  fendo:{k:'fendo',fr:"Clôturez le plus grand territoire, un pion par enclos.",en:"Fence in the largest territory, one piece per enclosure.",es:"Cerca el mayor territorio, una pieza por recinto."},
  oware:{k:'oware',fr:"Semez vos graines et prenez-en plus que l’adversaire.",en:"Sow your seeds and capture more than your opponent.",es:"Siembra tus semillas y captura más que tu adversario."},
  lasca:{k:'lasca',fr:"Sautez les colonnes adverses et faites prisonnière la pièce du dessus.",en:"Jump the enemy columns and take their top piece prisoner.",es:"Salta las columnas contrarias y haz prisionera su pieza de arriba."},
  konane:{k:'konane',fr:"Sautez les pierres adverses : qui ne peut plus prendre a perdu.",en:"Jump your opponent’s stones: whoever can no longer capture loses.",es:"Salta las piedras contrarias: quien ya no puede capturar pierde."},
  halma:{k:'halma',fr:"Amenez tous vos pions dans le camp d’en face, en sautant par-dessus les autres.",en:"Bring all your pieces into the opposite camp, jumping over the others.",es:"Lleva todas tus piezas al campo de enfrente, saltando por encima de las demás."},
  battleoflits:{k:'battleoflits',fr:"Couvrez les signes adverses avec des pièces communes : le signe le plus visible à la fin gagne.",en:"Cover the opponent’s symbols with shared pieces: the symbol with more left in sight wins.",es:"Cubre los signos contrarios con piezas comunes: gana el signo que más quede a la vista."},
  surakarta:{k:'surakarta',fr:"Prenez en faisant le tour des boucles : qui prend toutes les pièces adverses gagne.",en:"Capture by riding the loops: whoever takes all the opponent’s pieces wins.",es:"Captura recorriendo los bucles: quien toma todas las piezas contrarias gana."},
  pente:{k:'pente',fr:"Cinq alignés, ou dix pierres capturées.",en:"Five in a row, or capture ten.",es:"Cinco en línea, o diez piedras capturadas."},
  pdd:{k:'ponte',fr:"Bâtissez des îles et reliez-les par des ponts.",en:"Build islands and link them with bridges.",es:"Construye islas y únelas con puentes."},
  pylos:{k:'pylos',fr:"Bâtissez la pyramide : qui atteint le sommet gagne.",en:"Build the pyramid: whoever reaches the top wins.",es:"Construye la pirámide: quien llega a la cima gana."},
  abalone:{k:'abalone',fr:"Poussez six billes adverses hors du plateau.",en:"Push six of your opponent’s marbles off the board.",es:"Empuja seis canicas del adversario fuera del tablero."},
  dames:{k:'dames',fr:"Prenez toutes les pièces adverses ou bloquez-les : la prise est obligatoire.",en:"Take all your opponent’s pieces or block them: capturing is compulsory.",es:"Captura todas las piezas contrarias o bloquéalas: capturar es obligatorio."},
  shogi:{k:'shogi',fr:"Les échecs japonais : les pièces prises changent de camp.",en:"Japanese chess: captured pieces change sides.",es:"El ajedrez japonés: las piezas capturadas cambian de bando."},
  xiangqi:{k:'xiangqi',fr:"Les échecs chinois, et le Janggi coréen : matez le général dans son palais.",en:"Chinese chess, and Korean Janggi: checkmate the general in his palace.",es:"El ajedrez chino, y el Janggi coreano: da mate al general en su palacio."},
  align4:{k:'align4',fr:"Laissez tomber vos jetons : alignez-en quatre avant l’adversaire.",en:"Drop your discs: line up four before your opponent does.",es:"Deja caer tus fichas: alinea cuatro antes que tu adversario."},
  quoridor:{k:'quoridor',fr:"Menez votre pion de l’autre côté, barrez la route à l’adversaire.",en:"Get your pawn across, block your opponent’s way.",es:"Lleva tu peón al otro lado, cierra el paso a tu adversario."},
  baghchal:{k:'baghchal',fr:"Quatre tigres contre vingt chèvres : prenez-en cinq, ou encerclez les tigres.",en:"Four tigers against twenty goats: capture five, or hem the tigers in.",es:"Cuatro tigres contra veinte cabras: captura cinco, o cerca a los tigres."},
  quarto:{k:'quarto',fr:"Alignez quatre pièces qui partagent une caractéristique, avec la pièce que l'adversaire vous donne.",en:"Line up four pieces sharing a trait, with the piece your opponent hands you.",es:"Alinea cuatro piezas que compartan una característica, con la pieza que te da el adversario."},
  reversi:{k:'reversi',fr:"Enfermez les pions adverses pour les retourner : finissez avec le plus de pions.",en:"Trap your opponent’s discs to flip them: finish with the most discs.",es:"Encierra las fichas contrarias para darles la vuelta: termina con más fichas."},
  siam:{k:'siam',fr:"Éléphants contre rhinocéros : poussez un rocher hors du plateau.",en:"Elephants against rhinos: push a rock off the board.",es:"Elefantes contra rinocerontes: empuja una roca fuera del tablero."},
  slither:{k:'slither',fr:"Serpentez jusqu'à relier vos bords.",en:"Slither your way to connection.",es:"Serpentea hasta unir tus bordes."},
  splits:{k:'splits',fr:"Scindez vos piles pour occuper le plus de cases.",en:"Split your stacks to occupy the most cells.",es:"Divide tus pilas para ocupar el mayor número de casillas."},
  tintas:{k:'tintas',fr:"Un pion commun, sept couleurs : collectez-les.",en:"One shared pawn, seven colours: race to collect a set.",es:"Un peón común, siete colores: colecciónalos."},
  tumbleweed:{k:'tumbleweed',fr:"Empilez pour contrôler le plateau.",en:"Stack up to control the board.",es:"Apila para controlar el tablero."},
  twixt:{k:'twixt',fr:"Reliez vos deux bords par une chaîne de fiches liées en saut de cavalier.",en:"Link your two edges with a chain of pegs joined by knight's moves.",es:"Une tus dos bordes con una cadena de clavijas enlazadas a salto de caballo."},
  volo:{k:'volo',fr:"Réunissez tous vos oiseaux en une seule nuée.",en:"Gather all your birds into a single flock.",es:"Reúne todos tus pájaros en una sola bandada."},
  zertz:{k:'zertz',fr:"Des billes sur un plateau d'anneaux qui rétrécit : collectez-les.",en:"Marbles on a shrinking board of rings: race to collect a set.",es:"Bolas en un tablero de anillos que se encoge: colecciónalas."},
  mochalunt:{k:'mocha',fr:"Un match en plusieurs jeux, entre deux joueurs.",en:"A match over several games, between two players.",es:"Un match en varios juegos, entre dos jugadores."}};
const slCard=id=>(SL_JEUX[id]||{k:''}).k;
const slPhrase=(id,l)=>{const x=SL_JEUX[id];return x?x[l||SLANG]||x.en:'';};
// (les styles des listes : common/site.css, « Les listes »)
// one line: {jeu, title (text or function(b)), sub (texts or nodes), btns [{label, primary, on | href}], cls}
function slLine(ul,x){const mk=(tg,cls,par)=>{const e=document.createElement(tg);if(cls)e.className=cls;if(par)par.appendChild(e);return e;};
  const li=mk('li','tk'+(slCard(x.jeu)?' c-'+slCard(x.jeu):'')+(x.cls?' '+x.cls:''),ul);mk('span','th',li);const tx=mk('span','tx',li),b=mk('b','',tx);
  if(typeof x.title==='function')x.title(b);else b.textContent=x.title;const sp=mk('span','',tx);
  (x.sub||[]).filter(Boolean).forEach((v,k)=>{if(k)sp.append(' · ');if(typeof v==='string')sp.append(v);else sp.appendChild(v);});
  const ac=mk('span','ac',li);for(const y of x.btns||[]){const e=mk(y.href?'a':'button',y.primary?'primary':y.ghost?'ghost':'',ac);e.textContent=y.label;if(y.href)e.href=y.href;else{e.type='button';e.onclick=y.on;}}
  return li;}
// the game's name, as the title of a line begins: « Volo · »
function slGameTitle(b,id){const e=document.createElement('em');e.textContent=codeN(slGame(id));b.appendChild(e);}
// the lists; d = {salle, invitations}; o = {lang, jeu (a game's page: that game only, its name left out), part ('jouer':
// invitations, mine, waiting tables · 'observer': games in progress, finished in the hour · none: all), go(quoi, x),
// inv(op, x), now (the server's time now), rules(x), none (a sentence where an empty list needs one: 'jouer' and
// 'observer'), create (the « Créer une table » of an empty Jouer)}. Returns the number of lines drawn.
function salleDessin(box,d,o){o=o||{};const l=o.lang||SLANG,s=d&&d.salle,now=o.now||Date.now(),one=!!o.jeu,P=o.part||'';
  const mk=(tg,cls,txt,par)=>{const e=document.createElement(tg);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(par)par.appendChild(e);return e;};
  const go=(quoi,x)=>o.go?o.go(quoi,x):(location.href=slHref(quoi,x));
  // a player's name, linked to their page
  const who=(n,par)=>{if(!n){mk('span','',slTx('sl_noName',null,l),par);return;}const a=mk('a','slP',n,par);a.href=slPlayer(n);};
  const names=(J,par,x)=>{for(const i of [0,1]){if(i)par.append(' – ');if(x&&slIsAi(x,i))par.append(slAiName(x,l));else who(J[i],par);}};
  const head=(b,x)=>{if(!one){slGameTitle(b,x.jeu);b.append(' · ');}};
  let N=0;
  const sec=(k,L,f,cls,none)=>{if(!L.length&&!none)return;const w=mk('section',cls||'','',box);if(k)mk('h3','',slTx(k,null,l),w);
    if(!L.length){mk('p','slNone',slTx(none,null,l),w);return;}
    const ul=mk('ul','tks','',w);for(const x of L){f(ul,x);N++;}};
  box.textContent='';box.classList.add('sl');
  const ago=t=>slAge(now-t,l)?slTx('sl_ago',{t:slAge(now-t,l)},l):slTx('sl_now',null,l);
  const mo=x=>x.jeu==='mochalunt';   // a Mochalunt match (step 8): its table and score, not its moves
  if(P!=='observer'){
    // invitations (a signed-in account)
    const inv=P==='rejoindre'?[]:(d&&d.invitations)||[];
    sec('sl_inv',inv,(ul,x)=>slLine(ul,{jeu:x.jeu,cls:'inv',title:b=>{b.textContent=slTx(mo(x)?(x.quoi==='jouer'?'sl_invMatch':'sl_invMatchW'):x.reprise?'sl_invReprise':x.quoi==='jouer'?'sl_invJouer':x.quoi==='analyse'?'sl_invAnalyse':'sl_invRegarder',{n:x.de},l);},
      sub:[codeN(slGame(x.jeu),l),ago(x.a)],
      btns:[{label:slTx('sl_accept',null,l),primary:true,on:()=>o.inv&&o.inv('oui',x)},{label:slTx('sl_decline',null,l),on:()=>o.inv&&o.inv('non',x)},
       {label:slTx('sl_block',{n:x.de},l),ghost:true,on:()=>{if(confirm(slTx('sl_blockQ',{n:x.de},l))&&o.inv)o.inv('bloquer',x);}}]}));
    if(!s)return N;
    // my tables (an account), private ones too; those whose opponent is online first
    const M=(P==='rejoindre'?[]:s.miennes||[]).filter(x=>!one||x.jeu===o.jeu).sort((a,b)=>(b.enLigne?1:0)-(a.enLigne?1:0)||(b.maj||0)-(a.maj||0));
    sec('sl_mine',M,(ul,x)=>slLine(ul,{jeu:x.jeu,title:b=>{head(b,x);b.append(x.adversaire?slTx('sl_vs',{n:x.adversaire},l):slTx('sl_alone',null,l));},
      sub:[x.enLigne?mk('span','on',slTx('sl_online',null,l)):null,mo(x)&&x.id?slMid(x.id,l):null,x.phase==='attente'?slTx('sl_waiting',null,l):x.phase==='fiche'?slTx('mt_st_fiche',null,l):x.ajournee?slTx('sl_adj',null,l):mo(x)?slTx('sl_mtable',{k:x.table,n:x.n},l):slMoves(x.coups,l),mo(x)?'':slTc(x.tc,l),x.test?slTx('mt_testTag',null,l):x.prive?slTx('sl_private',null,l):''],
      btns:[{label:slTx('sl_resume',null,l),primary:true,on:()=>go('mienne',x)}]}));
    // the waiting tables, without my own (already in « Mes parties », with « Reprendre »)
    const mine=new Set((s.miennes||[]).map(x=>x.code).filter(Boolean)),me=typeof WH!=='undefined'&&WH.state.compte?WH.state.compte.nom:'';
    sec(P==='rejoindre'?'':'sl_wait',(s.attente||[]).filter(x=>!mine.has(x.code)&&!(me&&x.createur===me)),(ul,x)=>slLine(ul,{jeu:x.jeu,title:b=>{head(b,x);who(x.createur,b);},
      sub:[x.assis?slTx('sl_seated',{n:x.assis},l):null,mo(x)&&x.id?slMid(x.id,l):null,mo(x)?slTx('sl_mgames',{n:x.n},l):o.rules?o.rules(x):'',mo(x)?'':slTc(x.tc,l),slAge(now-x.depuis,l)?slTx('sl_since',{t:slAge(now-x.depuis,l)},l):slTx('sl_now',null,l)],
      btns:x.assis?[]:[{label:slTx('sl_sit',null,l),primary:true,on:()=>go('assis',x)}]}),'',P==='jouer'||P==='rejoindre'?'sl_waitNone3':null);}
  if(!s)return N;
  if(P!=='jouer'){
    sec('sl_live',s.enCours||[],(ul,x)=>slLine(ul,{jeu:x.jeu,title:b=>{head(b,x);if(mo(x)&&x.id)b.append(slMnames(x).join(' – '));else names(x.joueurs,b,x);},   // a match: the names of the tournament
      sub:[mo(x)&&x.id?slMid(x.id,l):null,mo(x)?slTx('sl_mtable',{k:x.table,n:x.n},l)+(x.score&&x.id?' · '+slMscore(x,l):''):slMoves(x.coups,l),x.niveau?'':slTc(x.tc,l),x.spectateurs?(x.spectateurs===1?slTx('sl_spect1',null,l):slTx('sl_spect',{n:x.spectateurs},l)):''],
      btns:[{label:slTx(mo(x)?'jo_follow':'sl_watch',null,l),primary:true,on:()=>go('regarder',x)}]}),'',P==='observer'?'sl_liveNone3':null);
    if(!o.noDone)sec('sl_done',s.finies||[],(ul,x)=>slLine(ul,{jeu:x.jeu,title:b=>{head(b,x);names(x.joueurs,b,x);},
      sub:[slFin(x.fin,slJ(x,l),l),slMoves(x.coups,l),ago(x.finA)],
      btns:[{label:slTx('sl_review',null,l),primary:true,on:()=>go(x.wcode?'regarder':'partie',x)}]}));}
  return N;}
// a finished game (the search of Observer, a player's page): the same line
function slFinie(ul,x,o){o=o||{};const l=o.lang||SLANG,now=o.now||Date.now(),a=slAge(now-x.finA,l);
  return slLine(ul,{jeu:x.jeu,title:b=>{slGameTitle(b,x.jeu);b.append(' · ');const w=(n,i)=>{if(slIsAi(x,i)){b.append(slAiName(x,l));return;}if(!n){b.append(slTx('sl_noName',null,l));return;}const e=document.createElement('a');e.className='slP';e.textContent=n;e.href=slPlayer(n);b.appendChild(e);};w(x.joueurs[0],0);b.append(' – ');w(x.joueurs[1],1);},
    sub:[slFin(x.fin,slJ(x,l),l),slMoves(x.coups,l),now-x.finA<864e5?(a?slTx('sl_ago',{t:a},l):slTx('sl_now',null,l)):new Date(x.finA).toLocaleDateString(l==='fr'?'fr-FR':l==='es'?'es-ES':'en-GB',{day:'numeric',month:'short',year:new Date(x.finA).getFullYear()!==new Date().getFullYear()?'numeric':undefined})],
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
      if(typeof WH!=='undefined'){if(d.t==='avis')WH.avis(d);else if(d.t==='presents')WH.presents(d.n);else if(d.t==='bonjour'&&typeof d.presents==='number')WH.presents(d.presents);
        if(d.t==='bonjour'||d.t==='compte')WH.compte(d.compte||null);else if(d.t==='invitations')WH.inv((d.liste||[]).length);else if(d.t==='ferme')WH.compte(null);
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
