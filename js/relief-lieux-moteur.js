/* Le Chaberton en relief : dessin du terrain, des ombres, des obus et des repères. WebGL2, sans bibliothèque extérieure. Distances en kilomètres. */
const RAD=Math.PI/180,ID3=[1,0,0,0,1,0,0,0,1];
export const borne=(x,a,b)=>x<a?a:x>b?b:x, mel=(a,b,t)=>a+(b-a)*t, doux=t=>{t=borne(t,0,1);return t*t*(3-2*t)};
/* ---------- matrices (colonnes) ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,a,n,l)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(l+n)/(n-l),-1,0,0,2*l*n/(n-l),0])};
const nor=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sc=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const vise=(e,c)=>{const z=nor([e[0]-c[0],e[1]-c[1],e[2]-c[2]]),x=nor(cr([0,0,1],z)),y=cr(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-sc(x,e),-sc(y,e),-sc(z,e),1])};
/* ---------- programmes ---------- */
const BRUIT=`float ha(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return br(p)*.5+br(p*2.03+7.1)*.27+br(p*4.1+3.7)*.15+br(p*8.3)*.08;}`;
const TV=`#version 300 es
precision highp float;precision highp int;layout(location=0) in float aZ;uniform mat4 uVP;uniform int uN;uniform float uT,uPas;out vec3 vP;
void main(){int w=uN+1,k=gl_VertexID;vP=vec3(float(k%w)*uPas,uT-float(k/w)*uPas,aZ);gl_Position=uVP*vec4(vP,1.);}`;
const TF=`#version 300 es
precision highp float;in vec3 vP;out vec4 o;
uniform sampler2D uA,uB,uMat,uSoi,uCie,uVue,uNor,uLun;uniform float uMel,uT,uH,uLam,uBru,uTps,uNl,uGr,uFl,uHb;uniform vec3 uSol,uCS,uCA,uFort,uOeil;uniform vec4 uPlan,uQm,uTrou,uAir;uniform vec2 uLum,uCur;
${BRUIT}
void main(){
 if(dot(vP.xy,uPlan.xy)>uPlan.z)discard;
 if(vP.x>uTrou.x&&vP.x<uTrou.z&&vP.y>uTrou.y&&vP.y<uTrou.w)discard;
 vec2 uv=vec2(vP.x/uT,1.-vP.y/uT);
 vec3 c=mix(texture(uA,uv,uFl).rgb,texture(uB,uv,uFl).rgb,uMel);
 if(uGr>.003||uHb>.003){vec2 q=vP.xy*1000.;float w=length(fwidth(q));vec4 a=1.-smoothstep(vec4(.24),vec4(.85),w/vec4(.55,1.7,8.,34.));float g=((br(q*1.8)-.5)*a.x*1.05+(br(q*.59+5.)-.5)*a.y*1.05+(br(q*.125+9.)-.5)*a.z*.75+(br(q*.0294+3.)-.5)*a.w*.5)*uGr;
  if(uHb>.003){vec2 r=(vP.xy-uOeil.xy)*1000.;float d=length(r),t=(uOeil.z-vP.z)*1000./d,x=atan(r.x,r.y),e=fwidth(x);vec3 b=1.-smoothstep(vec3(.3),vec3(1.),e*vec3(1500.,480.,150.));float h=(br(vec2(x*1500.,t*620.))-.5)*b.x+(br(vec2(x*480.,t*210.)+31.)-.5)*b.y+(br(vec2(x*150.,t*80.)+77.)-.5)*b.z*.8+(br(vec2(x*23.,log(d)*7.)+7.)-.5)*.5;g=mix(g,h*.62,uHb*(1.-smoothstep(120.,800.,d)));}
  c*=max(.25,1.+g);}
 vec2 g=texture(uNor,uv).rg;vec3 n=normalize(vec3(g,1.));
 float m=uQm.x+uQm.y*texture(uMat,uv).r,s=uQm.z+uQm.w*texture(uSoi,uv).r,e=.06;
 float j=smoothstep(m-e,m+e,uH)*(1.-smoothstep(s-e,s+e,uH));
 j=mix(j,texture(uLun,uv).r,uNl);
 float ci=.3+.7*texture(uCie,uv).r;ci=mix(1.,ci,.9);
 vec3 L=uCA*ci*uLum.x+uCS*max(dot(n,uSol),0.)*j*uLum.y;
 if(uLam>.003){
  vec3 v=uFort-vP;float d=length(v);v/=d;float vu=smoothstep(.46,.54,texture(uVue,uv).r);
  vec3 N=vec3(.115,.15,.235)*ci*(.55+.45*n.z)+vec3(1.,.60,.27)*vu*(.42+1.5*max(dot(n,v),0.))*2.1/(1.+d*d/70.);
  L=mix(L,N,uLam);}
 c*=L;
 if(uBru>.003){vec2 r=vP.xy-uFort.xy;float f=uBru*smoothstep(2.05,2.75,vP.z+.55*(fb(vP.xy*1.3+uTps*.05)-.5))*exp(-dot(r,r)/13.);c=mix(c,vec3(.60,.63,.67)*(.35+.65*uCA.b*uLum.x+.2*uCS.r),clamp(f*1.15,0.,.97));}
 if(uCur.x>0.){float r=length(vP.xy-uCur),k=fwidth(r);float a=(1.-smoothstep(k*1.,k*2.2,abs(r-uT*.0085)));c=mix(c,vec3(1.),a*.9);}
 c=c/(1.+.12*c);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 if(uAir.a>0.){float d=length(uOeil-vP);c=mix(c,uAir.rgb,clamp(1.-exp(-pow(d*uAir.a,1.35)),0.,.985));}
 o=vec4(c,1.);}`;
