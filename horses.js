// never seen one. drawHorse(canvas, seed) -> text. no page, no libraries, nothing goes in.
(function(root){'use strict';
// solid kit: every horse is built as a real solid (distance fields), then lit like a museum piece.
// js writes the shader for one horse from its description. no images loaded.
const KIT=`precision highp float;
uniform vec2 res,off;uniform vec3 ro,ta;uniform float fov,flip,mask;
#define PI 3.14159265
vec3 gq;float gm;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.5+noise(p*2.1)*.25+noise(p*4.3)*.125;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float sph(vec3 p,vec3 c,float r){return length(p-c)-r;}
float ell(vec3 p,vec3 c,vec3 r){p-=c;float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r1,r2,h);}
float bx(vec3 p,vec3 c,vec3 b,float r){vec3 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,vec3 c,float r,float h,float e){p-=c;vec2 q=vec2(length(p.xz)-r+e,abs(p.y)-h+e);return min(max(q.x,q.y),0.)+length(max(q,0.))-e;}
float tor(vec3 p,vec3 c,float R,float r){p-=c;return length(vec2(length(p.xy)-R,p.z))-r;}
vec2 U(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
float star(vec2 p,float r){float a=atan(p.x,p.y),s=2.*PI/5.;a=mod(a+s*.5,s)-s*.5;p=length(p)*vec2(cos(a),abs(sin(a)));p-=vec2(r,0.);vec2 e=vec2(-.62,.225)*r*.98;p-=e*clamp(dot(p,e)/dot(e,e),0.,1.);return length(p)*sign(p.y*e.x*-1.+p.x*e.y>0.?1.:-1.);}
`;
const f=x=>{const s=(+x).toFixed(4);return s[0]=='-'?`(${s})`:s},v=(x,y,z)=>`vec3(${f(x)},${f(y)},${f(z)})`,va=a=>v(...a);
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k);
function rot(yaw,pitch,roll){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const Y=[[cy,0,sy],[0,1,0],[-sy,0,cy]],P=[[1,0,0],[0,cp,-sp],[0,sp,cp]],Z=[[cr,-sr,0],[sr,cr,0],[0,0,1]];
  const m=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));return m(m(Y,P),Z)}
const ap=(M,a)=>M.map(r=>r[0]*a[0]+r[1]*a[1]+r[2]*a[2]);
const loc=(M,c,p='p')=>`(mat3(${[0,1,2].map(i=>M[i].map(f).join(',')).join(',')})*(${p}-${va(c)}))`; // rows sent as columns, so this is R^T(p-c)
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));

