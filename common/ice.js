'use strict';
// The ICE servers of every PeerJS link of the site, in one place: the game's table (common/core.js), the coquille's link
// and voice (common/coquille.js), the search for a match's table (mochalunt.html). Google's STUN, then Metered's relay
// (TURN, free plan; a static credential, meant to be public): UDP and TCP on 80, UDP on 443, TLS on 443 (the hotel or
// office that lets only HTTPS out). The direct link stays the first choice: the relay only serves when no other way works.
// ?netblock in the address (the page, or the site's frame: /?pente&netblock): a blocked network, for trying (no server,
// relay only: no candidate at all, the network test fails, links never form).
// ?relay (same places, for testing only): every link forced through the relay; ?relay=tls: only through TLS on 443.
const ICE=(()=>{
  // the switches as read when the page opened (the site's frame then rewrites its address): those of the frame's own
  // page, from window.ICE_Q, kept for the pages it shows
  const q=(()=>{let s=location.search;try{if(top!==window)s+=' '+(top.ICE_Q||top.location.search);}catch(e){}return s;})();
  window.ICE_Q=q;
  const has=k=>new RegExp('[?&]'+k+'\\b').test(q);
  const U={username:'872a7c0b5bd18f0b78cfe3ec',credential:'7udiXXeHGgE7ROGk'};
  const STUN=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.relay.metered.ca:80'}];
  const TURN=[{urls:['turn:global.relay.metered.ca:80','turn:global.relay.metered.ca:80?transport=tcp',
    'turn:global.relay.metered.ca:443','turns:global.relay.metered.ca:443?transport=tcp'],...U}];
  const TLS=[{urls:'turns:global.relay.metered.ca:443?transport=tcp',...U}];
  const sim=has('netblock'),relay=/[?&]relay=tls\b/.test(q)?'tls':has('relay')?'all':'';
  const servers=()=>sim?[]:relay==='tls'?TLS:relay?TURN:[...STUN,...TURN];
  const config=()=>sim||relay?{iceServers:servers(),iceTransportPolicy:'relay'}:{iceServers:servers()};
  return {sim,relay,servers,config,opts:(debug=1)=>({debug,config:config()})};
})();
