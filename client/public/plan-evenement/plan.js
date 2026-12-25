// Éditeur de plan de terrain, monté dans une fiche évènement.
window.PlanTerrain=(()=>{
// Correspondance par défaut entre éléments du plan et articles de stock, remplaçable par ctx.stock
const STOCK_DEFAUT={vauban:'a01',podium:'a02',table:'a03',chaise:'a04',t3:'a05',expo:'a06',sono:'a07',ge:'a08',ben:'a09'};
const GABARIT=`<div class="pt">
<header><div class="tit"><h1><span id="ti"></span><small id="st"></small></h1>
<span id="et" role="status"></span></div><span id="plusm"><button id="lieu">Lieu</button><button id="png">Image PNG</button></span><button id="undo" title="Annuler (Ctrl+Z)" aria-label="Annuler"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3"/></svg><span class="lg">Annuler</span></button><button id="redo" title="Rétablir (Ctrl+Y)" aria-label="Rétablir"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6 5 5-5 5M20 11H10a5 5 0 0 0 0 10h3"/></svg><span class="lg">Rétablir</span></button><button id="go3" class="go"><span class="lg">Focus </span>3D</button><button id="plusb" aria-label="Autres actions" aria-expanded="false"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg></button><button id="fin" aria-label="Fermer"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><span class="lg">Fermer</span></button></header>
<aside id="lib" aria-label="Bibliothèque"><div class="poi"><button aria-label="Fermer le panneau"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><h2>Placer un élément</h2><input id="q" type="search" placeholder="Rechercher : barrière, secours…" aria-label="Rechercher un élément"><div id="list"></div></aside>
<main id="map"><canvas id="cv" tabindex="0" aria-label="Plan de terrain"></canvas>
<div id="bases" class="fl"><button id="bfond" aria-expanded="false"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/></svg>Fond</button><span id="bb" style="display:flex;flex-wrap:wrap;gap:4px"></span><label id="fadeL">Estomper<input id="fade" type="range" min="0" max="85" value="0"></label><label class="ck"><input id="noms" type="checkbox" checked>Noms des rues</label></div>
<div id="zoom" class="fl"><button id="zp" aria-label="Zoomer">+</button><button id="zm" aria-label="Dézoomer">−</button><button id="zf" aria-label="Recadrer sur le plan" style="font-size:14px">Tout</button></div>
<div id="mini" class="fl" role="group" aria-label="Élément choisi" hidden><b id="mn"></b><button data-m="regler">Régler</button><button data-m="dup">Dupliquer</button><button data-m="del" class="bad">Supprimer</button></div>
<div id="hint" class="fl" hidden><span id="ht"></span><button id="hd">Terminer</button></div>
<div id="src">© IGN, Géoplateforme</div></main>
<aside id="side" aria-label="Réglages et contrôles"><div class="poi"><button aria-label="Fermer le panneau"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="tabs" id="tabs"></div><div id="pane"></div></aside>
<nav id="dock"><button data-d="lib"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Éléments</button><button data-d="sel"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 3 14 8-6 2-2 6z"/></svg>Sélection</button><button data-d="chk"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/></svg>Sécurité<i id="nal" hidden></i></button><button data-d="inv"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v13H4zM4 7l2-3h12l2 3M9 11h6"/></svg>Matériel</button><button data-d="ver"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v5l3 2M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/></svg>Versions</button></nav>
<div id="d3" hidden><div id="d3b" class="fl"><button id="d3plus" class="go">Ajouter</button><button id="d3a"><span class="lg">Vue aérienne</span><span class="ct">Aérien</span></button><button id="d3w"><span class="lg">À hauteur d’homme</span><span class="ct">À pied</span></button><button id="d3g" aria-label="Réglages de la vue" aria-expanded="false"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5"/></svg></button><span id="d3r"><button id="d3f">Public</button><button id="d3e">Été</button><button id="d3n">Noms des rues</button><button id="d3l">Lieux</button><button id="d3v2" aria-pressed="false">Voitures</button><label>Heure <b id="d3t"></b><input id="d3h" type="range" min="0" max="24" step="0.25"></label><label id="d3ml" hidden>Marée <b id="d3mt">basse</b><input id="d3mr" type="range" min="0" max="100" step="5" value="0"></label><button id="d3p">Image PNG</button><button id="d3k" aria-pressed="false" hidden>Corriger une façade</button></span><button id="d3c" hidden>Revenir à la zone</button><button id="d3x"><span class="lg">Retour au plan</span><span class="ct">← Plan</span></button><span id="d3i"></span></div><div id="d3m" class="fl" role="region" aria-label="Ajouter un élément" hidden><h2>Ajouter un élément<button id="d3mx">Fermer</button></h2><input id="q3" type="search" placeholder="Rechercher : tente, bateau…" aria-label="Rechercher un élément"><div id="list3"></div></div>
<div id="d3h2" class="fl" role="status" hidden><span id="d3ht"></span><button id="d3f2">Terminer</button></div>
<div id="d3j" aria-hidden="true"><i></i></div>
<div id="d3v" class="fl" role="group" aria-label="Déplacements"><button data-v="tourneG" aria-label="Tourner à gauche">↺</button><button data-v="avant" aria-label="Avancer">▲</button><button data-v="tourneD" aria-label="Tourner à droite">↻</button><button data-v="gauche" aria-label="Aller à gauche">◀</button><button data-v="nord" aria-label="Remettre le nord en haut">N</button><button data-v="droite" aria-label="Aller à droite">▶</button><button data-v="approche" data-air aria-label="S’approcher">+</button><button data-v="arriere" aria-label="Reculer">▼</button><button data-v="recule" data-air aria-label="S’éloigner">−</button></div>
<div id="d3o" class="fl" role="region" aria-label="Réglage de l’objet" hidden></div><div id="d3q" class="fl" role="region" aria-label="Correction de la façade" hidden></div><div id="d3en" class="fl" role="region" aria-label="Entrer dans le bâtiment" hidden></div><div id="d3s">Volumes et arbres : LiDAR HD IGN. Façades reconstituées d’après des photos <a href="https://panoramax.openstreetmap.fr" target="_blank" rel="noopener">Panoramax</a> de 2016 (cquest, CC BY-SA 4.0), extrapolées là où il n’y a pas de photo. Soleil du 15 février, ou du 21 juin en « Été ». Lampadaires imaginés.</div></div>
<div id="int" class="int" role="dialog" aria-modal="true" aria-label="Intérieur du bâtiment" hidden></div></div>`;
/* ctx : base (adresse du dossier), stock (élément du plan -> code d'article), vauban (longueur d'une barrière), mode (edit, lecture, apercu),
   today, fmtD, jalon, getEvent, articles, sansStock (message si la réservation est impossible), applyQuantities, downloads, toast, fermer,
   carte (consultation libre : la 3D s'ouvre d'elle-même au point donné, et la quitter ferme l'éditeur),
   suivi(implantations) : appelé à l'ouverture puis à chaque changement du matériel posé,
   interieurs (liste, lire(clé), url, et pour les comptes qui modifient : garder, envoyer, retirer, lirePlan ; voir interieur3d.js),
   initial (plan enregistré, JSON), point (latitude et longitude de l'évènement), garde(json), versions, figer(nom, json), version(id) */
const mount=async(hote,ctx)=>{
const BASE=ctx.base??'plan/',STOCK=ctx.stock??STOCK_DEFAUT;
const rac=hote.attachShadow({mode:'open'});rac.innerHTML=`<link rel="stylesheet" href="${BASE}plan.css">`+GABARIT;await new Promise(f=>{const l=rac.querySelector('link');l.onload=l.onerror=f;setTimeout(f,4000)});
const $=i=>rac.getElementById(i),edit=ctx.mode==='edit';rac.querySelector('.pt').classList.toggle('lecture',!edit);rac.querySelector('.pt').classList.toggle('apercu',ctx.mode==='apercu');
// Écran tactile sans souris : gestes au doigt, manette de marche. petit() : panneaux glissés par-dessus la carte plutôt que posés à côté
const tactile=matchMedia('(hover:none) and (pointer:coarse)').matches,petit=()=>innerWidth<=1000,couche=()=>petit()&&innerHeight<=520;rac.querySelector('.pt').classList.toggle('tactile',tactile);
const cv=$('cv'),cx=cv.getContext('2d'),W=640,H=480;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nf=(n,d=0)=>n.toLocaleString('fr-FR',{maximumFractionDigits:d,minimumFractionDigits:d});
// Catalogue : catalogue.js
const{FAMILLES:CATS,types,note}=window.CataloguePlan,T=types(ctx.vauban),MAXI=400;
const col=t=>t==='cortege'?'#e0a800':t==='zone'||t==='public'?'#0b6fb8':CATS[T[t].c][1];
// og : d'où vient l'objet, « r » la régie, « c » un contrat ; absent, le stock de la régie d'abord. pose : choix pour les prochains objets
let pose='';const orig=()=>pose?{og:pose}:{};
let uid=1;const O=(t,x,y,r=0,n='')=>({...orig(),id:uid++,t,x,y,r,w:T[t].o[0],d:T[t].o[1],h:T[t].o[2],n,...(T[t].per?{per:T[t].per}:{}),...(t==='public'?{dens:.3}:{})}),P=(t,p,n='')=>({...(T[t].c==='tra'?{}:orig()),id:uid++,t,p,n,...(T[t].hs?{h:T[t].h}:{}),...(T[t].lw?{w:T[t].w}:{}),...(t==='zone'?{dens:2}:t==='bande'?{dens:1}:t==='voie'?{w:3}:t==='pas'?{w:4,h:3.5,est:1,f:'plat'}:{})});
// Passages couverts : là où une voie de la BD TOPO de l'IGN traverse un immeuble. h : hauteur limite indiquée par l'IGN, sinon à relever.
const passages=()=>[['Rue Jean Bart',366.65,232.8,367.35,221.1,4,3.4],['Cour Thévenet',378.3,310.3,372.4,310.3,4,3.4],['Rue Thévenet, vers la place Jean Bart',362.25,342.1,361.65,352.2,4],['Cours François Bart, côté ouest',347.2,84.3,335.5,81.9,4,2.8],['Cours François Bart, côté est',408.3,89.7,393.2,90,4,2.8],['Place du Commandant Dewulf',465.45,358,466.05,343.4,3]].map(([n,a,b,c,d,w,h])=>({...P('pas',[[a,b],[c,d]],n),w,...(h?{h,est:0}:{})}));
const L93=window.LieuxIGN,local=()=>L93.estCentre(S.site);
let lieuConnu=!!(ctx.initial||ctx.point);const site0=ctx.point?L93.siteDe(L93.versLambert(ctx.point.lat,ctx.point.lon)):{...L93.CENTRE};
let S={pas:1,items:L93.estCentre(site0)?passages():[],base:'clair',fade:0,reperes:[],site:site0},sel=null,tool=null,draft=null,tab='chk',undo=[],redo=[],G=null,V={x:325,y:252,z:8},mouse=null,dpr=1,cw=0,ch=0,area=null,moving=null;
// Les données viennent de la base partagée : types et nombres sont contrôlés avant usage
const nb=(v,d,a=-1e4,b=1e4)=>{v=+v;return Number.isFinite(v)?Math.max(a,Math.min(b,v)):d},pts2=p=>Array.isArray(p)?p.filter(q=>Array.isArray(q)&&q.length>1).slice(0,2000).map(q=>[nb(q[0],0),nb(q[1],0)]):[];
const propre=i=>{const t=T[i?.t];if(!t)return null;const o={id:nb(i.id,0,0,1e9),t:i.t,n:String(i.n??'').slice(0,60)};if(t.k){o.p=pts2(i.p);if(o.p.length<2)return null;if(i.t==='zone'||i.t==='bande')o.dens=nb(i.dens,t.c==='tra'?2:1,.1,8);if(t.hs)o.h=nb(i.h,t.h,.5,60);if(t.lw)o.w=nb(i.w,t.w,.2,60);if(i.t==='bachecom'){o.tx=String(i.tx??'').slice(0,120);for(const k of['cb','ct'])if(/^#[0-9a-f]{6}$/i.test(i[k]))o[k]=i[k];if(i.md==='long')o.md='long';if(i.ogc==='r'||i.ogc==='c')o.ogc=i.ogc}if(i.t==='voie')o.w=nb(i.w,3,.5,200);if(i.t==='pas'){o.w=nb(i.w,4,.5,200);o.h=nb(i.h,3.5,.5,200);o.est=i.est?1:0;o.f=i.f==='voute'?'voute':'plat'}}else{o.x=nb(i.x,0);o.y=nb(i.y,0);o.r=nb(i.r,0);o.w=nb(i.w,t.o[0],.05,MAXI);o.d=nb(i.d,t.o[1],.05,MAXI);o.h=nb(i.h,t.o[2],.01,MAXI);if(t.per)o.per=nb(i.per,t.per,0,100);if(i.t==='public')o.dens=nb(i.dens,.3,.02,8);if(i.s)o.s=nb(i.s,0,0,1e9)}if(i.og==='r'||i.og==='c')o.og=i.og;return o};
// Matériel posé dans les bâtiments : { clé du bâtiment: { nom, niveaux: { niveau: { nom, items } } } }. Un bâtiment vidé disparaît.
const lireInt=o=>{const r={};for(const[k,b]of Object.entries(o&&typeof o==='object'?o:{}).slice(0,200)){const n={};for(const[q,v]of Object.entries(b?.niveaux||{})){const l=(Array.isArray(v?.items)?v.items:[]).map(propre).filter(Boolean);if(l.length)n[q]={nom:String(v.nom??'').slice(0,40),items:l}}if(Object.keys(n).length)r[k]={nom:String(b.nom??'').slice(0,120),niveaux:n}}return Object.keys(r).length?{interieurs:r}:{}};
const dansInt=()=>Object.values(S.interieurs||{}).flatMap(b=>Object.values(b.niveaux).flatMap(n=>n.items));
// Un plan s'ouvre toujours sur le plan clair, quel que soit le fond affiché à l'enregistrement ; le choix fait ensuite tient jusqu'à la fermeture
const load=d=>{if(!d||!Array.isArray(d.items))return;const v=new Set;S={pas:1,items:d.items.map(propre).filter(Boolean),base:S.base,fade:d.pas===2?nb(d.fade,0,0,85):d.fade===35?0:nb(d.fade,0,0,85),noms:d.noms!==false,reperes:(Array.isArray(d.reperes)?d.reperes:[]).slice(0,300).map(r=>({x:nb(r?.x,0),y:nb(r?.y,0),h:nb(r?.h,5,0,500),n:String(r?.n??'').slice(0,120),k:String(r?.k??'').slice(0,80)})).filter(r=>r.n),...lireInt(d.interieurs),site:d.site?{x:nb(d.site.x,L93.CENTRE.x,0,2e6),y:nb(d.site.y,L93.CENTRE.y,5e6,8e6)}:{...L93.CENTRE}};uid=1+S.items.reduce((m,i)=>Math.max(m,i.id),0);uid=S.items.reduce((m,i)=>Math.max(m,(i.s||0)+1),uid);for(const i of S.items){if(!i.id||v.has(i.id))i.id=uid++;v.add(i.id)}if(!d.pas&&local())S.items.push(...passages())};
// pas : version du format. Les plans de la version 1 portaient un voile de 35 % posé d'office, retiré à la lecture.
const ser=()=>JSON.stringify({pas:2,items:S.items,base:S.base,fade:S.fade,noms:S.noms!==false,...(S.reperes.length?{reperes:S.reperes}:{}),...(S.interieurs?{interieurs:S.interieurs}:{}),site:S.site});
let dernier='',dirty=false,tS=null,file=Promise.resolve(),fini=false,vers=ctx.versions??[];
const etat=m=>{$('et').textContent=m};
// Les enregistrements se suivent, jamais deux à la fois. En cas d'échec, « dirty » reste vrai et la fermeture prévient.
const ecrire=async()=>{const j=ser();if(j!==dernier)try{await ctx.garde(j);dernier=j}catch(e){etat('Non enregistré');ctx.toast(e?.status?e.message:'Enregistrement du plan impossible : vérifiez la connexion.');return}if(ser()===dernier){dirty=false;etat('Enregistré')}};
const flush=()=>{clearTimeout(tS);tS=null;return file=file.then(ecrire)};
/* Une clôture habillée d'une bâche de com compte aussi comme clôture de chantier, avec sa propre origine (ogc). */
const avecClotures=l=>l.flatMap(i=>i.t==='bachecom'?[i,{t:'heras',p:i.p,og:i.ogc}]:[i]);
/* Suivi des implantations : à chaque changement, l'application reçoit le compte des objets, par type et par origine. Longueurs en mètres
   (l), surfaces en m² (s, au sol ; f, de face), pièces d'un tracé (pieces). */
const implantations=()=>{const m=new Map;for(const i of avecClotures([...S.items,...dansInt()])){const t=T[i.t];if(!t||t.c==='tra'||i.t==='voie')continue;const og=i.og||'',k=i.t+'|'+og,r=m.get(k)||m.set(k,{t:i.t,n:t.n,c:t.c,og,nb:0,pieces:0,l:0,s:0,f:0,w:0,h:0}).get(k);r.nb++;if(t.k==='z')r.s+=area2(i.p);else if(i.p){const l=len(i.p);r.l+=l;r.pieces+=t.u?pieces(i):0;r.s+=l*(i.w||t.w||1)}else{r.s+=i.w*i.d;r.f+=i.w*i.h;r.w+=i.w;r.h+=i.h}}return[...m.values()]};
let suivis='';const suivre=()=>{if(!ctx.suivi||fini)return;const l=implantations(),j=JSON.stringify(l);if(j!==suivis){suivis=j;ctx.suivi(l)}};
const save=()=>{suivre();if(!edit||ser()===dernier)return;dirty=true;etat('Enregistrement…');clearTimeout(tS);tS=setTimeout(flush,700)};
const snap=()=>{undo.push(JSON.stringify(S.items));if(undo.length>80)undo.shift();redo=[]};
const get=id=>S.items.find(i=>i.id===id);
// Géométrie
const rad=a=>a*Math.PI/180;
const loc=(o,x,y)=>{const a=rad(o.r),dx=x-o.x,dy=y-o.y;return[dx*Math.cos(a)+dy*Math.sin(a),-dx*Math.sin(a)+dy*Math.cos(a)]};
const wor=(o,u,v)=>{const a=rad(o.r);return[o.x+u*Math.cos(a)-v*Math.sin(a),o.y+u*Math.sin(a)+v*Math.cos(a)]};
const dSeg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
const dLine=(p,l)=>{let m=1e9;for(let i=1;i<l.length;i++)m=Math.min(m,dSeg(p,l[i-1],l[i]));return m};
const len=l=>l.reduce((s,p,i)=>i?s+Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]):0,0);
const area2=l=>Math.abs(l.reduce((s,p,i)=>{const q=l[(i+1)%l.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
const inside=(p,l)=>{let c=false;for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>p[1])!==(l[j][1]>p[1])&&p[0]<(l[j][0]-l[i][0])*(p[1]-l[i][1])/(l[j][1]-l[i][1])+l[i][0])c=!c;return c};
const sousPas=p=>S.items.some(i=>i.t==='pas'&&i.p.length>1&&dLine(p,i.p)<=i.w/2);
const inBld=p=>G&&!sousPas(p)&&G.b.some(b=>p[0]>=b.x0&&p[0]<=b.x1&&p[1]>=b.y0&&p[1]<=b.y1&&inside(p,b.p[0])&&!b.p.slice(1).some(h=>inside(p,h)));
const inEau=p=>!!G&&(!!G.mer?.mer(...p)||G.e.some(q=>inside(p,q[0])&&!q.slice(1).some(h=>inside(p,h))));
const along=(l,st)=>{const r=[l[0]];for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/st));for(let k=1;k<=n;k++)r.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}return r};
const edge=o=>{const r=[],nu=Math.ceil(o.w/.4),nv=Math.ceil(o.d/.4);for(let i=0;i<=nu;i++)for(const v of[-.5,.5])r.push(wor(o,(i/nu-.5)*o.w,v*o.d));for(let i=0;i<=nv;i++)for(const u of[-.5,.5])r.push(wor(o,u*o.w,(i/nv-.5)*o.d));return r};
const box=i=>{const p=i.p||edge(i);return[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]};
const name=i=>i.n||T[i.t].n;
const pieces=i=>Math.ceil(len(i.p)/T[i.t].u-1e-6);
// Contrôles
let A=[];
const check=()=>{ver++;A=[];const L=S.items.filter(i=>i.t==='voie');
for(const v of L){
 if(v.w<3)A.push({id:v.id,m:`Voie de ${nf(v.w,1)} m de large. Le guide de l’Orne demande 3 m au minimum.`});
 if(along(v.p,1).some(inBld))A.push({id:v.id,m:'L’axe de la voie traverse un bâtiment.'});
 // Gabarit des voies engins : 3,50 m de hauteur libre (repère repris par les SDIS, par ex. fiche voie engins du SDIS 86, 2024)
 const ax=along(v.p,.5);for(const q of S.items)if(q.t==='pas'&&ax.some(p=>dLine(p,q.p)<q.w/2)){if(q.est)A.push({id:q.id,m:'La voie de secours passe dessous, mais la hauteur libre reste à relever.'});else if(q.h<3.5)A.push({id:q.id,m:`Hauteur libre de ${nf(q.h,2)} m sur la voie de secours. Une voie engins en demande 3,50 m.`});if(q.w<v.w)A.push({id:q.id,m:`Passage de ${nf(q.w,1)} m, plus étroit que la voie de secours.`})}
 const b=box(v),half=v.w/2;
 for(const i of S.items){if(i===v||T[i.t].k==='z'||T[i.t].sol||T[i.t].veh&&i.t!=='vbelier'||T[i.t].k==='l'&&!T[i.t].u)continue;
  if(i.x!==undefined&&(i.x<b[0]-12||i.x>b[2]+12||i.y<b[1]-12||i.y>b[3]+12))continue;
  const pts=i.p?along(i.p,.5):edge(i);let m=1e9;for(const p of pts)m=Math.min(m,dLine(p,v.p));
  if(!i.p&&v.p.some(p=>{const q=loc(i,...p);return Math.abs(q[0])<i.w/2&&Math.abs(q[1])<i.d/2}))m=0;
  if(half-m>.05)A.push({id:i.id,m:`Empiète de ${nf(half-m,1)} m sur la voie de secours.`})}}
for(const i of S.items)if(i.x!==undefined&&inBld([i.x,i.y]))A.push({id:i.id,m:'Posé sur un bâtiment.'});
for(const i of S.items){const t=T[i.t];
 if(G?.mer&&!t.eau&&i.t!=='mes'&&(i.p||[[i.x,i.y]]).some(p=>G.mer.recouvert(...p)))A.push({id:i.id,m:'Recouvert à marée haute, selon une pente de plage supposée. Vérifiez l’horaire et le coefficient de marée.'});
 if(i.x!==undefined&&G){const o=inEau([i.x,i.y]);if(t.eau&&!o)A.push({id:i.id,m:G.mer?.recouvert(i.x,i.y)?'Ce bateau s’échoue à marée basse.':'Ce bateau n’est pas sur l’eau.'});if(!t.eau&&o)A.push({id:i.id,m:'Posé sur l’eau.'})}
 // Hauteur libre des câbles et guirlandes au-dessus d'une voie engins : même repère de 3,50 m que pour les passages
 if(t.hs&&i.p.length>1&&i.h-.4<3.5){const q=along(i.p,.5);if(L.some(v=>q.some(p=>dLine(p,v.p)<v.w/2)))A.push({id:i.id,m:`Accroché à ${nf(i.h,1)} m au-dessus de la voie de secours : le passage descend sous 3,50 m.`})}
 if(i.per)for(const o of S.items)if(o!==i&&o.x!==undefined&&!T[o.t].sol&&Math.hypot(o.x-i.x,o.y-i.y)<i.per+Math.hypot(o.w,o.d)/2&&edge(o).concat([[o.x,o.y]]).some(p=>Math.hypot(p[0]-i.x,p[1]-i.y)<i.per))A.push({id:o.id,m:`Dans la zone à laisser libre autour de « ${name(i)} ».`})}};
// Noms de rues : tronçons de même nom raccordés, puis étiquettes posées le long du tracé
const chnG=new WeakMap;const chaines=G=>{let chn=chnG.get(G.r);if(chn)return chn;const by={};for(const r of G.r)if(r.n)(by[r.n]||=[]).push(r.p.map(p=>[...p]));chn=[];for(const n in by){const L=by[n].sort((a,b)=>len(b)-len(a));while(L.length){let c=L.shift(),ok=true;while(ok){ok=false;for(let i=0;i<L.length;i++){let q=L[i];const pr=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.6,dir=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);let av=null;if(pr(c[c.length-1],q[0]))av=q;else if(pr(c[c.length-1],q[q.length-1]))av=[...q].reverse();if(av){const t=Math.cos(dir(c[c.length-2],c[c.length-1])-dir(av[0],av[1]));if(t>.6){c=[...c,...av.slice(1)];L.splice(i,1);ok=true;break}}let ar=null;if(pr(c[0],q[q.length-1]))ar=q;else if(pr(c[0],q[0]))ar=[...q].reverse();if(ar){const t=Math.cos(dir(ar[ar.length-2],ar[ar.length-1])-dir(c[0],c[1]));if(t>.6){c=[...ar.slice(0,-1),...c];L.splice(i,1);ok=true;break}}}}chn.push({n,p:c,l:len(c)})}}chn.sort((a,b)=>b.l-a.l);chnG.set(G.r,chn);return chn};
// Point et direction à l'abscisse s
const abs=(p,s)=>{for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s<=l||i===p.length-1){const t=l?s/l:0;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/(l||1),(b[1]-a[1])/(l||1)]}s-=l}};
// Étiquettes [texte, longueur, points le long du tracé] ; h : hauteur des lettres en m, pas : écart entre deux rappels
const etiq=(G,pas,h=2.3)=>{const o=[];for(const c of chaines(G)){const t=c.n.toUpperCase(),L=t.length*h*.5;if(c.l<L+2)continue;const n=Math.max(1,Math.floor(c.l/(L+pas)));for(let k=0;k<n;k++){const lib=c.l/n-L,m0=c.l*(k+.5)/n;let m=m0,best=1e9;
  // Place l'étiquette là où le tracé est droit et le moins encombré
  for(const d of[0,-.2,.2,-.35,.35,-.48,.48]){const s=m0+d*lib,ang=[-.5,-.25,0,.25,.5].map(f=>abs(c.p,s+f*L));let v=Math.abs(d);for(let i=1;i<5;i++)v+=20*(1-ang[i][2]*ang[i-1][2]-ang[i][3]*ang[i-1][3]);for(const it of S.items)if(!it.p&&Math.hypot(it.x-ang[2][0],it.y-ang[2][1])<L){const q=(it.x-ang[2][0])*ang[2][2]+(it.y-ang[2][1])*ang[2][3],w=Math.abs((it.y-ang[2][1])*ang[2][2]-(it.x-ang[2][0])*ang[2][3]);if(Math.abs(q)<L/2+2&&w<5)v+=1}if(v<best){best=v;m=s}}
  const a=abs(c.p,m),inv=a[2]<-.05||Math.abs(a[2])<=.05&&a[3]>0,q=[];if(o.some(e=>e.t===t&&Math.hypot(e.m[0]-a[0],e.m[1]-a[1])<L))continue;for(let i=0;i<=16;i++){const s=m+(inv?-1:1)*(i/16-.5)*L,e=abs(c.p,s);q.push(inv?[e[0],e[1],-e[2],-e[3]]:e)}for(let i=0;i<=16;i++){let u=0,v=0;for(let j=-3;j<4;j++){const e=q[Math.max(0,Math.min(16,i+j))];u+=e[2];v+=e[3]}const l=Math.hypot(u,v)||1;q[i][4]=u/l;q[i][5]=v/l}o.push({t,L,m:a,p:q.map(e=>[e[0],e[1],e[4],e[5]])})}}return o};
