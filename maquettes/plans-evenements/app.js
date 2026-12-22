{
const $=i=>document.getElementById(i),cv=$('cv'),cx=cv.getContext('2d'),W=640,H=480;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nf=(n,d=0)=>n.toLocaleString('fr-FR',{maximumFractionDigits:d,minimumFractionDigits:d});
// Catalogue. o : objet [largeur, profondeur, hauteur] en mètres ; l : ligne (u = longueur d'une pièce) ; z : zone.
const CATS={sec:['Sécurité et secours','#d3151c'],bar:['Barrières et contrôle d’accès','#e8590c'],sce:['Scènes et son','#6a3fb5'],acc:['Accueil et restauration','#0b6fb8'],san:['Eau, sanitaires, déchets','#0b8a83'],ele:['Énergie et éclairage','#9a6a00'],tra:['Tracés et zones','#14202a']};
const T={
voie:{c:'sec',n:'Voie de secours',k:'l',w:3,s:'V'},poste:{c:'sec',n:'Poste de secours',o:[6,4,3],s:'+',tent:1},vsav:{c:'sec',n:'Ambulance (VSAV)',o:[6.4,2.2,2.7],s:'VS',veh:1},fpt:{c:'sec',n:'Fourgon incendie',o:[8,2.5,3.3],s:'FI',veh:1},ext:{c:'sec',n:'Extincteur',o:[.4,.4,1],s:'E'},pc:{c:'sec',n:'PC organisation',o:[6,2.5,2.7],s:'PC'},sortie:{c:'sec',n:'Entrée ou sortie du public',o:[4,1,2.4],s:'S',arch:1},rass:{c:'sec',n:'Point de rassemblement',o:[2,2,2.5],s:'R'},
beton:{c:'bar',n:'Bloc béton anti-bélier',o:[2,.6,.8],s:'B'},vbelier:{c:'bar',n:'Véhicule tampon',o:[7,2.5,3],s:'VT',veh:1},filtre:{c:'bar',n:'Point de filtrage',o:[3,2,2.6],s:'F',tent:1},vauban:{c:'bar',n:'Barrière Vauban',k:'l',u:2.5,h:1.1,w:.4},heras:{c:'bar',n:'Clôture de chantier',k:'l',u:3.5,h:2,w:.4},police:{c:'bar',n:'Barrière anti-foule',k:'l',u:1,h:1.2,w:1.1},
scene:{c:'sce',n:'Scène couverte',o:[10,8,7],s:'Sc',tent:1},podium:{c:'sce',n:'Podium',o:[6,4,1],s:'Po'},son:{c:'sce',n:'Tour de son',o:[2,2,5],s:'So'},regie:{c:'sce',n:'Régie',o:[3,3,3],s:'Ré',tent:1},
t3:{c:'acc',n:'Tente 3 × 3 m',o:[3,3,3],s:'T',tent:1},t5:{c:'acc',n:'Tente 5 × 5 m',o:[5,5,3.6],s:'T',tent:1},buv:{c:'acc',n:'Buvette',o:[4,3,3],s:'Bu',tent:1},food:{c:'acc',n:'Camion restauration',o:[6,2.4,3],s:'CR'},pmr:{c:'acc',n:'Plateforme PMR',o:[6,3,.6],s:'PMR'},
wc:{c:'san',n:'WC autonome',o:[1.2,1.2,2.3],s:'WC'},wcp:{c:'san',n:'WC PMR',o:[2.2,2.2,2.3],s:'WC'},uri:{c:'san',n:'Urinoir 4 places',o:[1.2,1.2,2],s:'U'},eau:{c:'san',n:'Point d’eau potable',o:[1,1,1.2],s:'H2O'},ben:{c:'san',n:'Bac à déchets',o:[1.4,1.1,1.4],s:'D'},
ge:{c:'ele',n:'Groupe électrogène',o:[3,1.4,1.8],s:'GE'},mat:{c:'ele',n:'Mât d’éclairage',o:[1.5,1.5,7],s:'L'},cof:{c:'ele',n:'Coffret électrique',o:[.8,.5,1.2],s:'C'},
cortege:{c:'tra',n:'Cortège ou parcours',k:'l',w:5},mes:{c:'tra',n:'Mesure',k:'l',w:0},zone:{c:'tra',n:'Zone public (jauge)',k:'z'},pas:{c:'tra',n:'Passage sous immeuble',k:'l',w:4}};
const col=t=>t==='cortege'?'#e0a800':t==='zone'?'#0b6fb8':CATS[T[t].c][1];
let uid=1;const O=(t,x,y,r=0,n='')=>({id:uid++,t,x,y,r,w:T[t].o[0],d:T[t].o[1],h:T[t].o[2],n}),P=(t,p,n='')=>({id:uid++,t,p,n,...(t==='zone'?{dens:2}:t==='voie'?{w:3}:t==='pas'?{w:4,h:3.5,est:1,f:'plat'}:{})});
// Passages couverts : là où une voie de la BD TOPO de l'IGN traverse un immeuble. h : hauteur limite indiquée par l'IGN, sinon à relever.
const passages=()=>[['Rue Jean Bart',366.65,232.8,367.35,221.1,4,3.4],['Cour Thévenet',378.3,310.3,372.4,310.3,4,3.4],['Rue Thévenet, vers la place Jean Bart',362.25,342.1,361.65,352.2,4],['Cours François Bart, côté ouest',347.2,84.3,335.5,81.9,4,2.8],['Cours François Bart, côté est',408.3,89.7,393.2,90,4,2.8],['Place du Commandant Dewulf',465.45,358,466.05,343.4,3]].map(([n,a,b,c,d,w,h])=>({...P('pas',[[a,b],[c,d]],n),w,...(h?{h,est:0}:{})}));
const sample=()=>[
P('zone',[[267.5,264],[279,263.5],[276.5,301],[263.5,300]],'Parvis Saint-Éloi'),
P('zone',[[372,234.5],[396,235.5],[395.5,244],[371,243]],'Placette est'),
P('cortege',[[318,95],[287,150],[279,192],[269,232],[267,300],[275,355]],'Cortège (tracé d’exemple)'),
P('voie',[[263,242.4],[300,244.4],[366,247.6],[410,250.4],[452,253.6]],'Voie de secours'),
P('vauban',[[283,251],[313.5,252.6]]),P('vauban',[[277.5,268],[275.4,299]]),
O('poste',273.6,256,90,'Poste de secours'),O('vsav',273.8,250.6,3,'Ambulance'),
O('buv',296,238.6,3,'Buvette'),O('t3',304,238.9,3,'Harengs'),O('food',327,243.9,3,'Friterie'),O('t3',343,240.4,3,'Maquillage'),
O('podium',392,240,3,'Podium musique'),O('son',386.6,239.6,3),O('regie',377,239.6,3),
O('wc',368,262,90),O('wc',368,263.6,90),O('wc',368,265.2,90),O('wc',368,266.8,90),O('wcp',368,269.2,90),O('uri',368,271.8),
O('eau',300,241.6),O('ben',308.4,241),O('ben',361,242.6),
O('ext',299,239),O('ext',329.8,240.9),O('ext',390,243),
O('ge',368,276,90),O('cof',373,238),O('mat',289,238),O('mat',361.5,240.6),
O('beton',264.6,238.4,85),O('beton',264.2,247,85),O('filtre',404.5,246,95,'Filtrage est'),O('sortie',369,303,0,'Sortie sud'),O('pc',368,284,90,'PC organisation'),...passages()];
let S={pas:1,items:sample(),base:'photo',fade:35},sel=null,tool=null,draft=null,tab='chk',undo=[],redo=[],G=null,V={x:325,y:252,z:8},mouse=null,dpr=1,cw=0,ch=0,area=null,moving=null;
const KEY='maquette-plan-v1';
const load=d=>{if(d&&Array.isArray(d.items)&&d.items.every(i=>T[i.t])){S=d;uid=1+S.items.reduce((m,i)=>Math.max(m,i.id),0);if(!S.pas){S.pas=1;S.items.push(...passages())}}};
try{load(JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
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
 for(const i of S.items){if(i===v||T[i.t].k==='z'||T[i.t].veh&&i.t!=='vbelier'||T[i.t].k==='l'&&!T[i.t].u)continue;
  if(i.x!==undefined&&(i.x<b[0]-12||i.x>b[2]+12||i.y<b[1]-12||i.y>b[3]+12))continue;
  const pts=i.p?along(i.p,.5):edge(i);let m=1e9;for(const p of pts)m=Math.min(m,dLine(p,v.p));
  if(!i.p&&v.p.some(p=>{const q=loc(i,...p);return Math.abs(q[0])<i.w/2&&Math.abs(q[1])<i.d/2}))m=0;
  if(half-m>.05)A.push({id:i.id,m:`Empiète de ${nf(half-m,1)} m sur la voie de secours.`})}}
for(const i of S.items)if(i.x!==undefined&&inBld([i.x,i.y]))A.push({id:i.id,m:'Posé sur un bâtiment.'})};
// Noms de rues : tronçons de même nom raccordés, puis étiquettes posées le long du tracé
let chn=null;const chaines=G=>{if(chn)return chn;const by={};for(const r of G.r)if(r.n)(by[r.n]||=[]).push(r.p.map(p=>[...p]));chn=[];for(const n in by){const L=by[n].sort((a,b)=>len(b)-len(a));while(L.length){let c=L.shift(),ok=true;while(ok){ok=false;for(let i=0;i<L.length;i++){let q=L[i];const pr=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.6,dir=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);let av=null;if(pr(c[c.length-1],q[0]))av=q;else if(pr(c[c.length-1],q[q.length-1]))av=[...q].reverse();if(av){const t=Math.cos(dir(c[c.length-2],c[c.length-1])-dir(av[0],av[1]));if(t>.6){c=[...c,...av.slice(1)];L.splice(i,1);ok=true;break}}let ar=null;if(pr(c[0],q[q.length-1]))ar=q;else if(pr(c[0],q[0]))ar=[...q].reverse();if(ar){const t=Math.cos(dir(ar[ar.length-2],ar[ar.length-1])-dir(c[0],c[1]));if(t>.6){c=[...ar.slice(0,-1),...c];L.splice(i,1);ok=true;break}}}}chn.push({n,p:c,l:len(c)})}}chn.sort((a,b)=>b.l-a.l);return chn};
// Point et direction à l'abscisse s
const abs=(p,s)=>{for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s<=l||i===p.length-1){const t=l?s/l:0;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/(l||1),(b[1]-a[1])/(l||1)]}s-=l}};
// Étiquettes [texte, longueur, points le long du tracé] ; h : hauteur des lettres en m, pas : écart entre deux rappels
const etiq=(G,pas,h=2.3)=>{const o=[];for(const c of chaines(G)){const t=c.n.toUpperCase(),L=t.length*h*.5;if(c.l<L+2)continue;const n=Math.max(1,Math.floor(c.l/(L+pas)));for(let k=0;k<n;k++){const lib=c.l/n-L,m0=c.l*(k+.5)/n;let m=m0,best=1e9;
  // Place l'étiquette là où le tracé est droit et le moins encombré
  for(const d of[0,-.2,.2,-.35,.35,-.48,.48]){const s=m0+d*lib,ang=[-.5,-.25,0,.25,.5].map(f=>abs(c.p,s+f*L));let v=Math.abs(d);for(let i=1;i<5;i++)v+=20*(1-ang[i][2]*ang[i-1][2]-ang[i][3]*ang[i-1][3]);for(const it of S.items)if(!it.p&&Math.hypot(it.x-ang[2][0],it.y-ang[2][1])<L){const q=(it.x-ang[2][0])*ang[2][2]+(it.y-ang[2][1])*ang[2][3],w=Math.abs((it.y-ang[2][1])*ang[2][2]-(it.x-ang[2][0])*ang[2][3]);if(Math.abs(q)<L/2+2&&w<5)v+=1}if(v<best){best=v;m=s}}
  const a=abs(c.p,m),inv=a[2]<-.05||Math.abs(a[2])<=.05&&a[3]>0,q=[];if(o.some(e=>e.t===t&&Math.hypot(e.m[0]-a[0],e.m[1]-a[1])<L))continue;for(let i=0;i<=16;i++){const s=m+(inv?-1:1)*(i/16-.5)*L,e=abs(c.p,s);q.push(inv?[e[0],e[1],-e[2],-e[3]]:e)}for(let i=0;i<=16;i++){let u=0,v=0;for(let j=-3;j<4;j++){const e=q[Math.max(0,Math.min(16,i+j))];u+=e[2];v+=e[3]}const l=Math.hypot(u,v)||1;q[i][4]=u/l;q[i][5]=v/l}o.push({t,L,m:a,p:q.map(e=>[e[0],e[1],e[4],e[5]])})}}return o};
