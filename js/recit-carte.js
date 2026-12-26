/* Récit suivi par la carte : elle se déplace avec la lecture. Fond : IGN, carte au 1/50 000, série 1950. */
(()=>{
const R=$('.recit.suivi');if(!R)return;
const PAS=$$('.pas',R),LX=JSON.parse($('#lieux-recit').textContent);
/* photographies dans le texte : agrandir au clic */
$$('.pas figure img',R).forEach(im=>im.onclick=()=>{SERIE=null;agrandir({src:im.getAttribute('src'),alt:im.alt,w:+im.getAttribute('width'),h:+im.getAttribute('height'),leg:$('figcaption',im.parentElement).innerHTML})});
/* avant et après : agrandir, avec passage d'une photographie à l'autre */
{const PM=Object.fromEntries((window.PHOTOS||[]).map(p=>[p.s,p]));$$('.avap .im[data-ph]').forEach(b=>b.onclick=()=>serie(b.dataset.ph.split(' ').map(s=>PM[s]).filter(Boolean),+b.dataset.i))}
/* aller à un passage, depuis les numéros du début du chapitre ou depuis une adresse */
const haut=p=>scrollY+p.getBoundingClientRect().top-(GRAND()?innerHeight*.26:innerHeight*.42+76);
const va=(p,b)=>scrollTo({top:haut(p),behavior:b||calmeR()});
$$('.lieuxp [data-v]').forEach(b=>b.onclick=()=>va($('[data-lieu~="'+b.dataset.v+'"]')));
{const h=location.hash.slice(1),p=h&&document.getElementById(h);if(p&&p.classList.contains('pas'))addEventListener('load',()=>va(p,'instant'))}
const T=$('#mapv');
if(!window.L){T.innerHTML='<p style="padding:70px 22px">La carte n’a pas pu être chargée. Rechargez la page ou ouvrez la <a href="carte.html">carte complète</a>.</p>'}

const COUL={a:'#9e2a23',i:'#2c4a7c',p:'#3f6b4a',b:'#6b645c',f:'#8a6d3b',c:'#b3560f',r:'#1f6f78',t:'#5d4a86',v:'#2f2822'},
 NOM={a:'Ouvrage d’artillerie',i:'Ouvrage d’infanterie',p:'Avant-poste ou point d’appui',b:'Abri ou observatoire',f:'Fort ou batterie d’avant 1914',c:'Téléphérique militaire',r:'Artillerie sur voie ferrée',t:'Fort italien'},
 COURT=[['a','Artillerie'],['i','Infanterie'],['p','Avant-postes'],['f','Forts anciens'],['t','Forts italiens'],['c','Téléphériques'],['r','Canons sur rails'],['b','Abris']],ORDRE='tcrfbpia';
const VIDE='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const MK={},ZN=LX.zone,actif=new Set(ORDRE);let M=null,CI,pas=-1,minut=0,premiere=true;
const lieux=i=>PAS[i].dataset.l.split(' ').map(k=>({k,...LX[k]}));

function carte(){
 const it=L.GridLayer.prototype._initTile;L.GridLayer.include({_initTile(t){it.call(this,t);const s=this.getTileSize();t.style.width=s.x+1+'px';t.style.height=s.y+1+'px'}});
 M=L.map(T,{minZoom:LX.min||10,maxZoom:15.5,zoomSnap:.25,zoomDelta:.5,wheelPxPerZoomLevel:110,scrollWheelZoom:false,zoomControl:false,maxBounds:[[ZN[0],ZN[1]],[ZN[2],ZN[3]]],maxBoundsViscosity:.7}).setView([(ZN[0]+ZN[2])/2,(ZN[1]+ZN[3])/2],LX.min||10);
 L.control.zoom({position:'bottomright',zoomInTitle:'Agrandir',zoomOutTitle:'Réduire'}).addTo(M);M.attributionControl.setPrefix(false);
 /* fond : une couche générale, puis une couche par niveau de détail. Seuls les morceaux de carte qui existent sont demandés.
    Sur un écran à haute définition, le détail vient du niveau supérieur : le dessin est deux fois plus net. */
 const F=LX.fond,PQ={},IX=Array.isArray(F.i)?new Set(F.i):F.i,net=F.h&&devicePixelRatio>1.4&&!(navigator.connection&&navigator.connection.saveData),
  paquet=n=>PQ[n]=PQ[n]||fetch(F.p[n]).then(r=>{if(!r.ok)throw r.status;return r.json()}).catch(e=>{PQ[n]=null;throw e}),
  morceau=async k=>{if(!F.p)return IX.has(k)?F.d+k+'.webp':VIDE;const n=IX[k];if(n===undefined)return VIDE;try{return'data:image/webp;base64,'+(await paquet(n))[k]}catch(e){return VIDE}},
  Fond=L.GridLayer.extend({createTile(c,fini){const i=document.createElement('img');i.alt='';i.onload=()=>fini(null,i);i.onerror=()=>{i.src=VIDE};morceau((c.z-Math.log2(this.getTileSize().x/256))+'_'+c.x+'_'+c.y).then(s=>i.src=s);return i}}),
  couche=(n,t,o)=>new Fond({tileSize:t,maxZoom:16,maxNativeZoom:n,attribution:'Fond : IGN, carte au 1/50 000, série 1950, couleurs adoucies',...o}).addTo(M);
 couche(F.n[0],F.t,{minNativeZoom:F.n[0]});
 (net?F.n:F.n.slice(1)).forEach(n=>couche(n,net?F.t/2:F.t,{minZoom:n,updateWhenZooming:!net}));
 CI=L.layerGroup().addTo(M);
 OUVRAGES.filter(o=>LX.secteurs?LX.secteurs.includes(o.s):o.a>ZN[0]&&o.a<ZN[2]&&o.o>ZN[1]&&o.o<ZN[3]).sort((a,b)=>ORDRE.indexOf(a.t)-ORDRE.indexOf(b.t)).forEach(o=>{const d=LX.deplace&&LX.deplace[o.i];if(d)[o.a,o.o]=d;
  const t='a'===o.t?20:'ipft'.includes(o.t)?17:15,m=L.marker([o.a,o.o],{icon:L.divIcon({className:'mk',iconSize:[t,t],html:'<div class="mq" style="background:'+COUL[o.t]+'"></div>'}),title:o.n.replace(/<[^>]+>/g,''),alt:o.n,zIndexOffset:ORDRE.indexOf(o.t)*40,riseOnHover:true});
  m.bindPopup(()=>'<div class="pop">'+(o.p?'<div class="pv">'+VIGNETTE(o.p)+'</div>':'')+'<h4>'+o.n+'</h4><small>'+NOM[o.t]+'. '+o.c+'.</small>'+(o.x?'<p style="margin-top:7px"><b>Juin 1940.</b> '+o.x+'</p>':'')+'<p class="f"><a class="o" href="ouvrages.html#'+o.i+'">Voir la fiche</a></p></div>',{maxWidth:300,minWidth:240,autoPanPaddingTopLeft:[18,52],autoPanPaddingBottomRight:[18,18]});
  m.rayon=t/2;m.o=o;if(o.l)m.ligne=L.layerGroup([L.polyline(o.l,{color:'#fff',weight:6,opacity:.85,interactive:false}),L.polyline(o.l,{color:COUL.c,weight:2.6,interactive:false})]);MK[o.i]=m});
 COURT.filter(([k])=>Object.values(MK).filter(m=>m.o.t===k).length>(k==='b')).forEach(([k,n])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.title=NOM[k];b.style.setProperty('--c',COUL[k]);b.setAttribute('aria-pressed','true');b.onclick=()=>{actif.has(k)?actif.delete(k):actif.add(k);b.setAttribute('aria-pressed',actif.has(k));voir()};$('#themes').append(b)});
 M.on('click',()=>M.scrollWheelZoom.enable());M.on('mouseout',()=>M.scrollWheelZoom.disable());
 let z0=null;M.on('zoomend',()=>{if(pas>=0&&M.getZoom()!==z0){z0=M.getZoom();etiquettes(M.getCenter(),z0)}});voir()}
function voir(){const v=pas<0?[]:lieux(pas).map(l=>l.o);Object.values(MK).forEach(m=>{const ok=actif.has(m.o.t)||v.includes(m.o.i);ok?m.addTo(M):m.remove();if(m.ligne)ok?m.ligne.addTo(M):m.ligne.remove();
 const e=ok&&m.getElement();if(e){e.classList.toggle('vif',v.includes(m.o.i));e.classList.toggle('pale',pas>=0&&!v.includes(m.o.i));m.setZIndexOffset(v.includes(m.o.i)?700:ORDRE.indexOf(m.o.t)*40)}})}

/* noms des lieux : chacun cherche la place où il ne cache ni un autre nom, ni un point, ni un bouton */
const mes=document.createElement('span');mes.className='nl';mes.style.cssText='position:absolute;left:0;top:0;visibility:hidden';
const pt=l=>l.o?[MK[l.o].o.a,MK[l.o].o.o]:l.p,typ=l=>l.t||(l.o?MK[l.o].o.t:'v');
function etiquettes(c,z){if(!M||pas<0)return;const W=M.getSize(),o=M.project(c,z).subtract(W.divideBy(2)),cd=T.getBoundingClientRect();T.append(mes);
 const E=lieux(pas).map(l=>{const q=M.project(pt(l),z).subtract(o),r=(l.o?MK[l.o].rayon+3:8)+5,g=r*.72;mes.textContent=l.n;const w=mes.offsetWidth+1,h=mes.offsetHeight;
  return{l,q,w,h,k:0,C:[[r,-h/2],[-r-w,-h/2],[-w/2,-r-h],[-w/2,r],[g,-g-h],[-g-w,-g-h],[g,g],[-g-w,g],[-g,-r-h],[g-w,-r-h],[-g,r],[g-w,r]].map(([x,y])=>[q.x+x,q.y+y,w,h])}});mes.remove();
 const B=[$('#themes'),$('.toute'),$('.leaflet-control-zoom',T)].filter(e=>e&&e.offsetWidth).map(e=>{const b=e.getBoundingClientRect();return[b.left-cd.left-4,b.top-cd.top-4,b.width+8,b.height+8]});
 const X=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])),dans=a=>X(a,[5,5,W.x-10,W.y-10]);
 const prix=(e,k)=>{const a=e.C[k];let s=k*16+(a[2]*a[3]-dans(a))*5;E.forEach(f=>{if(f!==e)s+=X([a[0]-3,a[1]-2,a[2]+6,a[3]+4],f.C[f.k])*5+X(a,[f.q.x-12,f.q.y-12,24,24])*4});B.forEach(b=>s+=X(a,b)*5);return s};
 /* plusieurs départs, la meilleure disposition est gardée */
 let mieux=1e9,ks=[];for(let d=0;d<12&&mieux>E.length*130;d++){E.forEach((e,i)=>e.k=d?(d*5+i*7)%12:0);
  for(let n=0;n<8;n++){let ch=false;E.forEach(e=>{let m=prix(e,e.k),j=e.k;e.C.forEach((_,k)=>{const s=prix(e,k);if(s<m-.5){m=s;j=k}});if(j!==e.k){e.k=j;ch=true}});if(!ch)break}
  const t=E.reduce((s,e)=>s+prix(e,e.k),0);if(t<mieux-.5){mieux=t;ks=E.map(e=>e.k)}}
 E.forEach((e,i)=>e.k=ks[i]);
 CI.clearLayers();const TR=PAS[pas].dataset.tir;if(TR){const[a,b]=TR.split(' ').map(k=>pt(LX[k]));L.polyline([a,b],{color:'#fff',weight:6,opacity:.8,interactive:false}).addTo(CI);L.polyline([a,b],{color:COUL.a,weight:3,dashArray:'9 8',interactive:false}).addTo(CI)}
 E.forEach(e=>{const a=e.C[e.k],f=pt(e.l);if(!e.l.o)L.marker(f,{interactive:false,keyboard:false,zIndexOffset:650,icon:L.divIcon({className:'',iconSize:[15,15],html:'<div class="pv0" style="--c:'+COUL[typ(e.l)]+'"></div>'})}).addTo(CI);
  L.marker(f,{interactive:false,keyboard:false,zIndexOffset:900,icon:L.divIcon({className:'',iconSize:[e.w,e.h],iconAnchor:[e.q.x-a[0],e.q.y-a[1]],html:'<span class="nl" style="--c:'+COUL[typ(e.l)]+'">'+e.l.n+'</span>'})}).addTo(CI)})}

