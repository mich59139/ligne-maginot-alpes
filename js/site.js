/* La ligne Maginot des Alpes : fonctions communes aux pages du site. */
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const GRAND=()=>innerWidth>860;
const net=s=>s.replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[‑’'\-.,;:()«»]/g,' ').replace(/\s+/g,' ').trim();
const nombre=n=>n.toLocaleString('fr-FR');
const DOS=window.DOSSIER||'photos/';   // dossier des grandes images
const grande=window.GRANDE||(s=>DOS+s+'.webp');   // adresse d'une grande image, ou promesse de cette adresse
const garde={mettre(v){try{sessionStorage.setItem('recherche',v)}catch(e){}},prendre(){try{const v=sessionStorage.getItem('recherche');sessionStorage.removeItem('recherche');return v||''}catch(e){return''}}};

/* menu principal : volet des chapitres, menu déroulant sur téléphone */
{const M=$('.mn'),mb=$('.mb'),S=$('.sous'),f=$('.fl2'),ferme=()=>{S.classList.remove('ouv');f.setAttribute('aria-expanded',false)};
 mb.onclick=()=>mb.setAttribute('aria-expanded',M.classList.toggle('ouv'));
 f.onclick=()=>f.setAttribute('aria-expanded',S.classList.toggle('ouv'));
 document.addEventListener('click',e=>{if(!S.contains(e.target))ferme();if(!M.contains(e.target)){M.classList.remove('ouv');mb.setAttribute('aria-expanded',false)}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){ferme();M.classList.remove('ouv')}})}

/* recherche dans tout le site */
{const F=$('.chr'),q=$('input',F),U=$('ul',F);let K=null;
 const cherche=()=>{const m=net(q.value).split(' ').filter(Boolean);if(!m.length||net(q.value).length<2){U.hidden=true;return[]}
  K=K||(window.INDEX||[]).map(o=>[net(o[0]),net(o[0]+' '+o[1]),o]);
  const R=K.filter(k=>m.every(x=>k[1].includes(x))).map(k=>[(m.every(x=>k[0].includes(x))?0:4)+(k[0].startsWith(m[0])||k[0].split(' ').some(w=>w.startsWith(m[0]))?0:1),k[2]]).sort((a,b)=>a[0]-b[0]).slice(0,12).map(r=>r[1]);
  U.textContent='';R.forEach(o=>{const l=document.createElement('li'),a=document.createElement('a'),s=document.createElement('small');a.href=o[2];a.textContent=o[0];s.textContent=o[1];a.append(s);l.append(a);U.append(l)});
  if(!R.length){const l=document.createElement('li');l.className='rien';l.textContent='Aucun résultat. Essayez un mot plus court.';U.append(l)}
  U.hidden=false;return R};
 q.addEventListener('input',cherche);q.addEventListener('focus',cherche);
 F.addEventListener('submit',e=>{const a=$('a',U);e.preventDefault();if(!U.hidden&&a){location.href=a.href;U.hidden=true}});
 F.addEventListener('keydown',e=>{const A=$$('a',U),i=A.indexOf(document.activeElement);if(e.key==='ArrowDown'&&A.length){e.preventDefault();A[Math.min(i+1,A.length-1)].focus()}else if(e.key==='ArrowUp'&&i>=0){e.preventDefault();i?A[i-1].focus():q.focus()}else if(e.key==='Escape')U.hidden=true});
 document.addEventListener('click',e=>{if(!F.contains(e.target)||e.target.closest('.chr li a'))U.hidden=true})}

