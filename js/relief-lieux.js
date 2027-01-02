/* Un lieu en relief : onglets, récit, étiquettes et commandes. Tout ce qui est propre au lieu vient de window.RELIEF. */
import {Moteur,borne,mel,doux} from './relief-lieux-moteur.js';
const hote=document.getElementById('relief'),gab=hote&&hote.querySelector('template');if(gab&&!hote.shadowRoot){hote.attachShadow({mode:'open'}).append(gab.content);gab.remove()}
const RAC=hote?hote.shadowRoot:document,D=window.RELIEF,$=s=>RAC.querySelector(s),$$=s=>[...RAC.querySelectorAll(s)];
const toile=$('#toile'),etiq=$('#etiq'),scene=$('.scene');
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,leger=matchMedia('(pointer:coarse)').matches||(navigator.deviceMemory||8)<4;
const url=f=>(D.dossier||'')+f;
const panne=t=>{$('.attente').hidden=true;const p=$('.panne');p.hidden=false;if(t)p.querySelector('p').textContent=t};
let M=null;try{M=Moteur(toile,{url,leger})}catch(e){console.error(e)}
const nb=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f'),km=d=>d<1?nb(Math.round(d*100)*10)+' m':d.toFixed(1).replace('.',',')+' km';
const hm=h=>{h=((h%24)+24)%24;const m=Math.round(h*60/5)*5;return Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')};
/* ---------- état ---------- */
const V=D.vues,premier=D.onglets[0],E={terrain:null,a:null,b:null,melange:0,heure:V[premier].h,soleil:[27,276],cam:{fov:30,...V[premier].cam},lampe:0,brume:0,temps:0,sombre:0,lunaire:0,pied:0,air:0,couvert:0,plan:null,lignes:[],nuages:[],pieces:[],fort:[0,0,0],lum:[1,1],curseur:null};
const S={},H0=D.terrains.secteur.premiere;let ici='',onglet=premier,habit=H0,voulu=H0,pas=0,sel=null,coupe=Object.keys(D.coupes||{})[0],lampe=Object.keys(D.lampes||{})[0],nuit=0,lune=null,brume=0;
const soleil=h=>{const k=borne((h-D.h0)*4,0,D.soleil.length-1.001),i=k|0,f=k-i,a=D.soleil[i],b=D.soleil[i+1],d=((b[1]-a[1]+540)%360)-180;return[mel(a[0],b[0],f),a[1]+d*f]};
const LUM=D.lum,pt=k=>D.pts[k],lieu=(k,h=0)=>{const p=pt(k),R=S[p.ou||'secteur'];return[p.p[0],p.p[1],(p.p[2]!=null?p.p[2]:R.alt(p.p[0],p.p[1]))+h]};
/* ---------- aucune animation : chaque vue s'affiche d'un coup, comme une planche d'atlas ; seuls les gestes du visiteur la déplacent ---------- */
const T=new Map(),FLE=[],GL=1;let bat=0;
const reveil=()=>{if(!bat)bat=requestAnimationFrame(boucle)};
function anime(k,ms,fn,fin){if(calme)ms=Math.min(ms,1);T.set(k,{t:performance.now(),ms,fn,fin});reveil()}
function boucle(t){bat=0;for(const[k,a]of[...T]){const p=borne((t-a.t)/a.ms,0,1);a.fn(doux(p),p);if(p>=1&&T.get(k)===a){T.delete(k);a.fin&&a.fin()}}peint();if(T.size)reveil()}
/* ---------- trajectoires des obus, dessinées en entier ---------- */
const arc=k=>{const q=D.tirs[k];if(q.pts)return q.pts;const a=lieu(q.a),b=lieu(q.b);return q.pts=q.s.map((s,i)=>[mel(a[0],b[0],s),mel(a[1],b[1],s),q.h[i]/1000])};
/* ---------- chemins posés sur le sol ---------- */
const CH={};function chemin(k){const id=ici+k;if(CH[id])return CH[id];const c=D.chemins[k],R=E.terrain,L=[],h=(c.h||.02)*(ici==='secteur'?1:.12),g=R.T/340;for(let i=0;i<c.p.length-1;i++){const a=c.p[i],b=c.p[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/g));for(let j=i?1:0;j<=n;j++){const x=mel(a[0],b[0],j/n),y=mel(a[1],b[1],j/n);L.push([x,y,R.alt(x,y)+h])}}
 let s=0;const l=[0];for(let i=1;i<L.length;i++)l.push(s+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));return CH[id]={p:L,l,s}}
function bout(C,a,b){a=borne(a,0,C.s);b=borne(b,0,C.s);if(b-a<1e-6)return[];const at=x=>{let i=1;while(i<C.l.length-1&&C.l[i]<x)i++;const f=(x-C.l[i-1])/Math.max(1e-9,C.l[i]-C.l[i-1]);return C.p[i].map((v,j)=>mel(C.p[i-1][j],v,f))},L=[at(a)];C.l.forEach((x,i)=>{if(x>a&&x<b)L.push(C.p[i])});L.push(at(b));return L}
const COUL={fr:[.36,.66,1,1],al:[1,.44,.30,1],it:[1,.44,.30,1],an:[.92,.88,.8,1],...(D.coul||{})};
/* l'œil et les axes de l'image, pour donner aux signes la même taille à toutes les distances */
const regardDe=()=>{const c=E.cam,a=c.az*Math.PI/180,e=c.el*Math.PI/180,n=[Math.sin(a)*Math.cos(e),Math.cos(a)*Math.cos(e),Math.sin(e)];return{o:[c.x+c.d*n[0],c.y+c.d*n[1],c.z+c.d*n[2]],X:[-Math.cos(a),Math.sin(a),0],Y:[-Math.sin(a)*Math.sin(e),-Math.cos(a)*Math.sin(e),Math.cos(e)],e,g:2*Math.tan((c.fov||30)*Math.PI/360)/Math.max(1,toile.clientHeight)}};
/* un signe posé sur le sol, avancé vers l'œil pour que le relief ne le coupe pas */
const signe=(w,p,r,o)=>{const d=w.o.map((v,i)=>v-p[i]),l=Math.hypot(...d),q=r*l*w.g,s=Math.min(.3,(q*1.25/Math.tan(Math.max(w.e,.1))+.003)/l);return{p:p.map((v,i)=>v+d[i]*s),r:q*(1-s),...o}};
/* un trait et sa pointe, arrêtés juste avant le lieu visé */
function pointer(p,c,e,w,k=1){const n=p.length-1,z=p[n],px=Math.hypot(...w.o.map((v,i)=>v-z[i]))*w.g,ec=v=>{const d=v.map((x,i)=>x-z[i]);return[(d[0]*w.X[0]+d[1]*w.X[1]+d[2]*w.X[2])/px,(d[0]*w.Y[0]+d[1]*w.Y[1]+d[2]*w.Y[2])/px]};
 const recule=(i,o,m)=>{let u=p[i],A=ec(u);for(;i>0;i--){const v=p[i-1],B=ec(v),d0=Math.hypot(A[0]-o[0],A[1]-o[1]),d1=Math.hypot(B[0]-o[0],B[1]-o[1]);if(d1>=m)return[i,u.map((x,j)=>mel(x,v[j],borne((m-d0)/Math.max(1e-6,d1-d0),0,1)))];u=v;A=B}return[0,p[0]]};
 if(scene.clientWidth<560)k*=.8;const[i1,t1]=recule(n,[0,0],8*k),s1=ec(t1),[i2,t2]=recule(i1,s1,21*k),s2=ec(t2),L=[...p.slice(0,i2),t2],an=Math.atan2(s2[0]-s1[0],s1[1]-s2[1]);
 return{l:{p:L.length>1?L:[t2,t1],c,e},s:signe(w,t1.map((v,i)=>(v+t2[i])/2),13*k,{c,g:5,a:an})}}