const nomsRues=(G,pas)=>etiq(G,pas);const reperes=(G,pas)=>{const o=[];for(const c of chaines(G)){if(c.l<14)continue;const n=Math.max(1,Math.round(c.l/pas));for(let k=0;k<n;k++){const[x,y,u,v]=abs(c.p,c.l*(k+.5)/n),t=c.n.toUpperCase();if(!o.some(e=>Math.hypot(e.x-x,e.y-y)<9))o.push({t,x,y,u,v})}}return o};let et2=null;const etiq2=h=>{const k=Math.round(Math.log(h)*8);if(et2?.k!==k)et2={k,l:etiq(G,Math.max(45,h*14),Math.exp(k/8)*1.04)};return et2.l};
// Dessin
const img={},ims={photo:'photo.jpg',ign:'plan-ign.jpg',ico:'icones.png'};
// Icônes : rendus des modèles 3D. [x, y, largeur, hauteur de la vue de dessus]
const IC={"voie":[0,0,192,77],"poste":[192,0,192,128],"vsav":[384,0,192,66],"fpt":[576,0,192,60],"ext":[768,0,192,192],"pc":[960,0,192,80],"sortie":[1152,0,192,48],"rass":[1344,0,192,192],"beton":[0,384,192,58],"vbelier":[192,384,192,69],"filtre":[384,384,192,128],"vauban":[576,384,192,46],"heras":[768,384,192,33],"police":[960,384,192,38],"scene":[1152,384,192,154],"podium":[1344,384,192,128],"son":[0,768,192,192],"regie":[192,768,192,192],"t3":[384,768,192,192],"t5":[576,768,192,192],"buv":[768,768,192,144],"food":[960,768,192,77],"pmr":[1152,768,192,96],"wc":[1344,768,192,192],"wcp":[0,1152,192,192],"uri":[192,1152,192,192],"eau":[384,1152,192,192],"ben":[576,1152,192,151],"ge":[768,1152,192,90],"mat":[960,1152,192,192],"cof":[1152,1152,192,120],"cortege":[1344,1152,192,85],"mes":[0,1536,192,42],"zone":[192,1536,192,163],"pas":[384,1536,192,192]};
// Répartition des pastilles : regroupe les éléments identiques voisins, écarte les autres. Recalculée si le zoom ou le plan change.
let BR=19,lay=null,ver=0;
// Pastille dessinée une fois puis réutilisée
const bc=new Map,badge=(t,al,on,k)=>{const key=[t,al,on,k,BR,!!img.ico?.naturalWidth].join();if(bc.has(key))return bc.get(key);if(bc.size>400)bc.clear();const e=document.createElement('canvas'),n=BR*2+6,R=BR-1,r=8;e.width=e.height=Math.ceil(n*k);const c=e.getContext('2d'),q=IC[t],x=n/2,y=n/2;c.scale(e.width/n,e.width/n);c.imageSmoothingQuality='high';c.beginPath();c.moveTo(x-R+r,y-R);c.arcTo(x+R,y-R,x+R,y+R,r);c.arcTo(x+R,y+R,x-R,y+R,r);c.arcTo(x-R,y+R,x-R,y-R,r);c.arcTo(x-R,y-R,x+R,y-R,r);c.closePath();c.fillStyle='#fffffff2';c.fill();c.strokeStyle=al?'#d3151c':col(t);c.lineWidth=al||on?3.5:2;c.stroke();if(img.ico?.naturalWidth)c.drawImage(img.ico,q[0],q[1],192,192,x-R+2,y-R+2,R*2-4,R*2-4);bc.set(key,e);return e};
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
  c.fillStyle='#bcd9ea';c.fill(pE,'evenodd');c.fillStyle='#d5e3c6';c.fill(pV,'evenodd');c.lineCap=c.lineJoin='round';c.strokeStyle='#fff';for(const w in pR){c.lineWidth=Math.max(1.5,+w);c.stroke(pR[w])}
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
    if(i.t==='mes'||i.d_||on){const p=i.p[i.p.length-1],[x,y]=scr(...p);txt(c,nf(len(i.p),1)+' m',x,y-16,15,'#14202a')}
    else if(i.t==='voie'&&z>12){const[x,y]=scr(...i.p[i.p.length>>1]);txt(c,`${name(i)}, ${nf(i.w,1)} m`,x,y,14,'#a50d13')}}
   if(on)for(const p of i.p){const[x,y]=scr(...p);c.beginPath();c.arc(x,y,7,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle='#14202a';c.lineWidth=2.5;c.stroke()}
   continue}
  const[x,y]=scr(i.x,i.y);if(x<-150||y<-150||x>cw+150||y>ch+150)continue;
  const w=i.w*z,d=i.d*z,q=IC[i.t];
  c.save();c.translate(x,y);c.rotate(rad(i.r));if(img.ico?.naturalWidth&&Math.max(w,d)>(N>300?30:8)){c.shadowColor='#0007';c.shadowBlur=N>300?0:4*k;c.shadowOffsetY=N>300?0:1.5*k;c.drawImage(img.ico,q[0],q[1]+192,q[2],q[3],-w*.6,-d*.6,w*1.2,d*1.2)}else{c.fillStyle=f;c.fillRect(-w/2,-d/2,w,d)}
  c.restore();
  if(bad.has(i.id)&&!exp){c.save();c.translate(x,y);c.rotate(rad(i.r));c.strokeStyle='#d3151c';c.lineWidth=3;c.setLineDash([5,3]);const a=Math.max(w,22)+8,b=Math.max(d,22)+8;c.strokeRect(-a/2,-b/2,a,b);c.restore()}
  if(on){c.save();c.translate(x,y);c.rotate(rad(i.r));const a=Math.max(w,16)+8,b=Math.max(d,16)+8;c.strokeStyle='#14202a';c.lineWidth=2.5;c.strokeRect(-a/2,-b/2,a,b);c.beginPath();c.moveTo(0,-b/2);c.lineTo(0,-b/2-22);c.stroke();c.beginPath();c.arc(0,-b/2-22,8,0,7);c.fillStyle='#ffd21f';c.fill();c.stroke();c.restore()}
 }
 if(!named)streets();
 const ox=cw/2-V.x*z,oy=ch/2-V.y*z,L=layout(z).filter(b=>b.x+ox>-40&&b.y+oy>-40&&b.x+ox<cw+40&&b.y+oy<ch+40);
 for(const b of L)if(b.x!==b.ax||b.y!==b.ay){c.strokeStyle='#14202a';c.lineWidth=1.5;c.beginPath();c.moveTo(b.ax+ox,b.ay+oy);c.lineTo(b.x+ox,b.y+oy);c.stroke();c.fillStyle='#14202a';c.beginPath();c.arc(b.ax+ox,b.ay+oy,3,0,7);c.fill()}
 for(const b of L){const x=b.x+ox,y=b.y+oy,R=BR-1,al=bad.has(b.i.id)&&!exp;c.drawImage(badge(b.t,al,b.on,k),x-BR-3,y-BR-3,BR*2+6,BR*2+6);
  if(b.n>1||al){c.beginPath();c.arc(x+R-1,y-R+1,9,0,7);c.fillStyle=al?'#d3151c':'#14202a';c.fill();txt(c,al?'!':b.n,x+R-1,y-R+1.5,12,'#fff',600,null)}
  const nm=b.i.n;if(b.t==='zone')txt(c,`${nf(area2(b.i.p)*b.i.dens)} pers.`,x,y+R+11,15,col('zone'));else if(b.t==='pas'&&z>4)txt(c,b.i.est?'h ?':`h ${nf(b.i.h,1)} m`,x,y+R+11,14,'#14202a');else if(nm&&!b.i.p&&z>9)txt(c,nm,x,y+R+11,13,'#14202a')}
 if(area){const a=scr(area[0],area[1]),b=scr(area[2],area[3]);c.fillStyle='#ffd21f40';c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.strokeStyle='#14202a';c.lineWidth=2;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
 // échelle
 const st=[1,2,5,10,20,50,100,200].find(s=>s*z>70)||200,by=ch-14;c.fillStyle='#fffd';c.fillRect(8,by-22,st*z+70,30);c.fillStyle='#14202a';c.fillRect(16,by-4,st*z,4);c.fillRect(16,by-10,2,10);c.fillRect(14+st*z,by-10,2,10);txt(c,st+' m',16+st*z+28,by-5,14,'#14202a',600,null);
 if(exp)txt(c,'Fond © IGN. Implantation fictive.',cw-120,ch-12,13,'#14202a');
 return performance.now()-t0};