class Solid{
  constructor(){this.body=[];this.parts=[];this.fns='';this.mats=[];this.n=0;this.skinPaint='';this.disp=''}
  mat(col,gloss=.15,extra=''){this.mats.push({c:hex(col),g:gloss,extra});return this.mats.length} // ids from 1
  skin(e,k=.12){this.body.push(`b=smin(b,${e},${f(k)});`)}
  add(e,m){this.parts.push(`r=U(r,${e},${f(m)});`)}
  raw(s){this.parts.push(s)}
  // F: face numbers. one function per head so every head can be different
  head(c,M,s,F,M_,own){if(F.sh=='cone'&&(this.light||own)){const n=['wide','ball','box'][Math.floor(F.er*1e3)%3];F={...F,sh:n,hw:HW[n][0],ht:HW[n][1]}}if(this.light&&F.sh=='egg'&&F.w<.32)F={...F,w:.32,top:Math.min(F.top,.33)};if(F.hair)F={...F,bs:'none'};
    if(!own)(this.heads=this.heads||[]).push([c,s]);const i=this.n++,E=F,el=E.el||0,W=E.w,z0=.0;
    let g=`float hd${i}(vec3 p,inout vec2 r){vec3 q=${loc(M,c)}/${f(s)};float bd=length(q-vec3(0,${f(-el/2)},0))-${f((E.hair=='wind'?1.85:E.hair=='long'?1.45:E.raw?1.25:1.2)+el/2)};if(bd>.35)return bd*${f(s)};
 vec3 q0=q;${el?`{float L=${f(el+.16)},t=clamp((.02-q.y)/L,0.,1.),u=min(min(t,1.-t)/.1,1.),g=.1*(u*u*u-.5*u*u*u*u),I=t<.1?g:(t<.9?t-.05:.9-g);q.y=q.y>.02?q.y:(t<1.?.02-L*(t-${f(el/(el+.16)/.9)}*I):q.y+${f(el)});}`:''}vec3 m=vec3(abs(q.x),q.yz);float sx=sign(q.x);
 float d=${E.sh=='box'?`bx(q,${v(0,-.03,-.02)},${v(W*.95,.45,.3)},.15)`:E.sh=='pear'?`smin(ell(q,${v(0,.24,-.04)},${v(W*.74,.28,.32)}),ell(q,${v(0,-.2,-.05)},${v(W*1.3,.33,.36)}),.22)`:E.sh=='cone'?`smin(ell(q,${v(0,.05,-.05)},${v(W,.36,.36)}),cap(q,${v(0,.2,-.06)},${v(0,.64,-.14)},.25,.015),.2)`.replace('smin(ell','smin(smin(ell').replace('),cap(',`),ell(q,${v(0,-.2,.0)},${v(W*.82,.3,.29)}),.14),cap(`):E.sh=='ball'?`smin(ell(q,${v(0,-.01,-.05)},${v(.45,.43,.4)}),ell(q,vec3(0,-.27,.06),vec3(.22,.15,.235)),.12)`:E.sh=='wide'?`smin(ell(q,${v(0,.12,-.05)},${v(W*1.35,.27,.35)}),ell(q,${v(0,-.2,0)},${v(W*.95,.28,.29)}),.15)`:E.sh=='moon'?`smin(smin(ell(q,${v(0,0,-.08)},${v(W*.95,.46,.34)}),sph(q,${v(0,.33,.05)},.23),.15),cap(q,${v(0,-.34,.06)},${v(0,-.45,.2)},.16,.1),.12)`:`smin(smin(ell(q,${v(0,.17,-.05)},${v(W,E.top,.36)}),ell(q,${v(0,-.2,.0)},${v(W*E.jaw,.3,.29)}),.16),sph(q,${v(0,-.42,.13)},${f(E.chin)}),.12)`};
 d=smin(d,sph(m,${v(W*.56,-.09,.19)},${f(E.cheek)}),.12);
 float ex=${f(E.ex)};
 ${E.side||E.cyc||E.many?'':`d=smax(d,-sph(m,vec3(ex,.075,.42),${f(E.er*1.02)}),.1);`}
${E.flat?` d=smin(d,bx(q,vec3(0,-.03,.285),vec3(.125,.2,.075),.05),.1);d=smax(d,-ell(m,vec3(.068,-.155,.365),vec3(.026,.022,.05)),.02);`:` vec3 ns=vec3(q.x,q.y,q.z);
 d=smin(d,cap(ns,${v(0,.14,.29)},${v(E.nx,E.ty,.36+E.nl)},${f(E.br)},${f(E.nb)}),.05);${E.hump?`d=smin(d,sph(ns,${v(0,.03,.35)},${f(E.hump)}),.06);`:''}
 d=smin(d,sph(m-vec3(${f(Math.abs(E.nx)*0)},0,0),${v(E.nb*.95,E.ty-.015,.33+E.nl*.72)},${f(E.nb*.72)}),.035);
 d=smax(d,-ell(m,${v(E.nb*.72,E.ty-.055-E.nh*.3,.36+E.nl*.72)},${v(E.nb*.36+E.nh,.045+E.nh*1.1,.05+E.nh)}),.02);`}
`;
    // mouth
    const my=-.27,cv=E.curve;
    if(E.teeth){g+=` {vec3 t=q;float bend=t.x*t.x;t.y-=${f(my)}+${f(cv)}*bend*2.;t.z-=${f(.30)}-bend*1.1;
  d=smax(d,-ell(t,vec3(0,0,.0),${v(E.mw*1.12,.085*E.teeth,.13)}),.03);d=smin(d,length(vec2((length(t.xy/${`vec2(${f(E.mw*1.2)},${f(.092*E.teeth)})`})-1.)*${f(.092*E.teeth)},t.z+.0))-.024,.03);
  float cw=${f(E.mw/3.6)};vec3 k=t;k.x=t.x-cw*clamp(floor(t.x/cw+.5),-3.,3.);float rowy=${f(.036*E.teeth)};k.y=abs(t.y)-rowy;
  float te=bx(k,vec3(0,0,.0),vec3(cw*.47,rowy*.96,.035),.014)*.8;te=smax(te,length(vec2(t.x/${f(E.mw*1.25)},t.y/${f(.085*E.teeth)}))*.08-.08,.01);if(te*${f(s)}<r.x)r=vec2(te*${f(s)},${f(M_.tooth)});
  float dk=ell(t,vec3(0,0,-.045),${v(E.mw*1.1,.08*E.teeth,.07)});if(dk*${f(s)}<r.x)r=vec2(dk*${f(s)},${f(M_.dark)});}
`}else g+=` {vec3 t=q;float bend=t.x*t.x;t.y-=${f(my)}+${f(cv)}*bend*4.+${f(E.skew)}*t.x;t.z-=${f(.285)}-bend*.95;float ax=max(abs(t.x)-${f(E.mw)},0.);float tp=1.-.55*smoothstep(0.,${f(E.mw)},abs(t.x));
  float up=length(vec3(ax,t.y-.026*tp-${f(E.open/2)},t.z))-${f(E.lip)}*tp,lo=length(vec3(ax,t.y+.03*tp+${f(E.open/2)},t.z))-${f(E.lip*1.2)}*tp;
  d=smin(d,min(up,lo),.028);d=smax(d,-(length(vec3(ax,t.y/${f(1+E.open*14)},(t.z-.03)*.4))-.012),.014);}
`;
    g+=` d=smax(d,-(${E.cyc||E.side||E.many?'1.':`0.+sph(m,vec3(ex,.06,.27),${f(E.er*.96)})`}),.012);\n`;
    const HL=()=>{const hv=E.hv||0,H=E.hair=='bangs';return{base:E.sh=='box'?`bx(q,vec3(0,.13,-.035),${v(W*.95+.05,.43,.35)},.2)`:`ell(q,${v(0,.2+(hv==3?.04:0),-.07)},${v(Math.max(W*1.13,E.hw||0)+(hv==3?.07:0),Math.max(E.top,E.ht||0)*(hv==3?1.3:1.12),hv==3?.47:.42)})`,line:`(q.y-${H?f([.335,.25,.35,.31][hv])+['','+.05*sin(q.x*38.)','-.07*q.x','-.22*(1.-smoothstep(0.,.2,abs(q.x)))+.08'][hv]:f(.29)}+${H?'0.':'smoothstep(.26,.46,abs(q.x+.04))*.34-.12'}-smoothstep(.12,-.12,q.z)*.35)`}};
    if(E.hair)g+=` d=max(d,min(${HL().line}-.02,${HL().base}+.03));\n`;
    // eyes
    const eye=(cx,cy,cz,er,h,hl,sd)=>`{vec3 e=q-${v(cx,cy,cz)};float ed=length(e)-${f(er)};if(ed*${f(s)}<r.x){r=vec2(ed*${f(s)},${f(M_.eye)});gq=vec3(e.xy/${f(er)}-${`vec2(${f(E.gx)},${f(E.gy)})`},${f(E.iris)});}
  float lu=max(length(e)-${f(er*1.17)},${f(er*h)}-e.y+${f(sd*E.lt)}*e.x),ll=max(length(e)-${f(er*1.13)},e.y-${f(er*hl)});lu=max(lu,-(length(e)-${f(er*1.0)}));ll=max(ll,-(length(e)-${f(er)}));d=smin(d,lu,.034);d=smin(d,ll,.036);
  ${E.lash?`{float an=atan(e.x,e.z+.02);float an2=an-clamp(floor(an/.3+.5),-3.,3.)*.3;vec3 rr=vec3(sin(an2)*length(e.xz),e.y-${f(er*Math.min(h,.75))},cos(an2)*length(e.xz));float la=cap(rr,vec3(0,0,${f(er*1.1)}),vec3(0,.055,${f(er*1.75)}),.009,.004);r=U(r,la*${f(s*.8)},${f(M_.dark)});}`:''}}\n`;
    if(E.cyc)g+=eye(0,.15,.17,E.er*2.0,Math.max(E.lid,.25),Math.min(E.low,-.45),0);
    else if(E.many)g+=[0,.6,-.6,1.2,-1.2,1.8,-1.8].map((a,i)=>eye(W*1.0*Math.sin(a),.1,-.03+.36*Math.cos(a),.105,[.5,.1,.75,.3,.6,.4,.2][i],-.5,0)).join('');
    else if(E.side)g+=eye(W*1.02,.08,.02,E.er*1.75,E.lid,E.low,1)+eye(-W*1.02,.08,.02,E.er*1.75,E.lid,E.low,-1);
    else g+=eye(E.ex,.06,.27,E.er,E.lid+E.asym,E.low,1)+eye(-E.ex,.06,.27,E.er,E.lid-E.asym,E.low,-1);
    // brows
    const by=.06+E.er*1.55+E.brow,bz=.335;
    if(E.cyc)g+=` r=U(r,min(cap(q,${v(-.16,.36,.21)},${v(.0,.395+E.brow*.4,.275)},.016,.03),cap(q,${v(.16,.36,.21)},${v(.0,.395+E.brow*.4,.275)},.016,.03))*${f(s)},${f(M_.brow)});\n`;
    else if(!E.side&&!E.many&&E.bs!='none'){const z=bz+(E.bz||0),bs=E.lash&&E.bs=='bushy'?'thin':E.bs,R1=bs=='thin'?.009:bs=='bushy'?.034:bs=='dot'?.03:.019,sk=bs=='ridge';
      [1,-1].forEach(k=>{const a=E.asym*k*.22,i0=k*(bs=='uni'?0:bs=='dot'?E.ex-.02:E.ex-.085),x2=k*(E.ex+(bs=='dot'?.02:.115));
        const A=v(i0,by+E.tilt+a,z+(bs=='uni'?.02:0)),B=v(k*(E.ex+.02),by+.018+a,z-.005),C=v(x2,by-E.tilt*.8-.012+a,z-(bs=='dot'?.01:.075));
        g+=sk?` d=smin(d,min(cap(q,${A},${B},.034,.04),cap(q,${B},${C},.04,.02)),.035);`:` {float bd=min(cap(q,${A},${B},${f(R1)},${f(R1*1.15)}),cap(q,${B},${C},${f(R1*1.15)},${f(R1*.5)}))${bs=='bushy'?'+.009*sin(q.x*105.+q.y*50.+sin(q.x*31.)*2.)':''};r=U(r,bd*${f(s*(bs=='bushy'?.6:1))},${f(M_.brow)});}\n`})}
    if(E.raw)g+=E.raw(M_,s,E);
    if(E.ears){const er=(k,a,b)=>` {vec3 e=q-${v(k*W*.62,.17+E.top*.72,-.05)};float ca=${f(Math.cos(a))},sa=${f(Math.sin(a))};e.xy=vec2(e.x*ca-e.y*sa,e.x*sa+e.y*ca);float w=.095*(1.-smoothstep(-.02,.34,e.y)*.92);float o=max(ell(e,vec3(0,.12,0),vec3(.1,.24,.05)),-ell(e,vec3(0,.13,.05),vec3(.062,.18,.045)));d=smin(d,o,.03);}\n`;
      g+=E.ears=='ways'?er(1,.05)+er(-1,-1.55):er(1,.22)+er(-1,-.22)}
    if(E.hair){const hv=E.hv||0,long=E.hair=='long'||E.hair=='wind',H=E.hair=='bangs';
      g+=` {float st=sin(atan(q.x,q.z+.3)*${f([46,28,70,18][hv])}+noise(q*9.)*3.)*${f([.006,.011,.004,.016][hv])};float h=${HL().base};h=max(h,-${HL().line});
  ${long?(E.hair=='wind'?[0,1,2,3,4,5,6].map(j=>{const y=.44-j*.085,a=[-W*.55,y,-.2+.03*(j%3)],b=[-W-.3,y+.1+.05*Math.sin(j*2),-.2+.1*(j%3)],c2=[-W-.68,y-.04+.09*Math.sin(j*1.7),-.16+.08*(j%2)],d2=[-W-1.02-.22*((j*5)%3),y+.13+.16*Math.sin(j*2.3+1),-.1];return`h=smin(h,cap(q,${va(a)},${va(b)},.1,.075),.03);h=smin(h,cap(q,${va(b)},${va(c2)},.075,.055),.04);h=smin(h,cap(q,${va(c2)},${va(d2)},.055,.006),.04);`}).join(''):`h=smin(h,cap(q,${v(-W*.98,.2,-.03)},${v(-W*1.22,-.32,.05)},.12,.15),.08);h=smin(h,cap(q,${v(-W*1.22,-.32,.05)},${v(-W*1.05,[-.85,-.5,-1.25,-.7][hv],.16)},.15,${f([.05,.17,.03,.12][hv])}),.08);`):''}
  h+=${E.hair=='wind'?'mix(st,.007*sin(q.y*95.+sin(q.x*6.)*7.),smoothstep('+f(-W*.8)+','+f(-W*1.2)+',q.x))':'st'}+sin((q.y*${long&&E.hair!='wind'?['20.','34.','6.','48.'][hv]:'0.'}+q.x*${E.hair=='wind'?'0.':'60.'}))*.004;r=U(r,h*${f(s*.8)},${f(M_.hair)});}\n`}
    if(E.spoon){const D=E.sp||1,ax=rot(Math.PI/2*D-D*.73,0,0);g+=` {vec3 e=${loc(ax,[.03*D,my,.31],'q')};e.y-=e.z*.12;${(E.sv||0)<4?'e.xy=vec2(e.y,-e.x);':''}float sp=${[
      `min(cap(e,vec3(0),vec3(0,0,.42),.017,.013),ell(e,vec3(0,0,.5),vec3(.075,.028,.11)))`,
      `min(cap(e,vec3(0),vec3(0,0,.4),.017,.014),min(bx(e,vec3(0,0,.42),vec3(.07,.014,.03),.012),cap(vec3(abs(abs(e.x)-.035),e.yz),vec3(.021,0,.42),vec3(.021,.01,.58),.011,.007)))`,
      `min(min(cap(e,vec3(0),vec3(0,0,.4),.024,.024),length(vec2(length(e.xz-vec2(0.,.5))-.085,e.y))-.022),bx(vec3(e.xy,abs(e.z-.13)),vec3(-.06,0.,.045),vec3(.055,.016,.022),.006))`,
      `max(min(bx(e,vec3(0,0,.2),vec3(.034,.018,.24),.012),length((e-vec3(0,0,.5))*vec3(1.,1.6,1.))-.095),-bx(e,vec3(0,0,.56),vec3(.04,.1,.07),.01))`,
      `min(cap(e,vec3(0),vec3(0,0,.42),.028,.028),max(abs(length(e.xy)-.03-max(e.z-.4,0.)*max(e.z-.4,0.)*2.8)-.009,abs(e.z-.52)-.13))`][E.sv||0]};r=U(r,sp*${f(s*.75)},${f(M_.metal)});}\n`}
    if(E.grass)g+=` for(int i=0;i<24;i++){float u=(float(i)+.5)/12.-1.,k=.5+.5*sin(float(i)*12.9),m=.5+.5*sin(float(i)*7.3+1.);vec3 a=vec3(u*.09,${f(my)},.27),b=vec3(u*.19+.06*(m-.5),${f(my+.01)}+.09*k,.47+.07*m),e=vec3(u*(.26+.14*k)+.05*(m-.5),${f(my-.1)}+.08*k-.06*m,.58+.06*m),h=vec3(u*(.3+.2*k)+.08*(m-.5),${f(my-.27)}-.3*m*k-.06*k,.56+.05*k);
  float gr=1e5;vec3 o=a;for(int j=1;j<6;j++){float t=float(j)*.2,w=1.-t;vec3 n=w*w*w*a+3.*w*w*t*(b+vec3(0,.05,.04))+3.*w*t*t*e+t*t*t*h;gr=min(gr,cap(q,o,n,.021*(1.15-t)+.003,.021*(.95-t)+.003));o=n;}r=U(r,gr*${f(s*.9)},${f(M_.grass)});}
 {vec3 e=q-vec3(.3,${f(my-.12)},.66);float an=atan(e.y,e.x),fl=length(vec2(length(e.xy)-.0,e.z*2.5))-.062-.018*cos(an*7.);r=U(r,fl*${f(s*.5)},${f(M_.white)});r=U(r,(length(e-vec3(0,0,.03))-.028)*${f(s)},${f(M_.gold)});r=U(r,cap(q,vec3(.08,${f(my)},.3),vec3(.3,${f(my-.12)},.63),.012,.012)*${f(s)},${f(M_.grass)});}\n`;
    if(E.star)this.star=[c,M,s,E];
    g+=` return d*${f(s*.9)};}\n`;this.fns+=g;(own?this.parts:this.body).push(own?`{float hh=hd${i}(p,r);r=U(r,hh,${f(own)});}`:`b=smin(b,hd${i}(p,r),${f(.05*s)});`);}
  hand(c,M,s,m){const i=this.n++;if(!this.hf){this.hf=1;this.fns+=`float hand(vec3 q){float bd=length(q-vec3(0,.5,0))-.62;if(bd>.25)return bd;float d=bx(q,vec3(0,.33,0),vec3(.2,.22,.075),.07);d=smin(d,cap(q,vec3(0,-.02,0),vec3(0,.2,0),.12,.13),.12);
 d=smin(d,cap(q,vec3(-.155,.5,0),vec3(-.2,.8,.03),.056,.045),.03);d=smin(d,cap(q,vec3(-.052,.52,0),vec3(-.065,.92,.02),.057,.046),.03);d=smin(d,cap(q,vec3(.052,.52,0),vec3(.07,.88,.02),.057,.046),.03);d=smin(d,cap(q,vec3(.155,.5,0),vec3(.2,.73,.03),.05,.04),.03);
 return smin(d,smin(cap(q,vec3(.15,.22,.03),vec3(.32,.4,.07),.075,.06),cap(q,vec3(.32,.4,.07),vec3(.38,.56,.08),.058,.046),.02),.06);}\n`}
    this.body.push(`b=smin(b,hand(${loc(M,c)}/${f(s)})*${f(s)},.02);`)}
  source(sk,bg,fl,opt={}){const mats=this.mats.map((m,i)=>` if(abs(m-${f(i+1)})<.5){c=${va(m.c)};g=${f(m.g)};${m.extra}}`).join('\n');const st=this.star;
    return KIT+this.fns+`
vec2 map(vec3 p){vec2 r=vec2(${opt.noground?'1e5':'p.y'},0.);float b=1e5;${this.body.join('\n ')}
 ${this.disp}
 r=U(r,b,99.);${this.parts.join('\n ')}
 return r;}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec3 bgc(vec2 u){vec3 c=${va(hex(bg))};return c*(1.12-.55*dot(u-vec2(-.25,.25),u-vec2(-.25,.25)));}
void main(){vec2 u=(gl_FragCoord.xy+off-.5*res)/res.y;vec3 w=normalize(ta-ro),s=normalize(cross(w,vec3(0,1,0))),up=cross(s,w);vec3 rd=normalize(w*fov+s*u.x*flip+up*u.y);
 vec3 L=normalize(s*-.62*flip+up*.78-w*.55);
 float t=.5;vec2 h;bool hit=false;for(int i=0;i<190;i++){h=map(ro+rd*t);if(h.x<.0007*t){hit=true;break;}t+=h.x*.82;if(t>40.)break;}
 if(mask>.5){gl_FragColor=vec4(hit&&h.y>.5?1.:0.);return;}
 vec3 col=bgc(u);
 if(hit){vec3 p=ro+rd*t;h=map(p);vec3 q=gq;float m=h.y;vec3 n=nor(p),c=${va(hex(fl))};float g=0.;if(m>98.){vec3 bq=p*vec3(9.,9.,9.);float e=.05,b0=fbm(bq)+.35*noise(bq*5.);n=normalize(n-.16*vec3(fbm(bq+vec3(e,0,0))+.35*noise((bq+vec3(e,0,0))*5.)-b0,fbm(bq+vec3(0,e,0))+.35*noise((bq+vec3(0,e,0))*5.)-b0,fbm(bq+vec3(0,0,e))+.35*noise((bq+vec3(0,0,e))*5.)-b0)/e*.55);}
  if(m>98.){c=${va(hex(sk))};g=.22;c*=.86+.3*fbm(p*vec3(5.,3.,5.));${st?`{vec3 z=${loc(st[1],st[0])}/${f(st[2])};if(z.z>0.&&star(z.xy-${`vec2(0.,${f({box:.31,wide:.27,pear:.37,ball:.27}[st[3].sh]||.19+st[3].top*.6)})`},.085)<0.)c=vec3(.9,.87,.78);}`:''}${this.skinPaint}}
${mats}
  if(abs(m-1.)<.5){float d=length(q.xy);c=vec3(.86,.82,.74);if(d<q.z)c=${va(hex(opt.iris||'#5b4a2a'))}*(.5+.9*d/q.z);if(d<q.z*.55)c=vec3(.008);g=.9;}
  float dif=max(dot(n,L),0.),sh=1.,k=.03;for(int i=0;i<44;i++){float d=map(p+n*.006+L*k).x;sh=min(sh,.5+.5*d/(.075*k));if(sh<0.)break;k+=clamp(d,.02,.22);if(k>7.)break;}sh=max(sh,0.);sh=sh*sh*(3.-2.*sh);
  float ao=0.,sc=1.;for(int i=0;i<5;i++){float a=.015+.13*float(i);ao+=(a-map(p+n*a).x)*sc;sc*=.72;}ao=clamp(1.-1.15*ao,0.,1.);
  vec3 H=normalize(L-rd);float fr=pow(1.-max(dot(n,-rd),0.),4.);
  float sss=m>98.?.12:0.;
  col=c*(vec3(1.,.93,.82)*2.7*mix(dif,(dot(n,L)+.35)/1.35,sss*2.)*mix(sh,1.,sss*.3)+ao*(.5+.5*n.y)*vec3(.36,.42,.5)*.75+ao*.12+ao*max(dot(n,normalize(s*.9*flip-w*.1)),0.)*vec3(.5,.42,.36)*.35);
  float sp=pow(max(dot(n,H),0.),mix(18.,140.,g));col+=g*sp*sh*vec3(1.,.95,.86)*(.35+1.3*g)+fr*ao*.10*bgc(u);
  if(m<.5){vec3 bgk=bgc(u);float lit=(max(sh,0.)*.72+.28)*(.35+.65*ao);${opt.cove?`col=bgk*mix(1.,lit*1.04,1.);col=mix(col,bgk,smoothstep(6.,17.,length(p.xz)));`:`c*=.9+.25*fbm(p*vec3(2.,1.,7.));col=c*lit*1.25*(1.1-.5*dot(u,u));col=mix(col,bgk,smoothstep(8.,26.,length(p.xz))*.55);`}}
 }
 col*=1.-.32*dot(u,u);col=col*(1.+col*.12)/(1.+col*.42);col=pow(clamp(col,0.,1.),vec3(.4545));
 gl_FragColor=vec4(col,1.);}`}
}
let GLc,gl;
const shut=()=>{GLc=gl=null};
// draws a built horse on any canvas. big pictures go through in tiles so slow graphics cards don't choke
function shoot(cv,src,cam,ss=2){
  if(!gl||gl.isContextLost()){GLc=document.createElement('canvas');gl=GLc.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});if(!gl)throw new Error('needs webgl');const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)}
  const P=gl.createProgram(),sh=[];for(const [t,s] of [[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,src]]){const o=gl.createShader(t);sh.push(o);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(P,o)}
  gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS)){const l=gl.getShaderInfoLog(sh[1])||gl.getProgramInfoLog(P)||'';throw new Error('shader: '+l.slice(0,200)+' :: '+(src.split('\n')[(+(/0:(\d+)/.exec(l)||[])[1]||1)-1]||'').slice(0,300))}
  gl.useProgram(P);const a=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);const u=n=>gl.getUniformLocation(P,n);
  const draw=(W,m,T=W,ox=0,oy=0)=>{if(GLc.width!=T||GLc.height!=T)GLc.width=GLc.height=T;gl.viewport(0,0,T,T);gl.uniform2f(u('res'),W,W);gl.uniform2f(u('off'),ox,oy);gl.uniform3f(u('ro'),...cam.ro);gl.uniform3f(u('ta'),...cam.ta);gl.uniform1f(u('fov'),cam.fov);gl.uniform1f(u('flip'),cam.flip||1);gl.uniform1f(u('mask'),m);gl.drawArrays(gl.TRIANGLES,0,3)};
  // stand back until the whole thing fits
  for(let k=0;k<3&&cam.fit;k++){const N=120,q=new Uint8Array(N*N*4);if(!k)cam.dist*=1.7;place(cam);draw(N,1);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,q);let a=N,b=0,c=N,d=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(q[(y*N+x)*4]>99){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
    if(b<a)break;const w=(b-a+1)/N,h=(d-c+1)/N,dx=((a+b+1)/2/N-.5)*(cam.flip||1),dy=(c+d+1)/2/N-.5,z=cam.dist/cam.fov,sy=Math.sin(cam.pitch),cp=Math.cos(cam.pitch);
    cam.ta=[cam.ta[0]+z*(dx*Math.cos(cam.yaw)-dy*sy*Math.sin(cam.yaw)),cam.ta[1]+z*dy*cp,cam.ta[2]+z*(-dx*Math.sin(cam.yaw)-dy*sy*Math.cos(cam.yaw))];cam.dist*=Math.max(w,h)/cam.fit}
  place(cam);const S=cv.width,W=S*ss,T=Math.min(W,800),g2=cv.getContext('2d');g2.imageSmoothingEnabled=true;g2.imageSmoothingQuality='high';
  for(let y=0;y<W;y+=T)for(let x=0;x<W;x+=T){draw(W,0,T,x,y);g2.drawImage(GLc,0,0,T,T,x/ss,S-(y+T)/ss,T/ss,T/ss)}
  sh.forEach(o=>gl.deleteShader(o));gl.deleteProgram(P)}