const teinte=(k,a=1)=>{const q=COUL[k]||COUL.al;return[q[0],q[1],q[2],a]};
/* une flèche suit un chemin */
function fleche(f,w){const C=chemin(f.k),a=f.a||0,b=f.b==null?1:f.b,p=bout(C,Math.min(a,b)*C.s,Math.max(a,b)*C.s);if(p.length<2)return null;if(b<a)p.reverse();return pointer(p,teinte(f.c||D.chemins[f.k].c),f.e||(scene.clientWidth<560?3.4:4.4),w)}
/* une ligne de tir à vue : un tireté droit, du tireur à sa cible */
function feu(f,w){const A=lieu(f[0],.002),B=lieu(f[1],.001),d=B.map((v,i)=>v-A[i]),pe=s=>(d[0]*s[0]+d[1]*s[1]+d[2]*s[2])/(Math.hypot(...w.o.map((v,i)=>v-B[i]))*w.g);return{p:Array.from({length:13},(_,i)=>A.map((v,j)=>mel(v,B[j],i/12))),c:teinte(f[2]||'al',.95),e:2,tirets:Math.max(4,Math.round(Math.hypot(pe(w.X),pe(w.Y))/11))}}
/* ---------- planeurs : leur place au sol, en points fixes de même taille à toutes les distances ---------- */
const FL=D.planeurs||{},POSE=new Set(),ROUGE=[.76,.19,.15,1];
const places=w=>[...POSE].flatMap(k=>(FL[k]||[]).map(q=>signe(w,[q[0],q[1],E.terrain.alt(q[0],q[1])],scene.clientWidth<560?4.6:6,{c:ROUGE,g:k==='v1'?3:4})));
/* les trajectoires montrées dans la vue en cours */
const arcsVus=()=>onglet==='coupe'?[D.coupes[coupe].tir]:onglet==='recit'?D.etapes[pas].arcs||[]:(V[onglet]||{}).arcs||[];
/* la légende dit ce que montrent les points et les traits */
const legende=()=>{const l=$('.leg');if(!l)return;const s={v1:ici==='pres'&&POSE.has('v1'),v2:ici==='pres'&&(POSE.has('v2')||POSE.has('go')||POSE.has('go3'))},c=new Set(FLE.map(f=>f.c||D.chemins[f.k].c));s.al=c.has('al');s.fr=c.has('fr');s.pri=c.has('an');s.arc=arcsVus().length>0;s.feu=onglet==='recit'&&!!D.etapes[pas].feux;s.pl=s.v1||s.v2;
 for(const k in s){const e=l.querySelector('.'+k);if(e)e.hidden=!s[k]}const b=l.querySelector('.v2');if(b)b.lastChild.textContent=POSE.has('go3')?'23 et 24 juillet':'23 juillet';l.hidden=!Object.values(s).some(Boolean);OBST=null};