const CV=`#version 300 es
layout(location=0) in vec4 aP;uniform mat4 uVP;out vec4 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP.xyz,1.);}`;
const CF=`#version 300 es
precision highp float;in vec4 vP;out vec4 o;uniform vec4 uPlan;uniform float uCap,uBas,uLam,uFin;uniform vec3 uLu;
${BRUIT}
void main(){if(uCap<.5&&dot(vP.xy,uPlan.xy)>uPlan.z)discard;
 float pr=vP.w-vP.z;float x=vP.x+vP.y;
 vec3 c=mix(vec3(.43,.335,.255),vec3(.29,.225,.175),smoothstep(0.,uFin*9.,pr));c*=1.+.16*(fb(vec2(x*7./uFin/8.,vP.z*60./uFin/8.))-.5);
 float z=vP.z/(uFin),k=fwidth(z);float a=1.-smoothstep(k*.6,k*1.5,abs(fract(z+.5)-.5));c=mix(c,vec3(.62,.51,.40),a*.30);
 z=vP.z/(uFin*5.);k=fwidth(z);a=1.-smoothstep(k*.7,k*1.7,abs(fract(z+.5)-.5));c=mix(c,vec3(.80,.68,.55),a*.42);
 c=mix(c,vec3(.78,.66,.53),(1.-smoothstep(0.,uFin*.35,pr))*.55);
 float d=smoothstep(0.,uFin*3.,vP.z-uBas);c*=mix(.42,1.,d);
 c*=mix(uLu*(uCap>.5?1.18:.74),vec3(.42,.44,.52),uLam);o=vec4(pow(clamp(c,0.,1.),vec3(1./1.35)),1.);}`;
const PV=`#version 300 es
layout(location=0) in vec2 aP;uniform mat4 uVP;uniform vec4 uR;uniform float uZ;out vec2 vQ;void main(){vQ=mix(uR.xy,uR.zw,aP);gl_Position=uVP*vec4(vQ,uZ,1.);}`;
const PF=`#version 300 es
precision highp float;in vec2 vQ;out vec4 o;uniform float uT;uniform vec4 uPlan;
void main(){vec2 h=vec2(uT*.5);vec2 q=abs(vQ-h)-h;float d=length(max(q,0.))+min(max(q.x,q.y),0.);d=max(d,dot(vQ,uPlan.xy)-uPlan.z);float s=exp(-max(d,0.)/(uT*.035))*.62+exp(-max(d,0.)/(uT*.16))*.34;
 float r=length(vQ-h)/uT;float a=1.-smoothstep(.62,1.9,r);vec3 c=mix(vec3(.093,.078,.067),vec3(.215,.182,.155),a);c*=1.-s;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)/255.,1.);}`;
const LV=`#version 300 es
precision highp float;layout(location=0) in vec2 aC;layout(location=1) in vec3 aA;layout(location=2) in vec3 aB;layout(location=3) in vec2 aT;
uniform mat4 uVP;uniform vec2 uEc;uniform float uEp;out vec2 vC;out float vT,vL;
void main(){vec4 a=uVP*vec4(aA,1.),b=uVP*vec4(aB,1.);vec2 p=a.xy/a.w*uEc*.5,q=b.xy/b.w*uEc*.5;vec2 d=q-p;float l=length(d);d=l>1e-4?d/l:vec2(1,0);vec2 n=vec2(-d.y,d.x);float r=uEp*.5+1.;
 vec2 s=mix(p,q,aC.x)+d*(aC.x*2.-1.)*r+n*aC.y*r;vC=vec2(mix(-r,l+r,aC.x),aC.y*r);vL=l;vT=mix(aT.x,aT.y,aC.x);vec4 z=aC.x<.5?a:b;gl_Position=vec4(s/uEc*2.*z.w,z.z-.00004*z.w,z.w);}`;
