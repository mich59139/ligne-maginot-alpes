/* Le Chaberton en relief : onglets, récit, étiquettes et commandes */
import {Moteur,borne,mel,doux} from './relief-moteur.js';
/* dans le site, la page est rangée dans un cadre à part (#relief) pour que les deux feuilles de style ne se mélangent pas */
const hote=document.getElementById('relief'),gab=hote&&hote.querySelector('template');if(gab&&!hote.shadowRoot){hote.attachShadow({mode:'open'}).append(gab.content);gab.remove()}
const RAC=hote?hote.shadowRoot:document,D=window.RELIEF,$=s=>RAC.querySelector(s),$$=s=>[...RAC.querySelectorAll(s)];
const toile=$('#toile'),etiq=$('#etiq'),scene=$('.scene');
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,leger=matchMedia('(pointer:coarse)').matches||(navigator.deviceMemory||8)<4;
const url=f=>(D.dossier||'')+f;
const panne=t=>{$('.attente').hidden=true;const p=$('.panne');p.hidden=false;if(t)p.querySelector('p').textContent=t};
let M=null;try{M=Moteur(toile,{url,leger})}catch(e){console.error(e)}
/* ---------- textes utiles ---------- */
const nb=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f'),km=d=>(d/1000).toFixed(1).replace('.',',')+' km';
const hm=h=>{const m=Math.round(h*60/5)*5;return Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')};
const POS=Object.fromEntries(D.pos.map(p=>[p.k,p]));
const vueDe=p=>p.m<=-1||(p.m<=0)?(p.m>-1&&p.m<=0?'limite':'vue'):p.m<=8?'limite':'cache';
/* ---------- état ---------- */
const FORT=[12.256,13.1,3.123],E={terrain:null,a:null,b:null,melange:0,heure:17.5,soleil:[27,276],cam:{x:9.25,y:8.5,z:2.45,d:25,az:170,el:22},lampe:0,brume:0,temps:0,plan:null,axes:null,lignes:[],nuages:[],pieces:[],fort:[FORT[0],FORT[1],3.16],lum:[1,1],curseur:null};
let S={},ici='secteur',onglet='terrain',tir='poet',habit='carte',pas=0,sel=null;
const soleil=h=>{const k=borne((h-4.5)*4,0,D.soleil.length-1.001),i=k|0,f=k-i,a=D.soleil[i],b=D.soleil[i+1];return[mel(a[0],b[0],f),mel(a[1],b[1],f)]};
const LUM={carte:[1.02,.98],photo:[1.1,1.2],actuelle:[.84,.86],ancienne:[1.05,1.15]};
/* ---------- aucune animation : chaque vue s'affiche d'un coup, comme une planche d'atlas ; seuls les gestes du visiteur la déplacent ---------- */
const T=new Map(),GL=1;let bat=0;
const reveil=()=>{if(!bat)bat=requestAnimationFrame(boucle)};
function anime(k,ms,fn,fin){if(calme)ms=Math.min(ms,1);T.set(k,{t:performance.now(),ms,fn,fin});reveil()}
function boucle(t){bat=0;for(const[k,a]of[...T]){const p=borne((t-a.t)/a.ms,0,1);a.fn(doux(p),p);if(p>=1&&T.get(k)===a){T.delete(k);a.fin&&a.fin()}}peint();if(T.size)reveil()}
/* ---------- trajectoires des obus, dessinées en entier ---------- */
const arc=k=>{const q=D.tirs[k],a=POS[k==='poet'?'poet':'eyrette'];return q.pts||(q.pts=q.s.map((s,i)=>[mel(a.x,FORT[0],s/q.D),mel(a.y,FORT[1],s/q.D),q.h[i]/1000]))};
const ARR=()=>ARR.l||(ARR.l=[['poet',2],['eyrette',5]].map(([k,t])=>{const A=arc(k).slice(-7),f=A[A.length-1],c=D.tours[t];return A.map(p=>[p[0]-f[0]+c[0]/1000,p[1]-f[1]+c[1]/1000,p[2]-f[2]+c[3]/1000+.0021])}));
const surArc=(k,u)=>{const P=arc(k),x=borne(u,0,1)*(P.length-1),i=Math.min(P.length-2,x|0),f=x-i;return P[i].map((v,j)=>mel(v,P[i+1][j],f))};
/* un tir dont le but diffère de la batterie : la courbe garde sa forme et finit au point de chute */
const versBut=(k,but)=>{const A=arc(k),n=A.length-1,f=A[n];return A.map((p,i)=>p.map((v,j)=>v+(but[j]-f[j])*i/n))};
/* l'œil et les axes de l'image, pour donner aux signes la même taille à toutes les distances */
const BLEU=[.36,.66,1],regardDe=()=>{const c=E.cam,a=c.az*Math.PI/180,e=c.el*Math.PI/180,n=[Math.sin(a)*Math.cos(e),Math.cos(a)*Math.cos(e),Math.sin(e)];return{o:[c.x+c.d*n[0],c.y+c.d*n[1],c.z+c.d*n[2]],X:[-Math.cos(a),Math.sin(a),0],Y:[-Math.sin(a)*Math.sin(e),-Math.cos(a)*Math.sin(e),Math.cos(e)],e,g:2*Math.tan((c.fov||30)*Math.PI/360)/Math.max(1,toile.clientHeight)}};
/* un signe avancé vers l'œil pour que le relief ne le coupe pas */
const signe=(w,p,r,o)=>{const d=w.o.map((v,i)=>v-p[i]),l=Math.hypot(...d),q=r*l*w.g,s=Math.min(.3,q*1.25/Math.tan(Math.max(w.e,.1))/l);return{p:p.map((v,i)=>v+d[i]*s),r:q*(1-s),...o}};
/* un trait et sa pointe, arrêtés juste avant le lieu visé */
function pointer(p,c,e,w,k=1){const n=p.length-1,z=p[n],px=Math.hypot(...w.o.map((v,i)=>v-z[i]))*w.g,ec=v=>{const d=v.map((x,i)=>x-z[i]);return[(d[0]*w.X[0]+d[1]*w.X[1]+d[2]*w.X[2])/px,(d[0]*w.Y[0]+d[1]*w.Y[1]+d[2]*w.Y[2])/px]};
 const recule=(i,o,m)=>{let u=p[i],A=ec(u);for(;i>0;i--){const v=p[i-1],B=ec(v),d0=Math.hypot(A[0]-o[0],A[1]-o[1]),d1=Math.hypot(B[0]-o[0],B[1]-o[1]);if(d1>=m)return[i,u.map((x,j)=>mel(x,v[j],borne((m-d0)/Math.max(1e-6,d1-d0),0,1)))];u=v;A=B}return[0,p[0]]};
 if(scene.clientWidth<560)k*=.8;const[i1,t1]=recule(n,[0,0],8*k),s1=ec(t1),[i2,t2]=recule(i1,s1,21*k),s2=ec(t2),L=[...p.slice(0,i2),t2],an=Math.atan2(s2[0]-s1[0],s1[1]-s2[1]);
 return{l:{p:L.length>1?L:[t2,t1],c,e},s:signe(w,t1.map((v,i)=>(v+t2[i])/2),13*k,{c,g:5,a:an})}}
/* les trajectoires de la vue en cours */
const tirsVus=()=>{if(regard)return[];if(ici==='sommet')return(onglet==='sommet'?[0,1]:onglet==='recit'?ETAPES[pas].arr||[]:[]).map(i=>ARR()[i]);return onglet==='coupe'?[arc(tir)]:onglet==='terrain'?[arc('poet'),arc('eyrette')]:onglet==='recit'?(ETAPES[pas].tirs||[]).map(([k,b])=>b?versBut(k,b):arc(k)):[]};
/* ---------- étiquettes ---------- */
const ET=[];
function etiquette(id,p,txt,cl,pr,on,ou){const rep=cl==='rep',b=document.createElement(rep?'div':'button');if(!rep)b.type='button';b.className='et '+cl;b.innerHTML='<span></span><i></i>';b.firstChild.textContent=txt;if(!rep){b.setAttribute('aria-label',txt);b.addEventListener('click',()=>choisir(id,true));b.addEventListener('pointerenter',()=>b.classList.add('sur'));b.addEventListener('pointerleave',()=>b.classList.remove('sur'))}etiq.append(b);const e={id,p,b,pr,on:new Set(on.split(' ')),ou:ou||'secteur',l:0,k:0,k0:0,rep,cote:[0]};ET.push(e);return e}
const croise=(B,L)=>L.some(q=>B[0]<q[2]&&B[2]>q[0]&&B[1]<q[3]&&B[3]>q[1]);
let OBST=null;const obstacles=()=>{if(OBST)return OBST;const r=scene.getBoundingClientRect();return OBST=['.habit','.jour','.loupe','.nord','.leg'].map(k=>$(k)).filter(e=>e&&e.offsetParent).map(e=>{const q=e.getBoundingClientRect();return[q.left-r.left-4,q.top-r.top-4,q.right-r.left+4,q.bottom-r.top+4]})};
function poser(){const W=scene.clientWidth,H=toile.clientHeight,R=E.terrain,V=[],P=[...obstacles()],pl=E.plan;
 if(ici==='sommet'&&!regard)for(const t of D.tours){const a=M.ecran([t[0]/1000,t[1]/1000,(t[2]-.5)/1000]),b=M.ecran([t[0]/1000,t[1]/1000,(t[3]+2.2)/1000]);if(a[2]>0){const l=Math.abs(a[1]-b[1])*H*.36+3;P.push([b[0]*W-l,b[1]*H+3,b[0]*W+l,a[1]*H])}}
 for(const e of ET){if(!(e.ou===ici&&e.on.has(onglet)&&(!e.si||e.si()))||(regard==='fort'&&(e.pr>5||e.id==='fort'))||(e.id==='s-mig'&&regard!=='miguet')){e.b.hidden=true;continue}const[u,v,w]=M.ecran(e.p),x=u*W,y=v*H;if(w<=0||x<4||y<10||x>W-4||y>H-4||(pl&&e.p[0]*pl[0]+e.p[1]*pl[1]>pl[2]+.02)){e.b.hidden=true;continue}
  e.b.hidden=false;e.b.classList.toggle('cache',regard==='fort'&&vueDe(POS[e.id])==='cache');if(!e.l){e.b.classList.remove('mini');e.l=e.b.firstChild.offsetWidth||80}e.x=x;e.y=y;e.m=!pl&&!e.rep&&!regard&&e.id!==sel&&M.masque(R,e.p);if(e.m&&ici==='sommet'){e.b.hidden=true;continue}V.push(e)}
 V.sort((a,b)=>(b.id===sel)-(a.id===sel)||a.pr-b.pr);const pt=o=>[o.x-8,o.y-8,o.x+8,o.y+8];
 V.forEach((e,n)=>{const h=24,l=e.l,x=e.x,y=e.y,g=borne(x-l/2,6,Math.max(6,W-l-6))-x,C=[[g,15],[-11,15],[11-l,15],[17,-12],[-17-l,-12],[g,-39],[-11,-39],[11-l,-39]],bon=(c,P1)=>{const B=[x+c[0]-3,y-c[1]-h-1,x+c[0]+l+3,y-c[1]+1];return B[0]<2||B[2]>W-2||B[1]<3||B[3]>H-3||croise(B,P1)?null:B};
  const A=[...P,...V.filter(o=>o!==e&&!o.rep).map(pt)],Z=[...P,...V.slice(0,n).filter(o=>!o.rep).map(pt)];let q=-1,B=null;const O=e.rep?e.cote:[e.k,0,1,2,3,4,5,6,7];
  for(const L of[A,Z]){for(const k of O)if(B=bon(C[k],L)){q=k;break}if(B)break}
  if(!B&&(e.id===sel)){q=0;B=[x+g-3,y-40,x+g+l+3,y-14]}
  const c=C[Math.max(0,q)],b=e.b;b.classList.toggle('mini',q<0);b.classList.toggle('loin',!!e.m);b.classList.toggle('cote',q===3||q===4);b.classList.toggle('bas',q>4);if(q>=0){e.k=q;P.push(B)}
  b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;b.style.setProperty('--g',(q<0?g:c[0]).toFixed(1)+'px');b.style.setProperty('--b',(q<0?15:c[1])+'px');b.style.zIndex=e.id===sel?9:q<0?1:5})}
/* repères de la coupe : la crête, la hauteur qui cache les mortiers, le point haut de la course */
const REP=[];
function reperes(){const q=D.tirs[tir],a=POS[tir],P=arc(tir),t=(s,z)=>[mel(a.x,FORT[0],s/q.D),mel(a.y,FORT[1],s/q.D),z];let h=0;P.forEach((p,i)=>{if(p[2]>P[h][2])h=i});const zc=3.138+(q.zob/1000-3.138)*q.D/(q.D-q.dob);
 const L=[[t(q.dob,q.zob/1000),`Crête, ${nb(q.zob)} m`,[0,1,5,6]],[t(0,(zc+q.z/1000)/2),`${nb(q.masque)} m`,[4]],[P[h],`Point haut calculé, ${nb(Math.round(q.sommet/10)*10)} m`,[0]]];
 L.forEach(([p,x,c],i)=>{const e=REP[i]||(REP[i]=etiquette('r-'+i,p,x,'rep',[2,1,3][i],'coupe'));e.p=p;e.cote=c;e.b.firstChild.textContent=x;e.l=0});
 for(let i=0;i<5;i++){const s=10*(i+1),u=s/q.duree,p=surArc(tir,Math.min(1,u)),e=REP[3+i]||(REP[3+i]=etiquette('r-s'+s,p,s+'\u202fs','rep',4+i,'coupe'));e.p=p;e.cote=p[2]>=P[h][2]-.02?[5]:u<.5?[4]:[3];e.si=()=>!pres;e.l=0}}
/* ---------- dessin ---------- */
function peint(){if(!E.terrain)return;const s=soleil(E.heure);E.soleil=s;
 const w=regardDe(),L=[],SI=[],gros=onglet==='coupe'||ici==='sommet';
 for(const P of tirsVus()){const v=pointer(P,[...BLEU,onglet==='terrain'?.8:.95],gros?3:2.3,w,gros?1:.75);L.push(v.l);SI.push(v.s)}
 if(onglet==='coupe'&&E.plan){for(let s=10;s<D.tirs[tir].duree;s+=10)SI.push(signe(w,surArc(tir,s/D.tirs[tir].duree),4.6,{c:[...BLEU,1],g:3}));
  const q=D.tirs[tir],a=POS[tir],F0=[FORT[0],FORT[1],3.138],O=[mel(a.x,FORT[0],q.dob/q.D),mel(a.y,FORT[1],q.dob/q.D),q.zob/1000],k=(q.D)/(q.D-q.dob),N=[a.x,a.y,3.138+(O[2]-3.138)*k];L.push({p:[F0,O],c:[1,.93,.80,.95],e:2,dessus:1});L.push({p:[O,N],c:[1,.93,.80,.8],e:2,tirets:9,dessus:1});L.push({p:[N,[a.x,a.y,a.z/1000]],c:[1,.93,.80,.95],e:3,dessus:1});E.repere=[N,O]}
 E.lignes=L;const B=SI;
 if(ici==='secteur'&&E.brume>.02)for(const n of BR)B.push({p:[n[0],n[1],n[2]],r:n[3],c:[.72,.74,.77,.34*E.brume],g:0,a:n[4],s:n[5]});
 E.nuages=B;
 if(ici==='secteur'&&S.secteur.tours){const m=S.secteur.tours,k=borne(E.cam.d/5,1,3.2);m.e=.001*k;m.o=[FORT[0],FORT[1],S.secteur.alt(FORT[0],FORT[1])-.004]}
 E.ciel=ici==='sommet'||!!regard;M.dessine(E);poser();boussole();legende()}
let legVue=null;const legende=()=>{const l=$('.leg'),o=tirsVus().length>0;if(l&&o!==legVue){legVue=o;l.hidden=!o;OBST=null}};
const BR=[];{let g=7;const r=()=>(g=(g*16807)%2147483647)/2147483647;for(let i=0;i<34;i++){const a=r()*6.283,d=Math.sqrt(r())*2.6;BR.push([FORT[0]+Math.cos(a)*d,FORT[1]+Math.sin(a)*d*.9,2.72+r()*.62,.75+r()*.75,r()*6,r()])}}
const boussole=()=>{const n=$('.nord i');if(n)n.style.transform=`rotate(${-(E.cam.az+180)}deg)`};
/* ---------- caméra ---------- */
const large=m=>{const r=toile.clientWidth/Math.max(1,toile.clientHeight);return r<1.42?Math.min(m||(ici==='sommet'?1.12:1.62),1.42/r):1};
function voler(c,ms=GL,fin){const a={fov:30,...E.cam},b={...a,fov:30,...c};{const g=c.brut?1:large(c.g);b.d=(c.d||a.d)*g;if(g>1&&c.z)b.z=c.z-b.d*.035*Math.min(1,(g-1)*2)}let da=((b.az-a.az+540)%360)-180;anime('cam',ms,f=>{const k=E.cam;k.x=mel(a.x,b.x,f);k.y=mel(a.y,b.y,f);k.z=mel(a.z,b.z,f);k.el=mel(a.el,b.el,f);k.az=a.az+da*f;k.d=Math.exp(mel(Math.log(a.d),Math.log(b.d),f));k.fov=mel(a.fov,b.fov,f)},fin)}
const grand=()=>ici==='sommet'?4:51,petit=()=>E.terrain.T*.09;
const vers=(k,v,ms=GL)=>{const a=E[k];T.delete(k);if(Math.abs(a-v)<1e-4)return;anime(k,ms,f=>{E[k]=mel(a,v,f)})};
function heure(h,ms=GL){const a=E.heure;anime('h',ms,f=>{E.heure=mel(a,h,f);regle()})}
function regle(){const c=$('#heure');c.value=E.heure;$('#hlu').textContent=hm(E.heure);c.setAttribute('aria-valuetext',hm(E.heure))}
/* ---------- se placer à un poste : l'œil reste fixe, seul le regard tourne ---------- */
const COIN=[12.006,12.86],REG={
 fort:{scene:'secteur',o:()=>[FORT[0],FORT[1],3.138],v:{az:31,el:5.5,d:2},fov:[25,34],bord:[5,40],pente:[-6,24],air:1/24,pres:.045,h:16.5},
 miguet:{scene:'sommet',o:()=>[POS.miguet.x-COIN[0],POS.miguet.y-COIN[1],S.secteur.alt(POS.miguet.x,POS.miguet.y)+.004],vise:[.2729,.2664,3.1262],fov:[7,9],bord:[.7,34],pente:[-24,18],air:1/34,pres:.03,h:16.5}};
let regard=null,oeil=[0,0,0],vueReg=null;
const cible=c=>{const a=c.az*Math.PI/180,e=c.el*Math.PI/180;return{x:oeil[0]-c.d*Math.sin(a)*Math.cos(e),y:oeil[1]-c.d*Math.cos(a)*Math.cos(e),z:oeil[2]-c.d*Math.sin(e)}};
const tenir=()=>{Object.assign(E.cam,cible(E.cam));reveil()};
const couper=async fn=>{await fn();reveil()};
let habitAvant='carte';const mettre=k=>{const nom=ici==='sommet'?(k==='photo'?'ancienne':'actuelle'):k,t=E.terrain.im[nom];if(!t)return;T.delete('habit');E.a=t;E.b=null;E.melange=0;E.lum=[...LUM[nom]];habit=k;$$('.habit button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))};
const boutons=()=>{$$('.placer').forEach(b=>{const o=b.dataset.oeil===regard;b.dataset.t=b.dataset.t||b.textContent;b.textContent=o?'Revenir à la vue d’ensemble':b.dataset.t;b.setAttribute('aria-pressed',o)});$('.jour').hidden=onglet==='vue'&&!regard;$('.bulle').hidden=true;E.curseur=null;OBST=null;ET.forEach(e=>{e.k=e.k0;e.l=0})};
function quitter(){regard=null;T.delete('cam');E.oeil=false;E.pres=0;E.air=0;E.cam.fov=30;mettre(habitAvant);boutons()}
async function placer(q){if(q===regard||onglet!=='vue')return;if(regard)quitter();const r=REG[q];
 if(!r){if(ici!=='secteur')await aller('secteur');E.pieces=[S.secteur.tours];mettre(habitAvant);E.lampe=1;const c=V.vue.cam;Object.assign(E.cam,c,{fov:30,d:c.d*large()});boutons();return}
 habitAvant=habit;await S.secteur.charge('photo');if(ici!==r.scene)await aller(r.scene);if(onglet!=='vue')return;regard=q;mettre('photo');if(ici==='sommet')E.pieces=S.sommet.entieres;else E.pieces=[S.secteur.tours];
 oeil=r.o();let v=r.v;if(!v){const d=[0,1,2].map(i=>r.vise[i]-oeil[i]);v={az:(Math.atan2(d[0],d[1])*180/Math.PI+180)%360,el:-Math.atan2(d[2],Math.hypot(d[0],d[1]))*180/Math.PI,d:2}}
 vueReg={...v,fov:r.fov[toile.clientWidth<toile.clientHeight?1:0]};T.delete('cam');T.delete('lampe');T.delete('h');Object.assign(E.cam,vueReg,cible(vueReg));E.oeil=true;E.pres=r.pres;E.lampe=0;E.air=r.air;E.heure=r.h;regle();boutons()}
/* ---------- coupe ---------- */
const plan=k=>{const a=POS[k],dx=FORT[0]-a.x,dy=FORT[1]-a.y,l=Math.hypot(dx,dy),n=[dy/l,-dx/l];return[...n,a.x*n[0]+a.y*n[1]]};
function ouvrir(k,oui){const p=plan(k),T0=17,m=Math.max(0,p[0]*T0,p[1]*T0,(p[0]+p[1])*T0)+.05;if(oui){const a=E.plan?null:m;if(a==null){const q=[...E.plan];anime('plan',GL,f=>{E.plan=[mel(q[0],p[0],f),mel(q[1],p[1],f),mel(q[2],p[2],f)];const l=Math.hypot(E.plan[0],E.plan[1]);E.plan=E.plan.map(v=>v/l)})}else anime('plan',GL,f=>{E.plan=[p[0],p[1],mel(a,p[2],f)]})}
 else if(E.plan){const q=[...E.plan];anime('plan',GL,f=>{E.plan=[q[0],q[1],mel(q[2],m,f)]},()=>{E.plan=null})}}
/* ---------- habillages ---------- */
async function habiller(k){habit=k;$$('.habit button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));const R=E.terrain;const nom=ici==='sommet'?(k==='photo'?'ancienne':'actuelle'):k;if(!R.im[nom])attend(true);let t;try{t=await R.charge(nom)}catch(e){attend(false);return}attend(false);if(R!==E.terrain)return;const l0=[...E.lum],l1=LUM[nom];E.b=t;E.melange=0;const a=E.a;anime('habit',GL,f=>{E.melange=f;E.lum=[mel(l0[0],l1[0],f),mel(l0[1],l1[1],f)]},()=>{if(E.b===t){E.a=t;E.b=null;E.melange=0}})}
const attend=o=>{$('.attente').hidden=!o};
/* ---------- terrains ---------- */
async function secteur(){if(S.secteur)return S.secteur;const R=await M.terrain({taille:17,n:850,hauteurs:'h850.json',q:4,base:1000,bas:.72,haut:3.15,fin:.1,matin:'matin.webp',soir:'soir.webp',ciel:'ciel.webp',vue:'vue.webp',heures:[4.6,8,12.4,8],images:leger?{carte:'carte-petite.webp',photo:'photo-petite.webp'}:{carte:'carte.webp',photo:'photo.webp'},premiere:'carte'});
 const c=[250,240];R.tours={g:M.pieces(tours(D.tours.map(t=>[t[0]-c[0],t[1]-c[1],0,t[3]-t[2]]))),o:[...FORT],e:.003};return S.secteur=R}
/* une tour : le mur et le noyau central suivent les mesures du relevé laser ; la tourelle et le canon sont figurés */
function tours(L,nue){const o=[],az=223*Math.PI/180,dx=Math.sin(az),dy=Math.cos(az);
 for(const[x,y,z,h]of L){
  o.push({t:'tour',p:[x,y,z-.5],r:3.46,h:h-z+.5,c:[.60,.555,.49],pied:.55},{t:'tour',p:[x,y,h],r:2.15,r1:2.05,h:.66,c:nue?[.17,.155,.145]:[.56,.52,.46],pied:.8});
  if(nue)for(let i=0;i<8;i++){const a=i*2.4+x,r=1.7+(i*37%10)/6.5;o.push({t:'tour',p:[x+Math.cos(a)*r,y+Math.sin(a)*r,h-.05],r:.72,r1:.28,h:.5+(i*53%10)/11,c:[.30,.27,.24],pied:.7})}
  else o.push({t:'tour',p:[x,y,h+.66],r:2.45,r1:2.4,h:.75,c:[.27,.275,.285],pied:.8},{t:'dome',p:[x,y,h+1.41],r:2.38,h:.85,c:[.34,.345,.355]},{t:'tube',p:[x+dx*1.5,y+dy*1.5,h+1.15],q:[x+dx*5.6,y+dy*5.6,h+1.75],r:.26,r1:.18,c:[.15,.15,.16]})}
 return o}
async function sommet(){if(S.sommet)return S.sommet;const R=await M.terrain({taille:.5,n:640,hauteurs:'som_h.json',q:20,base:2800,bas:2.775,haut:3.145,fin:.005,matin:'som_matin.webp',soir:'som_soir.webp',ciel:'som_ciel.webp',heures:[4.6,8,12.4,8],images:{actuelle:'som_act.webp',ancienne:'som_1950.webp'},premiere:'actuelle'});const pc=(t,n)=>({g:M.pieces(tours([t],n)),o:[0,0,0],e:.001});R.entieres=D.tours.map(t=>pc(t,0));R.nues=D.tours.map(t=>pc(t,1));R.pieces=R.entieres;
 etiquette('s-tours',[D.tours[0][0]/1000,D.tours[0][1]/1000,D.tours[0][3]/1000+.0025],'Les huit tours','it',1,'sommet','sommet');{const A=ARR()[1];etiquette('s-arr',A[5].map((v,i)=>mel(v,A[6][i],.45)),'Arrivée des obus','rep',2,'sommet','sommet').cote=[3,4]}etiquette('s-mig',[.2729,.2664,3.1335],'Batterie du Chaberton','rep',0,'vue','sommet'); ET[ET.length-1].cote=[0,1,2];etiquette('s-esp',[.232,.232,R.alt(.232,.232)],'Esplanade, 3\u202f131 m','ob',2,'sommet','sommet');etiquette('s-sol',[.3032,.2259,R.alt(.3032,.2259)],'Terrasse de la batterie, 3\u202f123 m','ob',3,'sommet','sommet');return S.sommet=R}
const debout=L=>{const R=S.sommet;E.pieces=R.entieres.map((p,i)=>L.includes(i)?R.nues[i]:p)};
async function aller(k){if(ici===k&&E.terrain===S[k])return;attend(true);const R=await(k==='sommet'?sommet():secteur());attend(false);const nom=k==='sommet'?(habit==='photo'?'ancienne':'actuelle'):habit;const t=await R.charge(nom);ici=k;E.terrain=R;E.a=t;E.b=null;E.melange=0;E.lum=LUM[nom];E.pieces=k==='sommet'?R.pieces:[R.tours];T.delete('cam');E.fond=null;E.air=k==='sommet'?1/9:0;E.cam.fov=30;if(k==='sommet'){const G=await secteur(),x=12.006,y=12.86;G.charge('photo').then(t=>{if(ici==='sommet'){E.fond={R:G,o:[x,y],a:t,lum:[1.0,1.08],trou:[x+.004,y+.004,x+.496,y+.496]};reveil()}},()=>0)}$$('.habit button')[0].textContent=k==='sommet'?'Photo récente':'Carte de 1950';$$('.habit button')[1].innerHTML=k==='sommet'?'Photo ancienne':'Photo<span class="lg">graphie</span> aérienne';OBST=null}
/* ---------- onglets ---------- */
const V={terrain:{cam:{x:9.25,y:8.5,z:2.45,d:25,az:170,el:22},h:17.5},
 coupe:{h:17},vue:{cam:{x:9.0,y:8.7,z:1.6,d:29,az:199,el:43}},batteries:{cam:{x:7.6,y:8.0,z:1.6,d:27,az:196,el:46},h:16},sommet:{cam:{x:.272,y:.262,z:3.1275,d:.175,az:28,el:14,g:1.45},h:10.5},sources:{cam:{x:9.6,y:8.9,z:1.9,d:27,az:215,el:30},h:18.5}};
const COTES={italie:V.sommet.cam,france:{x:.262,y:.243,z:3.112,d:.46,az:238,el:27}};
const COUPE={poet:{x:9.3,y:8.1,z:3.35,d:22.5,az:117,el:7},eyrette:{x:9.1,y:8.3,z:3.45,d:22.8,az:116,el:7}};
let pres=false;const vueCoupe=()=>{if(!pres)return COUPE[tir];const a=POS[tir],q=D.tirs[tir],u=.5*q.dob/q.D;return{x:mel(a.x,FORT[0],u),y:mel(a.y,FORT[1],u),z:(a.z+q.zob)/2000+.06,d:2.2+q.dob/900,az:COUPE[tir].az,el:5}};
const dePres=o=>{pres=o;$$('.pres').forEach(b=>{b.textContent=o?'Voir toute la coupe':'Voir la crête de près'})};
async function ouvre(k,o={}){const avant=onglet,poste=regard;if(regard)quitter();onglet=k;if(!o.garde)sel=null;$$('.onglets [role=tab]').forEach(b=>{const s=b.dataset.o===k;b.setAttribute('aria-selected',s);b.tabIndex=s?0:-1;if(s&&b.parentNode.scrollWidth>b.parentNode.clientWidth)b.parentNode.scrollTo({left:b.offsetLeft-40,behavior:calme?'auto':'smooth'})});$$('.volet>section').forEach(s=>{s.hidden=s.id!=='o-'+k});if(avant!==k){volet.scrollTop=0;if(empile()){const o=$('.onglets'),t=scrollY+$('.corps').getBoundingClientRect().top-o.offsetHeight-(parseFloat(getComputedStyle(o).top)||0);if(scrollY>t)scrollTo({top:t,behavior:'instant'})}}
 scene.dataset.o=k;$('.jour').hidden=k==='vue';OBST=null;ET.forEach(e=>{e.k=e.k0});$('.bulle').hidden=true;E.curseur=null;E.pieces=[];
 const icav=ici;try{await aller(k==='sommet'||(k==='recit'&&ETAPES[pas].ou)?'sommet':'secteur')}catch(e){console.error(e);panne();return}
 if(onglet!==k)return;E.pieces=ici==='sommet'?S.sommet.pieces:[S.secteur.tours];const v=V[k]||{},neuf=icav!==ici||o.debut||!!poste;
 if(k==='coupe'){if(avant!==k)dePres(false);ouvrir(tir,true);voler(vueCoupe())}else ouvrir(tir,false);
 vers('lampe',k==='vue'?1:0);if(k!=='recit')vers('brume',0);
 if(k==='recit')etape(pas,true,neuf);else{if(v.cam)voler(v.cam);if(v.h)heure(v.h)}reveil()}
/* ---------- récit du 21 juin ---------- */
const ETAPES=[{h:5.2,brume:1,cam:{x:10.6,y:10.6,z:2.0,d:19,az:196,el:20}},
 {h:10,brume:.12,cam:{x:9.7,y:8.6,z:2.9,d:23,az:172,el:12},tirs:[['poet',[12.10,12.93,2.96]]]},
 {h:15.5,brume:.18,cam:{x:9.0,y:8.0,z:2.6,d:23.5,az:150,el:15},tirs:[['poet'],['eyrette']]},
 {h:17.5,brume:0,ou:'sommet',nues:[5],arr:[1],cam:{x:.268,y:.246,z:3.136,d:.33,az:252,el:14}},
 {h:18,brume:0,ou:'sommet',nues:[5,2],arr:[0],cam:{x:.262,y:.262,z:3.134,d:.30,az:214,el:17}},
 {h:19,brume:0,cam:{x:9.6,y:8.9,z:1.9,d:24,az:203,el:21}}];
async function etape(i,force,neuf){i=borne(i,0,ETAPES.length-1);if(i===pas&&!force)return;pas=i;const e=ETAPES[i];$$('#o-recit .etape').forEach((d,j)=>{d.hidden=j!==i});$$('#o-recit .frise button').forEach((b,j)=>{b.setAttribute('aria-current',j===i?'step':'false')});$('#prec').disabled=i===0;$('#suiv').disabled=i===ETAPES.length-1;if(empile()&&!force&&$('#o-recit').getBoundingClientRect().top<0)montre($('#o-recit'),0);
 const lieu=e.ou||'secteur';if(ici!==lieu){try{await aller(lieu)}catch(x){console.error(x);panne();return}if(onglet!=='recit'||pas!==i)return}
 if(e.ou)debout(e.nues);else E.pieces=[S.secteur.tours];heure(e.h);vers('brume',e.brume);voler(e.cam);reveil()}
/* montrer un passage du texte : le volet défile sur ordinateur, la page défile sous la scène sur téléphone */
const volet=$('.volet'),empile=()=>getComputedStyle(volet).overflowY!=='auto';
function montre(e,marge=20){const mode=calme?'auto':'smooth';if(!empile()){const r=e.getBoundingClientRect(),q=volet.getBoundingClientRect();if(r.top<q.top||r.bottom>q.bottom-40)volet.scrollTo({top:volet.scrollTop+r.top-q.top-marge,behavior:mode});return}
 const q=getComputedStyle(scene),h=q.position==='sticky'?(parseFloat(q.top)||0)+scene.offsetHeight:(parseFloat(getComputedStyle($('.onglets')).top)||0)+$('.onglets').offsetHeight,r=e.getBoundingClientRect();if(r.top<h||r.bottom>innerHeight-30)scrollTo({top:Math.max(0,scrollY+r.top-h-marge),behavior:mode})}
/* ---------- choix d'une position ---------- */
function choisir(id,clic){const p=POS[id];if(/^[sr]-/.test(id)||regard)return;sel=sel===id&&!clic?null:id;$$('[data-pos]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.pos===sel));$$('.fiche').forEach(f=>{f.hidden=f.dataset.f!==sel});
 if(clic&&sel){const s=$('#o-'+onglet),b=s&&s.querySelector(`[data-pos="${id}"]`);if(b)montre(b)}
 if(sel&&onglet!=='coupe'){const c=id==='fort'?{x:FORT[0]-.3,y:FORT[1]-.5,z:2.8,d:8,az:212,el:20}:{x:p.x+.15,y:p.y+.35,z:p.z/1000+.05,d:onglet==='vue'?13:10,az:p.az||196,el:onglet==='vue'?38:31};voler(c)}else reveil()}
/* ---------- pointeur ---------- */
const ptr=new Map();let geste=null;
const pointe=e=>{const r=toile.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
toile.addEventListener('pointerdown',e=>{toile.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);geste={bouge:0,pan:e.button===2||e.shiftKey};T.delete('cam');if(ptr.size===2){const[a,b]=[...ptr.values()];geste.d=Math.hypot(a[0]-b[0],a[1]-b[1]);geste.m=[(a[0]+b[0])/2,(a[1]+b[1])/2]}});
toile.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p){if(e.pointerType==='mouse')sonde(e);return}const dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);geste.bouge+=Math.abs(dx)+Math.abs(dy);
 if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];zoom(geste.d/d);if(regard)tourne(m[0]-geste.m[0],m[1]-geste.m[1]);else glisse(m[0]-geste.m[0],m[1]-geste.m[1]);geste.d=d;geste.m=m}
 else if(geste.pan&&!regard)glisse(dx,dy);else tourne(dx,dy)
 $('.bulle').hidden=true;reveil()});