let raf=0;const draw=()=>{raf||=requestAnimationFrame(()=>{raf=0;paint()})};
// Panneaux
const TABS={sel:'Sélection',chk:'Sécurité',inv:'Matériel'};
const need=[['Voie de secours',['voie']],['Entrées et sorties du public',['sortie','filtre']],['Poste de secours',['poste']],['PC organisation',['pc']],['Extincteurs',['ext']],['Dispositif anti-bélier',['beton','vbelier']],['Sanitaires',['wc','wcp','uri']],['Point d’eau potable',['eau']]];
const pane=()=>{$('tabs').innerHTML=Object.entries(TABS).map(([k,n])=>`<button data-t="${k}" aria-pressed="${k===tab}">${n}</button>`).join('');
 const i=get(sel),cnt=t=>S.items.filter(x=>t.includes(x.t)).length;let h='';
 if(tab==='sel'){
  if(!i)h='<h2>Rien de sélectionné</h2><p>Touchez un élément du plan pour le déplacer, le tourner ou changer ses dimensions.</p>';
  else{h=`<h2>${esc(T[i.t].n)}</h2><label class="f">Nom affiché<input id="e-n" value="${esc(i.n)}" maxlength="60"></label>`;
   const F=(k,l,v,s=.1,m=.1)=>`<label>${l}<input id="e-${k}" type="number" step="${s}" min="${m}" value="${+v.toFixed(2)}"></label>`;
   if(i.p){if(i.t==='zone')h+=`<div class="row">${F('dens','Personnes par m²',i.dens,.5,.1)}</div><p class="big">${nf(area2(i.p)*i.dens)}</p><p>personnes sur ${nf(area2(i.p))} m²</p>`;else h+=`${i.t==='voie'?`<div class="row">${F('w','Largeur (m)',i.w,.5,1)}</div>`:''}${i.t==='pas'?`<div class="row">${F('w','Largeur (m)',i.w,.1,1)}${F('h','Hauteur libre (m)',i.h,.1,1.8)}<label>Forme<select id="e-f"><option value="plat">Plafond plat</option><option value="voute"${i.f==='voute'?' selected':''}>Voûte</option></select></label></div><p${i.est?' class="bad"':''}>${i.est?'<b>Hauteur à relever sur place.</b> La valeur affichée est une hypothèse.':'Hauteur limite indiquée par l’IGN ou saisie par vous.'}</p>`:''}<p class="big">${nf(len(i.p),1)} m</p>${T[i.t].u?`<p>soit ${pieces(i)} pièces de ${nf(T[i.t].u,1)} m</p>`:''}`;h+='<p class="s">Tirez les points ronds pour modifier le tracé.</p>'}
   else h+=`<div class="row">${F('w','Largeur (m)',i.w)}${F('d','Profondeur (m)',i.d)}${F('h','Hauteur (m)',i.h)}${F('r','Rotation (°)',i.r,5,-360)}</div>`;
   for(const a of A.filter(a=>a.id===i.id))h+=`<p class="bad"><b>${esc(a.m)}</b></p>`;
   h+='<div class="row"><button data-a="dup">Dupliquer</button><button data-a="del" class="bad">Supprimer</button></div>'}}
 if(tab==='chk'){const j=S.items.filter(x=>x.t==='zone').reduce((s,x)=>s+area2(x.p)*x.dens,0),e=Math.ceil(j/750),ne=cnt(['eau']);
  h=`<h2>${A.length?`${A.length} point${A.length>1?'s':''} à corriger`:'Aucun obstacle détecté'}</h2>${A.length?`<ul>${A.map(a=>`<li><span><b class="bad">${esc(name(get(a.id)))}</b><br>${esc(a.m)}</span><button data-g="${a.id}">Voir</button></li>`).join('')}</ul>`:'<p class="good">La voie de secours est dégagée et rien n’est posé sur un bâtiment.</p>'}
  <h2>Jauge des zones</h2><p class="big">${nf(j)}</p><p>personnes au maximum, selon la densité que vous fixez par zone.${j?` Repère OMS d’un robinet pour 750 personnes : ${e} nécessaire${e>1?'s':''}, <b class="${ne<e?'bad':'good'}">${ne} posé${ne>1?'s':''}</b>.`:''}</p>
  <h2>Éléments attendus sur le plan</h2><ul>${need.map(([n,t])=>{const c=cnt(t);return`<li><span>${n}</span><b class="${c?'good':'bad'}">${c?c+' sur le plan':'Manquant'}</b></li>`}).join('')}</ul>
  <p class="s">D’après le <a href="https://www.loire-atlantique.gouv.fr/index.php/contenu/telechargement/57441/420448/file/Dossier_Grands_Rassemblements_2023_v3.2.pdf" target="_blank" rel="noopener">dossier Grands rassemblements de Loire-Atlantique</a>. Les exigences du Nord restent à vérifier. Ces contrôles ne remplacent pas l’avis du SDIS.</p>`}
 if(tab==='inv'){h=`<h2>Matériel à prévoir</h2>${table()}<div class="row" style="margin-top:12px"><button data-a="csv">Fichier CSV</button><button data-a="copy">Copier</button></div>
  <h2>Fluidité</h2><p>Ajoute 1 000 objets, fait défiler le plan, puis les retire.</p><button data-a="bench">Lancer le test</button><p id="bm" role="status"></p><h2>Exemple</h2><button data-a="reset">Remettre le plan d’exemple</button>`}
 $('pane').innerHTML=h;$('undo').disabled=!undo.length;$('redo').disabled=!redo.length};