const LF=`#version 300 es
precision highp float;in vec2 vC;in float vT,vL;out vec4 o;uniform vec4 uCo;uniform float uEp,uTi,uTete,uQueue;
void main(){float x=vC.x<0.?vC.x:vC.x>vL?vC.x-vL:0.;float d=length(vec2(x,vC.y));float a=1.-smoothstep(uEp*.5-.6,uEp*.5+.6,d);if(uTi>0.)a*=step(.42,fract(vT*uTi));
 if(uTete>=0.){if(vT>uTete)discard;a*=uQueue>0.?exp(-(uTete-vT)/uQueue):1.;}a*=uCo.a;if(a<.01)discard;o=vec4(uCo.rgb*a,a);}`;
const SV=`#version 300 es
precision highp float;layout(location=0) in vec2 aC;layout(location=1) in vec4 aP;layout(location=2) in vec4 aK;layout(location=3) in vec4 aD;uniform mat4 uVP;uniform vec3 uX,uY;out vec2 vC;out vec4 vK,vD;
void main(){vC=aC;vK=aK;vD=aD;float c=cos(aD.y),s=sin(aD.y);vec2 q=mat2(c,s,-s,c)*aC;gl_Position=uVP*vec4(aP.xyz+(uX*q.x+uY*q.y)*aP.w,1.);}`;
const SF=`#version 300 es
precision highp float;in vec2 vC;in vec4 vK,vD;out vec4 o;
${BRUIT}
void main(){float r=length(vC),a;vec3 c=vK.rgb;
 if(vD.x<.5){float n=fb(vC*1.5+vD.z*17.3);a=smoothstep(1.,.05,r+(n-.5)*.9);c*=.84+.32*n;a*=a;}
 else if(vD.x<1.5){a=exp(-r*r*5.5)*(1.-smoothstep(.8,1.,r));}
 else if(vD.x<2.5){a=(1.-smoothstep(.10,.16,r))+exp(-r*r*9.)*.55;}
 else if(vD.x>4.5){float w=length(vec2(dFdx(vC.y),dFdy(vC.y)))*1.2,x=abs(vC.x),d=min((.95-vC.y)*.40-x,vC.y+.84-.36*(1.-x/.72));a=smoothstep(0.,w,d);}
 else {float w=fwidth(r)*1.1;a=1.-smoothstep(1.-w,1.,r);float b=smoothstep(.70-w*.5,.70+w*.5,r);if(vD.x>3.5)b=max(smoothstep(.84-w*.5,.84+w*.5,r),1.-smoothstep(.40-w*.5,.40+w*.5,r));c=mix(c,vec3(1.,.99,.97),b);}
 a*=vK.a;if(a<.004)discard;float ad=vD.w;o=vec4(c*a,a*(1.-ad));}`;