const leve=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(geste&&geste.bouge<6&&e.type==='pointerup')sonde(e,true);if(ptr.size===1){const v=[...ptr.values()][0];geste={bouge:99,pan:false}}};
toile.addEventListener('pointerup',leve);toile.addEventListener('pointercancel',leve);toile.addEventListener('contextmenu',e=>e.preventDefault());toile.addEventListener('pointerleave',()=>{if(!ptr.size){$('.bulle').hidden=true;if(E.curseur){E.curseur=null;reveil()}}});
function glisse(dx,dy){const c=E.cam,k=c.d*2*Math.tan(15*Math.PI/180)/toile.clientHeight,a=c.az*Math.PI/180,sx=-Math.cos(a),sy=Math.sin(a),fx=-Math.sin(a),fy=-Math.cos(a),s=1/Math.max(.25,Math.sin(c.el*Math.PI/180)),R=E.terrain;c.x=borne(c.x-dx*k*sx+dy*k*fx*s,0,R.T);c.y=borne(c.y-dx*k*sy+dy*k*fy*s,0,R.T)}
function zoom(f){if(regard)E.cam.fov=borne((E.cam.fov||30)*f,...REG[regard].bord);else E.cam.d=borne(E.cam.d*f,petit(),grand())}
function tourne(dx,dy){const c=E.cam;if(regard){const k=(c.fov||30)/toile.clientHeight;c.az=(c.az-dx*k*1.1+360)%360;c.el=borne(c.el-dy*k*1.1,...REG[regard].pente);tenir()}else{c.az=(c.az+dx*.28+360)%360;c.el=borne(c.el+dy*.22,3,88)}}
toile.addEventListener('wheel',e=>{e.preventDefault();T.delete('cam');const f=Math.exp(borne(e.deltaY*(e.deltaMode?20:1),-120,120)*.0016),c=E.cam,R=E.terrain,h=f<1&&!regard&&M.touche(R,...pointe(e));zoom(f);if(h){const k=(1-f)*.8;c.x=mel(c.x,h[0],k);c.y=mel(c.y,h[1],k);c.z=mel(c.z,h[2],k)}reveil()},{passive:false});
toile.addEventListener('keydown',e=>{const k={ArrowLeft:()=>tourne(-22,0),ArrowRight:()=>tourne(22,0),ArrowUp:()=>tourne(0,18),ArrowDown:()=>tourne(0,-18),'+':()=>zoom(.88),'=':()=>zoom(.88),'-':()=>zoom(1.14)}[e.key];if(k){e.preventDefault();T.delete('cam');k();reveil()}});
let attS=0;function sonde(e,clic){if(ici!=='secteur'||!E.terrain)return;const go=()=>{attS=0;const[u,v]=pointe(e),h=M.touche(E.terrain,u,v),b=$('.bulle');if(!h||(E.plan&&h[0]*E.plan[0]+h[1]*E.plan[1]>E.plan[2])){b.hidden=true;if(E.curseur){E.curseur=null;reveil()}return}if(onglet!=='vue'&&!clic){b.hidden=true;return}
  const d=Math.hypot(h[0]-FORT[0],h[1]-FORT[1])*1000,vu=E.terrain.vu(h[0],h[1]);b.innerHTML='';const s=document.createElement('b');s.textContent=nb(h[2]*1000)+' m';b.append(s,document.createElement('br'),`à ${km(d)} du fort`);if(onglet==='vue'){const i=document.createElement('em');i.className=vu?'vu':'ca';i.textContent=vu?'en vue de la batterie':'caché par le relief';b.append(document.createElement('br'),i)}
  b.hidden=false;const W=scene.clientWidth,x=u*toile.clientWidth,y=v*toile.clientHeight;b.style.left=borne(x+16,6,W-b.offsetWidth-6)+'px';b.style.top=borne(y-b.offsetHeight-12,6,toile.clientHeight-60)+'px';E.curseur=[h[0],h[1]];reveil()};if(clic)go();else if(!attS)attS=requestAnimationFrame(go)}
