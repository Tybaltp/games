// La coquille du site (index.html): a page of the site opened on its own (a link received, a bookmark, a new tab) goes
// into it at once, at the same address (./?<page>#…); not over file://, not 404.html, not a page in a sub-folder, not in
// a frame, not with ?solo (a page on its own, for tests)
(function(){try{if(window.top!==window||!/^https?:$/.test(location.protocol)||/[?&]solo(&|$)/.test(location.search))return;
  const me=document.currentScript&&document.currentScript.src,root=me?me.replace(/common\/theme\.js.*$/,''):'',here=location.href.split(/[?#]/)[0];
  if(!root||here.replace(/[^/]*$/,'')!==root)return;const f=here.slice(root.length);
  if(!/^[a-z0-9][a-z0-9-]*\.html$/.test(f)||f==='index.html'||f==='404.html')return;
  // ?noserveur (the game server taken as unavailable, common/core.js) goes with it, to the page in the frame
  location.replace(root+'?'+f.replace(/\.html$/,'')+(/[?&]noserveur(=|&|$)/.test(location.search)?'&noserveur':'')+location.hash);}catch(e){}})();
// Light or dark: the device's setting by default; the header button switches between light and dark (two states, SVG icons
// of fixed size, sun = light, moon = dark: a character was drawn tiny by Android's fonts) and the choice is kept in
// games-theme for every page of the site (an old « auto » stored there counts as no choice). Loaded in <head>, so a page
// is painted in its theme at once.
// The pages' dark colours apply under @media (prefers-color-scheme:dark) to :root:not([data-theme="light"]), and to
// :root[data-theme="dark"] whatever the device says.
// Also the header's language frame: the current code, a menu of the languages dropping from it (the page's own script
// handles the [data-lang] items and sets <html lang>, read here for the label).
(function(){const K='games-theme',ST=['light','dark'],root=document.documentElement;
  const MQ=window.matchMedia?matchMedia('(prefers-color-scheme: dark)'):null;
  // th : the visitor's choice, or null (the device's setting); eff() : the theme on screen
  const read=()=>{let v=null;try{v=JSON.parse(localStorage.getItem(K));}catch(e){}return ST.includes(v)?v:null;};
  let th=read();const eff=()=>th||(MQ&&MQ.matches?'dark':'light');
  const set=()=>{if(!th)root.removeAttribute('data-theme');else root.setAttribute('data-theme',th);};set();
  // a switch is instant: no colour transition caught halfway (a card's title kept the other theme's ink)
  const swap=()=>{const st=document.createElement('style');st.textContent='*,*::before,*::after{transition:none!important}';document.head.appendChild(st);
    set();getComputedStyle(root).color;setTimeout(()=>st.remove(),50);};
  const TXT={fr:{light:'Thème : clair',dark:'Thème : sombre'},
    en:{light:'Theme: light',dark:'Theme: dark'},
    es:{light:'Tema: claro',dark:'Tema: oscuro'}},ICON={light:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto"><circle cx="8" cy="8" r="2.8"/><path d="M8 1.2v1.6M8 13.2v1.6M1.2 8h1.6M13.2 8h1.6M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M3.2 12.8l1.1-1.1M11.7 4.3l1.1-1.1"/></svg>',
    dark:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto"><path d="M13.5 9.6A5.8 5.8 0 1 1 6.4 2.5a4.6 4.6 0 0 0 7.1 7.1z"/></svg>'};
  // The theme button and the language menu live in the header's .seg (common/entete.js draws it). attach() can be called
  // again when the header is drawn anew (a game's page, common/core.js): it takes the .seg now in the page.
  let b=null,lb=null,mn=null,bound=false;
  const label=()=>{const l=/^en/.test(root.lang||'')?'en':/^es/.test(root.lang||'')?'es':'fr';if(lb)lb.textContent=l.toUpperCase();if(!b)return;const e=eff();b.innerHTML=ICON[e];b.title=TXT[l][e];b.setAttribute('aria-label',TXT[l][e]);};
  const open=o=>{if(!mn||!lb)return;mn.hidden=!o;lb.setAttribute('aria-expanded',o?'true':'false');};
  function add(){const seg=document.querySelector('header .seg');if(!seg||b&&seg.contains(b))return;
    b=document.createElement('button');b.type='button';b.className='themeBtn';
    b.onclick=()=>{th=eff()==='dark'?'light':'dark';try{localStorage.setItem(K,JSON.stringify(th));}catch(e){}swap();label();};
    seg.prepend(b);
    lb=seg.querySelector('.langBtn');mn=seg.querySelector('.langdd .menu');
    if(lb&&mn){lb.addEventListener('click',e=>{e.stopPropagation();open(mn.hidden);if(!mn.hidden){const cur=mn.querySelector('[aria-pressed="true"]')||mn.firstElementChild;cur&&cur.focus();}});
      mn.addEventListener('click',()=>{open(false);lb.focus();});}
    if(!bound){bound=true;
      document.addEventListener('click',e=>{if(mn&&!mn.hidden&&!mn.contains(e.target))open(false);});
      document.addEventListener('keydown',e=>{if(!mn||mn.hidden)return;if(e.key==='Escape'){open(false);lb.focus();}
        else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const it=[...mn.querySelectorAll('button')],i=it.indexOf(document.activeElement);it[(i+(e.key==='ArrowDown'?1:-1)+it.length)%it.length].focus();}});
      new MutationObserver(label).observe(root,{attributes:true,attributeFilter:['lang']});}
    label();}
  window.WAYA_THEME={attach:add};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
  // another tab of the site changed it
  window.addEventListener('storage',e=>{if(e.key===K){th=read();swap();label();}});
  // no choice made: the icon follows the device when its setting changes
  if(MQ){const f=()=>{if(!th)label();};MQ.addEventListener?MQ.addEventListener('change',f):MQ.addListener&&MQ.addListener(f);}})();
