// The game a code belongs to: its first two letters (the game's), so that a code entered on the home page opens the
// right page; then 5 random characters for the players' code (the page opens on #join-…), 7 for the spectators'
// (#watch-…). Shown and put in links with a dash after the two letters (pe-k7m2q); the code itself has none (PeerJS ids,
// saved games), and when it is typed the dash may be left out, capitals and spaces are fine. The former codes (one
// letter, 6 or 8 characters, until 11.2026) are still read: 6/8 and 7/9 characters never overlap. Mochalunt matches
// begun peer to peer go by their links only (mochalunt.html#join-<code>-…); a match of the game server (step 8) has a
// code like a game's, mo + 5 (the players') or mo + 7 (the spectators'), opened on mochalunt.html.
// n: the game's name (messages), in French; nl: {en, es}, its name in the other languages when it differs (Échecs:
// Chess, Ajedrez), read by codeN
// beta: a game shown with a « beta » label wherever its name is (codeNom in a list, .gbeta on a card or a header)
// off: the opponents not offered yet for it ('ai' the computer, 'link' a player online): shown as unavailable (common/accueil.js)
// essai: the opponents offered with a « beta » label of their own (the game itself is not in beta)
const CODE_GAMES={pe:{id:'pente',n:'Pente',page:'pente',old:'p'},pd:{id:'pdd',n:'Ponte del Diavolo',page:'pontedeldiavolo',old:'d'},ze:{id:'zertz',n:'Zèrtz',page:'zertz',old:'z'},gy:{id:'gyges',n:'Gygès',page:'gyges',old:'g'},
  ar:{id:'arimaa',n:'Arimaa',page:'arimaa',old:'a'},vo:{id:'volo',n:'Volo',page:'volo',old:'v'},ti:{id:'tintas',n:'Tintas',page:'tintas',old:'t'},db:{id:'dblk',n:'Diagonal Blocks',page:'diagonalblocks',old:'b'},qu:{id:'quarto',n:'Quarto',page:'quarto',old:'q'},py:{id:'pylos',n:'Pylos',page:'pylos',old:'l'},
  ay:{id:'ayu',n:'Ayu',page:'ayu',old:'y'},sl:{id:'slither',n:'Slither',page:'slither',old:'s'},si:{id:'siam',n:'Siam',page:'siam',old:'m'},en:{id:'entropy',n:'Entropy',page:'entropy',beta:1},tw:{id:'tumbleweed',n:'Tumbleweed',page:'tumbleweed',old:'w',beta:1,off:['ai']},sp:{id:'splits',n:'Splits',page:'splits',essai:['ai']},hx:{id:'hex',n:'Hex',page:'hex',beta:1},am:{id:'amazons',n:'Amazons',page:'amazons',beta:1},tx:{id:'twixt',n:'TwixT',page:'twixt',beta:1,off:['ai']},fd:{id:'fendo',n:'Fendo',page:'fendo',beta:1,off:['ai']},re:{id:'reversi',n:'Reversi',page:'reversi',beta:1},lo:{id:'loa',n:'Lines of Action',page:'loa',beta:1,off:['ai']},cl:{id:'circleoflife',n:'Circle of Life',page:'circleoflife',beta:1,off:['ai']},qr:{id:'quoridor',n:'Quoridor',page:'quoridor',beta:1,off:['ai']},ab:{id:'abalone',n:'Abalone',page:'abalone',beta:1,off:['ai']},ow:{id:'oware',n:'Oware',page:'oware',beta:1,off:['ai']},da:{id:'dames',n:'Dames',nl:{en:'Draughts',es:'Damas'},page:'dames',beta:1,off:['ai']},ko:{id:'konane',n:'Kōnane',page:'konane',beta:1,off:['ai']},su:{id:'surakarta',n:'Surakarta',page:'surakarta',beta:1,off:['ai']},la:{id:'lasca',n:'Lasca',page:'lasca',beta:1,off:['ai']},ha:{id:'halma',n:'Halma',page:'halma',beta:1,off:['ai']},nx:{id:'nex',n:'Nex',page:'nex',beta:1,off:['ai']},ne:{id:'neutron',n:'Neutron',page:'neutron',beta:1,off:['ai']},nk:{id:'neutreeko',n:'Neutreeko',page:'neutreeko',beta:1,off:['ai']},sh:{id:'shogi',n:'Shogi',page:'shogi',beta:1,off:['ai']},ec:{id:'echecs',n:'Échecs',nl:{en:'Chess',es:'Ajedrez'},page:'echecs',beta:1,off:['ai']},xi:{id:'xiangqi',n:'Xiangqi',page:'xiangqi',beta:1,off:['ai']},fa:{id:'fanorona',n:'Fanorona',page:'fanorona',beta:1,off:['ai']},hn:{id:'hnefatafl',n:'Hnefatafl',page:'hnefatafl',beta:1,off:['ai']},bc:{id:'baghchal',n:'Bagh Chal',page:'baghchal',beta:1,off:['ai']},gm:{id:'gomoku',n:'Gomoku',page:'gomoku',beta:1,off:['ai']},al:{id:'align4',n:'Align 4',page:'align4',beta:1,off:['ai']},bs:{id:'bluestone',n:'Bluestone',page:'bluestone',beta:1,off:['ai']},bl:{id:'battleoflits',n:'Battle of LITS',page:'battleoflits',beta:1,off:['ai']},
  mo:{id:'mochalunt',n:'Mochalunt',page:'mochalunt'}};
