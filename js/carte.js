/* Carte interactive des ouvrages. Fonds IGN enregistrés dans le dossier tuiles/ jusqu'au niveau 11, en ligne au-delà. */
(()=>{
const COUL={a:'#9e2a23',i:'#2c4a7c',p:'#3f6b4a',b:'#6b645c',f:'#8a6d3b',c:'#b3560f',r:'#1f6f78',t:'#5d4a86'},NOM={a:"Ouvrage d’artillerie",i:"Ouvrage d’infanterie",p:'Avant-poste ou point d’appui',b:'Abri ou observatoire',f:'Fort ou batterie d’avant 1914',c:'Téléphérique militaire',r:'Artillerie sur voie ferrée',t:'Fort italien'};
const CADRE={'':[[43.72,5.9],[46.12,7.55]],savoie:[[45.12,6.6],[45.75,7.05]],brianconnais:[[44.86,6.56],[45.05,6.78]],queyras:[[44.67,6.75],[44.82,6.97]],ubaye:[[44.28,6.72],[44.6,6.92]],am:[[43.74,7],[44.3,7.55]],rhone:[[44.93,4.86],[46.14,5.92]]};
const D=document.querySelector('.lgd');D.open=innerWidth>860;
const it=L.GridLayer.prototype._initTile;L.GridLayer.include({_initTile(t){it.call(this,t);const s=this.getTileSize();t.style.width=s.x+1+'px';t.style.height=s.y+1+'px';t.style.mixBlendMode='normal'}});
const M=L.map('cartem',{minZoom:8,maxZoom:16,zoomControl:false,maxBounds:[[42.6,2],[46.9,11]],maxBoundsViscosity:.8,zoomSnap:.25,attributionControl:true});
L.control.zoom({position:innerWidth>860?'topleft':'bottomright',zoomInTitle:'Agrandir',zoomOutTitle:'Réduire'}).addTo(M);M.attributionControl.setPrefix('');
const VIDE='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',AT='Fond de carte : IGN, Géoplateforme';
if(window.FONDS){   // fonds assemblés en quelques grandes images
 const G=FONDS.map(f=>Object.assign(L.imageOverlay(f.u,f.b,{attribution:AT,className:'fond'}),{f})),choix=()=>{const z=M.getZoom();G.forEach(g=>{const ok=z>=g.f.z[0]&&z<g.f.z[1];ok?g.addTo(M):g.remove()})};M.on('zoomend',choix);M.whenReady(choix)}
else{
 const fond=(o)=>L.tileLayer('tuiles/{z}_{x}_{y}.webp',Object.assign({maxZoom:16,errorTileUrl:VIDE},o)).addTo(M);
 fond({maxNativeZoom:9,attribution:AT});fond({minZoom:10,maxNativeZoom:11});
 L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}',{minZoom:12,maxZoom:16,errorTileUrl:VIDE}).addTo(M)}
const MK={},ORDRE='tcrfbpia';
OUVRAGES.slice().sort((a,b)=>ORDRE.indexOf(a.t)-ORDRE.indexOf(b.t)).forEach(o=>{
 const t='a'===o.t?20:'ipf'.includes(o.t)?17:16,m=L.marker([o.a,o.o],{icon:L.divIcon({className:'mk',iconSize:[t,t],html:'<div class="mq" style="background:'+COUL[o.t]+'"></div>'}),title:o.n.replace(/<[^>]+>/g,''),alt:o.n,zIndexOffset:ORDRE.indexOf(o.t)*200,riseOnHover:true});
 m.bindPopup(()=>'<div class="pop">'+(o.p?'<div class="pv">'+VIGNETTE(o.p)+'</div>':'')+'<h4>'+o.n+'</h4><small>'+NOM[o.t]+'. '+o.c+'.</small>'+(o.x?'<p style="margin-top:7px"><b>Juin 1940.</b> '+o.x+'</p>':'')+'<p class="f"><a class="o" href="ouvrages.html#'+o.i+'">Voir la fiche</a>'+(o.r?'<a class="o" href="'+o.r+'">Lire le récit</a>':'')+'</p></div>',{maxWidth:300,minWidth:240,autoPanPaddingTopLeft:[innerWidth>860?60:20,innerWidth>860?20:70],autoPanPaddingBottomRight:[innerWidth>860?320:20,20]});
 m.o=o;if(o.l)m.ligne=L.layerGroup([L.polyline(o.l,{color:'#fff',weight:7,opacity:.9,interactive:false}),L.polyline(o.l,{color:COUL.c,weight:3,interactive:false}),L.circleMarker(o.l[o.l.length-1],{radius:4.5,color:'#fff',weight:2,fillColor:COUL.c,fillOpacity:1,interactive:false})]);MK[o.i]=m});
const C=[...D.querySelectorAll('input')],S=document.getElementById('cs');
const voir=()=>{const T=C.filter(c=>c.checked).map(c=>c.value);Object.values(MK).forEach(m=>{const ok=T.includes(m.o.t)&&(!S.value||m.o.s===S.value);ok?m.addTo(M):m.remove();if(m.ligne)ok?m.ligne.addTo(M):m.ligne.remove()})};
const cadrer=k=>{const g=innerWidth>860;M.fitBounds(CADRE[k],{paddingTopLeft:[g?(k?60:innerWidth*.3):14,g?14:60],paddingBottomRight:[g?310:14,20],animate:false})};
C.forEach(c=>c.onchange=voir);S.onchange=()=>{M.closePopup();voir();cadrer(S.value)};
const aller=()=>{const m=MK[location.hash.slice(1)];if(!m)return false;C.forEach(c=>c.checked=true);S.value='';voir();M.setView([m.o.a,m.o.o],12,{animate:false});m.openPopup();return true};
addEventListener('hashchange',aller);voir();if(!aller())cadrer('');
})();