/* ---------- étiquettes ---------- */
const ET=[];let SG=[];
function etiquette(id,p,txt,cl,pr,on,ou){const rep=cl==='rep',vi=cl==='ville',b=document.createElement(rep||vi?'div':'button');if(!rep&&!vi)b.type='button';b.className='et '+cl;b.innerHTML='<span></span><i></i>';b.firstChild.textContent=txt;if(!rep&&!vi){b.setAttribute('aria-label',txt);b.addEventListener('click',()=>choisir(id,true));b.addEventListener('pointerenter',()=>b.classList.add('sur'));b.addEventListener('pointerleave',()=>b.classList.remove('sur'))}etiq.append(b);const e={id,p,b,pr,vi,on:new Set(on.split(' ')),ou:ou||'secteur',l:0,k:0,k0:0,rep,cote:[0]};ET.push(e);return e}
const croise=(B,L)=>L.some(q=>B[0]<q[2]&&B[2]>q[0]&&B[1]<q[3]&&B[3]>q[1]);
let OBST=null;const obstacles=()=>{if(OBST)return OBST;const r=scene.getBoundingClientRect();return OBST=['.habit','.jour','.loupe','.nord','.temps','.leg'].map(k=>$(k)).filter(e=>e&&e.offsetParent).map(e=>{const q=e.getBoundingClientRect();return[q.left-r.left-4,q.top-r.top-4,q.right-r.left+4,q.bottom-r.top+4]})};
/* une ville cède la place aux combats ; son nom reste sur la carte, jamais dans le vide autour */
const bords=(W,H)=>{const T0=E.terrain.T,Q=[[0,0],[T0,0],[T0,T0],[0,T0]].map(([a,b])=>M.ecran([a,b,0]));if(Q.some(q=>q[2]<=0))return null;const q=Q.map(a=>[a[0]*W,a[1]*H]);let s=0;q.forEach((a,i)=>{const b=q[(i+1)%4];s+=a[0]*b[1]-b[0]*a[1]});return(x,y)=>q.every((a,i)=>{const b=q[(i+1)%4];return((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))*s>=0})};
function poser(){const W=scene.clientWidth,H=toile.clientHeight,R=E.terrain,L0=[],P=[...obstacles()],PP=SG.map(s=>{const[u,v]=M.ecran(s.p),r=s.g===5?10:7;return[u*W-r,v*H-r,u*W+r,v*H+r]}),pl=E.plan,de=D.cumul?bords(W,H):null;
 const ce=D.cumul&&onglet==='recit'?new Set(ET.filter(e=>e.et&&e.et.has(pas)).map(e=>e.lk)):null;
 for(const e of ET){const ps=ce&&e.et&&!e.et.has(pas)&&e.deb<pas&&!ce.has(e.lk);if(ps&&e.id!==sel){const[u,v,w]=M.ecran(e.p),x=u*W,y=v*H;if(w<=0||x<4||y<10||x>W-4||y>H-4){e.b.hidden=true;continue}e.b.hidden=false;e.b.classList.add('mini','passe');e.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;e.b.style.zIndex=0;const l=e.l||(e.l=1);e.b.style.setProperty('--g',(-l/2)+'px');e.b.style.setProperty('--b','15px');continue}if(e.b.classList.contains('passe')){e.b.classList.remove('passe');e.l=0}
  if(!(e.ou===ici&&e.on.has(onglet)&&(!e.et||onglet!=='recit'||e.et.has(pas))&&(!e.si||e.si()))||(regard&&(e.rep||(REG[regard].sans||[]).includes(e.id)))){e.b.hidden=true;continue}const[u,v,w]=M.ecran(e.p),x=u*W,y=v*H;if(w<=0||x<4||y<10||x>W-4||y>H-4||(pl&&e.p[0]*pl[0]+e.p[1]*pl[1]>pl[2]+.02)){e.b.hidden=true;continue}
  e.b.hidden=false;e.b.classList.toggle('cache',!!regard&&(REG[regard].cache||[]).includes(e.id));if(!e.l){e.b.classList.remove('mini');e.l=e.b.firstChild.offsetWidth||80}e.x=x;e.y=y;e.m=!pl&&!e.rep&&!regard&&e.id!==sel&&M.masque(R,e.p);L0.push(e)}
 L0.sort((a,b)=>(b.id===sel)-(a.id===sel)||a.pr-b.pr);const pq=o=>{const r=o.ray||8;return[o.x-r,o.y-r,o.x+r,o.y+r]};
 L0.forEach((e,n)=>{const h=24,l=e.l,x=e.x,y=e.y,g=borne(x-l/2,6,Math.max(6,W-l-6))-x,C=[[g,15],[-11,15],[11-l,15],[17,-12],[-17-l,-12],[g,-39],[-11,-39],[11-l,-39]],bon=(c,P1)=>{const B=[x+c[0]-3,y-c[1]-h-1,x+c[0]+l+3,y-c[1]+1];return B[0]<2||B[2]>W-2||B[1]<3||B[3]>H-3||croise(B,P1)||(e.vi&&de&&!(de(B[0],B[1])&&de(B[2],B[1])&&de(B[0],B[3])&&de(B[2],B[3])))?null:B};
  if(e.vi&&croise([x-4,y-4,x+4,y+4],P)){e.b.hidden=true;return}const A0=[...P,...L0.filter(o=>o!==e&&!o.rep&&(e.vi?!o.vi||!o.b.hidden:!o.vi)).map(pq)],A=[...A0,...PP],Z=[...P,...L0.slice(0,n).filter(o=>!o.rep).map(pq)];let q=-1,B=null;const O=e.rep?e.cote:[e.k,0,1,2,3,4,5,6,7];
  for(const L of (D.cumul||e.ray)&&e.id!==sel?[A]:[A,A0,Z]){for(const k of O)if(B=bon(C[k],L)){q=k;break}if(B)break}
  if(!B&&e.id===sel){q=0;B=[x+g-3,y-40,x+g+l+3,y-14]}
  const c=C[Math.max(0,q)],b=e.b;b.classList.toggle('mini',q<0);b.classList.toggle('loin',!!e.m);b.classList.toggle('cote',q===3||q===4);b.classList.toggle('bas',q>4);if(q>=0){e.k=q;P.push(B);if(e.vi)P.push(pq(e))}else if(e.vi)b.hidden=true;
  b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;b.style.setProperty('--g',(q<0?g:c[0]).toFixed(1)+'px');b.style.setProperty('--b',(q<0?15:c[1])+'px');b.style.zIndex=e.id===sel?9:q<0?1:5})}