// a game's name in language l (default: the page's language: lang on a game's page and the home page, else SLANG of
// common/salle.js, else the <html> lang), then in a list of games (a select): with « (beta) » for a game in beta
const codeN=(g,l)=>{l=l||(typeof lang!=='undefined'&&lang)||(typeof SLANG!=='undefined'&&SLANG)||(typeof document!=='undefined'&&document.documentElement.lang)||'fr';return g.nl&&g.nl[String(l).slice(0,2)]||g.n;};
const codeNom=(g,l)=>codeN(g,l)+(g.beta?' (beta)':'');
const codeById=id=>Object.values(CODE_GAMES).find(g=>g.id===id)||null;
// the game of a code without its dash (new: 7 or 9 characters, former: 6 or 8), null if none; a spectators' code
const codeGame=c=>{c=String(c||'');if(c.length===7||c.length===9)return CODE_GAMES[c.slice(0,2)]||null;
  if(c.length===6||c.length===8)for(const k in CODE_GAMES)if(CODE_GAMES[k].old===c[0])return CODE_GAMES[k];return null;};
const codeWatch=c=>c.length===8||c.length===9;
// a code as shown and put in links: the dash after the game's two letters (a former code, or any other, as it is)
const codeShow=c=>(c=String(c||''))&&(c.length===7||c.length===9)&&CODE_GAMES[c.slice(0,2)]?c.slice(0,2)+'-'+c.slice(2):c;
// what was typed or pasted (a code, a whole invitation link): {c: the code without its dash, w: a spectators' one (or a
// #watch- link), g: its game} · {m: '#…', a Mochalunt link} · {e: the key of the message to show}
function codeRead(raw){const s=String(raw||'').trim();if(!s)return {e:'codeEmpty'};
  const mo=/#((?:join|watch)-[a-z0-9]{6,8}-\S*)$/i.exec(s);if(mo)return {m:'#'+mo[1]};   // a match's code (6 or 8), then a dash
  const lk=/#(join|watch|host)-([a-z0-9-]+)$/i.exec(s);if(!lk&&/[/:#.]/.test(s))return {e:'codeBad'};
  const c=(lk?lk[2]:s).toLowerCase().replace(/[^a-z0-9]/g,''),g=codeGame(c);
  if(!g)return {e:c.length<6?'codeShort':c.length>9?'codeLong':'codeBad'};
  return {c,w:codeWatch(c)||!!lk&&lk[1].toLowerCase()==='watch',g};}
// the address a code read leads to (from the site's home page or another game's page)
const codeHref=r=>r.m?'mochalunt.html'+r.m:r.g.page+'.html#'+(r.w?'watch-':'join-')+codeShow(r.c);