const nomsRues=(G,pas,h)=>etiq(G,pas,h);const reperes=(G,pas)=>{const o=[];for(const c of chaines(G)){if(c.l<14)continue;const n=Math.max(1,Math.round(c.l/pas));for(let k=0;k<n;k++){const[x,y,u,v]=abs(c.p,c.l*(k+.5)/n),t=c.n.toUpperCase();if(!o.some(e=>Math.hypot(e.x-x,e.y-y)<9))o.push({t,x,y,u,v})}}return o};let et2=null;const etiq2=h=>{const k=Math.round(Math.log(h)*8);if(et2?.k!==k)et2={k,l:etiq(G,Math.max(45,h*14),Math.exp(k/8)*1.04)};return et2.l};
// Dessin
const img={},ims={ico:BASE+'icones.png',mat:BASE+'icones-materiel.webp'};
// Icônes : rendus des modèles 3D. [x, y, largeur, hauteur de la vue de dessus]
const IC={"voie":[0,0,192,77],"poste":[192,0,192,128],"vsav":[384,0,192,66],"fpt":[576,0,192,60],"ext":[768,0,192,192],"pc":[960,0,192,80],"sortie":[1152,0,192,48],"rass":[1344,0,192,192],"beton":[0,384,192,58],"vbelier":[192,384,192,69],"filtre":[384,384,192,128],"vauban":[576,384,192,58],"heras":[768,384,192,33],"police":[960,384,192,38],"scene":[1152,384,192,154],"podium":[1344,384,192,128],"son":[0,768,192,192],"regie":[192,768,192,192],"t3":[384,768,192,192],"t5":[576,768,192,192],"buv":[768,768,192,144],"food":[960,768,192,77],"pmr":[1152,768,192,96],"wc":[1344,768,192,192],"wcp":[0,1152,192,192],"uri":[192,1152,192,192],"eau":[384,1152,192,192],"ben":[576,1152,192,151],"ge":[768,1152,192,90],"mat":[960,1152,192,192],"cof":[1152,1152,192,120],"cortege":[1344,1152,192,85],"mes":[0,1536,192,42],"zone":[192,1536,192,163],"pas":[384,1536,192,192],"table":[576,1536,192,85],"chaise":[768,1536,192,192],"expo":[960,1536,192,48],"sono":[1152,1536,192,192]};
for(const k in IC){const[x,y,w,h]=IC[k];IC[k]={f:'ico',x,y,t:[x,y+192,w,h]}}
// Matériel ajouté ensuite : planche produite par outils/icones-plan.cjs
const PLANCHE=window.IconesMateriel;for(const k in PLANCHE.pos){const[x,y,...t]=PLANCHE.pos[k];IC[k]={f:'mat',x,y,t}}
const icone=k=>{const q=IC[k],[W,H]=q.f==='ico'?[1536,1920]:PLANCHE.taille,e=44/192;return`background:#fff url(${ims[q.f]}) ${-q.x*e}px ${-q.y*e}px/${W*e}px ${H*e}px no-repeat;border-color:${col(k)}`};
// Répartition des pastilles : regroupe les éléments identiques voisins, écarte les autres. Recalculée si le zoom ou le plan change.
let BR=19,lay=null,ver=0;
// Pastille dessinée une fois puis réutilisée
const bc=new Map,badge=(t,al,on,k)=>{const key=[t,al,on,k,BR,!!img.ico?.naturalWidth,!!img.mat?.naturalWidth].join();if(bc.has(key))return bc.get(key);if(bc.size>400)bc.clear();const e=document.createElement('canvas'),n=BR*2+6,R=BR-1,r=8;e.width=e.height=Math.ceil(n*k);const c=e.getContext('2d'),q=IC[t],x=n/2,y=n/2;c.scale(e.width/n,e.width/n);c.imageSmoothingQuality='high';c.beginPath();c.moveTo(x-R+r,y-R);c.arcTo(x+R,y-R,x+R,y+R,r);c.arcTo(x+R,y+R,x-R,y+R,r);c.arcTo(x-R,y+R,x-R,y-R,r);c.arcTo(x-R,y-R,x+R,y-R,r);c.closePath();c.fillStyle='#fffffff2';c.fill();c.strokeStyle=al?'#d3151c':col(t);c.lineWidth=al||on?3.5:2;c.stroke();if(img[q.f]?.naturalWidth)c.drawImage(img[q.f],q.x,q.y,192,192,x-R+2,y-R+2,R*2-4,R*2-4);bc.set(key,e);return e};
const layout=zr=>{const f=BR/19,pas=Math.round(Math.log(zr)*10),z=Math.exp(pas/10),key=BR+'|'+pas+'|'+ver+'|'+sel,cale=()=>{if(lay.z!==zr){lay.z=zr;for(const b of lay.l){b.ax=b.wx*zr;b.ay=b.wy*zr;b.x=b.ax+b.dx;b.y=b.ay+b.dy}}return lay.l};if(lay?.key===key)return cale();
 const l=[],g=new Map,K=(a,b)=>a*100003+b,near=(x,y)=>{const r=[],a=Math.floor(x/40),b=Math.floor(y/40);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=g.get(K(a+i,b+j));if(q)for(const e of q)r.push(e)}return r};
 const put=(i,wx,wy)=>{const x=wx*z,y=wy*z,on=i.id===sel;if(!on){const m=near(x,y).find(b=>b.t===i.t&&!b.on&&!i.n&&!b.i.n&&Math.hypot(b.ax-x,b.ay-y)<36);if(m){m.n++;return}}
  let px=x,py=y;for(const[u,v]of[[0,0],[0,-1],[0,1],[1,0],[-1,0],[.75,-.75],[-.75,-.75],[.75,.75],[-.75,.75],[0,-2],[0,2],[1,-2],[-1,-2],[1,2],[-1,2]]){const X=x+u*38*f,Y=y+v*38*f;if(!near(X,Y).some(b=>Math.abs(b.x-X)<36*f&&Math.abs(b.y-Y)<36*f)){px=X;py=Y;break}}
  const b={i,t:i.t,x:px,y:py,ax:x,ay:y,wx,wy,dx:px-x,dy:py-y,n:1,on};l.push(b);const k=K(Math.floor(px/40),Math.floor(py/40));g.has(k)?g.get(k).push(b):g.set(k,[b])};
 for(const i of[...S.items].sort((a,b)=>(b.id===sel)-(a.id===sel)||!!b.n-!!a.n))if(!i.p){if(!(T[i.t].veh&&i.w*z>64))put(i,i.x,i.y)}
 for(const i of S.items)if(i.p&&i.p.length>1&&i.t!=='mes'){if(T[i.t].k==='z'){const b=box(i);put(i,(b[0]+b[2])/2,(b[1]+b[3])/2)}else{const a=along(i.p,1),m=a[Math.floor(a.length*(i.t==='voie'?.62:.45))];put(i,...m)}}
 lay={key,l,z:0};return cale()};