function place(cam){const d=cam.dist,x=cam.yaw,y=cam.pitch;cam.ro=[cam.ta[0]+d*Math.sin(x)*Math.cos(y),cam.ta[1]+d*Math.sin(y),cam.ta[2]+d*Math.cos(x)*Math.cos(y)]}
// never seen one, second pass. 24 big ideas dealt over two sheets, so seed 2n and 2n+1 never share one.
let R=Math.random;const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rr=(a,b)=>a+(b-a)*R(),pick=a=>a[R()*a.length|0];function shuffle(a){a=a.slice();for(let i=a.length;i>1;){const j=R()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a}
// lid: how low the top lid is (-1 shut, .9 wide). tilt + = sad. curve + = smile
const MOOD={
 sad:{lid:.12,low:-.55,tilt:.06,brow:.02,curve:-.9,gy:-.12,mw:.1},
 alarmed:{lid:1.1,low:-1,tilt:.02,brow:.085,curve:-.1,open:.06,mw:.045,iris:.34},
 furious:{lid:.3,low:-.35,tilt:-.062,brow:-.03,curve:-.8,mw:.15,iris:.42},
 smug:{lid:.16,low:-.3,tilt:-.01,brow:.03,curve:1.0,skew:.16,mw:.14,asym:.12,gx:.3},
 asleep:{lid:-.42,low:-.4,tilt:.015,brow:.03,curve:.25,mw:.09},
 suspicious:{lid:.12,low:-.02,tilt:-.03,brow:-.012,curve:-.2,mw:.09,gx:.5,asym:.05},
 delighted:{lid:.62,low:-.3,tilt:.03,brow:.06,curve:1.5,mw:.18},
 confused:{lid:.5,low:-.6,tilt:.012,brow:.035,curve:-.3,skew:-.2,mw:.08,asym:.3},
 proud:{lid:.15,low:-.62,tilt:-.012,brow:.055,curve:-.35,mw:.1,gy:-.25,lip:.04},
 worried:{lid:.75,low:-.8,tilt:.07,brow:.04,curve:-.6,mw:.08,gx:-.45,iris:.4},
 blank:{lid:.85,low:-.95,tilt:0,brow:.03,curve:0,mw:.07,iris:.36},
 tired:{lid:.14,low:-.5,tilt:.04,brow:.01,curve:-.35,mw:.11,gy:-.3}};
const BUILD=[ // bone structure and features, dealt one each. sh = head shape, bs = brows
 {sh:'egg',w:.25,top:.42,jaw:.72,chin:.09,nl:.15,nb:.045,ty:-.17,br:.03,hump:.05,bs:'thin',er:.075},
 {sh:'ball',w:.42,top:.4,jaw:1,chin:.1,nl:.05,nb:.1,ty:-.08,br:.012,bs:'none',er:.07},
 {sh:'box',w:.36,top:.42,jaw:1,chin:.1,nl:.06,nb:.075,ty:-.12,br:.045,bs:'uni',bz:-.035,er:.085},
 {sh:'cone',w:.33,top:.45,jaw:.8,chin:.07,nl:.07,nb:.05,ty:-.09,br:.025,bs:'dot',er:.11},
 {sh:'pear',w:.34,top:.36,jaw:1,chin:.1,nl:.1,nb:.085,ty:-.13,br:.03,bs:'ridge',bz:-.03,er:.08},
 {sh:'wide',w:.36,top:.34,jaw:.8,chin:.1,nl:.02,nb:.05,ty:-.06,br:.012,bs:'none',er:.13},
 {sh:'moon',w:.29,top:.42,jaw:.9,chin:.1,nl:.13,nb:.055,ty:-.13,br:.035,hump:.06,bs:'bushy',bz:-.01,er:.07},
 {sh:'egg',w:.38,top:.31,jaw:1.12,chin:.2,nl:.05,nb:.065,ty:-.1,br:.04,bs:'block',er:.085},
 {sh:'egg',w:.31,top:.36,jaw:.62,chin:.05,nl:.17,nb:.04,ty:-.03,br:.024,bs:'thin',er:.125},
 {sh:'ball',w:.42,top:.4,jaw:1,chin:.1,nl:.16,nb:.06,ty:-.16,br:.03,bs:'bushy',er:.09},
 {sh:'pear',w:.36,top:.36,jaw:1,chin:.1,nl:.03,nb:.055,ty:-.07,br:.014,bs:'dot',bz:-.03,er:.115},
 {sh:'box',w:.28,top:.42,jaw:1,chin:.1,nl:.14,nb:.065,ty:-.17,br:.035,bs:'ridge',bz:-.03,er:.07}];
const HW={ball:[.5,.44],box:[.4,.5],wide:[.53,.36],pear:[.33,.36],cone:[.36,.5],moon:[.33,.44],egg:[0,0]};
function face(mood,bone,o={}){const b=BUILD[bone];return{cheek:rr(.07,.12),ex:Math.max(b.w*rr(.46,.56),b.er*1.3),nx:0,nh:0,lip:rr(.018,.04),open:0,skew:0,asym:0,gx:0,gy:0,iris:.5,lt:0,hw:HW[b.sh][0],ht:HW[b.sh][1],...b,...MOOD[mood],...o}}
const T={full:0,port:1};
const IDEAS=[ // [key, portrait?, moods that suit, ways to say it, blocks]
 ['hands',0,['worried','proud','blank'],['its 15 hands tall.','they measure it in hands. this one was 15.'],'legs feet body ears hair tail star prize'],
 ['frogs',0,['proud','smug','blank'],['theres a frog in every foot. look it up.'],'feet legs'],
 ['chair',0,['tired','suspicious','asleep'],['u can sit on it. its comfy.'],'top mark tail prize'],
 ['two',0,['proud','smug','confused'],['it was number 2 in the race.'],'mark top tail prize ears'],
 ['coat',0,['suspicious','smug','sad'],['it has a nice brown coat.','it gets a thicker coat for winter.'],'mark top'],
 ['barrel',0,['confused','worried','furious'],['the body is a barrel basically.'],'mark prize'],
 ['table',0,['sad','blank','tired'],['flat back. a leg on each corner.'],'mark top feet legs prize'],
 ['sticks',0,['delighted','smug','worried'],['its huge but the legs r so skinny.'],'legs feet prize'],
 ['tree',0,['suspicious','blank','smug'],['it was behind a tree. saw both ends.'],'mark top prize'],
 ['jump',0,['alarmed','worried','blank'],['it can jump really high.'],'top feet prize'],
 ['tipped',0,['blank','proud','tired'],['it was lying on its side. thats normal.'],'top tail feet mouth prize hair'],
 ['jockey',0,['furious','tired','suspicious'],['a really small guy sits on it.'],'top'],
 ['twohead',0,['furious','suspicious','confused'],['maybe it was 2 horses. they were close.'],'top hair prize'],
 ['wheels',0,['proud','delighted','smug'],['legs at the front. wheels at the back.'],'legs feet mark'],
 ['drink',0,['suspicious','sad','alarmed'],['it eats off the floor.'],'top hair'],
 ['leaving',0,['suspicious','smug','furious'],['i saw it leaving.'],'top hair ears prize mouth'],
 ['box',0,['worried','suspicious','sad'],['it comes in a box.','they move it around in a box.'],'mark top tail prize'],
 ['steps',0,['tired','proud','smug'],['u need steps to get on it.'],'top mark tail'],
 ['plug',0,['blank','proud','alarmed'],['its 1 horsepower.'],'tail top'],
 ['stall',0,['alarmed','furious','worried'],['it lives in a stall.'],'mark top tail prize'],
 ['tub',0,['smug','asleep','proud'],['they give it baths.'],'mark top tail feet prize star'],
 ['chest',0,['proud','suspicious','blank'],['it has a really big chest.'],'mark prize'],
 ['cart',0,['tired','alarmed','confused'],['it pulls a cart.'],'tail top'],
 ['footstool',0,['smug','tired','proud'],['it rests 1 leg at a time.'],'feet legs prize'],
 ['knees',0,['worried','sad','confused'],['the knees r huge.'],'feet legs'],
 ['bed',0,['asleep'],['it sleeps standing up.'],'mark top tail feet ears hair eyes prize'],
 ['butt',0,['worried','furious','delighted'],['the back end is so much bigger.'],'top feet'],
 ['feathers',0,['proud','smug','delighted'],['it has feathers on its feet. real thing.'],'feet legs'],
 ['roll',0,['delighted','blank','smug'],['it rolls on its back.'],'top tail feet hair prize ears'],
 ['sit',0,['tired','sad','blank'],['it sat down for a minute.'],'top tail feet'],
 ['foal',0,['tired','proud','worried'],['there was a small one under it.'],'feet'],
 ['springs',0,['alarmed','delighted','confused'],['its really bouncy when it goes.'],'feet legs'],
 ['veil',1,['proud','sad','delighted'],['it wears a bridle.'],'hair ears star prize'],
 ['collar',1,['tired','furious','blank'],['it had a collar on. for work.'],'prize'],
 ['bucket',1,['suspicious','worried','blank'],['it puts its whole face in the bucket.'],'mouth prize'],
 ['blinkers',1,['blank','furious','alarmed'],['it wears blinkers.'],'hair ears prize'],
 ['tongue',1,['delighted','smug','blank'],['the tongue just hangs out.'],'mouth prize'],
 ['tache',1,['proud','sad','suspicious'],['this one had a moustache. they can do that.'],'mouth prize hair'],
 ['around',1,['alarmed','suspicious','blank'],['it can see nearly all the way round.'],'eyes hair star prize'],
 ['flies',1,['tired','sad','furious'],['theres always flies on it.'],'eyes prize mouth hair star'],
 ['long',1,['sad','tired','blank'],['it has a really long face.','the face is long. like really long.'],'mouth hair prize'],
 ['teeth',1,['delighted','alarmed','furious'],['big teeth. it shows u all of them.'],'mouth prize'],
 ['sides',1,['blank','alarmed','proud'],['the eyes are on the sides.'],'eyes ears hair prize'],
 ['oneeye',1,['blank','sad','proud'],['from where i was u could see 1 eye.'],'eyes hair prize'],
 ['nose',1,['proud','suspicious','furious'],['huge nose holes. u could fit a fist.'],'mouth prize star hair'],
 ['grass',1,['blank','delighted','suspicious'],['it eats grass. all day.'],'mouth prize'],
 ['wind',1,['proud','smug','asleep'],['long hair. it blows around.'],'hair prize mouth'],
 ['neck',1,['suspicious','confused','delighted'],['the neck is so long.'],'hair prize mouth'],
];
const EXTRA=[
 ['tail',['it has a ponytail. on the back.'],{tail:'pony'}],['tail',['it hits flies with the tail.'],{tail:'swat'}],['tail',['the tail is braided.'],{tail:'braid'}],['tail',['tail like a broom.'],{tail:'broom'}],
 ['feet',['it wears shoes. metal ones.'],{feet:'shoes'}],['feet',['white socks.'],{feet:'socks'}],
 ['top',['they put a seat on top.'],{top:'seat'}],
 ['mark',['its got those apple spots.'],{mark:'apples'}],['mark',['they call it a strawberry one.'],{mark:'berry'}],['mark',['the guy said its a paint.'],{mark:'paint'}],
 ['ears',['pointy ears.','ears on top.'],{ears:'up'},1],['ears',['the ears go different ways.'],{ears:'ways'},1],
 ['hair',['it has bangs.'],{hair:'bangs'},1],['hair',['long hair. all on one side.'],{hair:'long'},1],
 ['eyes',['really nice eyelashes.'],{lash:1},1],['mouth',['it has a metal thing in its mouth.'],{spoon:1},1],['prize',['it won a ribbon.'],{prize:1}],['star',['a white star on the forehead.'],{star:1},1]];
const SKIN=[['they said its a blue one.','#6f9cc4'],['its white but they call it grey.','#cdc7b8'],['its a lilac one.','#a78fc6'],['its silver.','#a9b0b4'],['it rolled in the grass. so its green.','#7fa07a'],['its a blue one. so blue.','#2f5fc4'],['it loves mints.','#8fd0b8'],['they said its a bay. like the water i guess.','#3c9c98'],['they call that color rose.','#ee6ea6']];
const ROOM=[['#b9bcbd',1],['#d8cfc0',1],['#8d2f2a',1],['#28453d',1],['#c7b7d3',1],['#e0a93a',1],['#23293d',1],['#9fbfc9',1],['#d98f7e',1],['#5c6b3f',1],['#ece8df',1],['#6b4a63',1]];
const lum=h=>{const c=hex(h);return .3*c[0]+.6*c[1]+.1*c[2]},dist=(a,b)=>{const p=hex(a).map(Math.sqrt),q=hex(b).map(Math.sqrt);return Math.hypot(...p.map((x,i)=>x-q[i]))};
function deck(seed){R=rng((seed>>2)*7919+13);const Q=seed&3,F=shuffle(IDEAS.filter(i=>!i[1])),P=shuffle(IDEAS.filter(i=>i[1]));const mine=[...F.slice(Q*8,Q*8+8),...P.slice(Q*4,Q*4+4)];const V0=EXTRA.map(()=>R()*60|0),sw=R()*2|0,exAll=EXTRA.filter(e=>e[2].tail!='swat'||(Q&1)==sw);
  R=rng(seed*104729+7);let order=null;for(let k=0;k<300;k++){const o=shuffle(mine);if(o.every((x,i)=>!(x[1]&&i%4&&o[i-1][1])&&!(x[1]&&i>3&&o[i-4][1]))){order=o;break}}order=order||mine;
  let moods=null,best=-1;for(let k=0;k<400&&best<12;k++){const used=new Set(),a=shuffle([...Array(12).keys()]),m=[];a.forEach(i=>{const c=shuffle(order[i][2]).find(x=>!used.has(x))||shuffle(Object.keys(MOOD).filter(x=>x!='asleep')).find(x=>!used.has(x))||'asleep';used.add(c);m[i]=c});const sc=m.filter((x,i)=>order[i][2].includes(x)).length;if(sc>best){best=sc;moods=m}}
  const bones=shuffle([...Array(12).keys()]);let ex=shuffle(exAll),cols=shuffle(SKIN),rooms=shuffle(ROOM);
  return order.map((I,i)=>{const block=new Set((I[4]||'').split(' ')),s={k:I[0],port:I[1],mood:moods[i],bone:bones[i]},t=[pick(I[3])];let want=R()<.5?1:2;if(I[0]=='tree'||I[0]=='neck'||I[0]=='stall')want=1;
    for(let j=0;j<ex.length&&want;j++){const e=ex[j];if(block.has(e[0])||(e[2].mark=='paint'&&['roll','tipped','sit'].includes(I[0]))||(e[2].mark=='berry'&&(['roll','sit'].includes(I[0])||s.hair))||(e[2].hair&&(s.mark=='berry'||I[0]=='two'))||(e[2].tail=='braid'&&['table','barrel','coat','chest'].includes(I[0]))||(I[1]&&!e[3])||(s.lash&&moods[i]=='asleep'))continue;if(e[2].lash&&moods[i]=='asleep')continue;if(e[0]=='star'&&(I[0]=='oneeye'||I[0]=='bed'||I[0]=='neck'||I[0]=='wind'))continue;block.add(e[0]);if(e[0]=='eyes')block.add('hair');if(e[0]=='hair'){block.add('eyes');block.add('star');block.add('ears')}if(e[0]=='star'||e[0]=='ears')block.add('hair');Object.assign(s,e[2]);s[Object.keys(e[2])[0]+'v']=V0[EXTRA.indexOf(e)]+(e[2].tail=='swat'?Q>>1:Q);t.push(pick(e[1]));ex.splice(j--,1);want--}
    if(cols.length<3)cols=cols.concat(shuffle(SKIN));
    const ci=cols.findIndex(q=>!(s.star&&lum(q[1])>.33)&&!(q[1]=='#ee6ea6'&&['long','neck','table','nose','stall','cyc','oneeye'].includes(I[0])));const c=cols.splice(Math.max(ci,0),1)[0];if(s.star&&s.mark=='paint')s.mark=null,t.splice(t.findIndex(x=>/paint/.test(x)),1);s.skin=s.mark=='berry'?'#ef6f98':s.mark=='paint'?'#d6d0c1':c[1];if(!s.mark&&R()<.45&&t.length<4)t.splice(1,0,c[0]);
    let ri=rooms.findIndex(q=>dist(q[0],s.skin)>.42);if(ri<0)ri=0;s.room=rooms.splice(ri,1)[0];s.flip=R()<.5;s.seed=R()*1e9|0;
    s.text=pick(['ok so ','so ','ok. ','','',''])+t.join(' ')+pick([' thats it.',' idk.',' thats all i got.','','','']);return s})}

function build(s){R=rng(s.seed);const S=new Solid(),k=s.k;S.light=lum(s.skin)>.28;const M={eye:S.mat('#ffffff',.9),dark:S.mat('#1a1214',.5),tooth:S.mat('#efe6cc',.7),brow:S.mat(pick(['#2a1d1a','#6e3a1c','#3a3a40','#efe9dc','#c07a2a'].filter(h=>dist(h,s.skin)>.4)),.1),metal:S.mat('#b9c2c9',.95),leaf:S.mat('#5f9a35',.2),wood:S.mat('#9a5f33',.3,'c*=.65+.7*fbm(vec3(p.x*2.,p.y*22.,p.z*22.));'),red:S.mat('#c8231f',.8),white:S.mat('#f0ece0',.1),frog:S.mat('#6f9a2e',.75,'c=mix(c,vec3(.75,.72,.4),smoothstep(.10,.02,p.y));')};
  M.hair=S.mat(pick(['#2b1a14','#c8872e','#6e2f16','#e9cf86'].filter(h=>dist(h,s.skin)>.35)),.55);M.nail=S.mat('#f6dccb',.75);M.pink=S.mat('#e8799f',.2);M.gold=S.mat('#e2ab2f',.6);M.tongue=S.mat('#d23a5e',.7);M.lampOn=S.mat('#ff9a1a',.9,'c=vec3(1.9,.62,.05);');M.lampOff=S.mat('#a84a08',.9);
  {const cs=['#c98a2e','#e0c793','#8a4a1e'];S.hoofm=S.mat(cs.map(h=>[Math.min(dist(h,s.skin),dist(h,s.room[0])),h]).sort((a,b)=>b[0]-a[0])[0][1],.6)}M.grass=S.mat('#5f9a2c',.25,'c*=.55+.9*noise(p*vec3(23.,3.,23.));');
  // a bald round dome on a bare neck reads wrong. those get a square, wide or heavy-jawed head instead
  const F=o=>{const E0=F0(o);if(!o.sh&&!s.hair&&'egg moon'.includes(E0.sh)&&(s.port?!s.ears&&!'veil wind bucket long'.includes(k):'table two tub chair stall box coat'.includes(k)&&!s.ears)||!o.sh&&!s.hair&&!s.ears&&'egg moon'.includes(E0.sh)&&hex(s.skin)[0]>.55&&hex(s.skin)[1]<.3||(o.dome&&E0.sh=='moon'))E0.sh=['box','wide','pear','ball'][s.bone%4];if(k=='long'&&(!s.ears||'egg moon cone'.includes(E0.sh)))E0.sh='box';if(s.port&&!s.hair&&E0.sh=='pear'&&s.skin=='#ee6ea6')E0.sh='box';if(s.star&&E0.bs=='ridge')E0.bs='thin';return E0};
  const F0=o=>face(s.mood,s.bone,{lash:s.lash,ears:s.ears,hair:s.hair,hv:(s.hairv||0)%4,spoon:s.spoon,sv:(s.spoonv||0)%5,star:s.star,...o});
  let cam={yaw:.42,pitch:.09,dist:9.2,ta:[0,1.15,0],fov:3.1},opt={cove:1};
  // ---- close portraits: shoulders cut by the frame, like a sitter
  if(s.port){const hs=1.25;let o={},hc=[0,2.05,0],yaw=rr(.12,.45)*(R()<.5?1:-1),pitch=rr(-.06,.06),roll=rr(-.07,.07);cam={yaw:0,pitch:.03,dist:7.5,ta:[0,1.8,0],fov:3.1};
    if(k=='long'){o={el:1.05,ex:.17,flat:1};o.er=.095;hc=[0,2.72,0];cam.ta=[0,2.08,0];cam.dist=s.ears?11.6:10.6;if(s.ears)cam.ta[1]=2.2;yaw*=.8}
    if(k=='neck')o={flat:1};
    if(k=='teeth')o={teeth:1.75,mw:.24,curve:.55,nl:.05,w:.38,jaw:1.02,chin:.13};
    if(k=='sides')o={side:1,nb:.09,br:.05,nl:.05,er:.105,w:.33,lid:.45,low:-.55,gx:0};
    if(k=='oneeye')o={cyc:1,er:.1,nl:.03,gx:0,gy:0};
    if(k=='nose'){o={sh:'egg',w:.37,top:.4,jaw:1,chin:.14,nb:.15,nh:.05,nl:.11,ty:-.15,br:.04,hump:0,ex:.2,er:.1,bz:0,hw:0,ht:0,curve:.12};pitch=-.2}
    if(k=='grass')o={grass:1,mw:.13,open:.03};
    if(k=='wind'){o={hair:'wind'};yaw=.3;hc=[.55,2.0,0];cam.dist=11.9;cam.ta=[-.12,1.75,0]}
    if(k=='veil'){yaw*=.7;o.bs='arc';o.nl=.045;o.raw=(m,z)=>{let t=`{float fo=.011*sin(atan(q.x,q.z+.1)*16.);vec3 e=q-vec3(0,.05,-.12);e.y=e.y>0.?e.y:e.y*.42;float h=abs(ell(e,vec3(0),vec3(.56,.5,.42))+fo)-.02;h=smax(smax(h,q.z-.04,.03),-.95-q.y,.03);r=U(r,h*${f(z*.6)},${f(m.white)});}`;for(let i=0;i<9;i++){const a=(i/8-.5)*2.7;t+=`r=U(r,(length(q-${v(.4*Math.sin(a),.12+.42*Math.cos(a),.1)})-.07+.014*sin(atan(q.y-${f(.12+.42*Math.cos(a))},q.x-${f(.4*Math.sin(a))})*6.))*${f(z*.8)},${f(i%2?M.pink:m.white)});r=U(r,(length(q-${v(.4*Math.sin(a),.12+.42*Math.cos(a),.17)})-.022)*${f(z)},${f(M.gold)});`}return t}}
    if(k=='tongue'){o.open=.045;o.mw=.1;o.lip=.02;o.curve=.4;o.skew=0;const D=yaw>0?-1:1;o.raw=(m,z)=>`{vec3 e=q-vec3(0,-.24,.36);e.x*=${f(D)};float y=clamp(-e.y/.42,-.15,1.);e.x-=.13*y*y+.02;e.z-=.2*smoothstep(-.08,.15,-e.y)-.12+.06*y*y;float w=.11+.065*smoothstep(-.02,.6,y);float cu=e.z-.5*e.x*e.x;float d=max(length(max(vec2(abs(e.x)-w+.07,-e.y-.35),0.))-.07,e.y-.03);d=length(max(vec2(d,abs(cu)-.012),0.))+min(max(d,abs(cu)-.012),0.)-.022;d+=.014*exp(-pow(e.x*38.,2.))*step(0.,cu)*smoothstep(.1,.4,y);r=U(r,d*${f(z*.55)},${f(M.tongue)});}`}
    if(k=='tache')o.dome=1,o.raw=(m,z)=>`{vec3 e=vec3(abs(q.x),q.y,q.z);float t=cap(e,vec3(.03,-.2,.35),vec3(.17,-.27,.34),.05,.066);t=smin(t,cap(e,vec3(.17,-.27,.34),vec3(.37,-.24,.25),.066,.05),.04);t=smin(t,cap(e,vec3(.37,-.24,.25),vec3(.53,-.03,.2),.05,.008),.05);t+=.006*sin(e.y*130.+e.x*45.);r=U(r,t*${f(z*.75)},${f(m.hair)});}`;
    if(k=='bucket'){o.gy=.1;o.raw=(m,z)=>`{vec3 e=q-vec3(0,-.36,.12);float R=.43+.12*(e.y+.3);float b=max(abs(length(e.xz)-R)-.014,abs(e.y)-.36);b=min(b,max(length(e.xz)-R,abs(e.y+.35)-.012));b=min(b,length(vec2(length(e.xz)-R-.012,e.y-.36))-.024);b=min(b,length(vec2(length(e.xz)-R-.006,e.y-.12))-.013);r=U(r,b*${f(z*.85)},${f(m.metal)});vec3 h=e-vec3(0,.3,0);float c=max(length(vec2(length(h.xy*vec2(1.,1.))-.485,h.z*1.-h.y*.0-.0))-.014,h.y*1.);r=U(r,max(length(vec2(length(vec2(h.x,h.y*.8+h.z*.6))-.5,h.y*.6-h.z*.8))-.014,-h.z)*${f(z*.8)},${f(m.metal)});}`}
    if(k=='blinkers')o.raw=(m,z,E)=>{const w=Math.max(E.w,(E.hw||0)*.9);return[1,-1].map(d=>`{vec3 e=q-${v(d*(w+.2),.1,.12)};e.x*=${f(d)};float t=max(max(-.03-e.x,(abs(e.y)+e.x-.23)*.707),abs(e.z)-.05),u=max(max(abs(e.x+.12)-.12,abs(e.y)-.085),abs(e.z)-.05),b=min(t,u);r=U(r,(max(b-.045,abs(e.z+.04)-.05)-.01)*${f(z*.8)},${f(m.dark)});r=U(r,(b-.008)*${f(z*.8)},${f(d>0?M.lampOn:M.lampOff)});}`).join('')};
    if(k=='around'){o.many=1;o.gx=0;o.gy=0;o.iris=.45}
    if(k=='flies')o.raw=(m,z)=>[[-.66,.35,.1],[.72,.16,.1],[.5,.62,.05],[-.42,.72,.05],[.1,.84,.05]].map(([x,y,zz],i)=>{const Q=rot(rr(-1,1),rr(-.5,.5),rr(-3,3));return`{vec3 e=${loc(Q,[x+rr(-.04,.04),y+rr(-.04,.04),zz],'q')};float bd=length(e)-.09;if(bd<.05){float b=min(ell(e,vec3(0),vec3(.026,.045,.025)),length(e-vec3(0,.05,0))-.02);r=U(r,b*${f(z*.8)},${f(m.dark)});vec3 w=vec3(abs(e.x),e.yz);r=U(r,ell(w,vec3(.045,-.02,.018),vec3(.036,.05,.007))*${f(z*.6)},${f(m.white)});}else r=U(r,bd*${f(z)}+.02,${f(m.dark)});}`}).join('');
    if((s.ears||s.hair||'veil flies blinkers'.includes(k))&&!'long wind neck'.includes(k)){cam.dist=8.5;cam.ta=[0,1.93,0]}o.sp=yaw>0?1:-1;const M3=rot(yaw,pitch,roll),E=F(o);
    if(k=='neck'){ // comes in from the top of the frame, upside down almost
      const c=[.25,2.15,.35],Mh=rot(-.25,.15,2.75);S.head(c,Mh,1.15,E,M);S.skin(`cap(p,${va(add(c,ap(Mh,[0,-.35,-.2])))},${v(.75,3.3,-.2)},.27,.3)`,.2);S.skin(`cap(p,${v(.75,3.3,-.2)},${v(-.4,4.6,-.5)},.3,.32)`,.3);S.skin(`cap(p,${v(-1.15,-1,-.7)},${v(-1.02,2.2,-.8)},.42,.34)`,.2);S.skin(`cap(p,${v(-1.02,2.2,-.8)},${v(-1.0,5,-.8)},.34,.32)`,.2);cam.ta=[-.15,2,0];cam.dist=8.8;opt.noground=1}
    else if(k=='collar'){const sh=S.mat('#c4c0b6',.06),ti=S.mat(pick(['#b3202c','#20407a','#1d6a4a','#c58a1c']),.25,pick(['if(fract((p.x+p.y)*4.)<.35)c*=.45;','if(length(fract(p.xy*9.)-.5)<.22)c=vec3(.9,.85,.7);','']));cam.ta=[0,s.ears?1.88:1.72,0];cam.dist=s.ears?9.1:8.4;S.head(hc,M3,hs,E,M);S.skin(`cap(p,${va(add(hc,ap(M3,[0,-.25,-.2].map(x=>x*hs))))},vec3(0,.95,-.2),.3,.32)`,.12);
      S.add(`smin(ell(p,vec3(0,.15,-.25),vec3(1.25,.85,.62)),cap(p,vec3(0,.7,-.2),vec3(0,1.12,-.2),.42,.37),.15)`,sh);
      S.raw(`{vec3 q=p-vec3(0,1.2,-.18);float a=atan(q.x,q.z);float top=.17-.0*a,bot=-.02-.26*exp(-pow((abs(a)-.42)*3.2,2.));float R=.385+max(.17-q.y,0.)*.32;float d=max(abs(length(q.xz)-R)-.018,max(q.y-top,bot-q.y));d=max(d,.13-abs(a)-(.17-q.y)*.55);r=U(r,d*.6,${f(sh)});
       vec3 e=p-vec3(0,1.17,.27);float w=.075+e.y*.35;r=U(r,(max(max(abs(e.x)-w,abs(e.y)-.09),abs(e.z)-.05)-.02)*.8,${f(ti)});vec3 g=p-vec3(0,.6,.4);float zz=g.z+(g.y)*.16;float ww=.1-(g.y)*.09;r=U(r,(max(max(abs(g.x)-ww,abs(g.y)-.52),abs(zz)-.03)-.012)*.8,${f(ti)});}`)}
    else{S.head(hc,M3,hs,E,M);const nb=add(hc,ap(M3,[0,-.18-(E.el||0)*.12,-.2].map(x=>x*hs)));const side=yaw>0?-1:1;
      S.skin(`cap(p,${va(nb)},${v(side*.42,.75,-.55)},.3,.46)`,.16);S.skin(`ell(p,${v(side*1.0,.15,-.9)},vec3(1.35,.85,.75))`,.35);opt.noground=1}
    markings(s,S,M,null)}
  else{ // ---- whole animals
    const B={bl:rr(1.3,1.75),by:rr(1.15,1.35),r:rr(.4,.5),lr:.15},hs=.98,cy=1;let neck=rr(.55,.95),lean=rr(.3,.55),headYaw=0,feetY=0,o={},legs=true,bodyOn=true,headOff=null,hp=0,hroll=rr(-.08,.08),neckR=.2;
    cam.yaw=pick([.25,.6,.95,1.2])*cy;
    if(k=='hands'){B.by=1.72;B.r=.36;B.bl=1.5;legs=false;neck=.7;cam.dist=11;cam.ta=[0,1.45,0];cam.yaw=.4*cy}
    if(k=='chair'){if(s.feet)B.lr=.115;B.by=.95;B.bl=1.5;cam.yaw=.75*cy;neck=.75;lean=.25}
    if(k=='cart'){cam.yaw=.5;cam.pitch=.14}if(k=='two')cam.yaw=.22;
    if(k=='frogs'){B.by=1.42;cam.yaw=.85*cy;cam.dist=9.4}
    if(k=='coat'){cam.yaw=.62*cy;B.by=1.22;B.r=.36;neck=.72}
    if(k=='barrel'){B.bl=1.5;B.by=1.12;cam.yaw=.8*cy}
    if(k=='table'){B.by=1.15;B.bl=1.8;cam.yaw=.5*cy;cam.pitch=.2;neck=.8;legs=false}
    if(k=='sticks'){B.by=1.72;B.r=.92;B.bl=1.0;B.lr=.032;neck=.8;lean=.62;cam.dist=11.5;cam.ta=[0,1.5,0];cam.yaw=.55*cy}
    if(k=='tree'){B.bl=3.7;B.by=1.2;B.r=.4;cam.yaw=.0;cam.dist=20.5;cam.ta=[.15,1.9,0];lean=.2;neck=.75}
    if(k=='jump'){B.by=2.75;cam.dist=15.5;cam.ta=[.35,2.15,0];cam.yaw=.4*cy;cam.pitch=.02;feetY=1.7;neck=.5}
    if(k=='tipped'){cam.yaw=.25*cy;cam.pitch=.34;cam.dist=9.6;cam.ta=[.25,.55,0]}
    if(k=='jockey'){cam.dist=9.8;cam.ta=[0,1.35,0];cam.yaw=.5*cy;B.by=1.25}
    if(k=='twohead'){B.bl=1.3;cam.yaw=.95*cy;neck=.65}
    if(k=='wheels'){cam.yaw=.5*cy;B.bl=1.7;B.by=1.15}
    if(k=='drink'){cam.yaw=.62*cy;cam.dist=9.6;cam.ta=[.35,.95,0]}
    if(k=='leaving'){cam.yaw=-.95;cam.dist=8.6;cam.pitch=.12}
    if(k=='box'){B.by=1.2;B.bl=1.6;cam.yaw=.7;cam.pitch=.2}
    if(k=='steps'){B.by=1.35;B.bl=1.2;cam.yaw=.35;legs='front'}
    if(k=='plug')cam.yaw=.45;
    if(k=='chest'){B.by=1.2;B.bl=1.7;cam.yaw=.5}
    if(k=='post'){cam.yaw=.3;B.bl=1.4}
    if(k=='footstool'){cam.yaw=.65;legs='rest'}
    if(k=='knees'){B.by=1.75;B.lr=.075;B.r=.38;cam.yaw=.7}
    if(k=='butt'){B.by=1.35;B.bl=1.3;B.r=.3;cam.yaw=.25;neck=.5}
    if(k=='feathers'){B.by=1.4;cam.yaw=.7}
    if(k=='foal'){B.by=1.75;B.bl=1.9;cam.yaw=.4;B.r=.42}
    if(k=='springs'){B.by=1.6;legs=false;cam.yaw=.6}
    if(k=='roll'||k=='sit'||k=='stall'||k=='tub'||k=='bed')cam.yaw={roll:.4,sit:.85,stall:.12,tub:.55,bed:.38}[k];
    if(s.tail&&k!='leaving')cam.yaw=Math.min(cam.yaw,.5);const x1=B.bl/2,by=B.by;
    // front of the camera in world yaw: face the viewer, more or less
    headYaw=cam.yaw+rr(-.28,.28);o.sp=headYaw>cam.yaw?1:-1;
    if(k=='tipped'){ // lying flat, legs straight out at us
      S.skin(`cap(p,${v(-.75,.42,-.3)},${v(.65,.42,-.3)},.44,.4)`,.2);[[-.75,.18],[-.55,.62],[.6,.18],[.8,.6]].forEach(([x,y],i)=>S.skin(`cap(p,${v(x,y,.0)},${v(x+(i%2?.05:-.05),y+(i%2?.06:0),1.2)},.17,.12)`,.12));[[-.75,.18],[-.55,.62],[.6,.18],[.8,.6]].forEach(([x,y],i)=>hoof(S,[x,y,0],[x+(i%2?.05:-.05),y+(i%2?.06:0),1.2],.12));
      const hc=[1.62,.5,-.05],Mh=rot(cam.yaw*.6,-.25,-1.45);S.skin(`cap(p,${v(.7,.45,-.3)},${v(1.3,.42,-.25)},.3,.2)`,.2);S.head(hc,Mh,hs,F(o),M);markings(s,S,M,{...B,by:.42,z:-.3})}
    else if(k=='roll'){S.skin(`ell(p,${v(-.05,.6,0)},vec3(1.02,.6,.56))`,.2);S.skin(`ell(p,${v(-.02,.34,0)},vec3(.86,.42,.5))`,.2);S.skin(`ell(p,${v(-.05,.72,0)},vec3(.72,.56,.5))`,.2);
      [[-.55,.3,-1],[-.5,-.3,-1],[.42,.3,1],[.48,-.3,1]].forEach(([x,z,d],i)=>{const a=[x,.95,z],b=[x+d*(.12+.1*(i%2)),1.55+(i%2)*.12,z*1.5],c=[x+d*(.52+.12*(i%2)),1.42+(i%2)*.32,z*1.75];S.skin(`cap(p,${va(a)},${va(b)},.2,.125)`,.14);S.skin(`cap(p,${va(b)},${va(c)},.125,.1)`,.05);hoof(S,b,c,.1)});
      S.skin(`cap(p,${v(.75,.5,0)},${v(1.36,.62,.05)},.34,.22)`,.2);S.head([1.6,.98,.14],rot(cam.yaw,-.12,-.3),hs,F(o),M);markings(s,S,M,{...B,by:.62,x1:.85,r:.54,k,nk:-.3})}
    else if(k=='sit'){S.skin(`cap(p,${v(-.15,.48,0)},${v(.1,1.35,0)},.5,.36)`,.2);[1,-1].forEach((z,i)=>{S.skin(`cap(p,${v(0,.3,z*.3)},${v(.98,.2,z*(.42+i*.12))},.24,.15)`,.12);hoof(S,[.3,.26,z*.34],[.98,.2,z*(.42+i*.12)],.145);S.skin(`cap(p,${v(.14,1.36,z*.3)},${v(.3,.9,z*.62)},.17,.11)`,.1);S.skin(`cap(p,${v(.3,.9,z*.62)},${v(.6,.66,z*.5)},.11,.1)`,.05);hoof(S,[.3,.9,z*.62],[.6,.66,z*.5],.1)});
      S.skin(`cap(p,${v(.12,1.5,0)},${v(.26,2.05,0)},.28,.2)`,.2);S.head([.32,2.32,0],rot(cam.yaw+.1,.08,.1),hs,F(o),M);if(s.feet)shoesAt(s,S,M,[[.98,.02,.42],[.98,.02,-.54]]);markings(s,S,M,{...B,by:.95,x1:.45,r:.47,k,nb:[.12,1.45,0],ax:[.2,.98,0]})}
    else if(k=='two'){const pt=[];for(let i=0;i<=12;i++){const a=3.05-i/12*3.75;pt.push([.74*Math.cos(a),2.42+.74*Math.sin(a),0])}pt.push([-.72,1.0,0],[.95,1.0,0]);for(let i=1;i<pt.length;i++)S.skin(`cap(p,${va(pt[i-1])},${va(pt[i])},.25,.25)`,.02);const L2=[[-.62,.17],[-.5,-.2],[.68,.17],[.8,-.2]];L2.forEach(([x,z])=>{leg(S,x,z,1.0,.12);if(!s.feet)hoof(S,[x,1,z],[x,.19,z],.11)});if(s.feet)shoesAt(s,S,M,L2.map(([x,z])=>[x,0,z]));S.head([-.86,2.2,.16],rot(cam.yaw-.12,0,.08),.86,F(o),M)}
    else if(k=='stall'){const pn=S.mat(pick(['#8fa9a0','#c9b48a','#7d93b5','#b98a92']),.35);[-.26,.26].forEach(x=>[.12,-.75].forEach((z,i)=>{S.skin(`cap(p,${v(x*(i?1.7:1),1.2,z)},${v(x*(i?1.7:1),.12,z)},.17,.11)`,.08);if(!s.feet)hoof(S,[x*(i?1.7:1),1,z],[x*(i?1.7:1),.19,z],.115)}));S.skin(`cap(p,${v(0,1.4,.0)},${v(0,2.3,.05)},.34,.22)`,.2);S.skin(`cap(p,${v(0,1.4,0)},${v(0,1.4,-.9)},.42,.42)`,.2);S.head([0,2.62,.14],rot(cam.yaw,.1,.06),hs,F(o),M);
      S.add(`bx(p,vec3(0,1.28,.56),vec3(.62,.72,.025),.02)`,pn);[-1,1].forEach(d=>{S.add(`bx(p,${v(d*.78,1.2,.56)},vec3(.13,1.2,.035),.02)`,pn);S.add(`bx(p,${v(d*.9,1.28,-.3)},vec3(.03,.8,.85),.02)`,pn);[.8,1.75].forEach(y=>S.add(`cap(p,${v(-.64,y-.05,.6)},${v(-.64,y+.05,.6)},.025,.025)`,M.metal))});S.add(`bx(p,vec3(0,2.36,.56),vec3(.0,.0,.0),.0)`,pn);S.add(`cyl((p-vec3(.47,1.3,.6)).xzy,vec3(0),.075,.02,.01)`,M.metal);S.add(`cyl((p-vec3(.47,1.3,.615)).xzy,vec3(0),.045,.02,.008)`,M.red);if(s.feet)shoesAt(s,S,M,[[-.26,0,.12],[.26,0,.12],[-.44,0,-.75],[.44,0,-.75]])}
    else if(k=='tub'){const en=S.mat('#f1eee6',.9),wa=S.mat('#7fb4c4',.95);S.raw(`{vec3 q=p-vec3(0,.78,0);float sl=1.+.18*q.y;vec3 e=vec3(q.x/sl,q.y,q.z/sl);float o=bx(e,vec3(0),vec3(1.2,.46,.62),.42);float n=bx(e,vec3(0,.2,0),vec3(1.12,.56,.54),.38);float d=max(max(o,-n),q.y-.4);r=U(r,d*.8,${f(en)});float ri=length(vec2(bx(vec3(e.x,0.,e.z),vec3(0),vec3(1.2,1.,.62),.42),q.y-.4))-.055;r=U(r,ri*.8,${f(en)});r=U(r,max(n,abs(q.y-.24)-.02)*.8,${f(wa)});}`);[-1,1].forEach(a=>[-1,1].forEach(b=>{S.add(`smin(cap(p,${v(a*.72,.42,b*.34)},${v(a*.86,.14,b*.44)},.09,.05),ell(p,${v(a*.9,.07,b*.46)},vec3(.12,.07,.1)),.05)`,M.gold)}));
      for(let i=0;i<20;i++){const x=rr(-.95,.95),z=rr(-.42,.42);S.add(`sph(p,${v(x,1.04+rr(0,.09),z)},${f(rr(.09,.2))})`,en)}S.skin(`cap(p,${v(.35,1,0)},${v(.72,1.75,0)},.34,.21)`,.2);S.head([.8,2.05,.02],rot(cam.yaw,-.04,.08),hs,F({...o,...(s.hair?{}:{raw:(m,z)=>[[0,.52,.0,.2],[.17,.47,.05,.15],[-.18,.46,.03,.16],[.05,.62,-.02,.14],[-.05,.5,.2,.12]].map(q=>`r=U(r,sph(q,${v(q[0],q[1],q[2])},${f(q[3])})*${f(z)},${f(en)});`).join('')})}),M);
      [.27,-.27].forEach((z,i)=>{const a=[-.55,1.02,z*.8],b=[-1.02-i*.05,1.72+i*.1,z*1.1],c=[-1.56-i*.06,1.12+i*.1,z*1.35];S.skin(`cap(p,${va(a)},${va(b)},.18,.125)`,.02);S.skin(`cap(p,${va(b)},${va(c)},.13,.1)`,.04);hoof(S,b,c,.105)});S.add(`min(cap(p,vec3(-.1,1.1,-.66),vec3(-.1,1.5,-.66),.04,.04),cap(p,vec3(-.1,1.5,-.66),vec3(-.1,1.42,-.4),.04,.045))`,M.gold)}
    else if(k=='bed'){const du=S.mat(pick(['#c4473a','#3f6fae','#d9a62e','#4d8a63']),.08,'vec2 g=abs(fract(p.xy*2.2)-.5);if(min(g.x,g.y)<.045)c=mix(c,vec3(.9,.86,.76),.8);'),li=S.mat('#efeadd',.06,'if(fract(p.x*7.)<.16)c*=vec3(.62,.72,.85);');S.add(`bx(p,vec3(0,1.5,-.42),vec3(.8,1.32,.15),.1)`,li);S.add(`bx(p,vec3(0,1.6,-.64),vec3(.9,1.35,.05),.04)`,M.wood);[-1,1].forEach(d=>{S.add(`cap(p,${v(d*.92,.03,-.62)},${v(d*.92,3.0,-.62)},.065,.065)`,M.wood);S.add(`sph(p,${v(d*.92,3.1,-.62)},.11)`,M.wood)});
      S.add(`bx(p,vec3(0,2.38,-.2),vec3(.64,.38,.17),.16)+.012*sin(p.x*14.+p.y*9.)`,M.white);S.raw(`{vec3 q=p-vec3(0,1.18,-.02);float w=.02*sin(q.x*11.+sin(q.y*5.))+.012*sin(q.y*13.);float d=bx(q,vec3(0,0,0),vec3(.88,.72,.36),.2)+w;r=U(r,d*.75,${f(du)});r=U(r,(bx(q,vec3(0,.66,.03),vec3(.9,.11,.38),.1)+w*.6)*.8,${f(M.white)});}`);
      S.head([0,2.36,.12],rot(cam.yaw*.55,0,.16),hs,F(o),M);[-.3,.3].forEach(x=>{S.skin(`cap(p,${v(x,.8,.05)},${v(x,.2,.08)},.17,.12)`,.08);hoof(S,[x,.8,.05],[x,.2,.08],.12);S.skin(`cap(p,${v(x*1.55,1.85,.3)},${v(x*1.45,1.66,.44)},.12,.11)`,.05);hoof(S,[x*1.55,1.85,.36],[x*1.45,1.66,.44],.105)});s.mark=0}
    else{
     const nb=k=='chair'?[x1-.12,by+.34,0]:k=='box'?[x1-.3,by+.42,0]:[x1-.05,by+.12,0],nt=[x1+lean,by+neck,0];let hc=add(nt,[.06,.26,.0]);
     if(k=='drink'){hc=[x1+.95,.48,.1];S.skin(`cap(p,${v(x1-.05,by+.1,0)},${v(x1+.62,by+.12,0)},.28,.21)`,.2);S.skin(`cap(p,${v(x1+.62,by+.12,0)},${v(x1+.88,.62,-.02)},.21,.19)`,.16);S.head(hc,rot(headYaw,-.1,.1),hs,F(o),M)}
     else if(k=='twohead'){[1,-1].forEach((d,i)=>{const w=d*(s.ears?.62:.56),c=[x1+.3+w*Math.cos(cam.yaw),by+neck+.22+(i?.16:0),-w*Math.sin(cam.yaw)];S.skin(`cap(p,${v(x1-.1,by+.1,c[2]*.3)},${va(add(c,[-.04,-.24,-.04]))},.25,.17)`,.12);S.head(c,rot(cam.yaw+d*.22,0,-d*.14),.88,i?face(pick(['delighted','smug','blank'].filter(x=>x!=s.mood)),(s.bone+5)%12,{ears:s.ears}):F(o),M)})}
     else if(k=='tree'){hc=[2.45,by+neck+.2,.1];S.skin(`cap(p,${v(1.6,by+.1,0)},${v(2.32,by+neck-.02,0)},.3,.2)`,.2);S.head(hc,rot(-.2,0,.05),1.05,F(o),M)}
     else if(k!='table'){S.skin(`cap(p,${va(nb)},${va(nt)},${f(k=='sticks'?.36:.29)},${f(neckR)})`,.2);if(k=='hands'){}S.head(hc,rot(headYaw,hp,hroll),hs,F(o),M)}
     // torso
     if(k=='table'){S.add(`bx(p,${v(0,by,0)},${v(x1+.15,.055,.62)},.03)`,M.wood);S.add(`bx(p,${v(0,by-.13,0)},${v(x1-.05,.09,.5)},.02)`,M.wood);[-1,1].forEach(a=>[-1,1].forEach(b=>{const X=a*(x1-.05),Z=b*.48;S.raw(`{vec3 q=p-${v(X,0,Z)};float w=.055+.028*sin(q.y*15.+1.)*smoothstep(.05,.3,q.y)*smoothstep(.95,.8,q.y)+smoothstep(.8,.9,q.y)*.02;float l=max(length(q.xz)-w,abs(q.y-.55)-.55)*.7;r=U(r,l,${f(M.wood)});}`)}));
       S.skin(`cap(p,${v(x1-.35,by+.0,0)},${va(nt)},.29,.2)`,.1);S.head(hc,rot(headYaw,0,hroll),hs,F(o),M);
       S.add(`max(cyl(p,${v(-.45,by+.13,.15)},.12,.085,.02),-cyl(p,${v(-.45,by+.18,.15)},.1,.085,.01))`,M.white);S.raw(`{vec3 q=p-${v(-.45,by+.14,.15)};r=U(r,length(vec2(length(q.xy-vec2(-.13,0.))-.05,q.z))-.014,${f(M.white)});}`);S.add(`cyl(p,${v(-.45,by+.165,.15)},.1,.008,.004)`,S.mat('#6b3a1e',.7));S.add(`cyl(p,${v(-.45,by+.062,.15)},.2,.01,.008)`,M.white)}
     else if(k=='barrel'){S.raw(`{vec3 q=p-${v(0,by,0)};float rr=.6-.15*q.x*q.x;float an=atan(q.z,q.y);float st=abs(fract(an*16./(2.*PI))-.5);float d=smax(length(q.yz)-rr+.012*smoothstep(.45,.5,st),abs(q.x)-${f(x1)},.03);r=U(r,d*.85,${f(M.wood)});float h=min(abs(abs(q.x)-${f(x1*.4)})-.045,abs(abs(q.x)-${f(x1*.88)})-.05);r=U(r,smax(length(q.yz)-rr-.016,h,.012)*.85,${f(M.metal)});r=U(r,cap(q,vec3(-.12,0,.5),vec3(-.12,0,.72),.05,.045),${f(M.gold)});r=U(r,cap(q,vec3(-.12,.07,.69),vec3(-.12,.07,.69)+vec3(.0,.05,0),.03,.045),${f(M.gold)});r=U(r,cap(q,vec3(-.12,0,.7),vec3(-.12,-.08,.72),.035,.035),${f(M.gold)});}`)}
     else if(k=='box'){const cb=S.mat('#b98650',.05,'if(abs(p.z)<.07)c=vec3(.62,.5,.3);c*=.9+.12*sin(p.x*3.+p.y*140.)*.3+.1*noise(p*9.);');S.raw(`{vec3 q=p-${v(0,by,0)};float d=bx(q,vec3(0),${v(x1+.06,.47,.52)},.015);d=max(d,-bx(q,vec3(0,.3,0),${v(x1+.03,.6,.49)},.01));r=U(r,d*.9,${f(cb)});}`);[1,-1].forEach(z=>{const Q=rot(0,z*.75,0);S.raw(`{vec3 q=${loc(Q,[0,by+.47,z*.52])};r=U(r,bx(q,${v(0,.02,z*.22)},${v(x1+.05,.012,.22)},.008),${f(cb)});}`)});S.skin(`cap(p,${v(-x1+.42,by-.05,0)},${v(x1-.48,by-.05,0)},.34,.34)`,.1);if(s.tail)S.skin(`cap(p,${v(-x1,by+.15,0)},${v(-x1-.12,by+.2,0)},.09,.07)`,.05)}
     else if(k=='chest'){S.raw(`{vec3 q=p-${v(0,by,0)};float d=bx(q,vec3(0),${v(x1,.52,.46)},.03);d=min(d,bx(q,vec3(0,.53,0),${v(x1+.07,.04,.52)},.02));r=U(r,d,${f(M.wood)});vec2 g=vec2(abs(q.x)-${f(x1/2)},q.y+.0);for(int i=0;i<3;i++){float y=.32-float(i)*.32;float o=(i==1&&q.x>0.)?.24:0.;vec3 e=vec3(g.x,q.y-y,abs(q.z)-.47-o*.5*step(0.,q.z));r=U(r,bx(e,vec3(0),vec3(${f(x1/2-.05)},.135,.025+o*.5*step(0.,q.z)),.012)*.8,${f(M.wood)});r=U(r,length(e-vec3(0,0,.05+o*.5*step(0.,q.z)))-.036,${f(M.gold)});}}`);const so=S.mat('#f2eee2',.05,'if(fract(p.y*7.)<.3)c=vec3(.7,.05,.05);');S.add(`cap(p,${v(x1*.5-.1,by+.12,.62)},${v(x1*.5-.12,by-.18,.79)},.06,.055)`,so);S.add(`cap(p,${v(x1*.5-.12,by-.18,.79)},${v(x1*.5-.02,by-.24,.8)},.055,.045)`,so)}
     else if(k=='steps'){const cp=S.mat('#e6e0d2',.15,'if(abs(p.z)<.27)c=vec3(.5,.03,.05);');S.skin(`cap(p,${v(.05,by,0)},${v(x1-.1,by,0)},.44,.42)`,.2);for(let i=0;i<5;i++){const h=by+.42-i*.34;S.add(`bx(p,${v(-.2-i*.3,h/2,0)},${v(.17,h/2,.46)},.02)`,cp);S.add(`bx(p,${v(-.21-i*.3,h,0)},${v(.19,.025,.49)},.02)`,cp)}}
     else if(k=='butt'){S.skin(`cap(p,${v(-x1,by,0)},${v(x1,by+.02,0)},.6,.25)`,.25);[-1,1].forEach(z=>S.skin(`ell(p,${v(-x1-.3,by+.08,z*.38)},vec3(.74,.72,.6))`,.1))}
     else if(k=='chair'){const up=S.mat(pick(['#2f6b57','#7a2f3b','#c9a23a','#5a4a8a'].filter(h=>dist(h,s.skin)>.35&&dist(h,s.room[0])>.25)),.12);S.add(`bx(p,${v(0,by-.12,0)},${v(x1,.2,.62)},.09)`,up);S.add(`bx(p,${v(.08,by+.15,0)},${v(x1*.82,.13,.46)},.1)`,up);[-1,1].forEach(z=>{S.add(`cap(p,${v(-x1+.1,by+.36,z*.6)},${v(x1-.08,by+.36,z*.6)},.15,.15)`,up);S.add(`bx(p,${v(0,by+.08,z*.6)},${v(x1-.03,.28,.12)},.06)`,up)});
       S.raw(`{vec3 q=p-${v(-x1+.02,by+.65,0)};q.x+=q.y*.18;float d=bx(q,vec3(0),vec3(.17,.68,.6),.14);vec2 g=vec2(q.z,q.y-.1);vec2 c=clamp(floor(g/.26+.5),-1.,1.)*.26;float dd=length(g-c);d+=.05*exp(-dd*dd*90.)*step(0.,q.x);r=U(r,d*.85,${f(up)});r=U(r,sph(vec3(q.x-.145,g-c),vec3(0),.028),${f(M.wood)});}`)}
     else if(k=='coat'){const ct=S.mat('#7a4524',.08,'c*=.8+.35*noise(p*vec3(60.,60.,60.));');S.raw(`{vec3 q=p-${v(0,by,0)};float dn=smoothstep(.25,-.75,q.y);float w=.47+.17*dn+.022*sin(q.x*17.+sin(q.z*3.))*dn;vec3 e=vec3(max(abs(q.x)-${f(x1-.18)}-.1*dn,0.),max(-q.y,0.)*.0+max(q.y,0.),q.z);float d=length(e)-w;d=max(d,-q.y-.74);d=max(d,-(length(e)-w+.05+step(-.6,q.y)*1.));d*=.8;r=U(r,d,${f(ct)});
        ${[0,1,2].map(i=>`r=U(r,ell(q,${v(x1-.3-0*i,-.02-i*.24,.53+i*.045)},vec3(.055,.055,.03)),${f(M.dark)});r=U(r,ell(q,${v(x1-.3,-.02-i*.24,-.53-i*.045)},vec3(.055,.055,.03)),${f(M.dark)});`).join('')}
        float pk=bx(q,${v(-.3,-.22,.56)},vec3(.17,.045,.035),.02);r=U(r,pk,${f(ct)});}`);
       const cM=rot(0,0,-Math.atan2(lean+.05,neck-.12));S.raw(`{vec3 q=${loc(cM,add(nb,[.06,.14,0]))};float fl=.3+.13*smoothstep(.1,.32,q.y)+.05*abs(sin(atan(q.z,q.x)*1.5));float d=max(abs(length(q.xz)-fl)-.025,abs(q.y-.14)-.17);r=U(r,d*.7,${f(ct)});}`);
       S.skin(`cap(p,${v(-x1+.3,by,0)},${v(x1-.25,by,0)},.38,.38)`,.1)}
     else if(k=='sticks'){S.skin(`ell(p,${v(0,by,0)},${v(1.12,.86,.9)})`,.2)}
     else{const r=B.r;S.skin(`cap(p,${v(-x1+.1,by,0)},${v(x1-.1,by,0)},${f(r*1.02)},${f(r*.95)})`,.2);if(k!='hands'&&k!='tree')S.skin(`ell(p,${v(-.05,by-.1,0)},${v(x1*.8,r*1.12,r*1.08)})`,.2);if(k=='leaving'){[-1,1].forEach(z=>S.skin(`sph(p,${v(-x1-.02,by+.03,z*.24)},.36)`,.06))}}
     // legs
     const L=[];[-1,1].forEach(a=>[-1,1].forEach(b=>L.push([a*(x1-(k=='chair'?.34:.16)),b*(k=='sticks'?.4:k=='chair'?.42:k=='chest'||k=='box'?.23:B.r*.62)])));
     if(k=='hands'){L.forEach(([x,z],i)=>{for(let j=0;j<3;j++)S.hand([x+(j%2?.03:-.03),j*.5+.07,z*1.25],rot(cam.yaw+(j%2?.25:-.3)+(i%2)*.25,0,(j%2?1:-1)*.1),.6)});[-1,1].forEach(d=>{const Mh=rot(headYaw,0,hroll);S.hand(add(hc,ap(Mh,[d*.2,.4,-.06])),rot(headYaw,0,hroll-d*.38),.5)});S.hand([-x1-B.r*.75,by+.12,0],rot(cam.yaw,0,.95),.62)}
     else if(k=='jump'){L.forEach(([x,z],i)=>{const d=x>0?1:-1;S.skin(`cap(p,${v(x,by-.1,z)},${v(x+d*.42,by-.42,z*1.1)},.19,.13)`,.12);S.skin(`cap(p,${v(x+d*.42,by-.42,z*1.1)},${v(x+d*.9,by-.5-(i%2)*.1,z*1.15)},.13,.1)`,.06);hoof(S,[x+d*.42,by-.42,z*1.1],[x+d*.9,by-.5-(i%2)*.1,z*1.15],.1)})}
     else if(k=='tree'){L.forEach(([x,z],i)=>leg(S,x>0?1.5+(i%2)*.28:-1.8+(i%2)*.32,z,by,.14))}
     else if(k=='springs'){L.forEach(([x,z])=>{S.raw(`{vec3 q=p-${v(x,0,z)};float a=atan(q.z,q.x)/(2.*PI),P=.17;float y=mod(q.y-a*P,P)-P*.5;float d=length(vec2(length(q.xz)-.135,y))-.03;d=max(d,max(.07-q.y,q.y-${f(by-.25)}));r=U(r,d*.55,${f(M.metal)});r=U(r,cyl(q,vec3(0,.045,0),.19,.045,.02),${f(M.dark)});r=U(r,cyl(q,${v(0,by-.27,0)},.19,.05,.02),${f(M.dark)});}`)})}
     else if(legs)L.forEach(([x,z],i)=>{if((k=='wheels'||legs=='front')&&x<0)return;if(legs=='rest'&&x>0&&z>0){S.skin(`cap(p,${v(x,by-.12,z)},${v(x+.62,by+.02,z+.05)},.21,.14)`,.14);S.skin(`cap(p,${v(x+.62,by+.02,z+.05)},${v(x+.7,.68,z+.08)},.135,.1)`,.05);hoof(S,[x+.7,1.1,z+.08],[x+.7,.66,z+.08],.105);const c=[x+.72,0,z+.08],cu=S.mat(pick(['#8a2f4a','#2f6b57','#c9a23a']),.1);S.add(`cyl(p,${va(add(c,[0,.38,0]))},.3,.1,.08)`,cu);S.add(`cyl(p,${va(add(c,[0,.29,0]))},.29,.03,.02)`,M.wood);[0,1,2,3].forEach(j=>{const a=j*1.571+.6;S.add(`cap(p,${va(add(c,[.18*Math.cos(a),.27,.18*Math.sin(a)]))},${va(add(c,[.24*Math.cos(a),.03,.24*Math.sin(a)]))},.03,.022)`,M.wood)});return}
       if(k=='butt'&&x<0){leg(S,x-.2,z*1.8,by-.2,.2);return}if(k=='knees'){leg(S,x,z*1.25,by,B.lr);S.skin(`ell(p,${v(x+.05,by*.48,z*1.25)},vec3(.23,.2,.21))`,.08);S.skin(`ell(p,${v(x+.19,by*.49,z*1.25)},vec3(.12,.13,.13))`,.04);hoof(S,[x,1,z*1.25],[x,.19,z*1.25],.085);return}if(k=='sticks')S.add(`cap(p,${v(x*1.0,by-.4,z)},${v(x*1.12,.03,z*1.1)},.032,.03)`,M.dark);else{leg(S,x,z,by,B.lr,k=='frogs'?.24:0);if(k=='footstool')hoof(S,[x,1,z],[x,.19,z],.115)}});
     if(k=='feathers'){const fm=S.mat(lum(s.skin)>.68?'#8a4f2a':'#f1ece0',.1,'c*=.72+.45*noise(p*vec3(9.,5.,9.));');L.forEach(([x,z],i)=>S.raw(`{vec3 q=p-${v(x,0,z)};float bd=length(vec3(q.x,q.y-.36,q.z))-.62;if(bd>.12)r=U(r,bd,${f(fm)});else for(int j=0;j<4;j++){float fj=float(j),st=2.*PI/(10.-step(2.5,fj)*1.),a=atan(q.z,q.x)+fj*.33+${f(i*.7)},id=floor(a/st+.5);a-=id*st;float w=sin(id*5.1+fj*2.7),l=length(q.xz);vec3 e=vec3(l*cos(a)-.1,q.y-(.76-fj*.155+.02*w),l*sin(a));float t=.3+.13*fj*(1.+.25*w)+.08*w;e.xy=vec2(e.x*cos(t)+e.y*sin(t),-e.x*sin(t)+e.y*cos(t));e.x+=.5*e.y*e.y-.02;e.z+=.12*w*e.y;float d=ell(e,vec3(0,-.15,0),vec3(.022,.17,.078))+.0025*sin((abs(e.z)*1.6+e.y)*95.);d=min(d,cap(e,vec3(.016,0,0),vec3(.016,-.27,0),.011,.004));r=U(r,d*.6,${f(fm)});}}`))}
     if(k=='plug'){const rb=S.mat('#23232a',.4),pt=[[-x1-.38,by+.1,0],[-x1-.62,by-.1,.05],[-x1-.7,.35,.15],[-x1-.55,.05,.45],[-x1-.1,.045,.85],[.25,.045,.8],[.3,.045,1.12],[.0,.045,1.3],[.35,.045,1.45],[.75,.06,1.35]];const g=i=>pt[Math.max(0,Math.min(pt.length-1,i))],sm=[];for(let i=0;i<pt.length-1;i++)for(let n=0;n<3;n++){const t=n/3;sm.push([0,1,2].map(j=>.5*(2*g(i)[j]+(g(i+1)[j]-g(i-1)[j])*t+(2*g(i-1)[j]-5*g(i)[j]+4*g(i+1)[j]-g(i+2)[j])*t*t+(3*g(i)[j]-g(i-1)[j]-3*g(i+1)[j]+g(i+2)[j])*t*t*t)).map((q,j)=>j==1?Math.max(q,.045):q))}sm.push(pt[pt.length-1]);for(let i=1;i<sm.length;i++)S.add(`cap(p,${va(sm[i-1])},${va(sm[i])},.045,.045)`,rb);S.add(`cap(p,vec3(.78,.1,1.34),vec3(1.0,.1,1.29),.07,.115)`,rb);[-1,1].forEach(d=>S.add(`bx(p,${v(1.2,.1+d*.0,1.245+d*.05)},vec3(.1,.035,.012),.008)`,M.metal));S.add(`bx(p,${v(-.1,by+.03,B.r*1.1)},vec3(.15,.21,.05),.03)`,M.white);S.add(`bx(p,${v(-.1,by+.09,B.r*1.1+.06)},vec3(.05,.08,.045),.02)`,M.red)}
     if(k=='foal'){const Y=.62,X=.05,Z=.42;S.skin(`cap(p,${v(X-.28,Y,Z)},${v(X+.28,Y,Z)},.19,.17)`,.03);[-.26,.26].forEach(a=>[-.1,.1].forEach(b=>S.skin(`cap(p,${v(X+a,Y-.05,Z+b)},${v(X+a,.07,Z+b*1.4)},.08,.06)`,.05)));S.skin(`cap(p,${v(X+.3,Y+.05,Z)},${v(X+.44,Y+.3,Z+.02)},.12,.09)`,.08);S.head([X+.47,Y+.4,Z+.03],rot(cam.yaw,0,.1),.46,face('blank',(s.bone+4)%12,{ears:s.ears}),M)}
     if(k=='jump'){[-1,1].forEach(a=>S.add(`cap(p,${v(.1,.0,a*.55)},${v(.1,.62,a*.55)},.045,.045)`,M.white));[.28,.5].forEach(y=>S.raw(`r=U(r,cap(p,${v(.1,y,-.55)},${v(.1,y,.55)},.04,.04),fract(p.z*2.7)<.5?${f(M.red)}:${f(M.white)});`))}
     if(k=='leaving'){const lc=S.mat(pick(['#8a4b22','#2f4f6b','#7a2433']),.35),y=by+B.r+.24;S.add(`bx(p,${v(-.15,y,0)},vec3(.4,.27,.14),.05)`,lc);[-1,1].forEach(a=>S.add(`bx(p,${v(-.15+a*.22,y,0)},vec3(.035,.28,.15),.02)`,M.dark));S.raw(`{vec3 q=p-${v(-.15,y+.28,0)};r=U(r,max(length(vec2(length(q.xy)-.1,q.z))-.022,-q.y),${f(M.dark)});}`)}
     if(k=='cart')cart(S,M,-x1-1.75,x1,by);
     if(k=='frogs')L.forEach(([x,z],i)=>frog(S,M,x,z*1.15,cam.yaw+(i%2?.3:-.25)));
     if(k=='wheels'){[-1,1].forEach(z=>S.raw(`{vec3 q=p-${v(-x1+.12,.56,z*.6)};float a=atan(q.y,q.x),s=PI/4.;float an=mod(a+s*.5,s)-s*.5;vec2 e=length(q.xy)*vec2(cos(an),sin(an));float d=length(max(abs(vec2(length(q.xy)-.5,q.z))-vec2(.045,.04),0.))-.015;d=min(d,max(length(vec2(e.y,q.z))-.028,e.x-.5));d=min(d,cyl(q.xzy,vec3(0),.1,.09,.02));r=U(r,d*.9,${f(M.wood)});}`));S.add(`cap(p,${v(-x1+.12,.56,-.6)},${v(-x1+.12,.56,.6)},.04,.04)`,M.metal)}
     if(k=='tree'){const bk=S.mat('#5a4636',.05,'c*=.45+1.1*fbm(vec3(p.x*7.,p.y*1.1,p.z*7.));');S.raw(`{vec3 q=p-vec3(0,0,.55);float a=atan(q.z,q.x);float d=length(q.xz)-.62-.32*exp(-q.y*2.2)*(1.+.5*sin(a*5.))-.035*sin(a*17.+sin(q.y*2.)*2.)-.03*noise(q*vec3(6.,2.,6.));r=U(r,d*.6,${f(bk)});}`)}
     if(k=='jockey'){const jc=S.mat('#d8262e',.3,'if(fract((p.y)*7.)<.5)c=vec3(.95,.8,.1);');const c=[-.05,by+B.r+.17,0];S.add(`cap(p,${va(c)},${va(add(c,[.02,.16,0]))},.085,.07)`,jc);[-1,1].forEach(z=>{S.add(`cap(p,${va(add(c,[0,-.02,z*.05]))},${va(add(c,[.12,-.1,z*.2]))},.045,.04)`,M.white);S.add(`cap(p,${va(add(c,[.12,-.1,z*.2]))},${va(add(c,[.1,-.28,z*.27]))},.035,.04)`,M.dark);S.add(`cap(p,${va(add(c,[.02,.15,z*.07]))},${va(add(c,[.18,.06,z*.06]))},.03,.025)`,jc)});const js=S.mat('#dfe3e6',.3);S.head(add(c,[.05,.36,0]),rot(cam.yaw,0,0),.3,{...face(s.mood=='furious'?'proud':'furious',(s.bone+3)%12,{}),cheek:.08},M,js);S.raw(`{vec3 q=(p-${va(add(c,[.05,.36,0]))})/.3;float h=max(ell(q,vec3(0,.2,-.05),vec3(.42,.42,.44)),.25-q.y);r=U(r,h*.27,${f(jc)});}`)}
     feet(s,S,M,L,k,cam);tail(s,S,M,[k=='tree'?-2.15:k=='table'?-x1+.02:-x1-(k=='sticks'?.6:B.r*.72)+(k=='barrel'||k=='chair'||k=='chest'||k=='box'?B.r*.7:0)-(k=='butt'?.75:0),by+(k=='sticks'?.35:.2),0],k);
     if(s.top=='seat'){const y=by+(k=='sticks'?.82:k=='barrel'?.6:B.r*1.0);seat(S,M,-.12,y,s.topv)}
     const al=Math.hypot(lean,neck);markings(s,S,M,{...B,x1,k,nk:k=='drink'?.72:neck,nb:k=='drink'?[x1-.05,by+.12,0]:k=='twohead'||k=='tree'?null:nb,ax:k=='drink'?[1,0,0]:[lean/al,neck/al,0]})}
  }
  cam.flip=s.flip&&k!='two'?-1:1;if(!s.port&&k!='jump'&&k!='tree')cam.fit=.84;
  opt.iris=pick(['#3f6d8c','#5b4a2a','#4a7040','#8a5a1c']);return[S.source(s.skin,s.room[0],s.room[0],opt),cam]}
// a leg that isn't standing on the floor ends in a hoof, so it can only be a leg
function hoof(S,a,b,r){const d=b.map((x,i)=>x-a[i]),l=Math.hypot(...d),n=d.map(x=>x/l);S.raw(`{vec3 w=p-${va(b)};float h=dot(w,${va(n)});float d=max(length(w-${va(n)}*h)-${f(r*1.12)}-.26*(h+.04),abs(h-.07)-.11)-.014;d=smax(d,-(length(w-${va(n)}*.39)-.215),.015);r=U(r,d*.85,${f(S.hoofm)});}`)}
function leg(S,x,z,by,r,lift=0){const k=by*.5;S.skin(`cap(p,${v(x,by-.12,z)},${v(x+.04,k,z)},${f(r*1.45)},${f(r*.9)})`,.14);S.skin(`cap(p,${v(x+.04,k,z)},${v(x,.12+lift,z)},${f(r*.88)},${f(r*.74)})`,.07);S.skin(`cap(p,${v(x,.12+lift,z)},${v(x+.02,.07+lift,z)},${f(r*.8)},${f(r*.86)})`,.05)}
function cart(S,M,x,x1,by){S.raw(`{vec3 q=p-${v(x,1.12,0)};vec3 hs=vec3(.72+.1*q.y,.36,.45+.06*q.y),a=abs(q)/hs,g=abs(fract(q/.144)-.5);g=(.5-g)*.144;float o=bx(q,vec3(0),hs,.0),w=a.y>max(a.x,a.z)?(q.y>0.?min(hs.x-abs(q.x),hs.z-abs(q.z)):min(g.x,g.z)):(a.x>a.z?min(g.y,g.z):min(g.x,g.y));r=U(r,(length(vec2(w,o))-.017)*.6,${f(M.metal)});float rim=length(vec2(bx(vec3(q.x,0,q.z),vec3(0),vec3(.756,1.,.472),.0),q.y-.36))-.03;r=U(r,rim*.8,${f(M.metal)});}`);
  [-1,1].forEach(z=>{const C=(a,b,r,m)=>S.add(`cap(p,${va(add([x,0,0],a))},${va(add([x,0,0],b))},${f(r)},${f(r)})`,m);C([.72,1.46,z*.46],[.98,1.66,z*.46],.03,M.metal);C([.62,.78,z*.4],[.6,.24,z*.4],.03,M.metal);C([.6,.3,z*.4],[-.62,.3,z*.36],.03,M.metal);C([-.62,.3,z*.36],[-.5,.78,z*.38],.03,M.metal);
    [.58,-.6].forEach(a=>{S.add(`cyl((p-${v(x+a,.12,z*.39)}).xzy,vec3(0),.12,.04,.02)`,M.dark);S.add(`bx(p,${v(x+a,.2,z*.39)},vec3(.045,.09,.06),.01)`,M.metal)})});
  S.add(`cap(p,${v(x+.98,1.66,-.5)},${v(x+.98,1.66,.5)},.05,.05)`,M.red);const rp=S.mat('#c9a56a',.05,'c*=.75+.4*step(.5,fract((p.x+p.y)*14.));');const a=[x+.98,1.66,.0],b=[-x1-.3,by+.12,0],m=[(a[0]+b[0])/2,(a[1]+b[1])/2-.07,0];S.add(`cap(p,${va(a)},${va(m)},.035,.035)`,rp);S.add(`cap(p,${va(m)},${va(b)},.035,.035)`,rp)}
function frog(S,M,x,z,yaw){const Mx=rot(yaw,0,0);S.raw(`{vec3 q=${loc(Mx,[x,0,z])};float d=ell(q,vec3(0,.13,0),vec3(.27,.14,.27));d=smin(d,sph(vec3(abs(q.x),q.yz),vec3(.13,.24,.13),.075),.05);d=smin(d,cap(vec3(abs(q.x),q.yz),vec3(.22,.08,.02),vec3(.27,.03,.26),.07,.045),.05);vec3 mq=q-vec3(0,.12,.0);d=smax(d,-max(abs(mq.y+mq.x*mq.x*.7)-.009,.1-length(mq.xz)*step(0.,mq.z)-0.),.015);r=U(r,d*.9,${f(M.frog)});vec3 e=vec3(abs(q.x),q.yz)-vec3(.135,.265,.175);float ed=length(e)-.052;if(ed<r.x){r=vec2(ed,1.);gq=vec3(e.x/.052,e.y/.03,.62);}}`)}
function feet(s,S,M,L,k,cam){if(!s.feet)return;if(k=='jump'){return shoesAt(s,S,M,L.map(([x,z],i)=>{const d=x>0?1:-1;return[x+d*.98,cam.ta[1]+.5-(i%2)*.1,z*1.15]}))}
  if(k=='tipped')return;const P=k=='tree'?L.map(([x,z],i)=>[x>0?1.5+(i%2)*.28:-1.8+(i%2)*.32,0,z]):L.map(([x,z])=>[x,0,z]);shoesAt(s,S,M,P.filter(p=>!((k=='wheels'||k=='steps')&&p[0]<0)))}
function shoesAt(s,S,M,P){const fv=(s.feetv||0)%4;P.forEach(([x,y,z])=>{if(s.feet=='shoes'&&fv==1){S.raw(`{vec3 q=p-${v(x,y,z)};float d=smin(ell(q,vec3(.13,.13,0),vec3(.27,.13,.155)),cap(q,vec3(-.02,.16,0),vec3(-.03,.34,0),.165,.16),.08);d=max(d,-q.y+.06);d=max(d,-cap(q,vec3(-.03,.35,0),vec3(-.03,.6,0),.13,.14));vec3 e=vec3(abs(q.x-.1)-.15,q.y-.07,abs(q.z)-.15);float w=max(length(e.xy)-.075,abs(e.z)-.035)-.012;r=U(r,d*.85,${f(M.metal)});r=U(r,w,${f(M.red)});r=U(r,bx(q,vec3(.06,.055,0),vec3(.24,.05,.125),.03),${f(M.dark)});r=U(r,length(e-vec3(0,0,.05))-.025,${f(M.gold)});}`)}
  else if(s.feet=='shoes'&&fv==2){S.raw(`{vec3 q=p-${v(x,y,z)};float d=smin(ell(q,vec3(.12,.1,0),vec3(.28,.12,.16)),cap(q,vec3(-.02,.12,0),vec3(-.01,.55,0),.165,.19),.07);d=max(d,-q.y);d=max(d,q.y-.56);d=max(d,-cap(q,vec3(-.01,.5,0),vec3(-.01,.7,0),.165,.165));d=min(d,length(vec2(length(q.xz)-.185,q.y-.55))-.022);r=U(r,d*.85,${f(M.metal)});}`)}
  else if(s.feet=='shoes'&&fv==3){S.raw(`{vec3 q=p-${v(x,y,z)};float d=ell(q,vec3(.07,.11,0),vec3(.29,.15,.18));d=smin(d,cap(q,vec3(.3,.1,0),vec3(.4,.27,0),.06,.025),.08);d=max(d,-q.y);d=max(d,-cap(q,vec3(-.03,.24,0),vec3(-.03,.6,0),.14,.16));r=U(r,d*.85,${f(M.metal)});}`)}
  else if(s.feet=='shoes'){S.raw(`{vec3 q=p-${v(x,y,z)};float d=smin(ell(q,vec3(.13,.09,0),vec3(.27,.12,.15)),cap(q,vec3(-.02,.1,0),vec3(-.03,.24,0),.16,.15),.08);d=max(d,-q.y+.012);d=max(d,-cap(q,vec3(-.03,.25,0),vec3(-.03,.5,0),.125,.14));d=min(d,max(ell(q,vec3(.1,.03,0),vec3(.31,.05,.175)),-q.y));for(int i=0;i<3;i++){float f=float(i);d=min(d,cap(q,vec3(.08+f*.055,.215-f*.022,-.055),vec3(.08+f*.055,.215-f*.022,.055),.012,.012));}r=U(r,d*.9,${f(M.metal)});}`)}
  else{const so=S.sock||(S.sock=S.mat('#f2eee2',.05,['if((p.y>.42&&p.y<.47)||(p.y>.52&&p.y<.57))c=vec3(.7,.05,.05);','if(p.y>.5||p.y<.1)c=vec3(.08,.2,.5);','if(p.y>.36&&fract(p.y*14.)<.4)c=vec3(.05,.35,.2);','if(p.y>.55)c=vec3(.8,.5,.05);'][fv]+'c*=.92+.08*sin(atan(p.z,p.x)*160.);'));S.raw(`{vec3 q=p-${v(x,y,z)};float d=smin(cap(q,vec3(0,.12,0),vec3(.02,.62,0),.165,.19),ell(q,vec3(.1,.09,0),vec3(.27,.105,.15)),.09);d=max(d,q.y-.63);r=U(r,d*.9,${f(so)});}`)}})}
function tail(s,S,M,c,k){const t=s.tail;if(!t)return;const A=(a,b,r1,r2,m)=>S.add(`cap(p,${va(add(c,a))},${va(add(c,b))},${f(r1)},${f(r2)})`,m);
  if(t=='pony'){S.raw(`{vec3 q=p-${va(c)};float d=cap(q,vec3(.05,0,0),vec3(-.3,.12,0),.07,.14);d=smin(d,cap(q,vec3(-.3,.12,0),vec3(-.46,-.3,0),.15,.15),.08);d=smin(d,cap(q,vec3(-.46,-.3,0),vec3(-.38,-.8,0),.15,.02),.08);d+=.008*sin(atan(q.z,q.x+.4)*22.);r=U(r,d*.85,${f(M.hair)});vec3 e=q-vec3(-.09,.04,0);e.xy=vec2(e.x*.92+e.y*.38,-e.x*.38+e.y*.92);r=U(r,length(vec2(length(e.yz)-.085,e.x))-.045-.012*sin(atan(e.z,e.y)*11.),${f(S.mat('#e3427d',.2))});}`)}
  const tv=s.tailv||0;
  if(t=='swat'&&tv%2==1){A([.1,0,0],[-.45,.55,0],.035,.03,M.wood);S.raw(`{vec3 q=p-${va(add(c,[-.72,.88,0]))};q.xy=vec2(q.x*.79+q.y*.61,-q.x*.61+q.y*.79);float o=(length(q.xy/vec2(.24,.32))-1.)*.24;r=U(r,(length(vec2(o,q.z))-.028)*.8,${f(M.red)});vec2 g=abs(fract(q.xy*15.)-.5)/15.;r=U(r,max(max(min(.033-g.x,.033-g.y)-.004,abs(q.z)-.005),o)*.7,${f(M.white)});}`);return}
  if(t=='swat'){A([.1,0,0],[-.62,.75,0],.022,.018,M.white);S.raw(`{vec3 q=p-${va(add(c,[-.76,.95,0]))};q.xy=vec2(q.x*.79+q.y*.61,-q.x*.61+q.y*.79);float d=bx(q,vec3(0),vec3(.2,.27,.018),.015);vec2 g=abs(fract(q.xy*14.)-.5)/14.;d=max(d,-max(max(g.x,g.y)-.024,max(abs(q.x)-.16,abs(q.y)-.23)));r=U(r,d*.7,${f(M.red)});}`)}
  if(t=='braid'){for(let i=0;i<7;i++){const y=-.02-i*.115,x=-.1-.16*Math.sin(Math.min(i/3,1)*1.5),r=.085-.006*i;S.raw(`{vec3 q=p-${va(add(c,[x,y,0]))};float d=min(ell(q,vec3(-.01,0,.035),vec3(${f(r)},.075,${f(r)})),ell(q,vec3(-.01,.05,-.035),vec3(${f(r)},.075,${f(r)})));r=U(r,d,${f(M.hair)});}`)}A([-.26,-.84,0],[-.26,-1.0,0],.045,.075,M.hair);A([-.26,-.8,0],[-.26,-.84,0],.055,.055,M.red)}
  if(t=='broom'&&tv%3==1){A([.15,-.05,0],[-.7,.62,0],.032,.032,M.wood);S.raw(`{vec3 q=p-${va(add(c,[-.72,.64,0]))};q.xy=vec2(q.x*-.75+q.y*.66,-q.x*.66-q.y*.75);r=U(r,bx(q,vec3(.04,0,0),vec3(.05,.09,.4),.02),${f(M.wood)});float d=bx(q,vec3(.18,0,0),vec3(.1,.075,.39),.01)+.012*sin(q.z*95.)*sin(q.y*80.);r=U(r,d*.7,${f(S.mat('#b3322c',.1))});}`);return}
  if(t=='broom'&&tv%3==2){A([.15,-.05,0],[-.62,.5,0],.045,.035,M.wood);S.raw(`{vec3 q=p-${va(add(c,[-.6,.48,0]))};q.xy=vec2(q.x*-.8+q.y*.6,-q.x*.6-q.y*.8);float w=.06+.16*smoothstep(0.,.3,q.x)-.1*smoothstep(.35,.75,q.x);float d=max(length(q.yz)-w,abs(q.x-.36)-.36)*.75+.012*sin(atan(q.z,q.y)*19.);r=U(r,d,${f(S.mat('#a67c3a',.03))});r=U(r,length(vec2(length(q.yz)-.1,q.x-.08))-.025,${f(M.dark)});}`);return}
  if(t=='broom'){A([.15,-.05,0],[-.75,.5,0],.03,.03,M.wood);S.raw(`{vec3 q=p-${va(add(c,[-.75,.5,0]))};q.xy=vec2(q.x*-.85+q.y*.52,-q.x*.52-q.y*.85);float w=.07+q.x*.42;float d=max(max(abs(q.y)-w,abs(q.z)-.065-q.x*.05),abs(q.x-.24)-.26)*.75;d+=.007*sin(q.y*110./(1.+q.x*3.));r=U(r,d,${f(S.mat('#dcb04a',.05))});r=U(r,bx(q,vec3(.03,0,0),vec3(.045,.1,.085),.02),${f(M.red)});}`)}}
function seat(S,M,x,y,V=0){const W=M.wood;V%=5;
  if(V==1){S.add(`cyl(p,${v(x,y+.34,0)},.27,.045,.03)`,W);[0,1,2].forEach(i=>{const a=i*2.094+.5;S.add(`cap(p,${v(x+.16*Math.cos(a),y+.32,.16*Math.sin(a))},${v(x+.27*Math.cos(a),y-.12,.27*Math.sin(a))},.035,.028)`,W)});return}
  if(V==2){const c=S.mat('#f3f1ea',.9);S.raw(`{vec3 q=p-${v(x,y,0)};float d=smin(cap(q,vec3(0,-.05,0),vec3(.03,.12,0),.17,.13),ell(q,vec3(.06,.27,0),vec3(.3,.14,.22)),.08);d=max(d,q.y-.32);d=max(d,-ell(q,vec3(.08,.34,0),vec3(.2,.14,.14)));r=U(r,d*.85,${f(c)});vec3 e=q-vec3(.07,.335,0);float g=length(e.xz/vec2(.3,.225))-1.;r=U(r,(length(vec2((abs(g+.18))*.24,e.y))-.03)*.8,${f(c)});r=U(r,bx(q,vec3(-.3,.5,0),vec3(.1,.22,.25),.04),${f(c)});r=U(r,bx(q,vec3(-.3,.74,0),vec3(.12,.03,.27),.02),${f(c)});r=U(r,cap(q,vec3(-.2,.64,.18),vec3(-.16,.63,.1),.02,.02),${f(M.metal)});}`);return}
  if(V==3){const c=S.mat(['#b0302c','#2f5f8a','#2c6b4a'][x*0|0],.12);S.add(`bx(p,${v(x,y+.42,0)},vec3(.29,.07,.28),.06)`,c);S.raw(`{vec3 q=p-${v(x-.3,y+.82,0)};q.x+=q.y*.2;r=U(r,bx(q,vec3(0),vec3(.06,.27,.25),.06)*.9,${f(c)});}`);S.add(`cap(p,${v(x,y+.36,0)},${v(x,y+.08,0)},.035,.035)`,M.metal);[-.09,.09].forEach(z=>{S.add(`cap(p,${v(x-.1,y+.36,z)},${v(x-.35,y+.38,z)},.032,.032)`,M.metal);S.add(`cap(p,${v(x-.35,y+.38,z)},${v(x-.36,y+.82,z)},.032,.032)`,M.metal)});for(let i=0;i<5;i++){const a=i*1.257;S.add(`cap(p,${v(x,y+.1,0)},${v(x+.27*Math.cos(a),y+.04,.27*Math.sin(a))},.03,.022)`,M.metal);S.add(`sph(p,${v(x+.27*Math.cos(a),y+.0,.27*Math.sin(a))},.045)`,M.dark)}return}
  if(V==4){const c=S.mat('#7a1f33',.12);S.add(`bx(p,${v(x,y+.2,0)},vec3(.3,.24,.3),.03)`,M.gold);S.add(`bx(p,${v(x+.03,y+.46,0)},vec3(.26,.06,.24),.05)`,c);S.add(`bx(p,${v(x-.27,y+.85,0)},vec3(.045,.46,.3),.03)`,M.gold);S.add(`bx(p,${v(x-.22,y+.87,0)},vec3(.03,.32,.22),.03)`,c);[-1,0,1].forEach(z=>S.add(`cap(p,${v(x-.27,y+1.28,z*.22)},${v(x-.27,y+1.42+(z?0:.08),z*.24)},.06,.02)`,M.gold));[-1,1].forEach(z=>S.add(`cap(p,${v(x-.25,y+.66,z*.29)},${v(x+.26,y+.66,z*.29)},.04,.05)`,M.gold));return}
  [-1,1].forEach(a=>[-1,1].forEach(b=>S.add(`cap(p,${v(x+a*.24,y-.12,b*.22)},${v(x+a*.21,y+.3,b*.2)},.026,.032)`,M.wood)));S.add(`bx(p,${v(x,y+.32,0)},vec3(.27,.035,.26),.03)`,M.wood);[-1,1].forEach(b=>S.add(`cap(p,${v(x-.22,y+.3,b*.2)},${v(x-.31,y+.95,b*.2)},.03,.024)`,M.wood));[.55,.72,.89].forEach(h=>S.add(`bx(p,${v(x-.22-.09*(h-.3)/.65,y+h,0)},vec3(.018,.045,.2),.015)`,M.wood))}
function ribbon(S,M,c,yaw){const b=S.mat(pick(['#1f4fa3','#b3202c','#c98a12']),.35);const Q=rot(yaw,0,0);S.raw(`{vec3 q=${loc(Q,c)};float a=atan(q.y,q.x);float d=max(length(q.xy)-.17-.012*cos(a*16.),abs(q.z+.01*cos(a*16.))-.03);r=U(r,d*.7,${f(b)});r=U(r,cyl(q.xzy,vec3(0,.03,0),.095,.03,.015),${f(M.white)});vec3 e=vec3(abs(q.x)-.06-(-q.y)*.16,q.y+.27,q.z-.02+(q.y+.05)*.42);r=U(r,max(bx(e,vec3(0),vec3(.05,.18,.014),.006),-(e.y+.12+abs(e.x)*1.2-.0)*.7)*.8,${f(b)});}`)}
// the clay's surface, in js: reads back the shapes already written for the shader
function surface(body){const N='\\(?(-?[\\d.]+)\\)?',V=`vec3\\(${N},${N},${N}\\)`,L=[];for(const l of body){const k=+(/,\(?([\d.]+)\)?\);$/.exec(l)||[])[1]||.1;let m;
    if(m=new RegExp(`cap\\(p,${V},${V},${N},${N}\\)`).exec(l)){const a=m.slice(1).map(Number),A=a.slice(0,3),d=[0,1,2].map(i=>a[3+i]-A[i]),dd=d[0]**2+d[1]**2+d[2]**2;L.push([k,p=>{const w=p.map((x,i)=>x-A[i]),h=Math.max(0,Math.min(1,(w[0]*d[0]+w[1]*d[1]+w[2]*d[2])/dd));return Math.hypot(...w.map((x,i)=>x-d[i]*h))-a[6]-(a[7]-a[6])*h}])}
    else if(m=new RegExp(`ell\\(p,${V},${V}\\)`).exec(l)){const a=m.slice(1).map(Number);L.push([k,p=>{const w=[0,1,2].map(i=>p[i]-a[i]),k0=Math.hypot(...w.map((x,i)=>x/a[3+i])),k1=Math.hypot(...w.map((x,i)=>x/a[3+i]**2));return k0*(k0-1)/Math.max(k1,1e-4)}])}
    else if(m=new RegExp(`sph\\(p,${V},${N}\\)`).exec(l)){const a=m.slice(1).map(Number);L.push([k,p=>Math.hypot(...[0,1,2].map(i=>p[i]-a[i]))-a[3]])}}
  return p=>{let b=1e5;for(const [k,F] of L){const a=F(p),h=Math.max(k-Math.abs(a-b),0)/k;b=Math.min(a,b)-h*h*k*.25}return b}}