/* repères de la coupe : la crête, ce qui manque pour voir le canon, le point haut de la course */
const REP=[];function reperes(){const c=D.coupes&&D.coupes[coupe];if(!c)return;c.rep.forEach(([p,x,cote],i)=>{const e=REP[i]||(REP[i]=etiquette('r-'+i,p,x,'rep',1+i,'coupe'));e.p=p;e.cote=cote;e.b.firstChild.textContent=x;e.l=0})}
/* ---------- dessin ---------- */
const NAP=(D.nappe||[]);
function peint(){if(!E.terrain)return;E.soleil=lune&&nuit>.35?lune:soleil(E.heure);const w=regardDe(),SI=[],L=[],e=onglet==='recit'?D.etapes[pas]:null;
 if(ici==='secteur'||(e&&e.ou)||(V[onglet]||{}).ou){const A=arcsVus();
  for(const k of A){const v=pointer(arc(k),teinte(D.tirs[k].c||'fr',onglet==='terrain'?.8:.95),onglet==='coupe'?3:2.2,w,onglet==='coupe'?1:.72);L.push(v.l);SI.push(v.s)}
  const tr=e?e.traits||[]:(V[onglet]||{}).traits||[];for(const t of tr){const[k,o={}]=Array.isArray(t)?t:[t],c=D.chemins[k],q=COUL[o.c||c.c||'an'];L.push({p:chemin(k).p,c:[q[0],q[1],q[2],o.a||c.a||.9],e:o.e||c.e||3,tirets:o.tirets||c.tirets||0})}
  for(const f of FLE){const v=fleche(f,w);if(v){L.push(v.l);SI.push(v.s)}}
  for(const f of(e&&e.feux)||[])L.push(feu(f,w));
  if(onglet==='coupe'&&E.plan){const v=D.coupes[coupe].vue;if(v){L.push({p:[v[0],v[1]],c:[1,.93,.80,.95],e:2,dessus:1});L.push({p:[v[1],v[2]],c:[1,.93,.80,.8],e:2,tirets:9,dessus:1});L.push({p:[v[2],v[3]],c:[1,.93,.80,.95],e:3,dessus:1})}}}
 if(ici==='secteur')for(const f of D.fixes||[])L.unshift({p:chemin(f.k).p,c:f.c,e:f.e});E.lignes=L;const B=SI;
 if(ici==='secteur'&&brume>.02)for(const n of NAP)B.push({p:[n[0],n[1],n[2]],r:n[3],c:[.74,.76,.78,.36*brume],g:0,a:n[4],s:n[5]});
 if(ici==='pres'&&POSE.size)B.push(...places(w));SG=B.filter(s=>s.g>2);
 E.nuages=B;E.ciel=!!regard||ici!=='secteur';E.nuit=nuit;E.lunaire=lune&&!lune[2]?nuit:0;{const j=$('.jour'),c=nuit>.5||(onglet==='vue'&&!regard);if(j.hidden!==c){j.hidden=c;OBST=null}}M.dessine(E);poser();boussole()}