let pB,pE,pV,pR={};
const path=(ps)=>{const q=new Path2D;for(const r of ps){r.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p));q.closePath()}return q};
const scr=(x,y)=>[(x-V.x)*V.z+cw/2,(y-V.y)*V.z+ch/2],wld=(x,y)=>[(x-cw/2)/V.z+V.x,(y-ch/2)/V.z+V.y];
const txt=(c,s,x,y,sz,f,w=600,halo='#fff')=>{c.font=`${w} ${sz}px Barlow,Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';if(halo){c.strokeStyle=halo;c.lineWidth=3.5;c.lineJoin='round';c.strokeText(s,x,y)}c.fillStyle=f;c.fillText(s,x,y)};
const paint=(c=cx,exp=false)=>{
 const t0=performance.now(),z=V.z,k=exp||dpr;c.setTransform(k,0,0,k,0,0);c.fillStyle=S.base==='clair'?'#f6f4ee':'#e4e6e4';c.fillRect(0,0,cw,ch);
 const world=()=>c.setTransform(k*z,0,0,k*z,k*(cw/2-V.x*z),k*(ch/2-V.y*z)),screen=()=>c.setTransform(k,0,0,k,0,0);
 world();
 if(S.base==='clair'&&G){c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
  {const m=G.mer?.plan();if(m)c.drawImage(m,0,0,W,H)}c.fillStyle='#bcd9ea';c.fill(pE,'evenodd');c.fillStyle='#d5e3c6';c.fill(pV,'evenodd');c.lineCap=c.lineJoin='round';c.strokeStyle='#fff';for(const w in pR){c.lineWidth=Math.max(1.5,+w);c.stroke(pR[w])}
  c.fillStyle='#d8cfc2';c.fill(pB,'evenodd');c.strokeStyle='#9c9080';c.lineWidth=Math.max(.15,1/z);c.stroke(pB);c.restore()}
 else{const im=img[S.base==='ign'?'ign':'photo'];if(im?.complete&&im.naturalWidth){c.imageSmoothingEnabled=z<12;c.drawImage(im,0,0,W,H)}if(S.fade){c.fillStyle=`rgba(255,255,255,${S.fade/100})`;c.fillRect(0,0,W,H)}}
 screen();
 const N=S.items.length;const pl=(p,cl)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(...scr(...q)):c.moveTo(...scr(...q)));cl&&c.closePath()};
 const bad=new Set(A.map(a=>a.id));
 const order=i=>T[i.t].k==='z'?0:i.t==='pas'?.5:i.t==='cortege'?1:i.t==='voie'?2:T[i.t].k?3:4;
 const all=[...S.items].sort((a,b)=>order(a)-order(b));if(draft)all.push({...draft,p:mouse?[...draft.p,mouse]:draft.p,d_:1});
 const streets=()=>{if(!G||S.noms===false||S.base==='ign')return;const clair=S.base==='clair',px=Math.max(15,Math.min(46,2.3*z)),h=px/z;c.font=`700 ${px}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  for(const e of etiq2(h)){const[x,y]=scr(...e.m);if(x<-300||y<-300||x>cw+300||y>ch+300)continue;const T=[...e.t],w=T.map(g=>c.measureText(g).width+px*.06),W2=w.reduce((a,b)=>a+b,0);const sr=Math.min(1,e.L*z/W2);for(let i=0;i<w.length;i++)w[i]*=sr;let s=.5-W2*sr/(e.L*z)/2;for(let i=0;i<T.length;i++){const f=Math.max(0,Math.min(1,s+w[i]/(e.L*z)/2))*16,a=Math.min(15,f|0),t=f-a,p=e.p[a],q=e.p[a+1];s+=w[i]/(e.L*z);const[X,Y]=scr(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t);c.save();c.translate(X,Y);c.rotate(Math.atan2(p[3],p[2]));c.scale(sr,1);if(clair){c.fillStyle='#4a5560';c.fillText(T[i],0,px*.05)}else{c.strokeStyle='rgba(20,28,34,.8)';c.lineWidth=px*.2;c.strokeText(T[i],0,px*.05);c.fillStyle='#fff';c.fillText(T[i],0,px*.05)}c.restore()}}};let named=false;
 c.lineCap='butt';c.lineJoin='round';
 for(const i of all){if(!i.p&&!named){named=true;streets()}const f=col(i.t),t=T[i.t],on=i.id===sel&&!exp;
  if(i.p){if(!i.p.length)continue;
   if(t.k==='z'){pl(i.p,1);c.fillStyle=f+'40';c.fill();c.strokeStyle=f;c.lineWidth=2;c.stroke();}
   else if(i.t==='pas'){const w=(i.w||t.w)/2,n=i.p.length-1,D=k=>{const a=i.p[Math.max(0,k-1)],b=i.p[Math.min(n,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]},cote=s=>i.p.map((p,k)=>{const d=D(k);return[p[0]-d[1]*w*s,p[1]+d[0]*w*s]});pl(i.p);c.strokeStyle='rgba(20,32,42,.62)';c.lineWidth=w*2*z;c.stroke();c.setLineDash([6,4]);for(const s of[-1,1]){pl(cote(s));c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}c.setLineDash([]);for(const k of[0,n]){const p=i.p[k],d=D(k);pl([[p[0]-d[1]*w,p[1]+d[0]*w],[p[0]+d[1]*w,p[1]-d[0]*w]]);c.strokeStyle='#fff';c.lineWidth=7;c.stroke();c.strokeStyle='#14202a';c.lineWidth=4;c.stroke()}}
   else{pl(i.p);if(t.w>1||i.t==='voie'){c.strokeStyle=f+(i.t==='voie'?'66':'80');c.lineWidth=(i.w||t.w)*z;c.stroke();pl(i.p);c.setLineDash([10,7]);c.strokeStyle=f;c.lineWidth=2;c.stroke();c.setLineDash([])}
    else{c.strokeStyle='#fff';c.lineWidth=6;c.stroke();c.strokeStyle=f;c.lineWidth=3;if(t.u)c.setLineDash([Math.max(3,t.u*z-2),2]);c.stroke();c.setLineDash([]);if(t.u&&z>7){c.lineWidth=2;c.beginPath();for(let n=1;n<i.p.length;n++){const a=i.p[n-1],b=i.p[n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(l/t.u)),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];for(let k=0;k<m;k++)for(const e of[.12,.88]){const s=(k+e)*l/m,x=a[0]+u[0]*s,y=a[1]+u[1]*s;c.moveTo(...scr(x-u[1]*.32,y+u[0]*.32));c.lineTo(...scr(x+u[1]*.32,y-u[0]*.32))}}c.stroke()}}
    if(i.t==='bachecom'&&i.tx&&z>3){let a=i.p[0],b=i.p[1];for(let n=2;n<i.p.length;n++)if(Math.hypot(i.p[n][0]-i.p[n-1][0],i.p[n][1]-i.p[n-1][1])>Math.hypot(b[0]-a[0],b[1]-a[1])){a=i.p[n-1];b=i.p[n]}const[x,y]=scr((a[0]+b[0])/2,(a[1]+b[1])/2);let g=Math.atan2(b[1]-a[1],b[0]-a[0]);if(Math.abs(g)>Math.PI/2)g-=Math.PI*Math.sign(g);const l=i.tx.replace(/\s*\/\s*/g,' ');c.save();c.translate(x,y);c.rotate(g);txt(c,l.length>42?l.slice(0,40)+'…':l,0,28,13,'#14202a');c.restore()}
    if(i.t==='mes'||i.d_||on){const p=i.p[i.p.length-1],[x,y]=scr(...p);txt(c,nf(len(i.p),1)+' m',x,y-16,15,'#14202a')}
    else if(i.t==='voie'&&z>12){const[x,y]=scr(...i.p[i.p.length>>1]);txt(c,`${name(i)}, ${nf(i.w,1)} m`,x,y,14,'#a50d13')}}
   if(on)for(const p of i.p){const[x,y]=scr(...p);c.beginPath();c.arc(x,y,7,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle='#14202a';c.lineWidth=2.5;c.stroke()}
   continue}
  const[x,y]=scr(i.x,i.y);if(x<-150||y<-150||x>cw+150||y>ch+150)continue;
  const w=i.w*z,d=i.d*z,q=IC[i.t];
  if(i.per){c.beginPath();c.arc(x,y,i.per*z,0,7);c.fillStyle='#d3151c1a';c.fill();c.setLineDash([5,4]);c.strokeStyle='#d3151c';c.lineWidth=1.5;c.stroke();c.setLineDash([])}
  if(i.t==='public'){const R=Math.max(1.6,.23*z),l=CataloguePlan.semis(i);c.save();c.translate(x,y);c.rotate(rad(i.r));c.beginPath();c.rect(-w/2,-d/2,w,d);c.fillStyle='#0b6fb81f';c.fill();c.setLineDash([6,5]);c.strokeStyle='#0b6fb8';c.lineWidth=1.5;c.stroke();c.setLineDash([]);
   l.forEach((p,n)=>{const a=p[0]*z,b=p[1]*z;c.beginPath();c.ellipse(a,b,R*1.15,R*.75,-p[2],0,7);c.fillStyle=['#2c4a7c','#a8272b','#d3a52a','#2f6a4d','#5f3a70','#c06a35'][n%6];c.fill();if(R>2.4){c.beginPath();c.arc(a,b,R*.52,0,7);c.fillStyle=['#3a2a1d','#5b3a1f','#1b1512'][n%3];c.fill()}});c.restore()}
  else{c.save();c.translate(x,y);c.rotate(rad(i.r));if(img[q.f]?.naturalWidth&&Math.max(w,d)>(N>300?30:8)){c.shadowColor='#0007';c.shadowBlur=N>300?0:4*k;c.shadowOffsetY=N>300?0:1.5*k;c.drawImage(img[q.f],...q.t,-w*.6,-d*.6,w*1.2,d*1.2)}else{c.fillStyle=f;c.fillRect(-w/2,-d/2,w,d)}
  c.restore()}
  if(bad.has(i.id)&&!exp){c.save();c.translate(x,y);c.rotate(rad(i.r));c.strokeStyle='#d3151c';c.lineWidth=3;c.setLineDash([5,3]);const a=Math.max(w,22)+8,b=Math.max(d,22)+8;c.strokeRect(-a/2,-b/2,a,b);c.restore()}
  if(on){c.save();c.translate(x,y);c.rotate(rad(i.r));const a=Math.max(w,16)+8,b=Math.max(d,16)+8;c.strokeStyle='#14202a';c.lineWidth=2.5;c.strokeRect(-a/2,-b/2,a,b);c.beginPath();c.moveTo(0,-b/2);c.lineTo(0,-b/2-22);c.stroke();c.beginPath();c.arc(0,-b/2-22,8,0,7);c.fillStyle='#ffd21f';c.fill();c.stroke();c.restore()}
 }
 if(!named)streets();
 const ox=cw/2-V.x*z,oy=ch/2-V.y*z,L=layout(z).filter(b=>b.x+ox>-40&&b.y+oy>-40&&b.x+ox<cw+40&&b.y+oy<ch+40);
 for(const b of L)if(b.x!==b.ax||b.y!==b.ay){c.strokeStyle='#14202a';c.lineWidth=1.5;c.beginPath();c.moveTo(b.ax+ox,b.ay+oy);c.lineTo(b.x+ox,b.y+oy);c.stroke();c.fillStyle='#14202a';c.beginPath();c.arc(b.ax+ox,b.ay+oy,3,0,7);c.fill()}
 for(const b of L){const x=b.x+ox,y=b.y+oy,R=BR-1,al=bad.has(b.i.id)&&!exp;c.drawImage(badge(b.t,al,b.on,k),x-BR-3,y-BR-3,BR*2+6,BR*2+6);
  if(b.n>1||al){c.beginPath();c.arc(x+R-1,y-R+1,9,0,7);c.fillStyle=al?'#d3151c':'#14202a';c.fill();txt(c,al?'!':b.n,x+R-1,y-R+1.5,12,'#fff',600,null)}
  const nm=b.i.n;if(b.t==='zone'||b.t==='bande'||b.t==='public')txt(c,`${nf(jauge(b.i))} pers.`,x,y+R+11,15,col(b.t));else if(T[b.t].k==='z'&&(nm||z>5))txt(c,nm||T[b.t].n,x,y+R+11,13,col(b.t));else if(b.t==='pas'&&z>4)txt(c,b.i.est?'h ?':`h ${nf(b.i.h,1)} m`,x,y+R+11,14,'#14202a');else if(nm&&!b.i.p&&z>9)txt(c,nm,x,y+R+11,13,'#14202a')}
 if(area){const a=scr(area[0],area[1]),b=scr(area[2],area[3]);c.fillStyle='#ffd21f40';c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.strokeStyle='#14202a';c.lineWidth=2;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
 // échelle
 const st=[1,2,5,10,20,50,100,200].find(s=>s*z>70)||200,by=ch-14;c.fillStyle='#fffd';c.fillRect(8,by-22,st*z+70,30);c.fillStyle='#14202a';c.fillRect(16,by-4,st*z,4);c.fillRect(16,by-10,2,10);c.fillRect(14+st*z,by-10,2,10);txt(c,st+' m',16+st*z+28,by-5,14,'#14202a',600,null);
 if(exp){const e=ctx.getEvent(),l=`${e.titre||'Évènement'}, ${ctx.fmtD(e.date)}`;c.font='600 18px Barlow,Arial,sans-serif';const w=c.measureText(l).width+28;c.fillStyle='#fffd';c.fillRect(8,8,w,34);txt(c,l,8+w/2,26,18,'#14202a',600,null);txt(c,'Fond © IGN',cw-60,ch-12,13,'#14202a')}
 return performance.now()-t0};
let raf=0;const draw=()=>{raf||=requestAnimationFrame(()=>{raf=0;paint()})};
// Panneaux
/* Personnes d'une zone ou d'un groupe de public */
const jauge=i=>(i.p?area2(i.p):i.w*i.d)*(i.dens||0);
const TABS={sel:'Sélection',chk:'Sécurité',inv:'Matériel',ver:'Versions'};
const need=[['Voie de secours',['voie']],['Entrées et sorties du public',['sortie','filtre','issue']],['Poste de secours',['poste','posteav']],['PC organisation',['pc']],['Extincteurs',['ext']],['Dispositif anti-bélier',['beton','vbelier','pitagone','pitagone44','plotacier','herse','gba','blocage','jardin']],['Sanitaires',['wc','wcp','uri','wcreseau','wcmodule','wcbloc','wcsec','wcrang','urif']],['Point d’eau potable',['eau','fontaine']]];
/* Texte et couleurs d'une bâche de com, dans le panneau du plan (p = « e- ») comme dans celui de la 3D (« o- ») */
const reglageBache=(i,p)=>{const[f,t]=CataloguePlan.teintes(i);return`<label class="f">Texte de la bâche<input id="${p}tx" type="text" maxlength="120" value="${esc(i.tx||'')}" placeholder="Vide : bâche unie"></label><p class="s">Une barre / passe à la ligne.</p><label class="f">Disposition<select id="${p}md"><option value="">SUR CHAQUE PANNEAU</option><option value="long"${i.md==='long'?' selected':''}>SUR PLUSIEURS PANNEAUX</option></select></label><div class="row"><label>Fond<input id="${p}cb" type="color" value="${f}"></label><label>Texte<input id="${p}ct" type="color" value="${t}"></label></div>`};
const BACHE=['tx','md','cb','ct'];
/* Une clôture posée reçoit sa bâche, ou la rend, sans changer de place */
const habiller=()=>{const i=get(sel);if(!i)return;snap();if(i.t==='bachecom'){i.t='heras';if(i.ogc)i.og=i.ogc;else delete i.og;for(const k of[...BACHE,'ogc'])delete i[k]}else{i.t='bachecom';i.tx='';if(i.og)i.ogc=i.og;delete i.og}refresh();($('d3').hidden?$('e-tx'):$('o-tx'))?.focus()};
const pane=()=>{$('tabs').innerHTML=Object.entries(TABS).map(([k,n])=>`<button data-t="${k}" aria-pressed="${k===tab}">${n}</button>`).join('');
 const i=get(sel),cnt=t=>S.items.filter(x=>t.includes(x.t)).length;let h='';
 if(tab==='sel'){
  if(!i)h='<h2>Rien de sélectionné</h2><p>Touchez un élément du plan pour le déplacer, le tourner ou changer ses dimensions.</p>';
  else{h=`<h2>${esc(T[i.t].n)}</h2><label class="f">Nom affiché<input id="e-n" value="${esc(i.n)}" maxlength="60"></label>`;
   const F=(k,l,v,s=.1,m=.1)=>`<label>${l}<input id="e-${k}" type="number" step="${s}" min="${m}" value="${+v.toFixed(2)}"></label>`;
   if(i.p){if(i.t==='zone'||i.t==='bande')h+=`<div class="row">${F('dens','Personnes par m²',i.dens,.5,.1)}</div><p class="big">${nf(area2(i.p)*i.dens)}</p><p>personnes sur ${nf(area2(i.p))} m²</p>`;else if(T[i.t].k==='z')h+=`<p class="big">${nf(area2(i.p))} m²</p>`;else h+=`${T[i.t].hs||T[i.t].lw?`<div class="row">${T[i.t].lw?F('w','Largeur (m)',i.w,.1,.2):''}${T[i.t].hs?F('h','Hauteur (m)',i.h,.1,.5):''}</div>`:''}${i.t==='voie'?`<div class="row">${F('w','Largeur (m)',i.w,.5,1)}</div>`:''}${i.t==='pas'?`<div class="row">${F('w','Largeur (m)',i.w,.1,1)}${F('h','Hauteur libre (m)',i.h,.1,1.8)}<label>Forme<select id="e-f"><option value="plat">PLAFOND PLAT</option><option value="voute"${i.f==='voute'?' selected':''}>VOÛTE</option></select></label></div><p${i.est?' class="bad"':''}>${i.est?'<b>Hauteur à relever sur place.</b> La valeur affichée est une hypothèse.':'Hauteur limite indiquée par l’IGN ou saisie par vous.'}</p>`:''}<p class="big">${nf(len(i.p),1)} m</p>${T[i.t].u&&!T[i.t].met?`<p>soit ${pieces(i)} pièces de ${nf(T[i.t].u,2)} m</p>`:''}`;if(i.t==='bachecom')h+=reglageBache(i,'e-');if(i.t==='bachecom'||i.t==='heras')h+=`<button data-a="bache" style="margin-bottom:8px">${i.t==='heras'?'Ajouter une bâche de com':'Retirer la bâche'}</button>`;h+='<p class="s">Tirez les points ronds pour modifier le tracé.</p>'}
   else h+=`<div class="row">${F('w','Largeur (m)',i.w)}${F('d','Profondeur (m)',i.d)}${F('h','Hauteur (m)',i.h)}${F('r','Rotation (°)',i.r,5,-360)}${i.t==='public'?F('dens','Personnes par m²',i.dens,.05,.02):''}${T[i.t].per?F('per','Zone libre autour (m)',i.per||0,.5,0):''}</div>${T[i.t].per?'<p class="s">Distance de départ à caler avec le SDIS.</p>':''}`;
   if(i.t==='public')h+=`<p class="big">${nf(jauge(i))}</p><p>personnes sur ${nf(i.w*i.d)} m². Élargissez la zone ou changez la densité : 0,1 pour des passants, 0,3 pour un public clairsemé, 1 pour une assistance.</p>`;
   if(!i.p)h+=`<h2>Poser en rangées</h2><div class="row"><label>Rangées<input id="g-r" type="number" min="1" max="60" value="1"></label><label>Par rangée<input id="g-c" type="number" min="1" max="60" value="5"></label><label>Espace (m)<input id="g-s" type="number" min="0" step="0.1" value="0.2"></label><button data-a="rang" style="align-self:end">Poser</button></div>`;
   {const m=note(i,{aire:i.p?area2(i.p):0});if(m)h+=`<p>${esc(m)}</p>`}
   for(const a of A.filter(a=>a.id===i.id))h+=`<p class="bad"><b>${esc(a.m)}</b></p>`;
   if(ctx.suivi&&T[i.t].c!=='tra'&&i.t!=='voie')h+=`<h2>D’où vient-il ?</h2>${choixOrigine(i)}`;
   h+='<div class="row"><button data-a="dup">Dupliquer</button><button data-a="del" class="bad">Supprimer</button></div>'}}
 if(tab==='lieu'){h=`<h2>Lieu du plan</h2><p>La carte couvre 640 × 480 m autour du point choisi.</p><form><label class="f">Adresse ou nom du lieu<input id="l-q" maxlength="200" value="${esc(rech.q)}"></label><button data-a="cherche">Rechercher</button></form>${rech.m?`<p style="margin-top:12px">${esc(rech.m)}</p>`:''}<ul style="margin-top:12px">${rech.l.map((r,n)=>`<li><span>${esc(r.nom)}</span><button data-l="${n}">Choisir</button></li>`).join('')}</ul><h2>Décaler la carte</h2><p>Glissez le plan, puis recentrez la carte sur le milieu de l’écran. Les éléments posés gardent leur place réelle.</p><button data-a="centre">Recentrer la carte ici</button><p class="s" style="margin-top:16px">${local()?'Ce quartier a ses toits et ses arbres relevés par LiDAR.':'Ici, la vue 3D montre les bâtiments à leur hauteur IGN, avec les toits et la végétation du LiDAR, un sol dessiné, des façades et des lampadaires imaginés.'}</p>`}
 if(tab==='chk'){const j=S.items.filter(x=>x.t==='zone'||x.t==='public').reduce((s,x)=>s+jauge(x),0),e=Math.ceil(j/750),ne=cnt(['eau']);
  h=`<h2>${A.length?`${A.length} point${A.length>1?'s':''} à corriger`:'Aucun obstacle détecté'}</h2>${A.length?`<ul>${A.map(a=>`<li><span><b class="bad">${esc(name(get(a.id)))}</b><br>${esc(a.m)}</span><button data-g="${a.id}">Voir</button></li>`).join('')}</ul>`:'<p class="good">La voie de secours est dégagée et rien n’est posé sur un bâtiment.</p>'}
  <h2>Jauge des zones</h2><p class="big">${nf(j)}</p><p>personnes au maximum, selon la densité que vous fixez par zone.${j?` Repère OMS d’un robinet pour 750 personnes : ${e} nécessaire${e>1?'s':''}, <b class="${ne<e?'bad':'good'}">${ne} posé${ne>1?'s':''}</b>.`:''}</p>
  ${(()=>{const d=+ctx.getEvent().jauge||0;return d?`<p class="${j<d?'bad':'good'}"><b>Jauge déclarée pour l’évènement : ${nf(d)}.</b> ${j<d?`Il manque ${nf(d-j)} places dans les zones public.`:'Les zones public suffisent.'}</p>`:''})()}<h2>Éléments attendus sur le plan</h2><ul>${need.map(([n,t])=>{const c=cnt(t);return`<li><span>${n}</span><b class="${c?'good':'bad'}">${c?c+' sur le plan':'Manquant'}</b></li>`}).join('')}</ul>
  <p class="s">D’après le <a href="https://www.loire-atlantique.gouv.fr/index.php/contenu/telechargement/57441/420448/file/Dossier_Grands_Rassemblements_2023_v3.2.pdf" target="_blank" rel="noopener">dossier Grands rassemblements de Loire-Atlantique</a>. Les exigences du Nord restent à vérifier. Ces contrôles ne remplacent pas l’avis du SDIS.</p>`}
 if(tab==='inv'){h=`<h2>Matériel à prévoir</h2>${table()}<div class="row" style="margin-top:12px"><button data-a="csv">Fichier CSV</button><button data-a="copy">Copier</button></div>
  ${S.interieurs?`<h2>Dans les bâtiments</h2><p class="s">Compté dans le matériel ci-dessus.</p><ul>${Object.entries(S.interieurs).map(([k,b])=>`<li><span><b>${esc(b.nom||k)}</b><br>${Object.values(b.niveaux).map(n=>`${esc(n.nom)} : ${nf(n.items.length)} élément${n.items.length>1?'s':''}`).join('<br>')}</span><button data-int="${esc(k)}">Entrer</button></li>`).join('')}</ul>`:''}<h2>Réservation de stock</h2>${stock()}<h2>Plan</h2><button data-a="vide">Vider le plan</button>`}
 if(tab==='ver'){h=`<h2>Versions figées</h2><p>Figez une version à chaque réunion jalon pour garder l’historique.</p><form id="fz"><label class="f">Nom de la version<input id="fzl" maxlength="80" value="${esc(ctx.jalon()+', plan du '+ctx.fmtD(ctx.today))}"></label><button data-a="fige">Figer le plan actuel</button></form><ul style="margin-top:14px">${vers.map((v,i)=>`<li><span><b>${esc(v.label)}</b><br>${esc([ctx.fmtD(v.creeLe),v.auteur].filter(Boolean).join(', '))}</span><button data-r="${i}">Restaurer</button></li>`).join('')||'<li>Aucune version pour l’instant.</li>'}</ul>`}
 $('pane').innerHTML=h;$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;$('nal').hidden=!A.length;$('nal').textContent=A.length;$('mn').textContent=i?name(i):'';mini()};
const ORIGINES=[['','Auto','Le stock de la régie d’abord, le manque en location'],['r','Régie','Notre matériel, posé par nos agents'],['c','Contrat','Loué, acheté ou confié à un prestataire']];
const choixOrigine=i=>`<div class="row orig" role="group" aria-label="Origine de l’objet">${ORIGINES.map(([k,n,a])=>`<button data-og="${k}" title="${a}" aria-pressed="${(i.og||'')===k}">${n}</button>`).join('')}</div>`;
const donnerOrigine=(l,k,cl=[])=>{l=l.filter(i=>(i.og||'')!==k);cl=cl.filter(i=>(i.ogc||'')!==k);if(!l.length&&!cl.length)return;snap();for(const[q,c]of[[l,'og'],[cl,'ogc']])for(const i of q){if(k)i[c]=k;else delete i[c]}refresh()};
for(const p of['pane','d3o'])$(p).addEventListener('click',e=>{const b=e.target.closest('[data-og]'),i=get(sel);if(b&&i)donnerOrigine(serie(i),b.dataset.og)});
const inv=()=>{const m={};for(const i of[...S.items,...dansInt()]){const t=T[i.t];if(t.c==='tra'||i.t==='voie'||t.k==='z'&&i.t!=='tapis'&&i.t!=='plancher'||t.hors&&t.k!=='z')continue;const r=m[i.t]||={n:t.n,q:0,l:0,u:t.k==='z'?' m²':t.met?' m':''};r.q+=t.k==='z'?Math.ceil(area2(i.p)):t.met?Math.ceil(len(i.p)):t.u?pieces(i):1;if(t.u)r.l+=len(i.p)}return Object.values(m).sort((a,b)=>a.n.localeCompare(b.n,'fr'))};
const table=()=>`<table><tr><th>Élément</th><th>Quantité</th></tr>${inv().map(r=>`<tr><td>${esc(r.n)}${r.l?` <span class="s">${nf(r.l,1)} m</span>`:''}</td><td>${r.q}${r.u}</td></tr>`).join('')}</table>`;
const csv=()=>'\ufeffÉlément;Quantité;Longueur (m)\n'+inv().map(r=>`${r.n};${r.q}${r.u};${r.l?nf(r.l,1):''}`).join('\n');
// Rapprochement avec le stock du service
const besoin=()=>{const m={};for(const i of[...S.items,...dansInt()]){const a=STOCK[i.t];if(!a)continue;m[a]=(m[a]||0)+(i.t==='vauban'?pieces(i):i.t==='podium'?i.w*i.d:1)}for(const a in m)m[a]=Math.ceil(m[a]-1e-6);return m};
const stock=()=>{const b=besoin(),e=ctx.getEvent(),re=a=>+((e.materiel||[]).find(m=>m.a===a)||{}).q||0,L=ctx.articles().filter(a=>b[a.id]||re(a.id));if(ctx.sansStock)return`<p>${esc(ctx.sansStock)}</p>`;if(!L.length)return'<p>Rien sur ce plan ne vient du stock du service.</p>';const d=L.some(a=>b[a.id]&&b[a.id]!==re(a.id));return`<table><tr><th>Article</th><th>Plan</th><th>Réservé</th><th>Stock</th></tr>${L.map(a=>{const q=b[a.id]||0;return`<tr><td>${esc(a.nom)}</td><td>${nf(q)}</td><td${q&&q!==re(a.id)?' class="bad"':''}>${nf(re(a.id))}</td><td${q>a.total?' class="bad"':''}>${nf(+a.total||0)}</td></tr>`}).join('')}</table>${d?'<button data-a="stock" style="margin-top:12px">Reporter le plan dans la réservation</button>':'<p class="good" style="margin-top:10px">La réservation correspond au plan.</p>'}`};
const refresh=(p=true)=>{check();save();p&&pane();draw();if(!$('d3').hidden)maj3()};
// Menu par famille : une famille ouverte à la fois, toutes si l'on cherche. Il sert au plan et à la vue 3D.
const nu=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
let famille=null;
const taille=t=>t.o?t.o.slice(0,2).map(v=>nf(v,v%1?v<1?2:1:0)).join(' × ')+' m':t.k==='z'?'zone':t.met?'au mètre':'tracé';
const menu=(q,actif,d3)=>{const mots=nu(q).split(/\s+/).filter(Boolean).map(m=>m.length>3?m.replace(/[sx]$/,''):m),L=Object.entries(CATS).map(([c,[n]])=>[c,n,Object.entries(T).filter(([k,t])=>t.c===c&&!(d3&&(k==='mes'||k==='pas'))&&mots.every(m=>nu(t.n+' '+n+' '+(t.m||'')).includes(m)))]).filter(f=>f[2].length).sort((a,b)=>mots.length?mots.every(m=>nu(b[1]).includes(m))-mots.every(m=>nu(a[1]).includes(m)):0);
 return L.map(([c,n,l])=>{const o=mots.length>0||famille===c;return`<button class="fam" data-f="${c}" aria-expanded="${o}" style="--f:${CATS[c][1]}"><i class="k" style="${icone(l[0][0])}"></i><span>${n}</span><small>${l.length}</small></button>`+(o?`<div class="l">${l.map(([k,t])=>`<button data-k="${k}" aria-pressed="${actif===k}"><i class="k" style="${icone(k)}"></i><span>${t.n}<small>${taille(t)}</small></span></button>`).join('')}</div>`:'')}).join('')||'<p style="margin-top:14px">Aucun élément ne correspond.</p>'};
const lib=()=>{$('list').innerHTML=menu($('q').value,tool,false)};
const plier=(e,champ,suite)=>{const f=e.target.closest('[data-f]');if(!f)return false;if(!champ.value.trim()){famille=famille===f.dataset.f?null:f.dataset.f;suite();const l=f.dataset.f;champ.parentNode.querySelector(`[data-f="${l}"]`)?.scrollIntoView({block:'nearest'})}return true};
const hint=s=>{$('hint').hidden=!s;if(s)$('ht').textContent=s};
// Petit écran : un panneau à la fois, au-dessus de la carte. L'élément choisi reste visible à côté du panneau
let ouvert=null;const mini=()=>{$('mini').hidden=!get(sel)||!!tool||!edit||!!ouvert};
const dock=d=>{const neuf=d&&d!==ouvert;ouvert=d||null;for(const a of['lib','side'])$(a).classList.toggle('on',!!d&&(d==='lib')===(a==='lib'));for(const b of $('dock').children)b.setAttribute('aria-pressed',b.dataset.d===d);replier();mini();
 if(!neuf||!petit())return;hauteur(52);if(d!=='sel'||!get(sel))return;const q=scr(...pivot(get(sel)));if(couche()){const l=cw-$('side').offsetWidth;if(q[0]>l-40)V.x+=(q[0]-l/2)/V.z}else{const h=ch*.48;if(q[1]>h-40)V.y+=(q[1]-h/2)/V.z}draw()};
const hauteur=v=>rac.querySelector('.pt').style.setProperty('--hf',v+'%');
// Menus repliés du bandeau et des fonds de carte
const replier=sauf=>{for(const[b,m]of[['plusb','plusm'],['bfond','bases'],['d3g','d3r']])if(b!==sauf){$(m).classList.remove('on');$(b).setAttribute('aria-expanded',false)}};
const deplier=(b,m)=>{replier(b);$(b).setAttribute('aria-expanded',$(m).classList.toggle('on'))};
const setTool=k=>{tool=k;draft=null;area=null;cv.classList.toggle('pose',!!k);if(k)dock(null);else mini();$('hd').textContent=k&&!T[k]?.k?'Annuler':'Terminer';hint(!k?'':k==='3d'?(tactile?'Touchez l’endroit à voir en 3D, ou tracez un cadre autour':'Tracez un rectangle autour de la zone à voir en 3D'):T[k].k?`${T[k].n} : posez les points un à un`:`${T[k].n} : touchez le plan pour poser`);lib();draw()};
const finish=()=>{if(draft&&draft.p.length>=(T[draft.t].k==='z'?3:2)){snap();const i=P(draft.t,draft.p);S.items.push(i);sel=i.id;tab='sel';setTool(null);refresh()}else setTool(null)};
const hit=(sx,sy,marge=0)=>{const ox=cw/2-V.x*V.z,oy=ch/2-V.y*V.z,bg=layout(V.z).filter(b=>Math.abs(b.x+ox-sx)<BR+marge&&Math.abs(b.y+oy-sy)<BR+marge).pop();if(bg)return bg.i;const p=wld(sx,sy),t=(8+marge)/V.z;const os=S.items.filter(i=>!i.p).reverse();
 for(const i of os){const q=loc(i,...p);if(Math.abs(q[0])<Math.max(i.w/2,t)&&Math.abs(q[1])<Math.max(i.d/2,t))return i}
 const ls=S.items.filter(i=>i.p&&T[i.t].k==='l').reverse();for(const i of ls)if(dLine(p,i.p)<Math.max(t,(i.w||T[i.t].w)/2))return i;
 return S.items.filter(i=>T[i.t].k==='z').reverse().find(i=>inside(p,i.p))};
// Souris et doigts
const pt=new Map();let g=null;
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const zoomAt=(f,x=cw/2,y=ch/2)=>{const a=wld(x,y);V.z=Math.max(1.2,Math.min(60,V.z*f));const b=wld(x,y);V.x+=a[0]-b[0];V.y+=a[1]-b[1];draw()};
cv.addEventListener('pointerdown',e=>{if(ctx.mode==='apercu'&&e.pointerType==='touch')return;cv.setPointerCapture(e.pointerId);const p=xy(e),doigt=e.pointerType==='touch';pt.set(e.pointerId,p);replier();
 // Un second doigt posé change le geste en zoom : ce que le premier avait commencé est défait
 if(pt.size===2){if(g?.b&&g.moved){S.items=JSON.parse(g.b);refresh()}area=null;const[a,b]=[...pt.values()];g={m:'pinch',d:Math.hypot(a[0]-b[0],a[1]-b[1]),c:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return}
 const w=wld(...p);g={m:'pan',s:p,v:{...V},moved:false};
 if(e.button===1||e.button===2)return;
 if(tool==='3d'){g={m:'area',s:p,w};return}
 if(tool||!edit)return;
 const s=get(sel);if(s){if(s.p){const k=s.p.findIndex(q=>{const c=scr(...q);return Math.hypot(c[0]-p[0],c[1]-p[1])<(doigt?24:14)});if(k>=0){g={m:'pt',k,i:s,s:p,moved:false,b:JSON.stringify(S.items)};return}}
  else{const c=scr(s.x,s.y),l=Math.max(s.d*V.z,16)/2+26,a=rad(s.r);if(Math.hypot(c[0]+Math.sin(a)*l-p[0],c[1]-Math.cos(a)*l-p[1])<(doigt?26:16)){g={m:'rot',i:s,s:p,moved:false,b:JSON.stringify(S.items)};return}}}
 // Au doigt, on choisit d'abord un élément, on le déplace ensuite : glisser sur la carte ne bouscule rien
 const i=hit(...p,doigt?6:0);if(i&&(i.id===sel||!i.p&&!doigt))g={m:'move',i,s:p,w,o:i.p?i.p.map(q=>[...q]):[i.x,i.y],moved:false,b:JSON.stringify(S.items)}});
cv.addEventListener('pointermove',e=>{const p=xy(e);mouse=wld(...p);if(pt.has(e.pointerId))pt.set(e.pointerId,p);if(!g){if(draft)draw();return}
 if(g.m==='pinch'){if(pt.size<2)return;const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];V.x-=(c[0]-g.c[0])/V.z;V.y-=(c[1]-g.c[1])/V.z;zoomAt(d/g.d,...c);g.d=d;g.c=c;return}
 if(!g.moved&&Math.hypot(p[0]-g.s[0],p[1]-g.s[1])<(e.pointerType==='touch'?8:4))return;g.moved=true;const w=mouse;
 if(g.m==='pan'){V.x=g.v.x-(p[0]-g.s[0])/V.z;V.y=g.v.y-(p[1]-g.s[1])/V.z}
 else if(g.m==='area')area=[Math.min(g.w[0],w[0]),Math.min(g.w[1],w[1]),Math.max(g.w[0],w[0]),Math.max(g.w[1],w[1])];
 else if(g.m==='pt')g.i.p[g.k]=w;
 else if(g.m==='rot'){let a=Math.atan2(w[1]-g.i.y,w[0]-g.i.x)*180/Math.PI+90;if(!e.altKey)a=Math.round(a/5)*5;g.i.r=(a+360)%360}
 else if(g.m==='move'){sel=g.i.id;const dx=w[0]-g.w[0],dy=w[1]-g.w[1];if(g.i.p)g.i.p=g.o.map(q=>[q[0]+dx,q[1]+dy]);else{g.i.x=g.o[0]+dx;g.i.y=g.o[1]+dy}}
 if('pt rot move'.includes(g.m))check();draw()});
const up=e=>{const p=pt.get(e.pointerId);pt.delete(e.pointerId);if(!g||!p)return;const q=g;if(q.m==='pinch'){if(!pt.size)g=null;return}g=null;
 if(e.type==='pointercancel'){if(q.b){S.items=JSON.parse(q.b);refresh()}return}
 if(q.m==='area'){if(area&&area[2]-area[0]>5&&area[3]-area[1]>5){const a=area;setTool(null);open3d(a)}else if(!q.moved&&e.pointerType==='touch'){const[x,y]=q.w;setTool(null);open3d([x-45,y-35,x+45,y+35])}else{area=null;draw()}return}
 if(q.moved){if(q.b){undo.push(q.b);redo=[];tab='sel';refresh()}return}
 if(e.button>0||!edit)return;const w=wld(...p);
 if(tool){const n=performance.now(),deux=e.pointerType==='touch'&&draft&&n-tape[2]<350&&Math.hypot(p[0]-tape[0],p[1]-tape[1])<20;tape=[...p,n];if(deux)return finish();
  if(T[tool].k){draft||={t:tool,p:[],dens:2,w:tool==='voie'?3:undefined};draft.p.push(w);draw()}else{snap();const i=O(tool,...w);S.items.push(i);sel=i.id;tab='sel';refresh();if(e.pointerType==='touch')setTool(null)}return}
 const i=hit(...p,e.pointerType==='touch'?6:0);sel=i?i.id:null;tab=i?'sel':tab==='sel'?'chk':tab;if(petit())dock(null);pane();draw()};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
// Après un appui, le navigateur envoie aussi un clic : il tomberait sur le panneau qui vient de s'ouvrir sous le doigt
cv.addEventListener('touchend',e=>{if(ctx.mode!=='apercu'&&e.cancelable)e.preventDefault()},{passive:false});let tape=[0,0,0];
cv.addEventListener('dblclick',()=>{if(draft){draft.p.pop();finish()}});
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.deltaMode?.05:.0015)),...xy(e))},{passive:false});
const back=(a,b)=>{if(!a.length)return;b.push(JSON.stringify(S.items));S.items=JSON.parse(a.pop());if(!get(sel))sel=null;refresh()};
const del=()=>{if(!get(sel))return;snap();S.items=S.items.filter(i=>i.id!==sel);sel=null;tab='chk';refresh()};
const dup=()=>{const i=get(sel);if(!i)return;snap();const n=JSON.parse(JSON.stringify(i));n.id=uid++;delete n.s;if(n.p)n.p=n.p.map(q=>[q[0]+2,q[1]+2]);else{const s=wor(n,n.w+.2,0);n.x=s[0];n.y=s[1]}S.items.push(n);sel=n.id;refresh()};
const clavier=e=>{if(!cible(e))return;const ct=e.composedPath()[0];if(!$('d3').hidden){const R=window.Vue3D?.R,k=e.key.toLowerCase(),m=e.ctrlKey||e.metaKey,champ=ct.matches?.('input[type=number],input[type=text]'),curs=ct.matches?.('input[type=range]');if(e.key==='Escape'){if(cor3)corriger3(false);else if(tool3)poser3(null);else if(!$('d3m').hidden)ajout3(false);else if(get(sel)&&edit)choisir3(null);else close3d()}else if(R&&tool3&&e.key==='Enter'){e.preventDefault();poser3(null)}else if(R&&edit&&!champ&&m&&'zyd'.includes(k)&&k){e.preventDefault();if(k==='d')dup();else if(k==='z'&&!e.shiftKey)back(undo,redo);else back(redo,undo)}else if(R&&edit&&!champ&&!ct.matches?.('input')&&(k==='delete'||k==='backspace')){e.preventDefault();oter3()}else if(R&&!m&&!ct.matches?.('input:not([type=checkbox]),select')){const t=touche3(e);if(t){e.preventDefault();R.tenues.add(t);if(e.shiftKey)R.tenues.add('vite');else R.tenues.delete('vite');view()}else if(e.key==='Shift'&&R.tenues.size)R.tenues.add('vite')}return}if(!edit&&e.key!=='Escape')return;if(ct.matches?.('input,select'))return;const k=e.key.toLowerCase(),m=e.ctrlKey||e.metaKey;
 if(m&&k==='z'&&!e.shiftKey){e.preventDefault();back(undo,redo)}else if(m&&(k==='y'||k==='z')){e.preventDefault();back(redo,undo)}else if(m&&k==='d'){e.preventDefault();dup()}
 else if(k==='escape'){if(tool)setTool(null);else{sel=null;pane();draw()}}else if(k==='enter'&&draft)finish();else if(k==='delete'||k==='backspace')del();
 else if(k.startsWith('arrow')&&rac.activeElement===cv){e.preventDefault();const s=e.shiftKey?1:.1,dx=k==='arrowleft'?-s:k==='arrowright'?s:0,dy=k==='arrowup'?-s:k==='arrowdown'?s:0,i=get(sel);if(i){if(!e.repeat)snap();if(i.p)i.p=i.p.map(q=>[q[0]+dx,q[1]+dy]);else{i.x+=dx;i.y+=dy}refresh()}else{V.x+=dx*200/V.z;V.y+=dy*200/V.z;draw()}}};