const inv=()=>{const m={};for(const i of S.items){const t=T[i.t];if(t.c==='tra'||i.t==='voie')continue;const r=m[i.t]||={n:t.n,q:0,l:0};r.q+=t.u?pieces(i):1;if(t.u)r.l+=len(i.p)}return Object.values(m).sort((a,b)=>a.n.localeCompare(b.n,'fr'))};
const table=()=>`<table><tr><th>Élément</th><th>Quantité</th></tr>${inv().map(r=>`<tr><td>${esc(r.n)}${r.l?` <span class="s">${nf(r.l,1)} m</span>`:''}</td><td>${r.q}</td></tr>`).join('')}</table>`;
const csv=()=>'\ufeffÉlément;Quantité;Longueur (m)\n'+inv().map(r=>`${r.n};${r.q};${r.l?nf(r.l,1):''}`).join('\n');
const refresh=(p=true)=>{check();save();p&&pane();draw()};
const lib=()=>{const q=$('q').value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');$('list').innerHTML=Object.entries(CATS).map(([c,[n]])=>{const L=Object.entries(T).filter(([,t])=>t.c===c&&(t.n+' '+n).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').includes(q));return L.length?`<h2>${n}</h2>`+L.map(([k,t])=>`<button data-k="${k}" aria-pressed="${tool===k}"><i class="k" style="background-position:${-IC[k][0]/192*44}px ${-IC[k][1]/192*44}px;border-color:${col(k)}"></i><span>${t.n}</span><small>${t.o?t.o.slice(0,2).map(v=>nf(v,v%1?1:0)).join(' × ')+' m':t.k==='z'?'zone':'tracé'}</small></button>`).join(''):''}).join('')||'<p style="margin-top:14px">Aucun élément ne correspond.</p>'};
const hint=s=>{$('hint').hidden=!s;if(s)$('ht').textContent=s};
const dock=d=>{for(const a of['lib','side'])$(a).classList.toggle('on',d&&(d==='lib')===(a==='lib'))};
const setTool=k=>{tool=k;draft=null;area=null;cv.classList.toggle('pose',!!k);if(k)dock(null);hint(!k?'':k==='3d'?'Tracez un rectangle autour de la zone à voir en 3D':T[k].k?`${T[k].n} : posez les points un à un`:`${T[k].n} : touchez le plan pour poser`);lib();draw()};
const finish=()=>{if(draft&&draft.p.length>=(T[draft.t].k==='z'?3:2)){snap();const i=P(draft.t,draft.p);S.items.push(i);sel=i.id;tab='sel';setTool(null);refresh()}else setTool(null)};
const hit=(sx,sy)=>{const ox=cw/2-V.x*V.z,oy=ch/2-V.y*V.z,bg=layout(V.z).filter(b=>Math.abs(b.x+ox-sx)<BR&&Math.abs(b.y+oy-sy)<BR).pop();if(bg)return bg.i;const p=wld(sx,sy),t=8/V.z;const os=S.items.filter(i=>!i.p).reverse();
 for(const i of os){const q=loc(i,...p);if(Math.abs(q[0])<Math.max(i.w/2,t)&&Math.abs(q[1])<Math.max(i.d/2,t))return i}
 const ls=S.items.filter(i=>i.p&&T[i.t].k==='l').reverse();for(const i of ls)if(dLine(p,i.p)<Math.max(t,(i.w||T[i.t].w)/2))return i;
 return S.items.filter(i=>T[i.t].k==='z').reverse().find(i=>inside(p,i.p))};