const MV=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;uniform mat4 uVP;uniform vec4 uO;uniform mat3 uR;out vec3 vN,vC;
void main(){vN=uR*aN;vC=aC;gl_Position=uVP*vec4(uO.xyz+uR*aP*uO.w,1.);}`;
const MF=`#version 300 es
precision highp float;in vec3 vN,vC;out vec4 o;uniform vec3 uSol,uCS,uCA;uniform float uLam;
void main(){vec3 n=normalize(vN);vec3 L=uCA*(.62+.38*n.z)+uCS*max(dot(n,uSol),0.)*.95;L=mix(L,vec3(1.25,.85,.55)*(.6+.4*n.z),uLam);vec3 c=vC*L;o=vec4(pow(clamp(c/(1.+.12*c),0.,1.),vec3(1./2.2)),1.);}`;
const NV=`#version 300 es
layout(location=0) in vec2 aP;out vec2 vQ;void main(){vQ=aP;gl_Position=vec4(aP*2.-1.,.99999,1.);}`;
const NF=`#version 300 es
precision highp float;in vec2 vQ;out vec4 o;uniform vec3 uHa,uBa;uniform vec2 uGl;
void main(){float h=smoothstep(0.,1.,vQ.y);vec3 c=mix(uBa,uHa,h);float d=length((vQ-uGl)*vec2(1.25,1.));c+=uBa*exp(-d*d*3.)*.16;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)/255.,1.);}`;
/* ---------- le moteur ---------- */
export function Moteur(toile,opt){
 const gl=toile.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'}); if(!gl) return null;
 const TM=gl.getParameter(gl.MAX_TEXTURE_SIZE), aniso=gl.getExtension('EXT_texture_filter_anisotropic'); gl.getExtension('OES_texture_float_linear');
 const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}return{p,u}};
 const P={t:prog(TV,TF),c:prog(CV,CF),s:prog(PV,PF),l:prog(LV,LF),b:prog(SV,SF),m:prog(MV,MF),n:prog(NV,NF)};
 const tampon=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b};
 const carre=tampon(new Float32Array([0,0,1,0,0,1,1,1])), coin=tampon(new Float32Array([-1,-1,1,-1,-1,1,1,1])), bout=tampon(new Float32Array([0,-1,1,-1,0,1,1,1]));
 const vaS=gl.createVertexArray();gl.bindVertexArray(vaS);gl.bindBuffer(gl.ARRAY_BUFFER,carre);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const inst=(cb,at)=>{const va=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,b);const st=at.reduce((a,x)=>a+x,0)*4;let o=0;at.forEach((k,i)=>{gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,k,gl.FLOAT,false,st,o);gl.vertexAttribDivisor(i+1,1);o+=k*4});gl.bindVertexArray(null);return{va,b}};
 const IL=inst(bout,[3,3,2]), IB=inst(coin,[4,4,4]);
 const capB=gl.createBuffer(),capV=gl.createVertexArray();gl.bindVertexArray(capV);gl.bindBuffer(gl.ARRAY_BUFFER,capB);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
 const texture=(src,{srgb=true,gris=false}={})=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(gris)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);
  if(aniso&&!gris)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t};
 const uni=c=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(c));return t};
 const image=async f=>{const u=opt.url(f),i=new Image();i.decoding='async';i.src=u;await i.decode();return i};
 const reduit=(i,m)=>{m=Math.min(m,TM);if(i.naturalWidth<=m)return i;const c=document.createElement('canvas');c.width=c.height=m;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,m,m);return c};
 /* hauteurs : texte base64 d'un flux zlib, dans un petit fichier JSON */
 const octets=async f=>{const r=await fetch(opt.url(f));if(!r.ok)throw new Error(f+' '+r.status);const t=atob((await r.json()).z),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())};
 /* un terrain : hauteurs, ombres et images */
 async function terrain(d){
  const N=d.n,w=N+1,b=await octets(d.hauteurs),n=w*w,g=new Int32Array(n),H=new Float32Array(n);
  for(let k=0;k<n;k++){const z=b[k]|b[n+k]<<8,v=z&1?-((z+1)>>1):z>>1,i=k%w,p=k<w?(i?g[k-1]:0):i?g[k-1]+g[k-w]-g[k-w-1]:g[k-w];g[k]=v+p;H[k]=(g[k]/d.q+d.base)/1000*(d.ex||1)}
  const T=d.taille,pas=T/N,R={d,N,T,pas,H};
  R.alt=(x,y)=>{let c=borne(x/pas,0,N-1e-3),l=borne((T-y)/pas,0,N-1e-3);const i=c|0,j=l|0;c-=i;l-=j;const k=j*w+i;return(H[k]*(1-c)+H[k+1]*c)*(1-l)+(H[k+w]*(1-c)+H[k+w+1]*c)*l};
  const G=new Float32Array(n*2);for(let j=0;j<w;j++)for(let i=0;i<w;i++){const k=j*w+i,a=i?k-1:k,c=i<N?k+1:k,u=j?k-w:k,v=j<N?k+w:k;G[2*k]=-(H[c]-H[a])/((i&&i<N?2:1)*pas);G[2*k+1]=-(H[u]-H[v])/((j&&j<N?2:1)*pas)}
  R.nor=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,R.nor);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,w,w,0,gl.RG,gl.FLOAT,G);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const f=opt.leger?2:1,M=N/f,mw=M+1;let V=H;if(f>1){V=new Float32Array(mw*mw);for(let j=0;j<mw;j++)for(let i=0;i<mw;i++)V[j*mw+i]=H[j*f*w+i*f]}
  R.M=M;R.va=gl.createVertexArray();gl.bindVertexArray(R.va);tampon(V);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,1,gl.FLOAT,false,0,0);
  const I=new Uint32Array(M*(mw*2+1));let q=0;for(let j=0;j<M;j++){for(let i=0;i<mw;i++){I[q++]=j*mw+i;I[q++]=(j+1)*mw+i}I[q++]=0xffffffff}R.nI=q;tampon(I,gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);
  const J=[],bas=d.bas,bord=(x0,y0,x1,y1)=>{const L=[];for(let i=0;i<=M;i++){const t=i/M,x=mel(x0,x1,t),y=mel(y0,y1,t),z=R.alt(x,y);L.push(x,y,z,z,x,y,bas,z)}J.push(new Float32Array(L))};bord(0,0,T,0);bord(T,0,T,T);bord(T,T,0,T);bord(0,T,0,0);
  R.bords=J.map(a=>{const va=gl.createVertexArray();gl.bindVertexArray(va);tampon(a);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);return{va,n:a.length/4}});gl.bindVertexArray(null);
  const [im,is,ic]=await Promise.all([d.matin,d.soir,d.ciel].map(image));R.mat=texture(im,{gris:true});R.soi=texture(is,{gris:true});R.cie=texture(ic,{gris:true});
  if(d.lune)R.lun=texture(await image(d.lune),{gris:true}); /* clair de lune d'une nuit donnée */
  if(d.vue){const v=await image(d.vue);R.vue=texture(v,{gris:true});const c=document.createElement('canvas');c.width=c.height=850;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,850,850);const p=x.getImageData(0,0,850,850).data;R.vu=(X,Y)=>p[4*((borne((T-Y)/T*850,0,849)|0)*850+(borne(X/T*850,0,849)|0))]>127}else R.vue=uni([0,0,0,255]);
  /* autre poste d'observation : sa zone de vue prend la place de la précédente */
  R.vues={};R.voir=async k=>{const f=d.vues&&d.vues[k];if(!f)return;if(!R.vues[k]){const v=await image(f),c=document.createElement('canvas');c.width=c.height=850;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,850,850);const p=x.getImageData(0,0,850,850).data;R.vues[k]={t:texture(v,{gris:true}),vu:(X,Y)=>p[4*((borne((T-Y)/T*850,0,849)|0)*850+(borne(X/T*850,0,849)|0))]>127}}R.vue=R.vues[k].t;R.vu=R.vues[k].vu};
  R.im={};R.charge=async k=>{if(R.im[k])return R.im[k];const i=await image(d.images[k]);return R.im[k]=texture(reduit(i,opt.leger?d.max2||2048:d.max||4096))};await R.charge(d.premiere);return R}
 /* petites pièces : tours de la batterie */
 function pieces(L){const V=[],P3=(p,n,k)=>V.push(...p,...n,...k);
  const tri=(a,b,c)=>{P3(...a);P3(...b);P3(...c)},S=28,som=(k,f)=>k.map(v=>v*f);
  for(const e of L){const K=e.c,[x,y,z]=e.p||[0,0,0];
   if(e.t==='mesh')for(const[a,b,c,k]of e.tri){const n=nor(cr([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]));tri([a,n,k],[b,n,k],[c,n,k])}
   if(e.t==='tour'){const r0=e.r,r1=e.r1||e.r,h=e.h,F=som(K,e.pied||.6);for(let i=0;i<S;i++){const a=i/S*2*Math.PI,b=(i+1)/S*2*Math.PI,A=[Math.cos(a),Math.sin(a),0],B=[Math.cos(b),Math.sin(b),0],q=(c,r,z)=>[x+c[0]*r,y+c[1]*r,z];tri([q(A,r0,z),A,F],[q(B,r0,z),B,F],[q(B,r1,z+h),B,K]);tri([q(A,r0,z),A,F],[q(B,r1,z+h),B,K],[q(A,r1,z+h),A,K]);const U=[0,0,1];tri([q(A,r1,z+h),U,K],[q(B,r1,z+h),U,K],[[x,y,z+h],U,K])}}
   if(e.t==='dome'){const r=e.r,h=e.h,m=6;for(let j=0;j<m;j++)for(let i=0;i<S;i++){const f=(u,v)=>{const a=u/S*2*Math.PI,b=v/m*Math.PI/2;return[[x+Math.cos(a)*Math.cos(b)*r,y+Math.sin(a)*Math.cos(b)*r,z+Math.sin(b)*h],nor([Math.cos(a)*Math.cos(b)/r,Math.sin(a)*Math.cos(b)/r,Math.sin(b)/h]),K]};const a=f(i,j),b=f(i+1,j),c=f(i+1,j+1),d=f(i,j+1);tri(a,b,c);tri(a,c,d)}}
   if(e.t==='tube'){const q=e.q,D=nor([q[0]-x,q[1]-y,q[2]-z]),X=nor(cr(D,[0,0,1])),Y=cr(X,D),m=12;for(let i=0;i<m;i++){const f=u=>{const a=u/m*2*Math.PI;return X.map((v,k)=>v*Math.cos(a)+Y[k]*Math.sin(a))},A=f(i),B=f(i+1),p=(c,o,r)=>[o[0]+c[0]*r,o[1]+c[1]*r,o[2]+c[2]*r];tri([p(A,e.p,e.r),A,K],[p(B,e.p,e.r),B,K],[p(B,q,e.r1),B,K]);tri([p(A,e.p,e.r),A,K],[p(B,q,e.r1),B,K],[p(A,q,e.r1),A,K]);tri([p(A,q,e.r1),D,K],[p(B,q,e.r1),D,K],[q,D,K])}}}
  const va=gl.createVertexArray();gl.bindVertexArray(va);tampon(new Float32Array(V));[0,1,2].forEach(i=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)});gl.bindVertexArray(null);return{va,n:V.length/9}}
 const lie=(k,t,u)=>{gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,k)};
 /* lumière d'une heure donnée */
 function lumiere(E){const e=borne(E.soleil[0],0,90),k=doux(e/28),b=doux((E.soleil[0]+1)/3.5);const cs=[mel(1.75,1.28,k)*b,mel(1.02,1.19,k)*b,mel(.52,1.02,k)*b],ca=[mel(.50,.60,k),mel(.50,.655,k),mel(.60,.76,k)].map(v=>v*mel(.55,1,b));const s=Math.sin(Math.max(e,3)*RAD),x=.93/Math.pow(ca[1]*.95+cs[1]*(.32+.68*s)*.72,.86);return{cs:cs.map(v=>v*x),ca:ca.map(v=>v*x)}}
 const cam={};
 function camera(E,W,Hh){const c=E.cam,R=E.terrain,asp=W/Hh,fov=(c.fov||30)*RAD;const d=c.d,sy=Math.sin(c.az*RAD),cy=Math.cos(c.az*RAD),sp=Math.sin(c.el*RAD),cp=Math.cos(c.el*RAD);const o=[c.x+d*sy*cp,c.y+d*cy*cp,c.z+d*sp];cam.o=o;cam.V=vise(o,[c.x,c.y,c.z]);cam.P=persp(fov,asp,E.pres||Math.max(d*.04,R.T*.002),E.fond||E.oeil?40:d+R.T*3);const pi=cam.b=E.pied||0;if(pi){cam.P[0]*=1-pi;cam.P[5]*=1-pi;cam.P[9]-=pi} /* une barre couvre le bas de la scène : l'image se centre au-dessus */cam.VP=mul(cam.P,cam.V);cam.X=[cam.V[0],cam.V[4],cam.V[8]];cam.Y=[cam.V[1],cam.V[5],cam.V[9]];cam.Z=[cam.V[2],cam.V[6],cam.V[10]];cam.W=W;cam.H=Hh;cam.t=Math.tan(fov/2);cam.a=asp;return cam}
 const ecran=(p)=>{const m=cam.VP,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5,.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5,w]};
 /* premier point du relief sous le pointeur */
 function touche(R,u,v){const x=(u*2-1)*cam.t*cam.a/(1-cam.b),y=(1-v*2-cam.b)*cam.t/(1-cam.b),D=nor([0,1,2].map(i=>cam.X[i]*x+cam.Y[i]*y-cam.Z[i])),o=cam.o;let t0=0,t1=1e9;for(const[i,a,b]of[[0,0,R.T],[1,0,R.T],[2,R.d.bas,R.d.haut]]){if(Math.abs(D[i])<1e-9)continue;let p=(a-o[i])/D[i],q=(b-o[i])/D[i];if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q)}if(t0>=t1)return null;const s=R.pas*.6;for(let t=t0;t<t1;t+=s){const p=[0,1,2].map(i=>o[i]+D[i]*t);if(p[2]<R.alt(p[0],p[1])){let a=t-s,b=t;for(let k=0;k<12;k++){const m=(a+b)/2,q=[0,1,2].map(i=>o[i]+D[i]*m);q[2]<R.alt(q[0],q[1])?b=m:a=m}const q=[0,1,2].map(i=>o[i]+D[i]*b);return[q[0],q[1],R.alt(q[0],q[1])]}}return null}
 /* un point est-il caché par le relief pour l'œil ? */
 function masque(R,p){const o=cam.o,L=Math.hypot(o[0]-p[0],o[1]-p[1],o[2]-p[2]),D=[0,1,2].map(i=>(o[i]-p[i])/L);const s=R.pas*2.2;for(let t=s*2,n=0;t<L&&n<260;t+=s*(1+n*.02),n++){const x=p[0]+D[0]*t,y=p[1]+D[1]*t,z=p[2]+D[2]*t;if(x<0||y<0||x>R.T||y>R.T||z>R.d.haut)break;if(R.alt(x,y)>z+.002)return true}return false}
 function coupe(R,pl){ /* tranche verticale le long du plan de coupe */
  const[nx,ny,d]=pl,tx=-ny,ty=nx,px=nx*d,py=ny*d;let a=-1e9,b=1e9;for(const[p,t]of[[px,tx],[py,ty]]){if(Math.abs(t)<1e-9){if(p<0||p>R.T)return 0;continue}let u=-p/t,v=(R.T-p)/t;if(u>v)[u,v]=[v,u];a=Math.max(a,u);b=Math.min(b,v)}if(a>=b)return 0;const n=Math.min(1400,Math.ceil((b-a)/R.pas*1.6)),L=new Float32Array((n+1)*8);for(let i=0;i<=n;i++){const t=mel(a,b,i/n),x=borne(px+tx*t,0,R.T),y=borne(py+ty*t,0,R.T),z=R.alt(x,y);L.set([x,y,z,z,x,y,R.d.bas,z],i*8)}gl.bindBuffer(gl.ARRAY_BUFFER,capB);gl.bufferData(gl.ARRAY_BUFFER,L,gl.DYNAMIC_DRAW);return(n+1)*2}
 /* un relief : le terrain principal, ou le grand relief derrière le sommet */
 function sol(E,R,VP,lu,so,air,f){const u=P.t.u;gl.useProgram(P.t.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1i(u.uN,R.M);gl.uniform1f(u.uT,R.T);gl.uniform1f(u.uPas,R.T/R.M);const pl=f?[1,0,1e6]:E.plan||[1,0,1e6];gl.uniform4f(u.uPlan,...pl,0);
  const a=f?f.a:E.a;lie(0,a,u.uA);lie(1,f?a:E.b||E.a,u.uB);lie(2,R.mat,u.uMat);lie(3,R.soi,u.uSoi);lie(4,R.cie,u.uCie);lie(5,R.vue,u.uVue);lie(6,R.nor,u.uNor);lie(7,R.lun||R.cie,u.uLun);gl.uniform1f(u.uNl,R.lun?E.lunaire||0:0);
  gl.uniform1f(u.uMel,f?0:E.melange||0);gl.uniform1f(u.uH,E.heure);gl.uniform4f(u.uQm,...R.d.heures);gl.uniform3f(u.uSol,...so);gl.uniform3f(u.uCS,...lu.cs);gl.uniform3f(u.uCA,...lu.ca);gl.uniform2f(u.uLum,...(f?f.lum:E.lum||[1,1]));gl.uniform1f(u.uLam,f?0:E.lampe);gl.uniform1f(u.uBru,f?0:E.brume||0);gl.uniform1f(u.uTps,E.temps||0);gl.uniform1f(u.uGr,(E.grain||0)*(f?1.7:1));gl.uniform1f(u.uFl,f?E.flou||0:0);gl.uniform1f(u.uHb,f?0:E.herbe||0);gl.uniform3f(u.uFort,...E.fort);
  gl.uniform4f(u.uTrou,...(f?f.trou:[9,9,-9,-9]));gl.uniform4f(u.uAir,...air);gl.uniform3f(u.uOeil,cam.o[0]+(f?f.o[0]:0),cam.o[1]+(f?f.o[1]:0),cam.o[2]);gl.uniform2f(u.uCur,...(f?[-1,-1]:E.curseur||[-1,-1]));
  gl.bindVertexArray(R.va);gl.drawElements(gl.TRIANGLE_STRIP,R.nI,gl.UNSIGNED_INT,0)}
 function dessine(E){
  const r=toile.getBoundingClientRect(),dp=Math.min(window.devicePixelRatio||1,opt.leger?1.6:2)*(E.qualite||1),W=Math.max(2,Math.round(r.width*dp)),Hh=Math.max(2,Math.round(r.height*dp));if(toile.width!==W||toile.height!==Hh){toile.width=W;toile.height=Hh}
  const R=E.terrain;camera(E,W,Hh);const VP=cam.VP,lu=lumiere(E);if(E.nuit>.001){const q=E.nuit,m=1-(E.sombre||0);lu.cs=lu.cs.map((v,i)=>mel(v,[.125,.17,.285][i]*m,q));lu.ca=lu.ca.map((v,i)=>mel(v,[.052,.072,.128][i],q))}if(E.couvert>.001){const q=E.couvert;lu.cs=lu.cs.map(v=>v*(1-.9*q));lu.ca=lu.ca.map((v,i)=>v*(1+[.04,.08,.14][i]*q))} /* ciel couvert : presque plus d'ombres */ /* nuit : une lumière froide et faible remplace celle du soleil */
  const az=E.soleil[1]*RAD,el=E.soleil[0]*RAD,so=[Math.sin(az)*Math.cos(el),Math.cos(az)*Math.cos(el),Math.sin(el)];
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);gl.clearColor(.093,.078,.067,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.depthMask(true);
  const pl=E.plan||[1,0,1e6];
  let air=[0,0,0,0];
  if(E.ciel){const s=lu.cs,k=borne((E.soleil[0]+4)/13,.24,1)*(E.clair||1),t=s[0]/(s[2]+.2),q=E.nuit||0,ba=[(.56+.05*t)*k,.605*k,(.665-.04*t)*k].map((v,i)=>mel(v,[.062,.083,.135][i],q)),ha=[.27*k,.335*k,.405*k].map((v,i)=>mel(v,[.012,.018,.036][i],q)),w0=E.couvert||0;if(w0>.001)for(let i=0;i<3;i++){ba[i]=mel(ba[i],[.40,.42,.44][i],w0);ha[i]=mel(ha[i],[.27,.285,.305][i],w0)}air=[...ba,E.air||0];gl.depthMask(false);gl.useProgram(P.n.p);gl.uniform3f(P.n.u.uHa,...ha);gl.uniform3f(P.n.u.uBa,...ba);const g=[Math.sin(az),Math.cos(az)],w=cam.X[0]*g[0]+cam.X[1]*g[1];gl.uniform2f(P.n.u.uGl,.5+.6*w,.25);gl.bindVertexArray(vaS);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true)}
  else{gl.useProgram(P.s.p);gl.uniformMatrix4fv(P.s.u.uVP,false,VP);gl.uniform4f(P.s.u.uR,-R.T*3,-R.T*3,R.T*4,R.T*4);gl.uniform1f(P.s.u.uZ,R.d.bas);gl.uniform1f(P.s.u.uT,R.T);gl.uniform4f(P.s.u.uPlan,...pl,0);gl.bindVertexArray(vaS);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  let u=P.c.u;gl.useProgram(P.c.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform4f(u.uPlan,...pl,0);gl.uniform1f(u.uBas,R.d.bas);gl.uniform1f(u.uLam,E.lampe);gl.uniform1f(u.uFin,R.d.fin);gl.uniform3f(u.uLu,.62+.3*lu.cs[0]*.5,.62+.3*lu.cs[1]*.5,.62+.3*lu.cs[2]*.5);
  gl.uniform1f(u.uCap,0);if(!E.fond&&!E.oeil)for(const b of R.bords){gl.bindVertexArray(b.va);gl.drawArrays(gl.TRIANGLE_STRIP,0,b.n)}
  if(E.plan){const n=coupe(R,pl);if(n){gl.uniform1f(u.uCap,1);gl.bindVertexArray(capV);gl.drawArrays(gl.TRIANGLE_STRIP,0,n)}}
  if(E.fond){const f=E.fond,o=f.o;sol(E,f.R,mul(VP,new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,-o[0],-o[1],0,1])),lu,so,air,f)}
  sol(E,R,VP,lu,so,air,null);
  u=P.m.u;gl.useProgram(P.m.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3f(u.uSol,...so);gl.uniform3f(u.uCS,...lu.cs);gl.uniform3f(u.uCA,...lu.ca);gl.uniform1f(u.uLam,E.lampe);for(const m of E.pieces||[]){if(m.om){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-4,-40)}else gl.disable(gl.POLYGON_OFFSET_FILL);gl.uniform4f(u.uO,...m.o,m.e);gl.uniformMatrix3fv(u.uR,false,m.r||ID3);gl.bindVertexArray(m.g.va);gl.drawArrays(gl.TRIANGLES,0,m.g.n)}gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  u=P.l.u;gl.useProgram(P.l.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform2f(u.uEc,W,Hh);gl.bindVertexArray(IL.va);gl.bindBuffer(gl.ARRAY_BUFFER,IL.b);
  for(const l of E.lignes||[]){const p=l.p,n=p.length-1;if(n<1||!(l.c[3]>.01))continue;const F=new Float32Array(n*8);for(let i=0;i<n;i++)F.set([...p[i],...p[i+1],i/n,(i+1)/n],i*8);gl.bufferData(gl.ARRAY_BUFFER,F,gl.DYNAMIC_DRAW);l.dessus?gl.disable(gl.DEPTH_TEST):gl.enable(gl.DEPTH_TEST);gl.uniform4f(u.uCo,...l.c);gl.uniform1f(u.uEp,l.e*dp);gl.uniform1f(u.uTi,l.tirets||0);gl.uniform1f(u.uTete,l.tete==null?-1:l.tete);gl.uniform1f(u.uQueue,l.queue||0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
  gl.enable(gl.DEPTH_TEST);const B=E.nuages||[];if(B.length){const S=B.map(b=>({b,d:(b.p[0]-cam.o[0])**2+(b.p[1]-cam.o[1])**2+(b.p[2]-cam.o[2])**2})).sort((a,b)=>b.d-a.d),F=new Float32Array(S.length*12);S.forEach(({b},i)=>F.set([...b.p,b.r,...b.c,b.g||0,b.a||0,b.s||0,b.add||0],i*12));u=P.b.u;gl.useProgram(P.b.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3f(u.uX,...cam.X);gl.uniform3f(u.uY,...cam.Y);gl.bindVertexArray(IB.va);gl.bindBuffer(gl.ARRAY_BUFFER,IB.b);gl.bufferData(gl.ARRAY_BUFFER,F,gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,S.length)}
  gl.depthMask(true);gl.bindVertexArray(null)}
 return{gl,terrain,pieces,dessine,ecran,touche,masque,cam}}