// Touches de déplacement en 3D, par emplacement sur le clavier : ZQSD en français, WASD ailleurs
const TOUCHES={KeyW:'avant',KeyS:'arriere',KeyA:'gauche',KeyD:'droite',KeyQ:'tourneG',KeyE:'tourneD',ArrowUp:'avant',ArrowDown:'arriere',ArrowLeft:'gauche',ArrowRight:'droite',PageUp:'haut',PageDown:'bas',NumpadAdd:'approche',NumpadSubtract:'recule'};
const touche3=e=>{const t=TOUCHES[e.code]??(e.key==='+'?'approche':e.key==='-'?'recule':null);return window.Vue3D?.R?.mode==='pied'&&e.code?.startsWith('Arrow')&&(t==='gauche'||t==='droite')?t==='gauche'?'tourneG':'tourneD':t};
const lacher=e=>{const R=window.Vue3D?.R;if(!R)return;if(e.type==='blur')R.tenues.clear();else if(e.key==='Shift')R.tenues.delete('vite');else{const t=TOUCHES[e.code]??(e.key==='+'?'approche':e.key==='-'?'recule':null);if(e.code?.startsWith('Arrow')){R.tenues.delete('tourneG');R.tenues.delete('tourneD')}if(t)R.tenues.delete(t)}};addEventListener('keyup',lacher);addEventListener('blur',lacher);
const cible=e=>ctx.mode!=='apercu'&&(e.composedPath().includes(hote)||e.target===document.body);addEventListener('keydown',clavier);
// Téléchargements
const dl=ctx.downloads,fic=()=>(ctx.getEvent().titre||'evenement').normalize('NFD').replace(/[^\w]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase();
const say=s=>{hint(s);clearTimeout(say.t);say.t=setTimeout(()=>{if(!tool)hint('')},4000)};
const put=async(filename,data)=>{if(!dl)return say('Téléchargement indisponible dans cette vue');try{await dl.save({filename,data})}catch(e){if(e?.code!=='declined')say('Fichier non enregistré')}};
const blob=c=>new Promise(r=>c.toBlob(r,'image/png'));
$('png').onclick=async()=>{const c=document.createElement('canvas'),f=Math.min(3,4000/cw);c.width=cw*f;c.height=ch*f;paint(c.getContext('2d'),f);put(`plan-${fic()}-${ctx.today}.png`,await blob(c))};
// Commandes
$('undo').onclick=()=>back(undo,redo);$('redo').onclick=()=>back(redo,undo);$('q').oninput=lib;$('hd').onclick=finish;
$('zp').onclick=()=>zoomAt(1.4);$('zm').onclick=()=>zoomAt(1/1.4);
const fit=()=>{const L=S.items.filter(i=>i.t!=='pas');if(!L.length)V={x:W/2,y:H/2,z:Math.max(1.2,Math.min(cw/W,ch/H))};else{const b=L.map(box),x0=Math.min(...b.map(q=>q[0])),y0=Math.min(...b.map(q=>q[1])),x1=Math.max(...b.map(q=>q[2])),y1=Math.max(...b.map(q=>q[3]));V={x:(x0+x1)/2,y:(y0+y1)/2,z:Math.max(1.2,Math.min(20,cw/(x1-x0+24),ch/(y1-y0+24)))}}draw()};$('zf').onclick=fit;
$('list').onclick=e=>{if(plier(e,$('q'),lib))return;const b=e.target.closest('[data-k]');if(b)setTool(tool===b.dataset.k?null:b.dataset.k)};
$('tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;pane()}};
$('dock').onclick=e=>{const d=e.target.closest('[data-d]')?.dataset.d;if(!d)return;if(ouvert===d)return dock(null);if(d!=='lib'){tab=d;pane()}dock(d)};
$('mini').onclick=e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(m==='regler'){tab='sel';pane();dock('sel')}if(m==='dup')dup();if(m==='del')del()};
$('plusb').onclick=()=>deplier('plusb','plusm');$('plusm').addEventListener('click',()=>replier());$('bfond').onclick=()=>deplier('bfond','bases');$('d3g').onclick=()=>deplier('d3g','d3r');$('d3s').onclick=e=>{if(!e.target.closest('a'))$('d3s').classList.toggle('on')};
// Panneau que l'on tire par sa poignée : vers le haut pour l'agrandir, vers le bas pour le fermer
for(const p of rac.querySelectorAll('.poi')){p.querySelector('button').onclick=()=>dock(null);p.addEventListener('pointerdown',e=>{if(e.target.closest('button')||couche())return;p.setPointerCapture(e.pointerId);const y0=e.clientY,h0=p.parentNode.offsetHeight;let v=h0/ch*100;const va=q=>{v=(h0+y0-q.clientY)/ch*100;hauteur(Math.max(12,Math.min(100,v)))},fin=()=>{p.removeEventListener('pointermove',va);p.removeEventListener('pointerup',fin);p.removeEventListener('pointercancel',fin);if(v<28)dock(null);else hauteur(v<42?34:v<72?52:100)};p.addEventListener('pointermove',va);p.addEventListener('pointerup',fin);p.addEventListener('pointercancel',fin)})}
// Clavier de l'écran ouvert : l'éditeur se loge au-dessus, sans bandeau ni barre du bas
const vv=window.visualViewport,saisie=()=>{const p=rac.querySelector('.pt'),a=rac.activeElement,avant=p.classList.contains('clavier'),on=tactile&&!!vv&&!!a?.matches('input:not([type=range],[type=checkbox])')&&innerHeight-vv.height*vv.scale>140;p.classList.toggle('clavier',on);p.style.height=on?vv.height+'px':'';p.style.transform=on&&vv.offsetTop?`translateY(${vv.offsetTop}px)`:'';if(on){hauteur(100);a.scrollIntoView({block:'nearest'})}else if(avant&&ouvert)hauteur(52)};vv?.addEventListener('resize',saisie);
const BASES={clair:'Plan clair',ign:'Plan IGN',photo:'Photo'};
const bases=()=>{$('bb').innerHTML=Object.entries(BASES).map(([k,n])=>`<button data-b="${k}" aria-pressed="${S.base===k}">${n}</button>`).join('');$('fadeL').hidden=S.base==='clair';$('noms').disabled=S.base==='ign';$('noms').checked=S.noms!==false&&S.base!=='ign';$('noms').parentNode.title=S.base==='ign'?'Le Plan IGN porte déjà ses propres noms':'';$('fade').value=S.fade};
$('bb').onclick=e=>{const b=e.target.dataset.b;if(b){S.base=b;if(b!=='clair')fond(b);bases();save();draw()}};
$('noms').onchange=e=>{S.noms=e.target.checked;save();draw()};
$('fade').oninput=e=>{S.fade=+e.target.value;save();draw()};
$('pane').addEventListener('change',e=>{const k=e.target.id.slice(2),i=get(sel);if(!i||!e.target.id.startsWith('e-'))return;let v=e.target.value;if(BACHE.includes(k)){if((i[k]||'')===v)return;snap();if(v||k==='tx')i[k]=v;else delete i[k];return refresh()}if(k!=='n'&&k!=='f'){v=parseFloat(v);if(!isFinite(v)||k!=='r'&&k!=='per'&&v<=0||k==='per'&&v<0)return pane();v=Math.min(v,k==='dens'?8:MAXI)}snap();i[k]=v;if(k==='h'&&i.est)i.est=0;refresh()});
$('pane').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(b.dataset.int){const k=b.dataset.int;return entrer(k,batis().find(q=>cleInt(q)===k),S.interieurs[k]?.nom)}if(b.dataset.g){const i=get(+b.dataset.g);sel=i.id;const q=box(i);V.x=(q[0]+q[2])/2;V.y=(q[1]+q[3])/2;V.z=Math.max(V.z,i.p?6:14);tab='sel';dock(null);pane();draw()}
 if(a==='bache')habiller();if(a==='del')del();if(a==='dup')dup();if(a==='csv')put(`materiel-${fic()}.csv`,csv());
 if(a==='copy')try{await navigator.clipboard.writeText(csv().slice(1).replace(/;/g,'\t'));b.textContent='Copié'}catch{b.textContent='Copie refusée'}
 if(a==='rang'){const i=get(sel);if(!i)return;const g=(k,d,m)=>Math.max(m,Math.min(60,+$('g-'+k).value||d)),R=Math.round(g('r',1,1)),C=Math.round(g('c',1,1)),e=g('s',0,0);if(R*C<2)return;snap();i.s=uid++;for(let y=0;y<R;y++)for(let x=0;x<C;x++)if(x||y){const p=wor(i,x*(i.w+e),y*(i.d+e));S.items.push({...i,id:uid++,x:p[0],y:p[1]})}refresh();say(`${R*C} éléments en place`)}
 if(a==='vide'){snap();S.items=local()?passages():[];sel=null;refresh();fit();say('Plan vidé. « Annuler » le rétablit.')}
 if(a==='stock'){if(await ctx.applyQuantities(besoin()))pane()}
 if(a==='fige'){e.preventDefault();try{if(dirty)await flush();vers=await ctx.figer($('fzl').value.trim().slice(0,80)||'Version',ser());pane();ctx.toast('Version figée')}catch{ctx.toast('Impossible de figer la version')}}
 if(a==='cherche'){e.preventDefault();rech={q:$('l-q').value.trim(),l:[],m:'Recherche…'};if(!rech.q)rech.m='';pane();if(!rech.q)return;const q=rech.q;try{const l=await L93.chercher(q);if(rech.q!==q)return;rech.l=l;rech.m=l.length?'':'Aucun lieu trouvé. Essayez avec la rue et la commune.'}catch{rech.m='La recherche de l’IGN ne répond pas. Réessayez.'}if(tab==='lieu')pane()}
 if(b.dataset.l)deplacer(rech.l[+b.dataset.l].site);if(a==='centre')deplacer({x:Math.round(S.site.x+V.x-W/2),y:Math.round(S.site.y-V.y+H/2)});
 if(b.dataset.r){const v=vers[+b.dataset.r];try{const d=JSON.parse(await ctx.version(v._id)),av=S.site;snap();load(d);sel=null;const chg=av.x!==S.site.x||av.y!==S.site.y;if(chg){undo=[];redo=[];carte()}bases();refresh();fit();say(chg?'Version restaurée, avec son lieu.':'Version restaurée. « Annuler » revient au plan précédent.')}catch{ctx.toast('Version illisible')}}};