// Souris et doigts
const pt=new Map();let g=null;
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const zoomAt=(f,x=cw/2,y=ch/2)=>{const a=wld(x,y);V.z=Math.max(1.2,Math.min(60,V.z*f));const b=wld(x,y);V.x+=a[0]-b[0];V.y+=a[1]-b[1];draw()};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const p=xy(e);pt.set(e.pointerId,p);
 if(pt.size===2){const[a,b]=[...pt.values()];g={m:'pinch',d:Math.hypot(a[0]-b[0],a[1]-b[1]),c:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return}
 const w=wld(...p);g={m:'pan',s:p,v:{...V},moved:false};
 if(e.button===1||e.button===2)return;
 if(tool==='3d'){g={m:'area',s:p,w};return}
 if(tool)return;
 const s=get(sel);if(s){if(s.p){const k=s.p.findIndex(q=>{const c=scr(...q);return Math.hypot(c[0]-p[0],c[1]-p[1])<14});if(k>=0){g={m:'pt',k,i:s,s:p,moved:false,b:JSON.stringify(S.items)};return}}
  else{const c=scr(s.x,s.y),l=Math.max(s.d*V.z,16)/2+26,a=rad(s.r);if(Math.hypot(c[0]+Math.sin(a)*l-p[0],c[1]-Math.cos(a)*l-p[1])<16){g={m:'rot',i:s,s:p,moved:false,b:JSON.stringify(S.items)};return}}}
 const i=hit(...p);if(i&&(i.id===sel||!i.p))g={m:'move',i,s:p,w,o:i.p?i.p.map(q=>[...q]):[i.x,i.y],moved:false,b:JSON.stringify(S.items)}});
