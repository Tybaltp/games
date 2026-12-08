// Entropy : le moteur WebAssembly (entropy.wasm, moteur.c) derrière une fonction JavaScript, pour Node et le navigateur.
// moteur(X) → {chercher(S, o)} ; X : les exports de entropy.wasm, instancié avec env.now = () => performance.now()
// (charger(octets) le fait). S : {n, b (n² couleurs, −1 vide ; case n·y + x, y = 0 la rangée du haut), sac (n), ph (1 le
// Chaos pose son jeton, 2 l'Ordre glisse), jeton}. o : {N, iter, budget, limite, K, delta, tirages, plancher, graine,
// table, memo, coupes, tous, garder} (moteur.c, « Les options »). Rend null si rien n'est à jouer, sinon {coup, valeur,
// prof, noeuds, feuilles, lignes, cand, arret, noeudsDer, ms, plancher, vPlancher, tous?}. Coups comme fast.js : pose =
// la case, glissement f → t = (f + 1)·64 + t, passe = −1.
'use strict';
(function(root){
  const OPT=['N','iter','budget','limite','K','delta','tirages','plancher','graine','table','memo','coupes','tous','garder','elagO','elagC'];
  const RES=['coup','valeur','prof','noeuds','feuilles','lignes','cand','arret','noeudsDer','ms','plancher','vPlancher'];
  function moteur(X){
    function chercher(S,o){
      const P=new Int8Array(X.memory.buffer,X.epos(),59),O=new Float64Array(X.memory.buffer,X.eopt(),16);
      P[0]=S.n;P[1]=S.ph;P[2]=S.jeton;for(let c=0;c<7;c++)P[3+c]=c<S.n?S.sac[c]:0;for(let i=0;i<49;i++)P[10+i]=i<S.n*S.n?S.b[i]:0;
      O.fill(0);OPT.forEach((k,i)=>{if(o[k]!=null)O[i]=+o[k];});
      if(!X.chercher())return null;
      const R=new Float64Array(X.memory.buffer,X.eres(),16),r={};RES.forEach((k,i)=>{r[k]=R[i];});
      if(o.tous){const n=X.etousn(),M=new Int32Array(X.memory.buffer,X.etousm(),n),V=new Float64Array(X.memory.buffer,X.etousv(),n);r.tous=[];for(let i=0;i<n;i++)r.tous.push([M[i],V[i]]);}
      return r;}
    return {chercher};}
  const imports=()=>({env:{now:()=>(typeof performance!=='undefined'?performance.now():Date.now()),emscripten_notify_memory_growth:()=>{}},
    wasi_snapshot_preview1:{proc_exit:()=>{},fd_write:()=>0,fd_close:()=>0,fd_seek:()=>0}});
  function chargerSync(octets){const X=new WebAssembly.Instance(new WebAssembly.Module(octets),imports()).exports;if(X._initialize)X._initialize();return moteur(X);}
  async function charger(octets){const {instance}=await WebAssembly.instantiate(octets,imports());const X=instance.exports;if(X._initialize)X._initialize();return moteur(X);}
  const api={moteur,charger,chargerSync};
  if(typeof module!=='undefined')module.exports=api;else (root.Glue=root.Glue||{}).entropy=api;
})(typeof globalThis!=='undefined'?globalThis:this);