// 3D
const script=s=>new Promise((y,n)=>{const e=document.createElement('script');e.async=false;e.src=s;e.onload=y;e.onerror=()=>{e.remove();n()};document.head.append(e)});
const heure=h=>`${Math.floor(h)} h ${String(Math.round(h%1*60)).padStart(2,'0')}`;
const charger3d=async()=>{if(!window.Vue3D){const autre=window.THREE;try{/* téléchargés ensemble, exécutés dans cet ordre */const lus=await Promise.allSettled('three-r128.min appareil objets materiel3d bateaux3d terrain3d mer3d ouvrages3d tunnels3d toits3d relief3d dunes3d reperes3d edifices3d monuments3d monuments3d-malo monuments3d-marine monuments3d-dunes monuments3d-sports monuments3d-ponts monuments3d-citadelle terrasses3d monuments3d-port monuments3d-communes monuments3d-minck monuments3d-jaures monuments3d-dock28 monuments3d-police monuments3d-abris monuments3d-banque monuments3d-soubise monuments3d-allies monuments3d-gare monuments3d-sanitaires facades3d digue3d lointain3d murs-mesures parcs3d obstacles filet3d voirie3d ville3d interieur3d vue3d'.split(' ').map(f=>script(BASE+f+'.js')));if(lus.some(r=>r.status!=='fulfilled')){delete window.Vue3D;throw new Error('Vue 3D incomplète')}}finally{window.THREE=autre}}};
const open3d=async a=>{if(!G)return say('Les bâtiments ne sont pas encore chargés');hint('Construction de la vue 3D, quelques secondes…');$('hd').hidden=true;await new Promise(r=>setTimeout(r,60));
 try{const prets=alentours();prets.catch(()=>null);await charger3d();const A3=await prets,V3=A3.veg;if(fini)return;await document.fonts?.load?.('700 20px "Barlow Condensed"').catch(()=>{});
  sel=null;pane();$('d3').hidden=false;Appareil.suivre(true);if(Appareil.secours)ctx.toast('La 3D s’est fermée brutalement la dernière fois : elle s’ouvre en version allégée.');const R=await Vue3D.open(a,{main:edit?main3:null,S,G:{...G,a:V3.a},buissons:V3.b,env:A3.env,ete:!/-(11|12|01|02|03)-/.test(String(ctx.getEvent().date??'').slice(0,8)),T,photo:img.photo?.origine??img.photo,hote:$('d3'),dLine,along,area2,inside,loc,inEau,nomsRues,reperes,memoire:edit?S.reperes:S.reperes.map(r=>({...r})),garder:()=>edit&&save(),eloigne:d=>{$('d3c').hidden=d<250},facade:v=>cor3&&(choisirFacade(v()),true),entrer:t=>proposer(t),replier,perdu:()=>{if(fini||$('d3').hidden)return;close3d();ctx.toast('L’appareil a interrompu la vue 3D. Rouvrez-la depuis le plan.')},base:BASE,local:local(),relief:A3.relief,carnaval:/carnaval|bande des/i.test(ctx.getEvent().titre)});$('d3s').hidden=false;$('d3s').innerHTML=local()?credit3d:'Sol et bâtiments : BD TOPO IGN. '+(A3.lidar?'Toits, arbres et haies : LiDAR HD IGN.':'Toits simplifiés, arbres estimés dans les bois de la BD TOPO.')+' Façades : matière et étages IGN, dessin imaginé. Soleil de Dunkerque, le 15 février ou le 21 juin en « Été ».';$('d3f').disabled=!R.foule.userData.n;$('d3f').setAttribute('aria-pressed',true);$('d3e').setAttribute('aria-pressed',R.ete);$('d3n').setAttribute('aria-pressed',S.noms!==false);$('d3l').setAttribute('aria-pressed',true);$('d3v2').setAttribute('aria-pressed',false);$('d3v2').disabled=!A3.env.voi?.baies.length;if(A3.env.voi)$('d3s').innerHTML+=' Voirie, feux et stationnements : © les contributeurs d’<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, ODbL.';$('d3h').value=R.h;$('d3t').textContent=heure(R.h);$('d3ml').hidden=!R.cote;$('d3mr').value=Math.round(R.maree*100);$('d3mt').textContent=maree(Math.round(R.maree*100));mode3('orbite');$('d3x').focus({focusVisible:false})}
 catch(e){console.error(e);if(ctx.carte)ctx.toast('La vue 3D n’a pas pu s’afficher. Réessayez dans un instant.');close3d();window.Vue3D?.close();window.Appareil?.suivre(false);$('hd').hidden=false;return say('La vue 3D n’a pas pu s’afficher sur cet appareil')}$('hd').hidden=false;hint('');if(ctx.facades&&window.Habillage?.etat.manque)ctx.toast('Vos corrections de façades n’ont pas pu être lues : le serveur n’a pas répondu. Elles restent enregistrées, rouvrez la vue 3D.')};