cv.addEventListener('pointermove',e=>{const p=xy(e);mouse=wld(...p);if(pt.has(e.pointerId))pt.set(e.pointerId,p);if(!g){if(draft)draw();return}
 if(g.m==='pinch'){if(pt.size<2)return;const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];V.x-=(c[0]-g.c[0])/V.z;V.y-=(c[1]-g.c[1])/V.z;zoomAt(d/g.d,...c);g.d=d;g.c=c;return}
 if(!g.moved&&Math.hypot(p[0]-g.s[0],p[1]-g.s[1])<4)return;g.moved=true;const w=mouse;
 if(g.m==='pan'){V.x=g.v.x-(p[0]-g.s[0])/V.z;V.y=g.v.y-(p[1]-g.s[1])/V.z}
 else if(g.m==='area')area=[Math.min(g.w[0],w[0]),Math.min(g.w[1],w[1]),Math.max(g.w[0],w[0]),Math.max(g.w[1],w[1])];
 else if(g.m==='pt')g.i.p[g.k]=w;
 else if(g.m==='rot'){let a=Math.atan2(w[1]-g.i.y,w[0]-g.i.x)*180/Math.PI+90;if(!e.altKey)a=Math.round(a/5)*5;g.i.r=(a+360)%360}
 else if(g.m==='move'){sel=g.i.id;const dx=w[0]-g.w[0],dy=w[1]-g.w[1];if(g.i.p)g.i.p=g.o.map(q=>[q[0]+dx,q[1]+dy]);else{g.i.x=g.o[0]+dx;g.i.y=g.o[1]+dy}}
 if('pt rot move'.includes(g.m))check();draw()});