const boussole=()=>{const n=$('.nord i');if(n)n.style.transform=`rotate(${-(E.cam.az+180)}deg)`};
/* ---------- caméra ---------- */
let bas=0;const pied=()=>{const t=$('.temps');if(!t||t.hidden)return 0;const a=scene.getBoundingClientRect(),b=t.getBoundingClientRect();return b.height?borne((a.bottom-b.top)/Math.max(1,a.height),0,.3):0};
const large=m=>{const r=toile.clientWidth/Math.max(1,toile.clientHeight*(1-bas));return r<1.42?Math.min(m||1.62,1.42/r):1};
function voler(c,ms=GL,fin){const a={fov:30,...E.cam},b={...a,fov:30,...c};{const g=c.brut?1:large(c.g);b.d=(c.d||a.d)*g;if(g>1&&c.z)b.z=c.z-b.d*.035*Math.min(1,(g-1)*2)}const da=((b.az-a.az+540)%360)-180;anime('cam',ms,f=>{const k=E.cam;k.x=mel(a.x,b.x,f);k.y=mel(a.y,b.y,f);k.z=mel(a.z,b.z,f);k.el=mel(a.el,b.el,f);k.az=a.az+da*f;k.d=Math.exp(mel(Math.log(a.d),Math.log(b.d),f));k.fov=mel(a.fov,b.fov,f)},fin)}
const grand=()=>E.terrain.T*3,petit=()=>E.terrain.T*(ici==='secteur'?.07:.12);
const vers=(k,v,ms=GL)=>{const a=E[k];T.delete(k);if(Math.abs(a-v)<1e-4)return;anime(k,ms,f=>{E[k]=mel(a,v,f)})};
const versN=(v,ms=GL)=>{const a=nuit;T.delete('nuit');if(Math.abs(a-v)>.001)anime('nuit',ms,f=>{nuit=mel(a,v,f)})},versB=(v,ms=GL)=>{const a=brume;T.delete('nappe');if(Math.abs(a-v)>.001)anime('nappe',ms,f=>{brume=mel(a,v,f)})};
function heure(h,ms=GL){const a=E.heure;anime('h',ms,f=>{E.heure=mel(a,h,f);regle()})}
function regle(){const c=$('#heure');c.value=E.heure;$('#hlu').textContent=hm(E.heure);c.setAttribute('aria-valuetext',hm(E.heure))}
/* ---------- se placer à un poste : l'œil reste fixe, seul le regard tourne ---------- */
const REG=D.regards||{};let regard=null,oeil=[0,0,0],vueReg=null;
const cible=c=>{const a=c.az*Math.PI/180,e=c.el*Math.PI/180;return{x:oeil[0]-c.d*Math.sin(a)*Math.cos(e),y:oeil[1]-c.d*Math.cos(a)*Math.cos(e),z:oeil[2]-c.d*Math.sin(e)}};
const tenir=()=>{Object.assign(E.cam,cible(E.cam));reveil()};
const couper=async fn=>{await fn();reveil()};
let habitAvant=H0;const mettre=k=>{const t=E.terrain.im[k];if(!t)return;T.delete('habit');E.a=t;E.b=null;E.melange=0;E.lum=[...LUM[k]];habit=k;$$('.habit button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))};
const boutons=()=>{$$('.placer').forEach(b=>{const o=b.dataset.oeil===regard;b.dataset.t=b.dataset.t||b.textContent;b.textContent=o?'Revenir à la vue d’ensemble':b.dataset.t;b.setAttribute('aria-pressed',o)});$('.jour').hidden=onglet==='vue'&&!regard;$('.bulle').hidden=true;E.curseur=null;OBST=null;scene.classList.toggle('poste',!!regard);ET.forEach(e=>{e.k=e.k0;e.l=0})};
function quitter(){regard=null;E.grain=E.flou=E.herbe=0;T.delete('cam');E.oeil=false;E.pres=0;E.air=0;E.clair=1;E.cam.fov=30;mettre(habitAvant);boutons()}
async function placer(q){const r=REG[q];if(q===regard||onglet!==(r&&r.onglet||(regard&&REG[regard].onglet)||'vue'))return;if(regard)quitter();if(!r){if(onglet!=='vue'){const c=V[onglet].cam;Object.assign(E.cam,c,{fov:30,d:c.d*large(c.g)});E.air=D.terrains[ici].air||1/9;boutons();return}E.lampe=1;const c=V.vue.cam;Object.assign(E.cam,c,{fov:30,d:c.d*large(c.g)});boutons();return}
 habitAvant=habit;const hr=r.habit||'photo';await S[r.ou||'secteur'].charge(hr);if(onglet!==(r.onglet||'vue')||ici!==(r.ou||'secteur'))return;regard=q;mettre(hr);oeil=r.o;vueReg={az:(r.vers+180)%360,el:-r.site,d:2,fov:r.fov[toile.clientWidth<toile.clientHeight?1:0]};T.delete('cam');T.delete('lampe');T.delete('h');Object.assign(E.cam,vueReg,cible(vueReg));E.oeil=true;E.clair=r.clair||1;E.pres=r.pres||.03;E.grain=r.grain||0;E.herbe=r.herbe||0;E.flou=r.flou||0;E.lampe=0;E.air=r.air||1/30;E.heure=r.h;regle();boutons()}
/* ---------- coupe ---------- */
const plan=k=>{const c=D.coupes[k],a=c.a,b=c.b,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),n=[dy/l,-dx/l];return[...n,a[0]*n[0]+a[1]*n[1]]};
function ouvrir(k,oui){if(!D.coupes)return;const p=plan(k),T0=S.secteur.T,m=Math.max(0,p[0]*T0,p[1]*T0,(p[0]+p[1])*T0)+.05;if(oui){if(E.plan){const q=[...E.plan];anime('plan',GL,f=>{E.plan=[mel(q[0],p[0],f),mel(q[1],p[1],f),mel(q[2],p[2],f)];const l=Math.hypot(E.plan[0],E.plan[1]);E.plan=E.plan.map(v=>v/l)})}else anime('plan',GL,f=>{E.plan=[p[0],p[1],mel(m,p[2],f)]})}
 else if(E.plan){const q=[...E.plan];anime('plan',GL,f=>{E.plan=[q[0],q[1],mel(q[2],m,f)]},()=>{E.plan=null})}}
/* ---------- habillages ---------- */
/* un onglet peut demander sa propre image ; le choix du visiteur revient ensuite */
let garde=null;let libre=false;const image0=k=>{const h=k==='recit'?(libre?null:D.etapes[pas].habit):(V[k]||{}).habit;if(h){if(garde==null)garde=voulu;voulu=h}else if(garde!=null){voulu=garde;garde=null}};
const habiller=k=>{voulu=k;if(onglet==='recit'){libre=true;garde=null}return vetir(k)};
async function vetir(k){if(!D.terrains[ici].images[k])return;habit=k;$$('.habit button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));const R=E.terrain;if(!R.im[k])attend(true);let t;try{t=await R.charge(k)}catch(e){attend(false);return}attend(false);if(R!==E.terrain)return;const l0=[...E.lum],l1=LUM[k];E.b=t;E.melange=0;anime('habit',GL,f=>{E.melange=f;E.lum=[mel(l0[0],l1[0],f),mel(l0[1],l1[1],f)]},()=>{if(E.b===t){E.a=t;E.b=null;E.melange=0}});arriere()}
const attend=o=>{$('.attente').hidden=!o};
/* ---------- terrains ---------- */
async function charger(k){if(S[k])return S[k];const c=D.terrains[k],im={};for(const i in c.images)im[i]=Array.isArray(c.images[i])?c.images[i][leger?1:0]:c.images[i];return S[k]=await M.terrain({...c,images:im})}
/* derrière un relief rapproché, le grand relief continue le paysage, avec la même image */
function arriere(){const k=ici,c=D.terrains[k];if(k==='secteur')return;const h=(c.fonds||{})[habit]||c.fond||'photo';charger('secteur').then(G=>G.charge(h).then(t=>{if(ici!==k)return;const o=c.coin,T1=S[k].T;E.fond={R:G,o,a:t,lum:(c.lumFond||{})[h]||[1,1.05],trou:[o[0]+T1*.008,o[1]+T1*.008,o[0]+T1*.992,o[1]+T1*.992]};reveil()})).catch(()=>0)}
async function aller(k){if(ici===k&&E.terrain===S[k])return;attend(true);const R=await charger(k),c=D.terrains[k],h=c.images[voulu]?voulu:c.premiere,t=await R.charge(h);attend(false);ici=k;habit=h;E.terrain=R;E.a=t;E.b=null;E.melange=0;E.lum=[...LUM[h]];FLE.length=0;T.delete('cam');T.delete('air');E.fond=null;E.air=k==='secteur'?0:c.air||1/9;E.cam.fov=30;$$('.habit button').forEach(b=>{b.hidden=!c.images[b.dataset.k];b.setAttribute('aria-pressed',b.dataset.k===h)});arriere();OBST=null}
/* ciel couvert ; places des planeurs */
const couvrir=(v,ms)=>vers('couvert',v,ms),poses=(L=[])=>{POSE.clear();for(const k of L)POSE.add(k);const q=L.join(' ');$$('[data-vague]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.vague===q));legende()};
/* ---------- onglets ---------- */
async function eclairer(k,ms){const l=D.lampes&&D.lampes[k];if(!l)return;lampe=k;E.fort=[...l.p];$$('[data-lampe]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lampe===k));$$('[data-pourlampe]').forEach(x=>{x.hidden=x.dataset.pourlampe!==k});await S.secteur.voir(k);reveil()}
async function ouvre(k,o={}){const avant=onglet,poste=regard;if(regard)quitter();onglet=k;if(!o.garde)sel=null;$$('.onglets [role=tab]').forEach(b=>{const s=b.dataset.o===k;b.setAttribute('aria-selected',s);b.tabIndex=s?0:-1;if(s&&b.parentNode.scrollWidth>b.parentNode.clientWidth)b.parentNode.scrollTo({left:b.offsetLeft-40,behavior:calme?'auto':'smooth'})});$$('.volet>section').forEach(s=>{s.hidden=s.id!=='o-'+k});if(avant!==k){volet.scrollTop=0;if(empile()){const o=$('.onglets'),t=scrollY+$('.corps').getBoundingClientRect().top-o.offsetHeight-(parseFloat(getComputedStyle(o).top)||0);if(scrollY>t)scrollTo({top:t,behavior:'instant'})}}
 scene.dataset.o=k;$('.jour').hidden=k==='vue';OBST=null;ET.forEach(e=>{e.k=e.k0});$('.bulle').hidden=true;E.curseur=null;if(avant!==k||o.debut)image0(k);const v=V[k]||{},icav=ici,but=k==='recit'?D.etapes[pas].ou||'secteur':v.ou||'secteur';
 try{await aller(but)}catch(e){console.error(e);panne();return}
 if(onglet!==k)return;const hb=D.terrains[ici].images[voulu]?voulu:D.terrains[ici].premiere;if(habit!==hb)vetir(hb);const neuf=icav!==ici||o.debut||!!poste;const ms=neuf?1:GL;FLE.length=0;if(k!=='recit'){lune=null;versN(0,ms);versB(0,ms);couvrir(0,ms);poses(v.sol);if(ici!=='secteur')vers('air',D.terrains[ici].air||1/9,ms)}
 {const t=$('.temps');if(t){t.hidden=!(D.temps||['recit']).includes(k);bas=pied();if(neuf){T.delete('pied');E.pied=bas}else vers('pied',bas)}}
 if(k==='coupe'){ouvrir(coupe,true);voler(D.coupes[coupe].cam,ms)}else ouvrir(coupe,false);
 if(k==='vue')await eclairer(lampe);vers('lampe',k==='vue'?1:0,ms);
 if(k==='recit')etape(pas,true,neuf);else{if(v.cam)voler(v.cam,ms);if(v.h)heure(v.h,ms)}reveil()}
/* ---------- récit ---------- */
async function etape(i,force,neuf){i=borne(i,0,D.etapes.length-1);if(i===pas&&!force)return;pas=i;const e=D.etapes[i];$$('#o-recit .etape').forEach((d,j)=>{d.hidden=j!==i});$$('.frise button').forEach((b,j)=>{b.setAttribute('aria-current',j===i?'step':'false')});$('#prec').disabled=i===0;$('#suiv').disabled=i===D.etapes.length-1;if(empile()&&!force&&$('#o-recit').getBoundingClientRect().top<0)montre($('#o-recit'),0);
 if(!force)image0('recit');const ou=e.ou||'secteur';if(ici!==ou){neuf=true;try{await aller(ou)}catch(x){console.error(x);panne();return}if(onglet!=='recit'||pas!==i)return}
 const ms=neuf?1:GL;FLE.length=0;FLE.push(...(e.fleches||[]));poses(e.sol);couvrir(e.couvert||0,ms);lune=e.lune||null;if(ou!=='secteur')vers('air',e.air||D.terrains[ou].air||1/9,ms);vers('sombre',e.sombre||0,ms);heure(e.h,ms);versN(e.nuit||0,ms);versB(e.brume||0,ms);
 $('.jour').hidden=!!e.nuit;sel=null;$$('[data-pos]').forEach(b=>b.setAttribute('aria-expanded',false));$$('.fiche').forEach(f=>{f.hidden=true});OBST=null;voler(e.cam,ms);reveil()}
const volet=$('.volet'),empile=()=>getComputedStyle(volet).overflowY!=='auto';
function montre(e,marge=20){const mode=calme?'auto':'smooth';if(!empile()){const r=e.getBoundingClientRect(),q=volet.getBoundingClientRect();if(r.top<q.top||r.bottom>q.bottom-40)volet.scrollTo({top:volet.scrollTop+r.top-q.top-marge,behavior:mode});return}
 const q=getComputedStyle(scene),h=q.position==='sticky'?(parseFloat(q.top)||0)+scene.offsetHeight:(parseFloat(getComputedStyle($('.onglets')).top)||0)+$('.onglets').offsetHeight,r=e.getBoundingClientRect();if(r.top<h||r.bottom>innerHeight-30)scrollTo({top:Math.max(0,scrollY+r.top-h-marge),behavior:mode})}
/* ---------- choix d'une position ---------- */
function choisir(id,clic){const p=pt(id);if(!p||regard)return;if(D.cumul&&onglet==='recit'&&p.et&&!p.et.includes(pas)){pas=p.et[0];etape(pas,true).then(()=>{sel=null;choisir(id,true)});return}sel=sel===id&&!clic?null:id;$$('[data-pos]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.pos===sel));$$('.fiche').forEach(f=>{f.hidden=f.dataset.f!==sel});
 if(clic&&sel){const s=$('#o-'+onglet),b=s&&s.querySelector(`[data-pos="${id}"]`);if(b)montre(b)}
 if(sel&&onglet!=='coupe'&&(p.ou||'secteur')===ici){const q=lieu(id),c=V[onglet]&&V[onglet].cam;voler({x:q[0],y:q[1],z:q[2],d:p.d||E.terrain.T*.52,az:p.az!=null?p.az:c?c.az:E.cam.az,el:p.el||30})}else reveil()}
/* ---------- pointeur ---------- */
const ptr=new Map();let geste=null;
const pointe=e=>{const r=toile.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
toile.addEventListener('pointerdown',e=>{toile.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);geste={bouge:0,pan:e.button===2||e.shiftKey};T.delete('cam');if(ptr.size===2){const[a,b]=[...ptr.values()];geste.d=Math.hypot(a[0]-b[0],a[1]-b[1]);geste.m=[(a[0]+b[0])/2,(a[1]+b[1])/2]}});
toile.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p){if(e.pointerType==='mouse')sonde(e);return}const dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);geste.bouge+=Math.abs(dx)+Math.abs(dy);
 if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];zoom(geste.d/d);if(regard)tourne(m[0]-geste.m[0],m[1]-geste.m[1]);else glisse(m[0]-geste.m[0],m[1]-geste.m[1]);geste.d=d;geste.m=m}
 else if(geste.pan&&!regard)glisse(dx,dy);else tourne(dx,dy);
 $('.bulle').hidden=true;reveil()});
const leve=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(geste&&geste.bouge<6&&e.type==='pointerup')sonde(e,true);if(ptr.size===1)geste={bouge:99,pan:false}};
toile.addEventListener('pointerup',leve);toile.addEventListener('pointercancel',leve);toile.addEventListener('contextmenu',e=>e.preventDefault());toile.addEventListener('pointerleave',()=>{if(!ptr.size){$('.bulle').hidden=true;if(E.curseur){E.curseur=null;reveil()}}});
function glisse(dx,dy){const c=E.cam,k=c.d*2*Math.tan(15*Math.PI/180)/toile.clientHeight,a=c.az*Math.PI/180,sx=-Math.cos(a),sy=Math.sin(a),fx=-Math.sin(a),fy=-Math.cos(a),s=1/Math.max(.25,Math.sin(c.el*Math.PI/180)),R=E.terrain;c.x=borne(c.x-dx*k*sx+dy*k*fx*s,0,R.T);c.y=borne(c.y-dx*k*sy+dy*k*fy*s,0,R.T)}
function zoom(f){if(regard)E.cam.fov=borne((E.cam.fov||30)*f,...(REG[regard].bord||[4,42]));else E.cam.d=borne(E.cam.d*f,petit(),grand())}
function tourne(dx,dy){const c=E.cam;if(regard){const k=(c.fov||30)/toile.clientHeight;c.az=(c.az-dx*k*1.1+360)%360;c.el=borne(c.el-dy*k*1.1,...(REG[regard].pente||[-24,24]));tenir()}else{c.az=(c.az+dx*.28+360)%360;c.el=borne(c.el+dy*.22,3,88)}}
toile.addEventListener('wheel',e=>{e.preventDefault();T.delete('cam');const f=Math.exp(borne(e.deltaY*(e.deltaMode?20:1),-120,120)*.0016),c=E.cam,R=E.terrain,h=f<1&&!regard&&M.touche(R,...pointe(e));zoom(f);if(h){const k=(1-f)*.8;c.x=mel(c.x,h[0],k);c.y=mel(c.y,h[1],k);c.z=mel(c.z,h[2],k)}reveil()},{passive:false});
toile.addEventListener('keydown',e=>{const k={ArrowLeft:()=>tourne(-22,0),ArrowRight:()=>tourne(22,0),ArrowUp:()=>tourne(0,18),ArrowDown:()=>tourne(0,-18),'+':()=>zoom(.88),'=':()=>zoom(.88),'-':()=>zoom(1.14)}[e.key];if(k){e.preventDefault();T.delete('cam');k();reveil()}});
let attS=0;function sonde(e,clic){if(!E.terrain)return;const go=()=>{attS=0;const[u,v]=pointe(e),h=M.touche(E.terrain,u,v),b=$('.bulle');if(!h||(E.plan&&h[0]*E.plan[0]+h[1]*E.plan[1]>E.plan[2])){b.hidden=true;if(E.curseur){E.curseur=null;reveil()}return}if(onglet!=='vue'&&!clic){b.hidden=true;return}
  b.innerHTML='';const s=document.createElement('b');s.textContent=nb(h[2]*1000/(D.terrains[ici].ex||1))+' m';b.append(s);const l=onglet==='vue'&&!regard&&D.lampes[lampe];if(l){b.append(document.createElement('br'),`à ${km(Math.hypot(h[0]-l.p[0],h[1]-l.p[1]))} ${l.du}`);const vu=E.terrain.vu(h[0],h[1]),i=document.createElement('em');i.className=vu?'vu':'ca';i.textContent=vu?'en vue '+l.du:'caché par le relief';b.append(document.createElement('br'),i)}
  b.hidden=false;const W=scene.clientWidth,x=u*toile.clientWidth,y=v*toile.clientHeight;b.style.left=borne(x+16,6,W-b.offsetWidth-6)+'px';b.style.top=borne(y-b.offsetHeight-12,6,toile.clientHeight-60)+'px';E.curseur=ici==='secteur'?[h[0],h[1]]:null;reveil()};if(clic)go();else if(!attS)attS=requestAnimationFrame(go)}
/* ---------- profil d'une montée : le pointeur sur la courbe montre le point sur le relief ---------- */
{const F=$('.profil'),Q=D.profil;if(F&&Q){const g=F.querySelector('svg'),X=F.querySelector('.rx'),b=F.querySelector('.bul'),W=+g.viewBox.baseVal.width,ax=[38,8,8],bas=+F.querySelector('.b').getAttribute('d').match(/ ([\d.]+)H/)[1],y=h=>bas-(bas-30)*(h-1200)/1700;
 const fin=()=>{X.setAttribute('hidden','');b.hidden=true;if(E.curseur){E.curseur=null;reveil()}};
 const suit=e=>{const r=g.getBoundingClientRect(),s=((e.clientX-r.left)/r.width*W-ax[0])/(W-ax[0]-ax[1])*ax[2];let i=0;while(i<Q.length-1&&Q[i+1][0]<=s)i++;const q=Q[i],x=ax[0]+(W-ax[0]-ax[1])*q[0]/ax[2];X.removeAttribute('hidden');X.firstChild.setAttribute('transform',`translate(${x.toFixed(1)} 0)`);X.lastChild.setAttribute('cx',x.toFixed(1));X.lastChild.setAttribute('cy',y(q[1]).toFixed(1));
  b.textContent='';const B=document.createElement('b');B.textContent=nb(q[1])+' m';b.append(B,` à ${km(q[0])} du départ`);b.hidden=false;const w=F.clientWidth;b.style.left=borne(x/W*w-b.offsetWidth/2,0,w-b.offsetWidth)+'px';if(ici==='secteur'){E.curseur=[q[2],q[3]];reveil()}};
 g.addEventListener('pointermove',suit);g.addEventListener('pointerdown',suit);g.addEventListener('pointerleave',fin);g.addEventListener('pointercancel',fin)}}
/* ---------- commandes ---------- */
const va=k=>{ouvre(k);try{history.replaceState(null,'','#'+k)}catch(e){}};
$$('.onglets [role=tab]').forEach((b,i,L)=>{b.addEventListener('click',()=>va(b.dataset.o));b.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=L[(i+d+L.length)%L.length];n.focus();va(n.dataset.o)}})});
$$('.habit button').forEach(b=>b.addEventListener('click',()=>habiller(b.dataset.k)));
$('#heure').addEventListener('input',e=>{T.delete('h');E.heure=+e.target.value;$('#hlu').textContent=hm(E.heure);e.target.setAttribute('aria-valuetext',hm(E.heure));reveil()});
const pasZoom=g=>()=>{let avant=1;T.delete('cam');anime('zo',280,f=>{const x=Math.pow(g,f);zoom(x/avant);avant=x})};$('#plus').addEventListener('click',pasZoom(.72));$('#moins').addEventListener('click',pasZoom(1.38));
$('#recentrer').addEventListener('click',()=>{sel=null;$$('.fiche').forEach(f=>f.hidden=true);$$('[data-pos]').forEach(b=>b.setAttribute('aria-expanded',false));if(regard){voler({...vueReg,...cible(vueReg),brut:1},GL,tenir);return}voler(onglet==='coupe'?D.coupes[coupe].cam:onglet==='recit'?D.etapes[pas].cam:V[onglet].cam)});
$$('[data-pos]').forEach(b=>b.addEventListener('click',()=>{const o=b.getAttribute('aria-expanded')==='true';if(o){sel=null;$$('[data-pos]').forEach(x=>x.setAttribute('aria-expanded',false));$$('.fiche').forEach(f=>f.hidden=true);if(V[onglet])voler(V[onglet].cam)}else choisir(b.dataset.pos,true)}));
$$('[data-coupe]').forEach(b=>b.addEventListener('click',()=>{coupe=b.dataset.coupe;$$('[data-coupe]').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('[data-pour]').forEach(x=>{x.hidden=x.dataset.pour!==coupe});reperes();ouvrir(coupe,true);voler(D.coupes[coupe].cam)}));
$$('[data-lampe]').forEach(b=>b.addEventListener('click',async()=>{if(regard)await couper(()=>placer(null));eclairer(b.dataset.lampe)}));
let enRoute=false;$$('.placer').forEach(b=>b.addEventListener('click',async()=>{if(enRoute)return;enRoute=true;const q=b.dataset.oeil===regard?null:b.dataset.oeil;try{if(q){attend(true);await S[REG[q].ou||'secteur'].charge(REG[q].habit||'photo');attend(false)}await couper(()=>placer(q))}catch(e){console.error(e);attend(false)}enRoute=false}));
$('#prec')&&$('#prec').addEventListener('click',()=>{etape(pas-1)});$('#suiv')&&$('#suiv').addEventListener('click',()=>{etape(pas+1)});$$('.frise button').forEach((b,i)=>b.addEventListener('click',()=>{if(onglet!=='recit'){pas=i;va('recit')}else etape(i,true)}));
$$('[data-vague]').forEach(b=>b.addEventListener('click',()=>{poses(b.dataset.vague.split(' '));reveil()}));
/* ---------- les noms, jour par jour ---------- */
const NO=D.noms;let jourN=-1;const compte=id=>{const L=NO.lieux[id];return jourN<0?L.reduce((a,b)=>a+b,0):L[jourN]};
function noms(){const q=scene.clientWidth<560?.66:1;let t=0;for(const e of ET){if(!NO.lieux[e.id])continue;const n=compte(e.id);t+=n;e.nb=n;e.pr=400-n;e.b.firstChild.innerHTML='<b></b> ';e.b.firstChild.firstChild.textContent=n;e.b.firstChild.append(D.pts[e.id].n);e.b.setAttribute('aria-label',D.pts[e.id].n+' : '+n);const d=Math.max(6,(7+2.3*Math.sqrt(n))*q);e.ray=d/2+3;e.b.style.setProperty('--d',d.toFixed(1)+'px');e.l=0}
 $$('[data-nb]').forEach(x=>{const n=compte(x.dataset.nb);x.textContent=n;x.closest('li').classList.toggle('zero',!n)});$$('[data-jour]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.jour===jourN));const p=$('.somme');if(p)p.textContent=jourN<0?NO.tout:`${NO.jours[jourN]} : ${nb(t)} mort${t>1?'s':''}`;const r=$('.tousjours');if(r)r.hidden=jourN<0;reveil()}
if(NO){$$('[data-jour]').forEach(b=>b.addEventListener('click',()=>{const j=+b.dataset.jour;jourN=j===jourN?-1:j;noms()}));const r=$('.tousjours');r&&r.addEventListener('click',()=>{jourN=-1;noms()})}
$$('[data-va]').forEach(b=>b.addEventListener('click',()=>va(b.dataset.va)));$$('[data-etape]').forEach(b=>b.addEventListener('click',()=>{pas=+b.dataset.etape;va('recit')}));
$$('[data-src]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const i=a.dataset.src;va('sources');const l=$('#s'+i);$$('.src li').forEach(x=>x.classList.toggle('vise',x===l));requestAnimationFrame(()=>montre(l))}));
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(/^\w+$/.test(h)&&h!==onglet&&$('#o-'+h))ouvre(h)});
new ResizeObserver(()=>{OBST=null;ET.forEach(e=>{e.l=0});if(NO&&ET.length)noms();if($('.temps')){T.delete('pied');bas=E.pied=pied()}reveil()}).observe(scene);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{OBST=null;ET.forEach(e=>{e.l=0});reveil()});
toile.addEventListener('webglcontextlost',e=>{e.preventDefault();panne('Le dessin en relief s’est interrompu. Rechargez la page pour le relancer.')});
/* ---------- départ ---------- */
(async()=>{if(!M){panne();return}
 try{await charger('secteur')}catch(e){console.error(e);panne();return}
 for(const k in D.pts){const p=D.pts[k];if(!p.o)continue;const ou=p.ou||'secteur',R=S.secteur,z=ou==='secteur'?Math.max(p.p[2]||0,R.alt(p.p[0],p.p[1])):p.p[2],e=etiquette(k,[p.p[0],p.p[1],z+(p.h||.008)],p.n,p.c,p.r,p.o,ou);if(p.et){e.et=new Set(p.et);e.deb=Math.min(...p.et);e.lk=p.p[0].toFixed(1)+' '+p.p[1].toFixed(1)}if(p.cp)e.si=()=>onglet!=='coupe'||p.cp===coupe;if(p.rg)e.si=()=>!!regard&&p.rg.includes(regard);if(p.sa&&p.sa.length)e.si=()=>onglet!=='recit'||!p.sa.includes(pas);if(p.k0!=null)e.k=e.k0=p.k0}
 for(const e of ET)if(NO&&NO.lieux[e.id])e.si=()=>e.nb>0;if(NO)noms();reperes();const c=$('#heure');c.min=D.jour[0];c.max=D.jour[1];regle();const h=location.hash.slice(1);await ouvre(/^\w+$/.test(h)&&$('#o-'+h)?h:premier,{debut:1});document.documentElement.dataset.pret=1})();
window.__relief={M,E,ouvre,etape,choisir,habiller,placer,eclairer,T,FLE,POSE,S,peint,reveil,get ici(){return ici},get nuit(){return nuit}};