/* la carte suit le passage en cours de lecture */
function aller(anime){const L_=lieux(pas),b=L.latLngBounds(L_.map(pt)),g=GRAND(),h=$('#themes').offsetHeight,m=M.getSize().x<650?64:92,v=M._getBoundsCenterZoom(b,{paddingTopLeft:g?[m,h+44]:[44,50],paddingBottomRight:g?[m,56]:[58,30],maxZoom:+PAS[pas].dataset.z});
 M.closePopup();voir();etiquettes(v.center,v.zoom);anime&&calmeR()!=='instant'?M.flyTo(v.center,v.zoom,{duration:1.25}):M.setView(v.center,v.zoom,{animate:false})}
function suivre(i,force){if(i===pas&&!force)return;pas=i;PAS.forEach((p,k)=>p.classList.toggle('ici',k===i));if(!M)return;clearTimeout(minut);if(premiere){premiere=false;aller(false)}else minut=setTimeout(()=>aller(true),force?0:130)}
PAS.forEach((p,i)=>{const b=$('.ou',p);b.title='Montrer sur la carte';b.onclick=()=>{va(p);suivre(i,true)}});
let att=0;const lire=()=>{att=0;const g=GRAND(),c=$('.cote',R).getBoundingClientRect(),l=g?innerHeight*.45:c.bottom+(innerHeight-c.bottom)*.42;let n=0;PAS.forEach((p,i)=>{if(p.getBoundingClientRect().top<=l)n=i});suivre(n)};
addEventListener('scroll',()=>{if(!att)att=requestAnimationFrame(lire)},{passive:true});
let rt=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(M){M.invalidateSize({pan:false});if(pas>=0)aller(false)}lire()},120)});
if(window.L)carte();lire();
})();