const up=e=>{const p=pt.get(e.pointerId);pt.delete(e.pointerId);if(!g||!p)return;const q=g;if(q.m==='pinch'){if(!pt.size)g=null;return}g=null;
 if(e.type==='pointercancel'){if(q.b){S.items=JSON.parse(q.b);refresh()}return}
 if(q.m==='area'){if(area&&area[2]-area[0]>5&&area[3]-area[1]>5){const a=area;setTool(null);open3d(a)}else{area=null;draw()}return}
 if(q.moved){if(q.b){undo.push(q.b);redo=[];tab='sel';refresh()}return}
 if(e.button>0)return;const w=wld(...p);
 if(tool){if(T[tool].k){draft||={t:tool,p:[],dens:2,w:tool==='voie'?3:undefined};draft.p.push(w);draw()}else{snap();const i=O(tool,...w);S.items.push(i);sel=i.id;tab='sel';refresh();if(e.pointerType==='touch')setTool(null)}return}
 const i=hit(...p);sel=i?i.id:null;tab=i?'sel':tab==='sel'?'chk':tab;if(i&&innerWidth<=1000)dock('sel');else if(!i)dock(null);pane();draw()};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('dblclick',()=>{if(draft){draft.p.pop();finish()}});
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.deltaMode?.05:.0015)),...xy(e))},{passive:false});
const back=(a,b)=>{if(!a.length)return;b.push(JSON.stringify(S.items));S.items=JSON.parse(a.pop());if(!get(sel))sel=null;refresh()};
const del=()=>{if(!get(sel))return;snap();S.items=S.items.filter(i=>i.id!==sel);sel=null;tab='chk';refresh()};
const dup=()=>{const i=get(sel);if(!i)return;snap();const n=JSON.parse(JSON.stringify(i));n.id=uid++;if(n.p)n.p=n.p.map(q=>[q[0]+2,q[1]+2]);else{const s=wor(n,n.w+.2,0);n.x=s[0];n.y=s[1]}S.items.push(n);sel=n.id;refresh()};
addEventListener('keydown',e=>{if(!$('d3').hidden){const R=window.Vue3D?.R;if(e.key==='Escape')close3d();else if(R&&e.key.startsWith('Arrow')&&e.target.id!=='d3h'){e.preventDefault();const k=e.key;if(R.mode==='pied'){if(k==='ArrowUp')R.avance(.6);if(k==='ArrowDown')R.avance(-.6);if(k==='ArrowLeft')R.ya+=.06;if(k==='ArrowRight')R.ya-=.06}else{if(k==='ArrowLeft')R.th-=.08;if(k==='ArrowRight')R.th+=.08;if(k==='ArrowUp')R.r*=.94;if(k==='ArrowDown')R.r*=1.06}view()}return}if(e.target.matches('input,select'))return;const k=e.key.toLowerCase(),m=e.ctrlKey||e.metaKey;
 if(m&&k==='z'&&!e.shiftKey){e.preventDefault();back(undo,redo)}else if(m&&(k==='y'||k==='z')){e.preventDefault();back(redo,undo)}else if(m&&k==='d'){e.preventDefault();dup()}
 else if(k==='escape'){if(tool)setTool(null);else{sel=null;pane();draw()}}else if(k==='enter'&&draft)finish();else if(k==='delete'||k==='backspace')del();
 else if(k.startsWith('arrow')&&document.activeElement===cv){e.preventDefault();const s=e.shiftKey?1:.1,dx=k==='arrowleft'?-s:k==='arrowright'?s:0,dy=k==='arrowup'?-s:k==='arrowdown'?s:0,i=get(sel);if(i){if(!e.repeat)snap();if(i.p)i.p=i.p.map(q=>[q[0]+dx,q[1]+dy]);else{i.x+=dx;i.y+=dy}refresh()}else{V.x+=dx*200/V.z;V.y+=dy*200/V.z;draw()}}});
// Téléchargements
let dl=null;window.claude?.use?.('downloads').then(d=>dl=d).catch(()=>{});
const say=s=>{hint(s);clearTimeout(say.t);say.t=setTimeout(()=>{if(!tool)hint('')},4000)};
const put=async(filename,data)=>{if(!dl)return say('Téléchargement indisponible dans cette vue');try{await dl.save({filename,data})}catch{say('Fichier non enregistré')}};
const blob=c=>new Promise(r=>c.toBlob(r,'image/png'));
$('png').onclick=async()=>{const c=document.createElement('canvas'),f=Math.min(3,4000/cw);c.width=cw*f;c.height=ch*f;paint(c.getContext('2d'),f);put('plan-chaudronniers.png',await blob(c))};
// Commandes
$('undo').onclick=()=>back(undo,redo);$('redo').onclick=()=>back(redo,undo);$('q').oninput=lib;$('hd').onclick=finish;
$('zp').onclick=()=>zoomAt(1.4);$('zm').onclick=()=>zoomAt(1/1.4);
const fit=()=>{V={x:330,y:254,z:Math.max(1.5,Math.min(cw/145,ch/85))};draw()};$('zf').onclick=fit;
$('list').onclick=e=>{const b=e.target.closest('[data-k]');if(b)setTool(tool===b.dataset.k?null:b.dataset.k)};
$('tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;pane()}};
$('dock').onclick=e=>{const d=e.target.dataset.d;if(!d)return;const p=$(d==='lib'?'lib':'side');if(p.classList.contains('on')&&(d==='lib'||tab===d))return dock(null);if(d!=='lib'){tab=d;pane()}dock(d)};
const BASES={photo:'Photo',clair:'Plan clair',ign:'Plan IGN'};
const bases=()=>{$('bb').innerHTML=Object.entries(BASES).map(([k,n])=>`<button data-b="${k}" aria-pressed="${S.base===k}">${n}</button>`).join('');$('fadeL').hidden=S.base==='clair';$('noms').disabled=S.base==='ign';$('noms').checked=S.noms!==false&&S.base!=='ign';$('noms').parentNode.title=S.base==='ign'?'Le Plan IGN porte déjà ses propres noms':'';$('fade').value=S.fade};
$('bb').onclick=e=>{const b=e.target.dataset.b;if(b){S.base=b;bases();save();draw()}};
$('noms').onchange=e=>{S.noms=e.target.checked;save();draw()};
$('fade').oninput=e=>{S.fade=+e.target.value;save();draw()};
$('pane').addEventListener('change',e=>{const k=e.target.id.slice(2),i=get(sel);if(!i||!e.target.id.startsWith('e-'))return;let v=e.target.value;if(k!=='n'&&k!=='f'){v=parseFloat(v);if(!isFinite(v)||k!=='r'&&v<=0)return pane();v=Math.min(v,k==='dens'?8:200)}snap();i[k]=v;if(k==='h'&&i.est)i.est=0;refresh()});
$('pane').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(b.dataset.g){const i=get(+b.dataset.g);sel=i.id;const q=box(i);V.x=(q[0]+q[2])/2;V.y=(q[1]+q[3])/2;V.z=Math.max(V.z,i.p?6:14);tab='sel';dock(null);pane();draw()}
 if(a==='del')del();if(a==='dup')dup();if(a==='csv')put('materiel.csv',csv());
 if(a==='copy')try{await navigator.clipboard.writeText(csv().slice(1).replace(/;/g,'\t'));b.textContent='Copié'}catch{b.textContent='Copie refusée'}
 if(a==='reset'){snap();S.items=sample();sel=null;refresh();fit()}
 if(a==='bench')bench()};