function markings(s,S,M,B){if(s.prize&&B&&B.nb){const h={butt:.33,box:.4,hands:.4,coat:.56,sit:.44,foal:.46,steps:.47,wheels:.5}[B.k]||.49;ribbon(S,M,add(B.nb,[.04,.14,h+.03]),.3)}const by=B?B.by:1.2,z=B&&B.z||0;
  if(s.mark=='paint'){const hd=(S.heads||[]).map(([c,z])=>`length((p-${va(c)})*vec3(1.,.94,1.))-${f(z*.64)}`),ok=hd.length?hd.reduce((a,b)=>`min(${a},${b})`):'1.';S.skinPaint=`{vec2 a=p.xz*7.;float hd=${ok}+.07*noise(p*11.)-.03;if(hd>0.)for(int i=0;i<3;i++){float f=float(i);float n=noise(vec3(a.x*1.3+f*9.,3.,a.y*1.3)),n2=noise(vec3(a*2.6+f*5.,8.));float lim=${f(by+.32)}-f*.26-n*.3-pow(n2,3.)*.75;if(i==0&&p.y>lim-.52){c=vec3(.03,.16,.5);g=.75;}if(i==1&&p.y>lim){c=vec3(.9,.55,.03);g=.75;}if(i==2&&p.y>lim+.52){c=vec3(.72,.05,.04);g=.75;}}}`}
  if(s.mark=='berry'){const lim=B&&B.k=='sit'?'p.y>.18&&p.y<1.4&&length(p.xz)<.62&&p.x<.55':`p.y>${f(by-.42)}&&p.x>${f(-(B&&B.x1||.7)-({leaving:.08,butt:.72,sticks:.45}[B&&B.k]||.2))}&&p.x<${f((B&&B.x1||.7)+(B&&B.k=='twohead'?-.3:.05))}${B&&!B.k?'&&p.z<.08':''}`;const hd=(S.heads||[]).map(([c,z])=>`&&length(p-${va(c)})>${f(z*.56)}`).join('');const g=`${B&&B.k=='sit'?`float an=atan(p.z,p.x+.02);vec2 gg=vec2(p.y*6.5,an*2.55);`:`float an=atan(p.z-${f(z)},p.y-${f(by)});vec2 gg=vec2(p.x*6.5,an*2.55);`}gg.y+=.5*mod(floor(gg.x),2.);vec2 cc=fract(gg)-.5;float se=length(cc*vec2(1.,1.5));`;S.disp=`if(b<.1&&${lim}${hd}){${g}b+=.022*exp(-se*se*26.);b*=.9;}`;S.skinPaint=`if(${lim}${hd}){${g}if(se<.17){c=vec3(.93,.68,.2);g=.6;}}g=max(g,.5);`;
    for(const[c,z]of S.heads||[]){const o=add(c,[0,z*.50,-.02]);for(let i=0;i<8;i++){const a=i/8*6.283,e=[Math.cos(a),0,Math.sin(a)],m=add(add(o,mul(e,z*.24)),[0,z*.07,0]);S.add(`cap(p,${va(o)},${va(m)},.06,.075)`,M.leaf);S.add(`cap(p,${va(m)},${va(add(add(o,mul(e,z*.46)),[0,-z*.05,0]))},.075,.01)`,M.leaf)}S.add(`cap(p,${va(o)},${va(add(o,[.05,z*.30,0]))},.035,.03)`,M.leaf)}}
  if(s.mark=='apples'&&B){const big=B.k=='sticks',r=big?.88:B.k=='butt'?.62:B.r||.45,x1=big?.8:B.x1||.7,av=(s.markv||0)%4,ac=[M.red,S.mat('#7fae2c',.8),S.mat('#e3b52a',.8),S.mat('#7d1226',.85)][av],put=[];
   const sf=surface(S.body);for(let t=0;t<1500&&put.length<14;t++){const lim=B.k=='hands'?1.5:2,x=rr(-x1-.1,x1-.1),a=rr(-lim,lim),e=rr(.085,.125);if(s.top&&Math.abs(a)<.8&&Math.abs(x)<.5||B.k=='leaving'&&(Math.abs(a)<.7&&Math.abs(x+.15)<.5||x>-x1+.25&&x<.1))continue;if(B.k=='roll'&&(Math.abs(a)<.95||Math.abs(a)>1.9)||B.k=='plug'&&a>.6&&Math.abs(x+.1)<.36||s.prize&&a>0&&x>x1-.5)continue;
     const D=[0,Math.cos(a),Math.sin(a)],at=h=>[x,by+D[1]*h,z+D[2]*h];let h=1.6,q;while((q=sf(at(h)))>.004&&h>0)h-=Math.max(q*.7,.004);if(h<=.2)continue;const c0=at(h),g=[0,1,2].map(i=>{const u=c0.slice(),w=c0.slice();u[i]+=.02;w[i]-=.02;return sf(u)-sf(w)}),gl=Math.hypot(...g),n=g.map(q=>q/gl);if(n[1]*D[1]+n[2]*D[2]<.8||n[1]<-.75)continue;
     const c=add(c0,mul(n,e*.3));if(c[1]<e*1.2||put.some(o=>Math.hypot(...o.map((q,i)=>q-c[i]))<.34)||(S.heads||[]).some(([hc,hz])=>Math.hypot(...hc.map((q,i)=>q-c[i]))<hz*.62+.1))continue;put.push(c);
     S.raw(`{vec3 q=p-${va(c)};float l=length(q.xz);float d=length(vec2(l-${f(e*.33)},q.y*.95))-${f(e*.72)};r=U(r,d,${f(ac)});r=U(r,cap(q,vec3(0,${f(e*.4)},0),vec3(.02,${f(e*1.15)},0),.011,.013),${f(M.dark)});r=U(r,ell(q,${v(.055,e*1.05,.0)},vec3(.05,.013,.026)),${f(M.leaf)});}`)}}}

// ---------- the one function ----------
// drawHorse(canvas, seed) draws one horse, square, at canvas.width, and returns what he was told.
// 48 seeds in a row starting at a multiple of 48 never share a main idea.
function describeHorse(seed){seed=Math.abs(Math.floor(seed))||0;return deck(Math.floor(seed/12))[seed%12]}
function drawHorse(canvas,seed,opt={}){const s=describeHorse(seed),size=Math.min(opt.size||canvas.width||800,1600);if(canvas.width!=size)canvas.width=size;if(canvas.height!=size)canvas.height=size;shoot(canvas,...build(s),opt.smooth||2);return s.text}
root.drawHorse=drawHorse;root.describeHorse=describeHorse;})(typeof window!='undefined'?window:globalThis);