const credit3d=$('d3s').innerHTML;
// Environs, toits et végétation du lieu, préparés une fois par carte ; demandés dès le choix de la zone 3D pour gagner du temps.
let alen=null;const alentours=()=>{const s=S.site,k=s.x+','+s.y,g=G,pre=local();if(!g)return Promise.resolve(null);if(alen?.k!==k)alen={k,p:(async()=>{const lid=pre?null:L93.lidar(s);const nette=Promise.race([fond('photo'),new Promise(r=>setTimeout(r,15000))]).then(()=>img.photo?.origine??img.photo),env=await L93.environs(s,g,nette),m=await lid;env.mer=await Promise.race([Littoral.charger(s),new Promise(r=>setTimeout(r,15000,null))]);if(!pre&&!m?.complet)alen=null;const veg=L93.vegetation(g,env,m,pre,undefined,s);if(env.mer)for(const k of['a','b'])veg[k]=veg[k].filter(t=>!env.mer.sterile(t[0],t[1]));return{env,lidar:!!m,relief:pre?null:L93.relief([...g.b,...env.b],m),veg}})().catch(e=>{alen=null;throw e})};return alen.p};
/* Pendant qu'on travaille sur le plan 2D, un ordinateur prépare la 3D sans rien bloquer : le programme, les environs, puis les quartiers
   voisins, rangés par l'atelier dans la mémoire du navigateur (ville-atelier.js). Rien de tel sur un téléphone ou une tablette. */
let chauffe=null;const prechauffer=()=>{if(ctx.carte||ctx.mode==='apercu'||matchMedia('(pointer: coarse)').matches||(navigator.deviceMemory||8)<8||typeof OffscreenCanvas==='undefined')return;const s=S.site,k=s.x+','+s.y;if(chauffe?.k===k)return;chauffe?.fin();
 const moi=chauffe={k,fin(){clearTimeout(moi.t);moi.w?.terminate();moi.w=null;moi.clos=true}},repos=()=>new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:3000}):setTimeout(r,300));
 moi.t=setTimeout(async()=>{try{await repos();await charger3d();if(moi.clos||fini)return;await repos();await alentours();if(moi.clos||fini||window.Vue3D?.R)return;
  // Les douze quartiers les plus proches, un à la fois ; l'ouverture de la 3D prend le relais
  const{AUTRE,AUTOUR}=L93,l=[],nx=(W+2*AUTOUR)/AUTRE.l,ny=(H+2*AUTOUR)/AUTRE.h;for(let i=-1;i<=nx;i++)for(let j=-1;j<=ny;j++)if(i<0||j<0||i>=nx||j>=ny)l.push([i,j,Math.hypot((i+.5)*AUTRE.l-AUTOUR-W/2,(j+.5)*AUTRE.h-AUTOUR-H/2)]);l.sort((a,b)=>a[2]-b[2]);
  const w=moi.w=new Worker(BASE+'ville-atelier.js');let n=0;const suite=()=>{const q=l[n];if(!q||n>=12||moi.clos||fini||window.Vue3D?.R){moi.t=setTimeout(()=>moi.fin(),4000);return}n++;w.postMessage({n,site:{x:s.x,y:s.y},i:q[0],j:q[1],seul:true})};w.onmessage=suite;w.onerror=()=>moi.fin();suite()}catch{/* simple avance : la 3D se préparera à son ouverture */}},2500)};
// Une fois par ouverture du plan, le mode d'emploi au doigt
const vus=new Set,guide=(k,m)=>{const i=$('d3i');clearTimeout(guide.t);i.classList.remove('on');if(vus.has(k))return;vus.add(k);i.textContent=m;i.classList.add('on');guide.t=setTimeout(()=>i.classList.remove('on'),7000)};
const mode3=m=>{const R=window.Vue3D?.R;if(!R)return;R.passer(m);$('d3').classList.toggle('pied',m==='pied');if(tactile)m==='pied'?guide('pied','La manette fait marcher. Glissez ailleurs pour regarder, ou touchez le sol pour y aller.'):guide('air','Un doigt déplace la vue. Deux doigts zooment, tournent et inclinent. Deux appuis rapides rapprochent.');$('d3a').setAttribute('aria-pressed',m==='orbite');$('d3w').setAttribute('aria-pressed',m==='pied');if(!tactile)$('d3i').textContent=m==='pied'?'Cliquez sur le sol pour y aller, glissez pour regarder. Flèches ou ZQSD pour marcher, Maj pour courir.':'Glissez pour vous déplacer, clic droit pour tourner, molette pour zoomer, double-clic pour vous approcher.';for(const b of $('d3v').querySelectorAll('[data-air]'))b.hidden=m==='pied';Vue3D.vue()};
// Réglage des objets dans la vue 3D. Les objets posés en rangées partagent une série (champ s) : par défaut, on la règle d'un bloc.
let toute=true,grille={c:10,e:.2},enSnap=false;
const reglable=i=>!!i&&(!i.p||!!T[i.t].u||T[i.t].k==='z'||i.t==='voie'||i.t==='cortege'),serie=i=>i.s?S.items.filter(q=>q.s===i.s&&q.t===i.t):[i],cibles=()=>{const i=get(sel);return!reglable(i)?[]:toute?serie(i):[i]};
const pivot=i=>{if(!i.p)return[i.x,i.y];const b=box(i);return[(b[0]+b[2])/2,(b[1]+b[3])/2]};
const autour=(p,c,a)=>{const x=p[0]-c[0],y=p[1]-c[1];return[c[0]+x*Math.cos(a)-y*Math.sin(a),c[1]+x*Math.sin(a)+y*Math.cos(a)]};
// Tous partent d'une copie de départ (o) : un geste ne cumule pas d'arrondis
const copie=l=>l.map(i=>i.p?{i,p:i.p.map(q=>[...q])}:{i,x:i.x,y:i.y,r:i.r,w:i.w,d:i.d,h:i.h});
const glisser=(o,dx,dy)=>{for(const q of o)if(q.p)q.i.p=q.p.map(p=>[p[0]+dx,p[1]+dy]);else{q.i.x=q.x+dx;q.i.y=q.y+dy}};
const tourner=(o,c,deg)=>{for(const q of o)if(q.p)q.i.p=q.p.map(p=>autour(p,c,rad(deg)));else{[q.i.x,q.i.y]=autour([q.x,q.y],c,rad(deg));q.i.r=((q.r+deg)%360+360)%360}};
// Agrandit chaque objet, et l'écart entre ceux d'une série, dans le repère de l'objet choisi
const etirer=(o,ref,f)=>{const lim=(v,k)=>Math.max(.05,Math.min(MAXI,v*k));for(const q of o){if(q.p)continue;const[u,v]=loc(ref,q.x,q.y);[q.i.x,q.i.y]=wor(ref,u*f[0],v*f[1]);q.i.w=lim(q.w,f[0]);q.i.d=lim(q.d,f[1]);q.i.h=lim(q.h,f[2])}};
const nombre=n=>{const i=get(sel);n=Math.max(1,Math.min(500,Math.round(n)));
 if(i.p){const u=T[i.t].u,L=n*u,p=i.p;let l=0,k=1;for(;k<p.length-1;k++){const d=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);if(l+d>=L-1e-6)break;l+=d}const a=p[k-1],b=p[k],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=(L-l)/d;i.p=[...p.slice(0,k),[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]];return}
 const l=serie(i);if(n>l.length){if(!i.s)i.s=uid++;const a=l[0];for(let k=l.length;k<n;k++){const p=wor(a,(k%grille.c)*(a.w+grille.e),Math.floor(k/grille.c)*(a.d+grille.e));S.items.push({...a,s:i.s,id:uid++,n:'',x:p[0],y:p[1]})}}
 else{const o=new Set(l.filter(q=>q!==i).slice(n-1).map(q=>q.id));S.items=S.items.filter(q=>!o.has(q.id))}};
const ranger=()=>{const l=serie(get(sel)),a={...l[0]};l.forEach((q,k)=>{const p=wor(a,(k%grille.c)*(a.w+grille.e),Math.floor(k/grille.c)*(a.d+grille.e));q.x=p[0];q.y=p[1];q.r=a.r})};
const oter3=()=>{const o=new Set(cibles().map(q=>q.id));if(!o.size)return;snap();S.items=S.items.filter(q=>!o.has(q.id));sel=null;tab='chk';refresh()};
const choisir3=i=>{sel=i?i.id:null;tab=i?'sel':'chk';toute=true;if(i&&i.s){const l=serie(i);if(l.length>1){const e=loc(l[0],l[1].x,l[1].y);if(Math.abs(e[1])<.05&&e[0]>0)grille.e=Math.max(0,+(e[0]-l[0].w).toFixed(2));const n=l.findIndex(q=>Math.abs(loc(l[0],q.x,q.y)[1])>l[0].d/2);grille.c=n>0?n:Math.max(10,l.length)}}else grille={c:10,e:.2};$('d3o').dataset.id='';$('d3o').classList.remove('tout');pane();maj3();if(i&&petit())degager3(i)};
// L'élément choisi remonte s'il se trouve sous le panneau de réglage
const degager3=i=>{const R=Vue3D.R,b=$('d3o');if(R.mode==='pied'||b.hidden)return;const q=R.ecran(...pivot(i));if(q&&couche()){const l=b.getBoundingClientRect().left;if(q[0]>l-30)R.glisser(l/2-q[0],0);return}const h=b.getBoundingClientRect().top,t=$('d3b').getBoundingClientRect().bottom;if(q&&q[1]>h-30)R.glisser(0,(t+h)/2-q[1])};
const poignees=i=>{if(!i)return null;const c=pivot(i),R=Vue3D.R,l=Math.max(1,Math.hypot(c[0]-R.cx-R.cam0.position.x,c[1]-R.cy-R.cam0.position.z,R.cam0.position.y)*.05);if(i.p){const b=box(i),r=Math.max(b[2]-b[0],b[3]-b[1])/2+l;return{rot:[c[0],c[1]-r,...c]}}return{rot:[...wor(i,0,-i.d/2-l),...wor(i,0,-i.d/2)],ech:[...wor(i,i.w/2+l*.6,i.d/2+l*.6),...wor(i,i.w/2,i.d/2)]}};
const maj3=(pose=true)=>{const R=window.Vue3D?.R;if(!R)return;const i=edit&&reglable(get(sel))?get(sel):null,l=i?cibles():[];R.maj(l.map(q=>q.id),pose);R.cadre(i?[i]:[],l.filter(q=>q!==i),poignees(i));$('d3f').disabled=!R.foule.userData.n;pan3(i);view()};
const pan3=i=>{const b=$('d3o');b.hidden=!i;if(!i){b.dataset.id='';return}const l=serie(i),cle=[i.id,i.t,l.length>1].join();
 if(b.dataset.id!==cle){b.dataset.id=cle;const F=(k,n,s,m,x)=>`<label>${n}<input id="o-${k}" type="number" step="${s}" min="${m}" max="${x}"></label>`,C=(k,n,m,x,u)=>`<div class="cur"><label for="o-${k}">${n}</label><input id="o-${k}c" type="range" min="${m}" max="${x}" step="${u}" aria-label="${n}"><input id="o-${k}" type="number" min="${m}" step="${u}"></div>`;
  b.innerHTML=`<h2>${esc(name(i))}<button data-o="tout" class="ct">Plus de réglages</button><button data-o="fin" aria-label="Terminer le réglage">OK</button></h2>${i.p&&!T[i.t].u?'':`<div class="nb"><span>${!i.p?'Nombre':T[i.t].met?'Tronçons':'Pièces'}</span><button data-o="moins" aria-label="Un de moins">−</button><input id="o-nb" type="number" min="1" max="500" aria-label="${i.p?'Nombre de pièces':'Nombre d’objets'}"><button data-o="plus" aria-label="Un de plus">+</button></div>`}`
  +(i.p?'':(l.length>1?`<div class="row det">${F('c','Par rangée',1,1,100)}${F('e','Écart (m)',.1,0,50)}</div><label class="ck"><input id="o-tout" type="checkbox">Régler toute la série</label>`:'')+C('ech','Échelle (%)',10,400,5)+`<div class="row trois det">${F('w','Largeur (m)',.1,.1,MAXI)}${F('d','Profondeur (m)',.1,.1,MAXI)}${F('h','Hauteur (m)',.1,.1,MAXI)}</div>`)
  +(i.t==='bachecom'?reglageBache(i,'o-'):'')+(i.t==='bachecom'||i.t==='heras'?`<button data-o="bache" style="margin-bottom:8px">${i.t==='heras'?'Ajouter une bâche de com':'Retirer la bâche'}</button>`:'')+C('r','Rotation (°)',0,360,5)+`<p id="o-no"></p>${ctx.suivi&&T[i.t].c!=='tra'&&i.t!=='voie'?'<div id="o-og"></div>':''}<p id="o-al" class="bad"></p><div class="row act"><button data-o="dup">Dupliquer</button><button data-o="del" class="bad">Supprimer</button><button data-o="undo">Annuler</button><button data-o="redo">Rétablir</button></div>`}
 if($('o-og'))$('o-og').innerHTML=choixOrigine(i);if(i.t==='bachecom'){const t=CataloguePlan.teintes(i);[i.tx||'',i.md||'',...t].forEach((v,n)=>{const e=$('o-'+BACHE[n]);if(e&&e!==rac.activeElement&&e.value!==v)e.value=v})}
 const act=rac.activeElement,V=(k,v)=>{const e=$('o-'+k);if(e&&(e!==act||!enSaisie))e.value=+(+v).toFixed(2)};V('nb',!i.p?l.length:T[i.t].u?pieces(i):1);V('c',grille.c);V('e',grille.e);if($('o-tout'))$('o-tout').checked=toute;
 if(!i.p){const s=i.w/T[i.t].o[0]*100;V('ech',Math.round(s));V('echc',s);V('w',i.w);V('d',i.d);V('h',i.h)}const r=i.p?angle(i):i.r;V('r',Math.round(r*10)/10);V('rc',r);
 $('o-no').textContent=note(i,{aire:i.p?area2(i.p):0});$('o-al').textContent=[...new Set(A.filter(a=>l.some(q=>q.id===a.id)).map(a=>a.m))].join(' ');for(const q of b.querySelectorAll('[data-o]')){if(q.dataset.o==='undo')q.disabled=!undo.length;if(q.dataset.o==='redo')q.disabled=!redo.length}};
const angle=i=>{const p=i.p;return(Math.atan2(p[p.length-1][1]-p[0][1],p[p.length-1][0]-p[0][0])*180/Math.PI+360)%360};
let enSaisie=false,depart=null;
const regler=(k,v,o)=>{const i=get(sel),ref=o.find(q=>q.i===i);if(!i||!ref||!Number.isFinite(v))return;const w0={...i,x:ref.x,y:ref.y,r:ref.r};
 if(k==='r'){const a=ref.p?angle({p:ref.p}):ref.r;tourner(o,ref.p?pivot({p:ref.p}):[ref.x,ref.y],v-a)}
 else if(k==='ech'){if(v<=0)return;const f=v/100*T[i.t].o[0]/ref.w;etirer(o,w0,[f,f,f])}
 else if(v>0)etirer(o,w0,[k==='w'?v/ref.w:1,k==='d'?v/ref.d:1,k==='h'?v/ref.h:1])};