const bench=async()=>{const keep=S.items,v={...V},ks=Object.keys(T).filter(k=>T[k].o),bm=$('bm');S.items=[...keep];const u=uid;for(let n=0;n<1000;n++)S.items.push(O(ks[n%ks.length],262+n%50*2.9,205+(n/50|0)*4.6,n*7%90));
 const c0=performance.now();check();const tc=performance.now()-c0,f=[],d=[];let last=performance.now();
 for(let n=0;n<90;n++){V={...v,x:330+30*Math.sin(n/14),z:v.z*(1+.3*Math.sin(n/20))};d.push(paint());await new Promise(r=>requestAnimationFrame(r));const t=performance.now();f.push(t-last);last=t}
 S.items=keep;uid=u;V=v;check();draw();f.sort((a,b)=>a-b);d.sort((a,b)=>a-b);const o=1000/f[45];
 bm.textContent=`Sur cet appareil : ${nf(Math.min(o,240))} images par seconde, dessin en ${nf(d[45],1)} ms, contrôles de sécurité en ${nf(tc)} ms.`;window.__bench={fps:o,draw:d[45],check:tc}};
// 3D
const script=s=>new Promise((y,n)=>{const e=document.createElement('script');e.src=s;e.onload=y;e.onerror=()=>{e.remove();n()};document.head.append(e)});
const heure=h=>`${Math.floor(h)} h ${String(Math.round(h%1*60)).padStart(2,'0')}`;
const open3d=async a=>{if(!G)return;hint('Construction de la vue 3D, quelques secondes…');$('hd').hidden=true;await new Promise(r=>setTimeout(r,60));
 try{if(!window.THREE)await script('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');if(!window.Objets)await script('objets.js');if(!window.Vue3D)await script('vue3d.js');await document.fonts?.load?.('700 20px "Barlow Condensed"').catch(()=>{});
  $('d3').hidden=false;const R=await Vue3D.open(a,{S,G,T,photo:img.photo,hote:$('d3'),dLine,along,area2,inside,loc,nomsRues,reperes});$('d3f').disabled=!R.foule.userData.n;$('d3f').setAttribute('aria-pressed',true);$('d3e').setAttribute('aria-pressed',false);$('d3n').setAttribute('aria-pressed',S.noms!==false);$('d3h').value=R.h;$('d3t').textContent=heure(R.h);mode3('orbite');$('d3x').focus({focusVisible:false})}
 catch(e){console.error(e);close3d();$('hd').hidden=false;return say('La vue 3D n’a pas pu s’afficher sur cet appareil')}$('hd').hidden=false;hint('')};
const mode3=m=>{const R=window.Vue3D?.R;if(!R)return;R.mode=m;$('d3a').setAttribute('aria-pressed',m==='orbite');$('d3w').setAttribute('aria-pressed',m==='pied');$('d3i').textContent=m==='pied'?'Glissez pour regarder, molette ou flèches pour avancer.':'Glissez pour tourner, molette pour zoomer, clic droit pour décaler.';Vue3D.vue()};
const view=()=>window.Vue3D?.R&&Vue3D.vue();
const close3d=()=>{window.Vue3D?.close();$('d3').hidden=true;area=null;draw()};
$('d3a').onclick=()=>mode3('orbite');$('d3w').onclick=()=>mode3('pied');
$('d3f').onclick=e=>{const R=Vue3D.R;R.foule.visible=!R.foule.visible;e.target.setAttribute('aria-pressed',R.foule.visible);R.rn.shadowMap.needsUpdate=true;view()};
$('d3e').onclick=e=>{const R=Vue3D.R;R.ete=!R.ete;R.feuilles.forEach(f=>f.visible=R.ete);e.target.setAttribute('aria-pressed',R.ete);R.lumiere();view()};
$('d3n').onclick=e=>{const R=Vue3D.R;S.noms=S.noms===false;e.target.setAttribute('aria-pressed',S.noms);bases();save();view()};
$('d3h').oninput=e=>{const R=Vue3D.R;R.h=+e.target.value;$('d3t').textContent=heure(R.h);clearTimeout(open3d.t);open3d.t=setTimeout(()=>{if(Vue3D.R){R.lumiere();view()}},30)};
$('d3x').onclick=close3d;$('d3p').onclick=async()=>{if(window.Vue3D?.R){Vue3D.rendre();put('focus-3d.png',await blob(Vue3D.R.rn.domElement))}};$('go3').onclick=()=>setTool('3d');
// Démarrage
const size=()=>{const r=$('map').getBoundingClientRect(),first=!cw;dpr=Math.min(2,devicePixelRatio||1);cw=r.width;ch=r.height;BR=cw<600?15:19;cv.width=cw*dpr;cv.height=ch*dpr;first?fit():paint();view()};
for(const k in ims){const m=img[k]=new Image;m.onload=()=>{draw()};m.onerror=()=>say('Un fond de carte n’a pas pu se charger');m.src=ims[k]}
const start=()=>{lib();bases();refresh();const ro=new ResizeObserver(size);ro.observe($('map'));document.fonts?.ready.then(draw)};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({S,V}));
if(hot?.ready)hot.ready(d=>{if(d?.S)load(d.S);start()});else start();
fetch('quartier.json').then(r=>r.json()).then(d=>{G=d;for(const b of G.b){const x=b.p[0].map(p=>p[0]),y=b.p[0].map(p=>p[1]);b.x0=Math.min(...x);b.x1=Math.max(...x);b.y0=Math.min(...y);b.y1=Math.max(...y)}
 pB=path(G.b.flatMap(b=>b.p));pE=path(G.e.flat());pV=path(G.v.flat());
 for(const r of G.r){const w=r.t.startsWith('Route')?Math.max(5,r.l+2):2,q=pR[w]||=new Path2D;r.p.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p))}
 refresh()}).catch(()=>say('Les bâtiments n’ont pas pu se charger'));
window.__t={V,get S(){return S},get A(){return A},scr,open3d,setTool};
}