/* sommaire du chapitre et renvois vers les notes */
{const S=$('.somm .large');if(S)$$('main [data-t]').forEach(b=>{const e=document.createElement('button');e.type='button';e.textContent=b.dataset.t.replace(/'/g,'’');e.onclick=()=>b.scrollIntoView();S.append(e)})}
$$('sup a[data-n]').forEach(a=>a.onclick=e=>{e.preventDefault();const li=$('ol.notes').children[a.dataset.n-1];$$('.vu').forEach(x=>x.classList.remove('vu'));li.classList.add('vu');li.scrollIntoView({block:'center'})});

/* photographie agrandie, seule ou dans une série */
const LP=$('#loupe');let SERIE=null;
const leg=p=>p.c+'<span class="credit">'+p.k+'</span>';
let TOUR=0;
function agrandir(o){const i=$('img',LP),t=++TOUR;i.style.aspectRatio=o.w+'/'+o.h;if(typeof o.src==='string')i.src=o.src;else{i.removeAttribute('src');o.src.then(u=>{if(t===TOUR)i.src=u}).catch(()=>{if(t===TOUR)$('div',LP).insertAdjacentHTML('afterbegin','<b>Cette photographie n’a pas pu être chargée.</b> ')})}i.alt=o.alt;i.style.width=Math.min(o.w*1.25,innerWidth*.94,(innerHeight*.94-(SERIE?150:100))*o.w/o.h)+'px';$('div',LP).innerHTML=o.leg;const n=$('.nv',LP);n.hidden=!SERIE||SERIE.L.length<2;
 if(SERIE){$('span',n).textContent=nombre(SERIE.i+1)+' sur '+nombre(SERIE.L.length);const b=$$('button',n);b[0].disabled=!SERIE.i;b[1].disabled=SERIE.i===SERIE.L.length-1}
 if(!LP.open)LP.showModal();LP.scrollTo(0,0)}
function serie(L,i){SERIE={L,i};const p=L[i];agrandir({src:grande(p.s),alt:p.a,w:p.w,h:p.h,leg:leg(p)})}
if(LP){const pas=d=>{if(SERIE&&SERIE.L[SERIE.i+d])serie(SERIE.L,SERIE.i+d)},b=$$('.nv button',LP);b[0].onclick=()=>pas(-1);b[1].onclick=()=>pas(1);
 LP.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')pas(-1);if(e.key==='ArrowRight')pas(1)});
 LP.addEventListener('click',e=>{if(e.target===LP||e.target.closest('.fer'))LP.close()})}

/* récits en photographies : l'image suit la lecture */
const calmeR=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';
function album(S){const q=s=>$(s,S),PH=$$('.pas',S),FG=[],QF=[];let pf=-1,ap=0;const A={PH,pp:-1};
 const voir=o=>{SERIE=null;agrandir({src:o.im.getAttribute('src'),alt:o.im.alt,w:o.w,h:o.h,leg:$('figcaption',o.f).innerHTML})};
 PH.forEach((p,i)=>{const f=$('figure',p);if(f){const im=$('img',f);FG.push({i,f,im,w:+im.getAttribute('width'),h:+im.getAttribute('height')})}QF.push(Math.max(0,FG.length-1));$('.ou',p).onclick=()=>A.va(i)});
 FG.forEach(o=>{const c=document.createElement('img');c.alt='';c.style.maxWidth='min(100%,'+Math.round(o.w*1.35+60)+'px)';o.c=c;q('.vues').append(c);o.im.onclick=()=>voir(o)});
 A.va=i=>scrollTo({top:scrollY+PH[i].getBoundingClientRect().top-(GRAND()?innerHeight*.3:80),behavior:calmeR()});
 const montre=n=>{if(n===pf)return;pf=n;FG.forEach((o,k)=>{if(Math.abs(k-n)<2&&!o.c.src)o.c.src=o.im.getAttribute('src');o.c.classList.toggle('on',k===n)});q('.phl').innerHTML=$('figcaption',FG[n].f).innerHTML;q('.phn').textContent=(n+1)+' sur '+FG.length;q('.pha').disabled=!n;q('.phb').disabled=n===FG.length-1};
 A.lire=()=>{ap=0;const l=innerHeight*(GRAND()?.45:.5);let n=0;PH.forEach((p,i)=>{if(p.getBoundingClientRect().top<=l)n=i});if(n!==A.pp){A.pp=n;PH.forEach((p,k)=>p.classList.toggle('ici',k===n))}if(GRAND())montre(QF[n])};
 addEventListener('scroll',()=>{if(!ap)ap=requestAnimationFrame(A.lire)},{passive:true});addEventListener('resize',A.lire);
 q('.pha').onclick=()=>A.va(FG[pf-1].i);q('.phb').onclick=()=>A.va(FG[pf+1].i);q('.vues').onclick=()=>voir(FG[pf]);A.lire();return A}
const AL=$$('.recit.photos').map(album);   // un chapitre peut avoir deux récits, avant et après la carte des lieux
if(AL.length){$$('.lieuxp [data-v]').forEach(b=>b.onclick=()=>{const p=$('[data-lieu~="'+b.dataset.v+'"]'),a=AL.find(a=>a.PH.includes(p));a.va(a.PH.indexOf(p))});
 const h=location.hash.slice(1),p=h&&document.getElementById(h);if(p&&p.classList.contains('pas'))addEventListener('load',()=>scrollTo({top:scrollY+p.getBoundingClientRect().top-(GRAND()?innerHeight*.3:80),behavior:'instant'}))}
{const g=$('.plgw');if(g&&g.scrollWidth>g.clientWidth){const X=$$('.pl2',g).map(b=>b.offsetLeft).sort((a,b)=>a-b);g.scrollLeft=(X[0]+X[X.length-1])/2-g.clientWidth/2}}

/* accueil : juin 1940, jour par jour */
{const T=$$('.jj button');T.forEach((b,i)=>{b.tabIndex=b.getAttribute('aria-selected')==='true'?0:-1;b.onclick=()=>{T.forEach(x=>{const s=x===b;x.setAttribute('aria-selected',s);x.tabIndex=s?0:-1;$('#'+x.getAttribute('aria-controls')).hidden=!s})};
 b.onkeydown=e=>{const n=T[i+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)];if(n&&n!==b){e.preventDefault();n.focus();n.click()}}})}

/* formulaires qui mènent à une autre page */
$$('form[data-vers]').forEach(f=>f.onsubmit=e=>{e.preventDefault();garde.mettre($('input',f).value);location.href=f.dataset.vers});

/* listes filtrées : ouvrages et noms */
function liste({q,sel,L,cpt,un,des,vide}){const I=$(q),S=sel.map(([s,k])=>[$(s),k]),A=$$('article',$(L)),P=new URLSearchParams(location.search);
 const lit=()=>{const m=net(I.value).split(' ').filter(Boolean);let n=0;A.forEach(a=>{const ok=m.every(x=>a.dataset.k.includes(x))&&S.every(([s,k])=>!s.value||a.dataset[k]===s.value);a.hidden=!ok;n+=ok});$(cpt).textContent=n?nombre(n)+' '+(n>1?des:un):vide};
 I.value=P.get('q')||garde.prendre();[I,...S.map(s=>s[0])].forEach(e=>e.addEventListener('input',lit));if(I.value)lit();
 const cible=()=>{const e=document.getElementById(location.hash.slice(1));if(!e||!$(L).contains(e))return;if(e.hidden){I.value='';S.forEach(([s])=>s.value='');lit()}e.scrollIntoView({block:'start',behavior:'instant'})};
 addEventListener('hashchange',cible);if(location.hash)addEventListener('load',cible)}
if($('#ol')){liste({q:'#oq',sel:[['#os','s'],['#ot','t']],L:'#ol',cpt:'#oc',un:'fiche',des:'fiches',vide:'Aucune fiche ne correspond. Essayez un mot plus court ou un autre secteur.'}),PM=Object.fromEntries((window.PHOTOS||[]).map(p=>[p.s,p]));
 $$('.im[data-ph]').forEach(b=>b.onclick=()=>serie(b.dataset.ph.split(' ').map(s=>PM[s]).filter(Boolean),0));}
/* les hommes : trois classements (alphabet, unité, ouvrage) et des filtres communs */
if($('#hl')){const H=$('#hl'),A=$$('article',H),I=$('#hq'),F=[['#hs','s'],['#hu','u'],['#ho','o'],['#hm','m']].map(([s,k])=>[$(s),k]),T=$$('.tri button'),SO=$('#hso'),C=window.CLASSES;let vue='',G=[],D=[];
 A.forEach((a,i)=>a.rang=i);
 const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.innerHTML=x;return e},noms=n=>nombre(n)+(n>1?' noms':' nom');
 const V={alphabet:{k:'l',note:'',f:[['','',[...new Set(A.map(a=>a.dataset.l))].map(l=>[l,l,l,'',''])]]},
  unite:{k:'u',t:'Sommaire des unités',note:'Dans chaque unité, les noms suivent l’ordre des grades, puis l’alphabet.',f:C.unite},
  ouvrage:{k:'o',t:'Sommaire des ouvrages',note:'Les ouvrages se suivent du nord au sud. Dans chacun, les noms suivent l’ordre des grades, puis l’alphabet.',f:C.ouvrage}};
 const lit=()=>{const m=net(I.value).split(' ').filter(Boolean);let n=0;A.forEach(a=>{a.hidden=!(m.every(x=>a.dataset.k.includes(x))&&F.every(([s,k])=>!s.value||a.dataset[k]===s.value));n+=!a.hidden});
  G.forEach(g=>{const q=g.A.filter(a=>!a.hidden).length;g.e.hidden=g.b.hidden=!q;g.c.textContent=vue==='alphabet'?'':noms(q);if(g.q)g.q.textContent=q});D.forEach(d=>{const v=d.G.some(g=>!g.e.hidden);d.e.hidden=!v;if(d.s)d.s.hidden=!v});
  SO.hidden=!n;$('#hc').textContent=n?noms(n)+(V[vue].note?'. '+V[vue].note:''):'Aucun nom ne correspond. Essayez une orthographe plus courte ou une unité.'};
 const classer=v=>{if(v===vue)return;vue=v;const P=V[v],az=v==='alphabet';T.forEach(b=>{const s=b.id==='v-'+v;b.setAttribute('aria-selected',s);b.tabIndex=s?0:-1;if(s)H.setAttribute('aria-labelledby',b.id)});
  G=[];D=[];const par={};A.forEach(a=>(par[a.dataset[P.k]]=par[a.dataset[P.k]]||[]).push(a));const page=document.createDocumentFragment(),som=az?el('div','let'):el('details','som'),co=az?som:el('div','co');
  if(!az){som.append(el('summary','',P.t),co);som.open=GRAND()}
  P.f.forEach(([t,d,g])=>{const f=el('section','fa'),o={e:f,G:[]};let ul=co;if(t)f.append(el('h2','',t));if(d)f.append(el('p','',d));if(!az){o.s=el('div');ul=el('ul');o.s.append(el('h3','',t),ul);co.append(o.s)}
   g.forEach(([i,n,c,x,u])=>{const L=par[i];if(!L)return;if(!az)L.sort((a,b)=>a.dataset.g-b.dataset.g||a.rang-b.rang);
    const e=el('section',az?'gp lt':'gp'),h=el('header'),cp=el('span'),r=el('div','res h'),b=el('button','',az?c:'<span>'+c+'</span>'),q=az?null:el('i');h.append(el('h3','',n),cp);if(u){const l=el('a','','Voir la fiche');l.href=u;h.append(l)}
    e.append(h);if(x)e.append(el('p','',x));r.append(...L);e.append(r);f.append(e);b.type='button';b.onclick=()=>e.scrollIntoView();if(q)b.append(q);if(az){b.setAttribute('aria-label','Aller à la lettre '+n);ul.append(b)}else{const li=el('li');li.append(b);ul.append(li)}
    const z={A:L,e,b:az?b:b.parentElement,c:cp,q};G.push(z);o.G.push(z)});page.append(f);D.push(o)});
  H.className='v-'+v;H.replaceChildren(page);SO.replaceChildren(som);lit()};
 T.forEach((b,i)=>{b.onclick=()=>classer(b.id.slice(2));b.onkeydown=e=>{const n=T[i+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)];if(n&&n!==b){e.preventDefault();n.focus();n.click()}}});
 const vide=()=>{I.value='';F.forEach(([s])=>s.value='')};
 // adresses utiles : #par-unite, #par-ouvrage, #unite-…, #ouvrage-janus, ou l'identifiant d'un homme
 const adresse=()=>{const h=decodeURIComponent(location.hash.slice(1)),m=h.match(/^(unite|ouvrage)-(.+)/),p=h.match(/^par-(unite|ouvrage)$/);
  if(m){vide();$(m[1]==='unite'?'#hu':'#ho').value=m[2];classer(m[1]);lit();return}if(p){classer(p[1]);return}
  const e=h&&document.getElementById(h);if(e&&H.contains(e)){if(e.hidden){vide();lit()}e.scrollIntoView({block:'start',behavior:'instant'})}};
 I.value=new URLSearchParams(location.search).get('q')||garde.prendre();[I,...F.map(f=>f[0])].forEach(e=>e.addEventListener('input',lit));classer('alphabet');adresse();addEventListener('hashchange',adresse);if(location.hash)addEventListener('load',adresse);
 // bouton de retour, visible dès que les onglets sont sortis de l'écran
 const R=el('button','haut','Haut de la liste');R.type='button';R.hidden=true;R.onclick=()=>$('.tri').scrollIntoView();document.body.append(R);new IntersectionObserver(E=>R.hidden=E[0].isIntersecting||E[0].boundingClientRect.top>0).observe($('.tri'))}

/* galerie */
if($('#pg')){const G=$('#pg'),B=$('#pp'),PAS=48;let V=[],n=0;
 const suite=()=>{V.slice(n,n+PAS).forEach((p,k)=>{const f=document.createElement('figure'),b=document.createElement('button'),c=document.createElement('figcaption'),j=n+k;b.type='button';b.setAttribute('aria-label','Agrandir : '+p.a);b.innerHTML=VIGNETTE(p.s);b.onclick=()=>serie(V,j);c.innerHTML=p.c+'<small>'+p.k.replace(/\.$/,'')+'</small>';f.append(b,c);G.append(f)});n=Math.min(n+PAS,V.length);B.hidden=n>=V.length};
 const tq=p=>p.q||(p.q=net((p.c+' '+p.k).replace(/<[^>]+>/g,' ')));const lit=()=>{const r=$('#pr').value,t=$('#pt').value,m=net($('#pq').value).split(' ').filter(Boolean);V=PHOTOS.filter(p=>(!r||p.r===r)&&(!t||p.t===t)&&m.every(x=>tq(p).includes(x)));n=0;G.textContent='';suite();$('#pc').textContent=V.length?nombre(V.length)+(V.length>1?' images':' image'):'Aucune image ne correspond à ces choix.'};
 $('#pq').value=new URLSearchParams(location.search).get('q')||'';['#pq','#pr','#pt'].forEach(s=>$(s).addEventListener('input',lit));B.onclick=suite;lit()}
/* page à onglets : un panneau visible à la fois, l'adresse le retient */
if($('.tri[data-pan]')){const T=$$('.tri button'),P=$$('.pan'),v=id=>{T.forEach(b=>{const o=b.getAttribute('aria-controls')===id;b.setAttribute('aria-selected',o);b.tabIndex=o?0:-1});P.forEach(p=>p.hidden=p.id!==id)};
 T.forEach((b,i)=>{b.onclick=()=>{const id=b.getAttribute('aria-controls');v(id);try{history.replaceState(null,'','#'+id)}catch(e){}};b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=T[(i+d+T.length)%T.length];n.focus();n.click()}}});
 const ad=()=>{const h=decodeURIComponent(location.hash.slice(1)),e=h&&document.getElementById(h),p=e&&e.closest('.pan');v(p?p.id:P[0].id);if(e&&p)(e===p?$('.page'):e).scrollIntoView({block:'start',behavior:'instant'})};
 ad();addEventListener('hashchange',ad);addEventListener('load',()=>location.hash&&ad())}
/* vues aériennes : le curseur découvre l'une ou l'autre date */
$$('.cmp input[type=range]').forEach(i=>{const v=()=>i.parentElement.style.setProperty('--p',i.value+'%');i.addEventListener('input',v);v()});