// Le texte s'écrit sur la bâche pendant la frappe ; toute la saisie s'annule en une fois
let frappe=false,attente=null;const ecrireBache=(k,v)=>{clearTimeout(attente);const i=get(sel);if(i?.t!=='bachecom'||(i[k]||'')===v)return;if(!frappe){snap();frappe=true}if(v||k==='tx')i[k]=v;else delete i[k];refresh()};
$('d3o').addEventListener('input',e=>{const t=e.target;if(BACHE.includes(t.id.slice(2))){clearTimeout(attente);const n=sel;attente=setTimeout(()=>{if(sel===n)ecrireBache(t.id.slice(2),t.value)},350);return}enSaisie=t.type==='number';if(t.type!=='range'||!get(sel))return;if(!depart){snap();depart=copie(cibles())}regler(t.id.slice(2,-1),+t.value,depart);check();maj3(false)});
$('d3o').addEventListener('change',e=>{const t=e.target,k=t.id.slice(2);enSaisie=false;if(!get(sel))return;if(BACHE.includes(k)){ecrireBache(k,t.value);frappe=false;return}if(t.type==='range'){depart=null;refresh();return}
 if(k==='tout'){toute=t.checked;maj3();return}const v=parseFloat(t.value);if(!Number.isFinite(v)||(k!=='r'&&k!=='e'&&v<=0)||v<0&&k==='e'){maj3();return}
 snap();if(k==='nb')nombre(v);else if(k==='c'||k==='e'){grille[k]=k==='c'?Math.max(1,Math.min(100,Math.round(v))):Math.min(50,v);ranger()}else regler(k,v,copie(cibles()));refresh()});
$('d3o').onclick=e=>{const o=e.target.closest('[data-o]')?.dataset.o,i=get(sel);if(!o||!i)return;if(o==='bache')return habiller();
 if(o==='tout')e.target.textContent=$('d3o').classList.toggle('tout')?'Moins de réglages':'Plus de réglages';
 if(o==='fin')choisir3(null);if(o==='del')oter3();if(o==='dup')dup();if(o==='undo')back(undo,redo);if(o==='redo')back(redo,undo);
 if(o==='plus'||o==='moins'){const n=(!i.p?serie(i).length:T[i.t].u?pieces(i):1)+(o==='plus'?1:-1);if(n<1)return;snap();nombre(n);refresh()}};
const main3={
 poignee(e){const R=Vue3D.R,p=R.poignees;if(!p)return null;for(const k of['rot','ech'])if(p[k]){const q=R.ecran(p[k][0],p[k][1]);if(q&&Math.hypot(q[0]-e.clientX,q[1]-e.clientY)<(e.pointerType==='touch'?26:15))return k}return null},
 curseur(e){if(tool3)return'crosshair';const k=get(sel)&&main3.poignee(e);if(k)return k==='rot'?'grab':'nwse-resize';const i=Vue3D.R.viser(e);return i?cibles().includes(i)?'move':'pointer':''},
 prend(e){const R=Vue3D.R,i=get(sel);if(tool3||!reglable(i))return null;const k=main3.poignee(e)||(cibles().includes(R.viser(e))?'move':null);if(!k)return null;
  const o=copie(cibles()),av=JSON.stringify(S.items),c=pivot(i),w0={...i},p0=R.sol2(e);if(!p0)return null;const d0=Math.hypot(p0[0]-c[0],p0[1]-c[1])||1,a0=Math.atan2(p0[1]-c[1],p0[0]-c[0]);let bouge=false;
  return{bouge(ev){const p=R.sol2(ev);if(!p)return;bouge=true;if(k==='move')glisser(o,p[0]-p0[0],p[1]-p0[1]);else if(k==='rot'){let a=(Math.atan2(p[1]-c[1],p[0]-c[0])-a0)*180/Math.PI;const b=i.p?0:w0.r;if(!ev.altKey)a=Math.round((b+a)/5)*5-b;tourner(o,c,a)}else{const f=Math.max(.1,Math.hypot(p[0]-c[0],p[1]-c[1])/d0);etirer(o,w0,[f,f,f])}check();maj3(false)},
   lache(ok){if(!ok){if(bouge){S.items=JSON.parse(av);refresh()}return}if(bouge){undo.push(av);redo=[];refresh()}}}},
 actif:()=>!!get(sel),pose:()=>!!tool3,
 touche(e){if(tool3)return planter3(e);const i=Vue3D.R.viser(e);if((i?.id??null)!==sel)choisir3(i)}};
const view=()=>window.Vue3D?.R&&Vue3D.vue();
const close3d=()=>{$('d3en').hidden=true;corriger3(false);replier();poser3(null);{/* Sur un téléphone, on rend tout de suite la mémoire de la 3D ; ailleurs elle reste prête à rouvrir */const A=window.Appareil;A?.suivre(false);A?.leger?window.Vue3D?.close():window.Vue3D?.cacher()}$('d3').hidden=true;$('d3o').hidden=true;area=null;if(ctx.carte)return ctx.fermer?.();pane();draw()};
// Poser un élément sans quitter la vue 3D : une famille, un élément, puis le sol
let tool3=null,points3=null,trace3=null;
const lib3=()=>{$('list3').innerHTML=menu($('q3').value,tool3,true)};
const ajout3=v=>{replier();if(v&&petit()&&get(sel))choisir3(null);$('d3m').hidden=!v;$('d3plus').setAttribute('aria-pressed',v);if(v){lib3();if(!petit())$('q3').focus({focusVisible:false})}};
const dire3=()=>{const t=tool3&&T[tool3],n=points3?.length||0;$('d3h2').hidden=!t;if(t)$('d3ht').textContent=!t.k?`${t.n} : ${tactile?'touchez':'cliquez à'} l’endroit voulu`:t.k==='z'?`${t.n} : ${n<3?'posez au moins trois points':'ajoutez des points ou terminez'}`:`${t.n} : ${n<2?'posez le premier point, puis le suivant':'continuez le tracé ou terminez'}`};
const poser3=k=>{const f=trace3;tool3=k;points3=k&&T[k].k?[]:null;trace3=null;if(!$('d3m').hidden)lib3();dire3();const R=window.Vue3D?.R;if(!R||R.cachee)return;R.rn.domElement.style.cursor=k?'crosshair':'';if(k)choisir3(null);else if(f&&get(f))choisir3(get(f));else maj3()};
const planter3=e=>{const R=Vue3D.R,t=T[tool3];let p=R.sol2(e);{const n=p&&(t.eau||inEau(p))?R.flot(...p):null;if(n!==null)p=R.sol2(e,n)}if(!p)return;
 if(!t.k){snap();const i=O(tool3,...p);i.r=((Math.round(-R.th*180/Math.PI/5)*5)%360+360)%360;if(R.mode==='pied')i.r=((Math.round((-R.ya*180/Math.PI+180)/5)*5)%360+360)%360;S.items.push(i);const encore=e.shiftKey;if(!encore){tool3=null;points3=null;dire3();ajout3(false)}choisir3(i);refresh();return}
 const n=t.k==='z'?3:2;points3.push(p);if(points3.length===n){snap();const i=P(tool3,[...points3]);S.items.push(i);trace3=i.id}else if(points3.length>n){const i=get(trace3);if(!i)return poser3(null);snap();i.p=[...i.p,p]}dire3();refresh();R.cadre([],[],null,points3);view()};
if(!edit)$('d3plus').hidden=true;
$('d3plus').onclick=()=>ajout3($('d3m').hidden);$('q3').oninput=lib3;$('d3f2').onclick=()=>poser3(null);$('d3mx').onclick=()=>ajout3(false);
$('list3').onclick=e=>{if(plier(e,$('q3'),lib3))return;const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;poser3(tool3===k?null:k);if(petit()&&tool3)ajout3(false)};
// Manette : en avant et en arrière pour marcher, sur les côtés pour tourner ; plus on la pousse, plus on va vite
{const j=$('d3j'),b=j.firstChild;j.addEventListener('pointerdown',e=>{const R=window.Vue3D?.R;if(!R)return;e.preventDefault();j.setPointerCapture(e.pointerId);const r=j.getBoundingClientRect(),l=r.width/2,va=q=>{const x=(q.clientX-r.left-l)/l/.72,y=(q.clientY-r.top-l)/l/.72,d=Math.hypot(x,y),k=Math.max(1,d);b.style.transform=`translate(${x/k*l*.72}px,${y/k*l*.72}px)`;R.manche=d<.14?[0,0]:[x/k,-y/k];view()},fin=()=>{R.manche=null;b.style.transform='';j.removeEventListener('pointermove',va);j.removeEventListener('pointerup',fin);j.removeEventListener('pointercancel',fin);view()};j.addEventListener('pointermove',va);j.addEventListener('pointerup',fin);j.addEventListener('pointercancel',fin);va(e)})}
// Flèches de déplacement à l'écran : on les garde appuyées
$('d3v').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-v]'),R=window.Vue3D?.R;if(!b||!R)return;e.preventDefault();if(b.dataset.v==='nord')return R.nord();b.setPointerCapture(e.pointerId);const t=R.mode==='pied'&&(b.dataset.v==='gauche'||b.dataset.v==='droite')?b.dataset.v==='gauche'?'tourneG':'tourneD':b.dataset.v;R.tenues.add(t);view();const fin=()=>{R.tenues.delete(t);b.removeEventListener('pointerup',fin);b.removeEventListener('pointercancel',fin)};b.addEventListener('pointerup',fin);b.addEventListener('pointercancel',fin)});
// Au clavier, un appui sur ces boutons fait un pas
$('d3v').addEventListener('click',e=>{const b=e.target.closest('[data-v]'),R=window.Vue3D?.R;if(!b||!R||e.detail)return;if(b.dataset.v==='nord')return R.nord();R.tenues.add(b.dataset.v);view();setTimeout(()=>R.tenues.delete(b.dataset.v),220)});
// ————— Entrer dans un bâtiment : une carte au clic, puis une fenêtre où l'on pose le matériel comme dehors (interieur3d.js) —————
const GENRES_ERP={eglise:'Église',chapelle:'Chapelle',culte:'Lieu de culte',public:'Bâtiment public',service:'Service public',gymnase:'Salle de sport',piscine:'Piscine',ecole:'Établissement scolaire',sante:'Établissement de santé',pompiers:'Caserne de pompiers',tribune:'Tribune'};
const batis=()=>{const v=window.Vue3D?.R;return v&&!v.cachee&&v.batis?v.batis():G?.b||[]};
// Un monument compte plusieurs emprises IGN : les annexes, dites « compris », mènent au corps principal
const principal=b=>{if(b?.mon?.k!=='compris'||b.mon.abri)return b;const x=(b.x0+b.x1)/2,y=(b.y0+b.y1)/2;return batis().filter(q=>q.mon&&q.mon.k!=='compris').map(q=>({q,d:Math.hypot(Math.max(q.x0-x,0,x-q.x1),Math.max(q.y0-y,0,y-q.y1))})).filter(q=>q.d<70).sort((p,q)=>p.d-q.d)[0]?.q||b};
const cleInt=b=>b.mon&&b.mon.k!=='compris'?b.mon.k:Habillage.cleDe(b,S.site);
let connus=null;const lesInterieurs=()=>connus||=ctx.interieurs.liste().catch(e=>{connus=null;throw e});
const nomBat=async b=>{const x=(b.x0+b.x1)/2,y=(b.y0+b.y1)/2;if(b.nom&&/^(veranda-palais|banque-de-france)$/.test(b.mon?.k||''))return b.nom;if(b.mon){const env=(await alentours().catch(()=>null))?.env,l=(env?.noms||[]).filter(n=>n.n&&n.x>b.x0-12&&n.x<b.x1+12&&n.y>b.y0-12&&n.y<b.y1+12&&!/^(Place|Rue|Parvis|Statue|Tour)/.test(n.n)).sort((p,q)=>Math.hypot(p.x-x,p.y-y)-Math.hypot(q.x-x,q.y-y))[0];if(l)return l.n}return b.nom||[...new Set((b.com||[]).filter(c=>c.n&&c.g!=='vide').map(c=>c.n))].slice(0,3).join(', ')||GENRES_ERP[b.g]||(/^Commercial/.test(b.u||'')?'Commerce ou service':/^Sportif/.test(b.u||'')?'Équipement sportif':/^Religieux/.test(b.u||'')?'Édifice religieux':'Bâtiment')};
const recevant=b=>!b.mon?.abri&&!!(b.mon||b.nom||b.com?.length||GENRES_ERP[b.g]||/^(Commercial|Sportif|Religieux)/.test(b.u||''));
let propose=null;
const proposer=t=>{const c=$('d3en');c.hidden=true;propose=null;window.Vue3D?.R?.cerner?.(null);if(!t?.b||!ctx.interieurs)return false;const b=principal(t.b);
 const p=propose={b,cle:cleInt(b),nom:'',lieu:null};
 // Une maison n'ouvre rien, sauf si un plan ou du matériel l'attend
 const vu=()=>{if(propose!==p)return;const n=Object.values(S.interieurs?.[p.cle]?.niveaux||{}).reduce((s,q)=>s+q.items.length,0);c.innerHTML=`<h2>${esc(p.nom)}</h2><p>${p.lieu?'Plan d’architecte à l’échelle.':p.trace?'Cloisons déjà tracées.':'Pas de plan connu : coque à l’échelle, d’après l’emprise IGN.'}${n?` <b>${nf(n)} élément${n>1?'s':''} posé${n>1?'s':''}.</b>`:''}</p><div class="act"><button class="go" data-e="ok">ENTRER DANS LE BÂTIMENT</button><button data-e="non">Fermer</button></div>`;c.hidden=false;window.Vue3D?.R?.cerner?.(b)};
 (async()=>{let l=null;try{l=await lesInterieurs()}catch(e){console.warn(e)}const x=q=>[q[0]-S.site.x+W/2,S.site.y+H/2-q[1]];p.lieu=l?.lieux.find(q=>q.mon&&q.mon===b.mon?.k||q.point&&inside(x(q.point),b.p[0]))||null;if(p.lieu)p.cle=p.lieu.cle;p.trace=!!l?.traces.some(q=>q.cle===p.cle);if(!recevant(b)&&!p.lieu&&!p.trace&&!S.interieurs?.[p.cle])return;p.nom=p.lieu?.nom||await nomBat(b);vu()})();
 return recevant(b)};
$('d3en').onclick=e=>{const k=e.target.closest('[data-e]')?.dataset.e,p=propose;if(!k)return;$('d3en').hidden=true;window.Vue3D?.R?.cerner?.(null);propose=null;if(k==='ok'&&p)entrer(p.cle,p.b,p.nom)};
// Niveaux que l'IGN ne donne pas, ou que la hauteur d'un beffroi fausserait
const NIVEAUX={cud:7,'mairie-dunkerque':3,'mairie-malo':2,'mairie-petite-synthe':2,'banque-de-france':3};
let int=null;
const entrer=async(cle,b,nom)=>{if(int||!ctx.interieurs)return;const I=ctx.interieurs;try{await charger3d();const d=await I.lire(cle);if(fini||int)return;
 let coque=d.perso?.coque||null;if(!d.lieu&&!coque){if(!b)return ctx.toast('Ce bâtiment n’est pas sur la carte affichée. Recentrez la carte sur lui, puis réessayez.');
  const suite=b.mon?batis().filter(q=>q!==b&&q.mon?.k==='compris'&&principal(q)===b):[];coque=Interieur3D.redresser([b,...suite].map(q=>q.p[0]))}
 const R=window.Vue3D?.R,cachee=R?.cachee;if(R){R.cachee=true;R.tenues.clear()}
 int=Interieur3D.ouvrir({hote:$('int'),T,menu,plier,note,esc,nf,propre,edit,tactile,toast:ctx.toast,cle,nom:nom||d.lieu?.nom||d.perso?.nom||'Bâtiment',source:d.lieu?.source,precision:d.lieu?.precision,plan:!!d.lieu,niveaux:d.lieu?d.lieu.niveaux:Interieur3D.coquille(coque,NIVEAUX[b?.mon?.k]||b?.et||(/^(gymnase|piscine|eglise|chapelle|culte|tribune)$/.test(b?.g||'')||!(b?.h>6.5)?1:Math.min(b.mon?4:12,Math.round(b.h/(b.mon?4.5:3.3)))),b?.h),coque,perso:d.perso,
  creer:(k,p)=>T[k].k?P(k,p):O(k,...p),poses:S.interieurs?.[cle]?.niveaux,
  changer:n=>{const o={...S.interieurs},q={};for(const[k,v]of Object.entries(n))if(v.items.length)q[k]=v;if(Object.keys(q).length)o[cle]={nom:nom||d.lieu?.nom||'',niveaux:JSON.parse(JSON.stringify(q))};else delete o[cle];if(Object.keys(o).length)S.interieurs=o;else delete S.interieurs;save()},
  garder:I.garder&&(q=>I.garder(cle,q).then(()=>{connus=null},e=>ctx.toast(e?.message||'L’intérieur n’a pas pu être enregistré.'))),
  fonds:I.garder&&{envoyer:(k,f)=>I.envoyer(cle,k,f),retirer:k=>I.retirer(cle,k),url:(k,v)=>I.url(cle,k,v),lire:I.lirePlan}||{url:(k,v)=>I.url(cle,k,v)},
  sauver:(q,n)=>put(`interieur-${nu(nom||cle).replace(/[^a-z0-9]+/g,'-')}-${nu(n).replace(/[^a-z0-9]+/g,'-')}.png`,q),
  fermer:()=>{int=null;if(R&&window.Vue3D?.R===R){R.cachee=cachee;view()}pane()}})}
 catch(e){console.error(e);$('int').hidden=true;$('int').innerHTML='';int=null;if(window.Vue3D?.R&&!$('d3').hidden)Vue3D.R.cachee=false;ctx.toast(e?.status?e.message:'Ce bâtiment n’a pas pu s’ouvrir.')}};