/* ---------- commandes ---------- */
const va=k=>{ouvre(k);try{history.replaceState(null,'','#'+k)}catch(e){}};
$$('.onglets [role=tab]').forEach((b,i,L)=>{b.addEventListener('click',()=>va(b.dataset.o));b.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=L[(i+d+L.length)%L.length];n.focus();va(n.dataset.o)}})});
$$('.habit button').forEach(b=>b.addEventListener('click',()=>habiller(b.dataset.k)));
$('#heure').addEventListener('input',e=>{T.delete('h');E.heure=+e.target.value;$('#hlu').textContent=hm(E.heure);e.target.setAttribute('aria-valuetext',hm(E.heure));reveil()});
const pasZoom=g=>()=>{let avant=1;T.delete('cam');anime('zo',280,f=>{const x=Math.pow(g,f);zoom(x/avant);avant=x})};$('#plus').addEventListener('click',pasZoom(.72));$('#moins').addEventListener('click',pasZoom(1.38));
$('#recentrer').addEventListener('click',()=>{sel=null;$$('.fiche').forEach(f=>f.hidden=true);$$('[data-pos]').forEach(b=>b.setAttribute('aria-expanded',false));if(regard){voler({...vueReg,...cible(vueReg),brut:1},GL,tenir);return}if(onglet==='coupe')dePres(false);voler(onglet==='coupe'?COUPE[tir]:onglet==='recit'?ETAPES[pas].cam:V[onglet].cam)});
$$('[data-pos]').forEach(b=>b.addEventListener('click',()=>{const o=b.getAttribute('aria-expanded')==='true';if(o){sel=null;$$('[data-pos]').forEach(x=>x.setAttribute('aria-expanded',false));$$('.fiche').forEach(f=>f.hidden=true);voler(V[onglet].cam)}else choisir(b.dataset.pos,true)}));
$$('[data-tir]').forEach(b=>b.addEventListener('click',()=>{tir=b.dataset.tir;$$('[data-tir]').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('[data-pour]').forEach(x=>{x.hidden=x.dataset.pour!==tir});reperes();ouvrir(tir,true);voler(vueCoupe())}));
$$('.pres').forEach(b=>b.addEventListener('click',()=>{dePres(!pres);voler(vueCoupe())}));
let enRoute=false;$$('.placer').forEach(b=>b.addEventListener('click',async()=>{if(enRoute)return;enRoute=true;const q=b.dataset.oeil===regard?null:b.dataset.oeil;try{if(q){attend(true);await S.secteur.charge('photo');if(REG[q].scene==='sommet')await(await sommet()).charge('ancienne');attend(false)}await couper(()=>placer(q))}catch(e){console.error(e);attend(false)}enRoute=false}));
$$('[data-cote]').forEach(b=>b.addEventListener('click',()=>{$$('[data-cote]').forEach(x=>x.setAttribute('aria-pressed',x===b));V.sommet.cam=COTES[b.dataset.cote];voler(V.sommet.cam)}));
$('#prec').addEventListener('click',()=>etape(pas-1));$('#suiv').addEventListener('click',()=>etape(pas+1));$$('#o-recit .frise button').forEach((b,i)=>b.addEventListener('click',()=>etape(i,true)));
$$('[data-va]').forEach(b=>b.addEventListener('click',()=>va(b.dataset.va)));
$$('[data-src]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const i=a.dataset.src;va('sources');const l=$('#s'+i);$$('.src li').forEach(x=>x.classList.toggle('vise',x===l));requestAnimationFrame(()=>montre(l))}));
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(/^\w+$/.test(h)&&h!==onglet&&$('#o-'+h))ouvre(h)});
new ResizeObserver(()=>{OBST=null;ET.forEach(e=>{e.l=0});reveil()}).observe(scene);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{OBST=null;ET.forEach(e=>{e.l=0});reveil()});
toile.addEventListener('webglcontextlost',e=>{e.preventDefault();panne('Le dessin en relief s’est interrompu. Rechargez la page pour le relancer.')});
/* ---------- départ ---------- */
(async()=>{if(!M){panne();return}
 const z=(x,y)=>S.secteur.alt(x,y);
 try{await secteur()}catch(e){console.error(e);panne();return}
 etiquette('fort',[FORT[0],FORT[1],z(FORT[0],FORT[1])+.02],'Batterie du Chaberton','it',0,'terrain recit coupe vue batteries sources');
 const P={eyrette:['fr',1,'terrain recit coupe vue batteries'],poet:['fr',1,'terrain recit coupe vue batteries'],miguet:['ob',3,'terrain recit vue'],janus:['ob',2,'terrain recit vue batteries'],tetes:['an',4,'terrain recit vue'],olive:['fr',5,'terrain vue batteries'],seyte:['ob',9,'batteries']};
 for(const p of D.pos){const q=P[p.k]||['fr',6+(p.ap?2:0),'batteries vue'];const e=etiquette(p.k,[p.x,p.y,Math.max(p.z/1000,z(p.x,p.y))+.006],{miguet:'Observatoire de l’Infernet',janus:'Le Janus',poet155:'Pièces de 155'}[p.k]||p.n,q[0],q[1],q[2]);if(p.k==='poet'||p.k==='eyrette'){e.si=()=>onglet!=='coupe'||tir===p.k;e.k0=p.k==='poet'?3:4}}
 reperes(); ici='';regle();const h=location.hash.slice(1);await ouvre(/^\w+$/.test(h)&&$('#o-'+h)?h:'terrain',{debut:1});document.documentElement.dataset.pret=1})();
window.__relief={M,E,tenir,tourne,ouvre,etape,choisir,habiller,T,S,peint,POS,get ici(){return ici}};