// ————— Correction d'une façade : on touche un bâtiment, on règle sa couleur, sa matière, son genre et ses commerces —————
let cor3=false,fac=null;
const MATS=[['brique','BRIQUE'],['enduit','ENDUIT OU PEINTURE'],['pierre','PIERRE'],['beton','BÉTON'],['bois','BOIS']],GENRES=[['ville','MAISON DE VILLE'],['recon','IMMEUBLE DE LA RECONSTRUCTION'],['barre','IMMEUBLE COLLECTIF'],['recent','RÉSIDENCE RÉCENTE'],['pavillon','PAVILLON'],['commerce','MAGASIN OU ENTREPÔT'],['annexe','GARAGE OU ANNEXE']],VITRINES=[['','AUCUN COMMERCE'],['table','RESTAURANT, CAFÉ, GLACIER'],['bouche','ALIMENTATION, BOULANGERIE'],['mode','MODE, OPTIQUE, BIJOUX'],['service','BANQUE, COIFFEUR, AGENCE'],['pharmacie','PHARMACIE'],['fleurs','FLEURISTE'],['hotel','HÔTEL'],['bazar','AUTRE BOUTIQUE'],['vide','LOCAL FERMÉ']],ETENDUES=[['','AUTOMATIQUE'],['seul','CE MUR SEULEMENT'],['tous','TOUS LES MURS SUR RUE']],BALNEAIRES=['BRIQUE, PIGNON À GRADINS','BRIQUE CRÈME, PIGNON EN BULBE','BRIQUE, PIGNON FLAMAND','CRÈME, PIGNON POINTU','GRISE, PIGNON À GRADINS','À COLOMBAGES','MODERNE','BLEUE, CORNICHE BLANCHE'].map((t,i)=>[String(i),t]),TONS=['#8a4f3d','#a5644a','#6a4d43','#b08a5e','#c3ab7e','#e0ddd4','#d8d3c4','#cfc0a0','#b9b5ab','#8f8c86','#5c5f62','#c98f7a','#d9b7a4','#a9bccb','#8fa58a','#d9c27a','#7a3a34','#f1efe9'];
const corriger3=v=>{if(v===cor3&&!fac)return;cor3=v;fac=null;$('d3q').hidden=true;$('d3k').setAttribute('aria-pressed',v);window.Vue3D?.R?.cerner?.(null);if(v){poser3(null);choisir3?.(null);replier();ctx.toast('Touchez un bâtiment pour corriger sa façade.')}};
const choisirFacade=t=>{const b=t?.b,R=Vue3D.R;if(!b)return;if(b.mon){ctx.toast('Ce bâtiment a son propre modèle, dessiné d’après photos.');return}
 // Commerce qui occupe le point touché, même sur un retour d'angle, sinon le plus proche à moins de six mètres
 const l=(b.com||[]).map((c,i)=>({i,d:Math.hypot(c.s[0]-t.x,c.s[1]-t.y)})).sort((p,q)=>p.d-q.d)[0],ici=Facades3D.commerceAu(b,t.x,t.y),k=ici>=0?ici:l&&l.d<6?l.i:-1;
 fac={b,k,p:[t.x,t.y],v:{},teinte:/^#[0-9a-f]{6}$/i.test(b.teinte||'')?b.teinte.toLowerCase():null};R.cerner(b);panneauFacade()};
const panneauFacade=()=>{const{b,k,v}=fac,q=$('d3q'),c=k<0?null:b.com[k],opt=(l,x)=>l.map(([a,n])=>`<option value="${a}"${String(x??'')===a?' selected':''}>${n}</option>`).join(''),vu=b.vu||{},mer=b.digue&&b.digue.f?.dir===undefined,maison=!b.g&&!mer,coche=(id,t)=>`<label class="ck"><input type="checkbox" id="f-${id}"${vu[id]?' checked':''}> ${t}</label>`;
 q.innerHTML=`<h2>Corriger la façade<button data-k="ferme">Fermer</button></h2><p>${b.nom?esc(b.nom)+'. ':''}${Math.round(b.h)} m de haut${b.an?`, ${b.an}`:''}.${b.cor?' Déjà corrigée.':''}</p>
${mer?`<label>Style<select id="f-digue">${opt(BALNEAIRES,b.digue.st)}</select></label>`:`<div class="pal" role="group" aria-label="Couleur des murs">${TONS.map(t=>`<button data-t="${t}" aria-label="Couleur ${t}" aria-pressed="${t===fac.teinte}" style="background:${t}"></button>`).join('')}</div><label>Autre couleur<input type="color" id="f-teinte" value="${fac.teinte||'#b9b5ab'}"></label><label>Matière<select id="f-mat">${opt(MATS,b.mat)}</select></label>`}
${maison?`<label>Genre<select id="f-st">${opt(GENRES,b.st)}</select></label><label>Étages, rez-de-chaussée compris<input type="number" id="f-et" min="1" max="40" step="1" value="${b.et||''}"></label>${coche('pied','Rez-de-chaussée peint en clair')}${coche('raies','Bandes claires dans la brique')}${coche('fer','Garde-corps aux fenêtres')}`:''}
<h3>Commerce à l’endroit touché</h3><label>Vitrine<select id="f-g">${opt(VITRINES,c?.g||'')}</select></label><label>Nom sur l’enseigne<input type="text" id="f-n" maxlength="40" value="${esc(c?.n||'')}"></label><label>Murs occupés<select id="f-e">${opt(ETENDUES,c?.e||'')}</select></label>
<div class="act"><button class="go" data-k="ok">Enregistrer</button><button data-k="orig"${b.cor?'':' disabled'}>Dessin d’origine</button></div>`;
 // Tant qu'une case n'est pas touchée, le dessin d'origine décide
 for(const id of['pied','raies','fer']){const e=$('f-'+id);if(e&&vu[id]===undefined)e.indeterminate=true}
 q.hidden=false};
$('d3q').addEventListener('change',e=>{if(!fac)return;const k=e.target.id.slice(2),x=e.target;if(k==='teinte'){fac.v.teinte=x.value;for(const b of $('d3q').querySelectorAll('.pal button'))b.setAttribute('aria-pressed',false)}else if(k==='mat'||k==='st')fac.v[k]=x.value;else if(k==='et'){const n=Math.round(+x.value);if(n>=1&&n<=40)fac.v.et=n;else delete fac.v.et}else if(k==='digue')fac.v.digue=+x.value;else if(k==='pied'||k==='raies'||k==='fer')fac.v[k]=x.checked;else if(k==='g'||k==='n'||k==='e')fac.v.com=1});
$('d3q').onclick=async e=>{const t=e.target.closest('button');if(!t||!fac)return;if(t.dataset.t){fac.v.teinte=t.dataset.t;$('f-teinte').value=t.dataset.t;for(const b of $('d3q').querySelectorAll('.pal button'))b.setAttribute('aria-pressed',b===t);return}
 const k=t.dataset.k,f=fac,b=f.b,s=S.site,cle=Habillage.cleDe(b,s),fermer=()=>{if(fac===f){fac=null;$('d3q').hidden=true;Vue3D.R?.cerner(null)}};if(k==='ferme')return fermer();
 if(k!=='ok'&&k!=='orig')return;
 let d=null;if(k==='ok'){const{com,...v}=f.v;d={...b.cor,...v};
  if(com){const g=$('f-g').value,n=$('f-n').value.trim(),et=$('f-e').value,X=p=>Math.round((p[0]+s.x-W/2)*100)/100,Y=p=>Math.round((s.y+H/2-p[1])*100)/100,l=(b.com||[]).map(c=>({n:c.n||'',g:c.g,x:X(c.s),y:Y(c.s),...(c.a?{a:c.a}:{}),...(c.e?{e:c.e}:{})}));if(g){const c={n,g,x:X(f.k<0?f.p:b.com[f.k].s),y:Y(f.k<0?f.p:b.com[f.k].s),...(f.k<0||!b.com[f.k].a?{}:{a:b.com[f.k].a}),...(et?{e:et}:{})};if(f.k<0)l.push(c);else l[f.k]=c}else if(f.k>=0)l.splice(f.k,1);d.coms=l}
  if(!Object.keys(d).length)return fermer()}
 for(const q of $('d3q').querySelectorAll('.act button'))q.disabled=true;
 try{await(d?ctx.facades.garder(cle,d):ctx.facades.retirer(cle))}catch(e){ctx.toast(e?.message||'La correction n’a pas pu être enregistrée.');if(fac===f)panneauFacade();return}
 if(d)Habillage.corrections.set(cle,d);else Habillage.corrections.delete(cle);Habillage.corriger(b,d,s,cle);fermer();ctx.toast(d?'Façade corrigée. Tout le monde la verra ainsi.':'Façade rendue à son dessin d’origine.');await Vue3D.R?.refaire(b)};
$('d3k').hidden=!ctx.facades;$('d3k').onclick=()=>corriger3(!cor3);
$('d3a').onclick=()=>mode3('orbite');$('d3w').onclick=()=>mode3('pied');
$('d3f').onclick=e=>{const R=Vue3D.R;R.foule.visible=!R.foule.visible;e.target.setAttribute('aria-pressed',R.foule.visible);R.rn.shadowMap.needsUpdate=true;view()};
$('d3e').onclick=e=>{const R=Vue3D.R;R.ete=!R.ete;R.feuiller();e.target.setAttribute('aria-pressed',R.ete);R.lumiere();view()};
$('d3n').onclick=e=>{const R=Vue3D.R;S.noms=S.noms===false;e.target.setAttribute('aria-pressed',S.noms);bases();save();view()};
$('d3c').onclick=()=>Vue3D.R.recentrer();
$('d3l').onclick=e=>{const t=Vue3D.R.textes;t.montrer(!t.points);e.target.setAttribute('aria-pressed',t.points);view()};
$('d3v2').onclick=e=>{e.target.setAttribute('aria-pressed',Vue3D.R.garees());view()};
const maree=v=>v<8?'basse':v>92?'haute':v+' %';
$('d3mr').oninput=e=>{const v=+e.target.value;$('d3mt').textContent=maree(v);Vue3D.R?.mareer(v/100,false)};$('d3mr').onchange=e=>Vue3D.R?.mareer(+e.target.value/100,true);
$('d3h').oninput=e=>{const R=Vue3D.R;R.h=+e.target.value;$('d3t').textContent=heure(R.h);clearTimeout(open3d.t);open3d.t=setTimeout(()=>{if(Vue3D.R){R.lumiere();view()}},30)};
$('d3x').onclick=close3d;$('d3p').onclick=async()=>{if(window.Vue3D?.R){Vue3D.rendre();put(`focus-3d-${fic()}.png`,await blob(Vue3D.R.rn.domElement))}};$('go3').onclick=()=>{setTool('3d');alentours().catch(()=>{})};
// Démarrage
const size=()=>{const r=$('map').getBoundingClientRect(),first=!cw;dpr=Math.min(2,devicePixelRatio||1);cw=r.width;ch=r.height;BR=cw<600?15:19;cv.width=cw*dpr;cv.height=ch*dpr;first?fit():paint();view()};
const image=src=>new Promise((ok,ko)=>{const m=new Image;m.crossOrigin='anonymous';m.onload=()=>ok(m);m.onerror=ko;m.src=src});
for(const k in ims)image(ims[k]).then(m=>{img[k]=m;draw()},()=>say('Les icônes n’ont pas pu se charger'));
// Un fond ne se charge que s'il est affiché ; la version légère s'efface devant la nette. Promesse : version nette arrivée.
let charges={};
// Photo d'un lieu quelconque : un aperçu tout de suite, puis les carreaux nets posés dessus un à un.
const photoNette=async(s,la,apercu)=>{
 const toile=()=>{const c=document.createElement('canvas');c.width=c.naturalWidth=3200;c.height=c.naturalHeight=2400;c.complete=true;return c},c=toile(),o=c.origine=toile(),g=c.getContext('2d'),h=o.getContext('2d');let nets=0;
 const flou=image(apercu).then(m=>{if(!la()||nets)return;const e=L93.eclaircir(m);g.drawImage(e,0,0,3200,2400);h.drawImage(m,0,0,3200,2400);img.photo=c;draw()}).catch(()=>{});
 const pose=q=>L93.relance(bis=>image(q.u+bis)).then(async m=>{await flou;if(!la())return;nets++;g.drawImage(L93.eclaircir(m),q.x,q.y,q.c,q.c);h.drawImage(m,q.x,q.y,q.c,q.c);img.photo=c;draw()});
 await Promise.all(L93.carreaux(s).map(pose));
};
const fond=k=>charges[k]||=(()=>{const s=S.site,la=()=>S.site.x===s.x&&S.site.y===s.y,l=L93.fonds(s,BASE)[k];let rang=-1;return (k==='photo'&&!L93.estCentre(s)?photoNette(s,la,l[0]):Promise.all(l.map((u,n)=>image(u).then(m=>{if(la()&&n>rang){rang=n;img[k]=k==='photo'?L93.eclaircir(m):m;draw()}},e=>{if(n===l.length-1)throw e})))).catch(()=>{delete charges[k];if(la()&&!fini)say('Le fond de carte n’a pas pu se charger')})})();
// Carte du lieu : fonds, bâtiments, rues. Une réponse arrivée après un autre choix de lieu est ignorée.
let rech={q:'',l:[],m:''};
const carte=async()=>{const s=S.site;charges={};img.photo=img.ign=null;if(S.base!=='clair')fond(S.base);G=null;et2=null;draw();
 try{const d=await L93.quartier(s,BASE);if(S.site!==s&&(S.site.x!==s.x||S.site.y!==s.y)||fini)return;G=d;et2=null;L93.emprises(G.b);Littoral.charger(s).then(m=>{if(m&&G===d&&!fini){d.mer=m;check();if(tab==='chk')pane();draw()}});
  pB=path(G.b.flatMap(b=>b.p));pE=path(G.e.flat());pV=path(G.v.flat());pR={};
  for(const r of G.r){const w=r.t.startsWith('Route')?Math.max(5,r.l+2):2,q=pR[w]||=new Path2D;r.p.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p))}
  check();if(tab!=='lieu')pane();draw();prechauffer();if(ctx.carte){const p=L93.versLambert(ctx.point.lat,ctx.point.lon),x=p.x-s.x+W/2,y=s.y+H/2-p.y;open3d([x-60,y-45,x+60,y+45])}}catch(e){console.error(e);say(ctx.carte?'La carte de l’IGN ne répond pas. Fermez et réessayez.':'Les bâtiments n’ont pas pu se charger. Rouvrez le plan pour réessayer.')}};
// Un décalage garde la place réelle des éléments ; un autre lieu emporte la disposition telle quelle.
const deplacer=n=>{const a=S.site,dx=n.x-a.x,dy=n.y-a.y;if(!dx&&!dy)return say('La carte est déjà centrée ici');const pres=Math.hypot(dx,dy)<600,av=local();S.site=n;lieuConnu=true;
 S.reperes=pres?S.reperes.map(r=>({...r,x:r.x-dx,y:r.y+dy})):[];if(pres)for(const i of S.items){if(i.p)i.p=i.p.map(p=>[p[0]-dx,p[1]+dy]);else{i.x-=dx;i.y+=dy}}else if(av)S.items=S.items.filter(i=>i.t!=='pas');
 if(local()&&!S.items.some(i=>i.t==='pas'))S.items.push(...passages());undo=[];redo=[];sel=null;carte();refresh();V={...V,x:W/2,y:H/2};const poses=S.items.some(i=>i.t!=='pas');if(!pres)V.z=Math.max(1.2,Math.min(cw/W,ch/H));draw();say(pres?'Carte recentrée':poses?'Carte déplacée. Les éléments ont suivi : vérifiez leur position.':'Carte prête. Posez vos éléments.')};
$('lieu').onclick=()=>{tab='lieu';if(!rech.q)rech.q=ctx.getEvent().lieu||'';pane();if(petit())dock('lieu')};if(!edit)$('lieu').hidden=true;
let ro;const start=()=>{lib();bases();carte();refresh();ro=new ResizeObserver(size);ro.observe($('map'));document.fonts?.ready.then(draw)};
const titre=()=>{const e=ctx.getEvent();$('ti').textContent=e.titre||'Évènement';$('st').textContent=[ctx.carte?'':ctx.fmtD(e.date),e.lieu,edit||ctx.carte?'':'lecture seule'].filter(Boolean).join(' · ')};
if(ctx.initial)try{load(JSON.parse(ctx.initial))}catch{ctx.toast('Plan enregistré illisible')}
dernier=ser();if(edit&&!lieuConnu){tab='lieu';rech.q=ctx.getEvent().lieu||''}titre();start();suivre();if(edit&&!lieuConnu&&petit())dock('lieu');
$('fin').onclick=()=>ctx.fermer?.();
if(ctx.carte){$('d3x').innerHTML='<span class="lg">Retour à la carte</span><span class="ct">← Carte</span>';$('d3c').textContent='Revenir au départ';$('d3f').hidden=true;$('go3').hidden=true}
// Pour la fenêtre de suivi : origine des prochains objets, de tous ceux d'un type, et retrouver un type sur le plan ou en 3D
const voir=(t,og)=>{const l=S.items.filter(i=>i.t===t&&(og===undefined||(i.og||'')===og)||t==='heras'&&i.t==='bachecom'&&(og===undefined||(i.ogc||'')===og));if(!l.length)return ctx.toast('Ces objets sont posés dans un bâtiment : ouvrez-le depuis l’onglet Matériel.');const i=l[(l.findIndex(q=>q.id===sel)+1)%l.length];if(!$('d3').hidden&&window.Vue3D?.R){choisir3(i);Vue3D.R.aller(...pivot(i));return}sel=i.id;const q=box(i);V.x=(q[0]+q[2])/2;V.y=(q[1]+q[3])/2;V.z=Math.max(V.z,i.p?6:14);tab='sel';pane();draw()};
const api={implantations,voir,get origine(){return pose},set origine(k){pose=k==='r'||k==='c'?k:''},donnerOrigine:(t,k)=>{const l=[...S.items,...dansInt()];donnerOrigine(l.filter(i=>i.t===t),k,t==='heras'?l.filter(i=>i.t==='bachecom'):[])},get S(){return S},entrer,proposer,batis,cleInt,get int(){return int},get A(){return A},scr,open3d,setTool,focus:()=>$('fin').focus({focusVisible:false}),demonter:async()=>{if(fini)return;int?.fermer();chauffe?.fin();fini=true;removeEventListener('keydown',clavier);removeEventListener('keyup',lacher);removeEventListener('blur',lacher);vv?.removeEventListener('resize',saisie);ro?.disconnect();window.Vue3D?.close();if(dirty)await flush()},enregistrer:async()=>{if(dirty)await flush();return!dirty},get modifie(){return dirty}};return api};
return{mount}})();
