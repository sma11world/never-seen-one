// node shape.js 7,8,9 [detail 300] : turns v1's horse math into solid 3d models in shapes/SEED.*  (uses chrome, hidden)
const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const seeds=process.argv[2].split(',').map(Number),N=+(process.argv[3]||460);
let js=fs.readFileSync(path.join(__dirname,'horses.js'),'utf8');const tail='root.drawHorse=drawHorse;';if(!js.includes(tail))throw 'horses.js changed';
js=js.replace('return[S.source(','root.headsOf=S.heads||[];return[S.source(');js=js.replace(tail,'root.partsOf=seed=>{const s=describeHorse(seed),[src,cam]=build(s);return{src,cam,s,heads:root.headsOf}};'+tail);
const page=function(){
 window.model=(seed,N)=>{const {src,cam,s,heads}=partsOf(seed);let k=src.replace(/vec2 map\(vec3 p\)\{vec2 r=vec2\([^,]*,0\.\)/,'vec2 map(vec3 p){vec2 r=vec2(1e5,0.)');if(k==src&&!src.includes('vec2(1e5,0.)'))throw 'no map';
  const i=k.indexOf('void main(){'),head=k.slice(0,i),m0=k.indexOf('\n  if(m>98.){c=',i),m1=k.indexOf('\n  float dif=',i);if(i<0||m0<0||m1<0)throw 'main changed';const paint=k.slice(m0,m1);
  const cv=document.createElement('canvas'),gl=cv.getContext('webgl2');if(!gl||!gl.getExtension('EXT_color_buffer_float'))throw 'no float gl';
  const prog=fsrc=>{const P=gl.createProgram();for(const[t,q]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,fsrc]]){const o=gl.createShader(t);gl.shaderSource(o,q);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw 'shader '+gl.getShaderInfoLog(o).slice(0,300);gl.attachShader(P,o)}gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);return P};
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const target=(w,h)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,w,h);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,w,h)};
  const A=prog(head+'uniform vec3 lo;uniform float hh,iz;void main(){gl_FragColor=vec4(map(lo+hh*vec3(gl_FragCoord.xy-.5,iz)),0.,1.);}');
  const vol=(lo,h,n)=>{gl.useProgram(A);target(n[0],n[1]);const V=new Float32Array(n[0]*n[1]*n[2]),q=new Float32Array(n[0]*n[1]*4);gl.uniform3f(gl.getUniformLocation(A,'lo'),...lo);gl.uniform1f(gl.getUniformLocation(A,'hh'),h);const z=gl.getUniformLocation(A,'iz');
   for(let j=0;j<n[2];j++){gl.uniform1f(z,j);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,n[0],n[1],gl.RGBA,gl.FLOAT,q);for(let e=0,o=j*n[0]*n[1];e<n[0]*n[1];e++)V[o+e]=q[e*4]}return V};
  let L=[-5,-.06,-4],U=[5,6.5,4];if(!cam.fit){const w=cam.dist/cam.fov*.62;L=[cam.ta[0]-w,Math.max(-.06,cam.ta[1]-w),-2.6];U=[cam.ta[0]+w,cam.ta[1]+w,2.6]}
  const h0=.1,n0=L.map((l,e)=>Math.ceil((U[e]-l)/h0)),V0=vol(L,h0,n0);let a=[1e9,1e9,1e9],c=[-1,-1,-1];for(let z=0,e=0;z<n0[2];z++)for(let y=0;y<n0[1];y++)for(let x=0;x<n0[0];x++,e++)if(V0[e]<.09)[x,y,z].forEach((v,t)=>{a[t]=Math.min(a[t],v);c[t]=Math.max(c[t],v)});
  const lo=a.map((v,e)=>Math.max(L[e],L[e]+(v-1)*h0)),hi=c.map((v,e)=>Math.min(U[e],L[e]+(v+1)*h0)),ex=hi.map((v,e)=>v-lo[e]);let h=Math.max(...ex)/N;h=Math.max(h,Math.cbrt(ex[0]*ex[1]*ex[2]/60e6));const n=ex.map(v=>Math.ceil(v/h)+1),V=vol(lo,h,n);
  // surface nets
  const nx=n[0],nxy=n[0]*n[1],id=new Int32Array(V.length).fill(-1),P=[],F=[];
  for(let z=0;z<n[2]-1;z++)for(let y=0;y<n[1]-1;y++)for(let x=0;x<nx-1;x++){const o=x+y*nx+z*nxy;let s=0,m=0;for(let q=0;q<8;q++)if(V[o+(q&1)+(q>>1&1)*nx+(q>>2)*nxy]<0)m|=1<<q;if(m==0||m==255)continue;let sx=0,sy=0,sz=0;
   for(let q=0;q<8;q++)for(let t=1;t<8;t<<=1)if(!(q&t)&&((m>>q&1)!=(m>>(q|t)&1))){const u=V[o+(q&1)+(q>>1&1)*nx+(q>>2)*nxy],w=q|t,v=V[o+(w&1)+(w>>1&1)*nx+(w>>2)*nxy],r=u/(u-v);sx+=(q&1)+(t==1?r:0);sy+=(q>>1&1)+(t==2?r:0);sz+=(q>>2)+(t==4?r:0);s++}
   id[o]=P.length/3;P.push(lo[0]+h*(x+sx/s),lo[1]+h*(y+sy/s),lo[2]+h*(z+sz/s))}
  const D=[1,nx,nxy];for(let z=1;z<n[2]-1;z++)for(let y=1;y<n[1]-1;y++)for(let x=1;x<nx-1;x++){const o=x+y*nx+z*nxy,i0=V[o]<0;for(let t=0;t<3;t++){if(i0==(V[o+D[t]]<0))continue;const u=D[(t+1)%3],w=D[(t+2)%3],q=[id[o],id[o-u],id[o-u-w],id[o-w]];if(q.some(e=>e<0))continue;i0?F.push(q[0],q[1],q[2],q[3]):F.push(q[3],q[2],q[1],q[0])}}
  // drop crumbs: loose bits too small to be anything
  {const u=new Int32Array(P.length/3).map((_,e)=>e),fi=x=>{while(u[x]!=x)x=u[x]=u[u[x]];return x};for(let e=0;e<F.length;e+=4)for(let q=1;q<4;q++)u[fi(F[e+q])]=fi(F[e]);const ct=new Int32Array(u.length);for(let e=0;e<u.length;e++)ct[fi(e)]++;let w=0;for(let e=0;e<F.length;e+=4)if(ct[fi(F[e])]>90){for(let q=0;q<4;q++)F[w+q]=F[e+q];w+=4}F.length=w}
  // pull every point onto the true surface, then ask it for material, colour and eye position
  const nv=P.length/3,W=2048,H=Math.ceil(nv/W),pt=new Float32Array(W*H*4);for(let e=0;e<nv;e++){pt[e*4]=P[e*3];pt[e*4+1]=P[e*3+1];pt[e*4+2]=P[e*3+2]}
  const B=prog(head+`uniform sampler2D T;uniform float mode;void main(){vec3 p=texture2D(T,gl_FragCoord.xy/vec2(${W}.,${H}.)).xyz;for(int i=0;i<4;i++){float d=map(p).x;p-=nor(p)*clamp(d,-${h.toFixed(6)},${h.toFixed(6)})*.7;}
   vec3 n=nor(p);vec2 h=map(p);vec3 q=gq;float m=h.y,g=0.;vec3 c=vec3(.5);${paint}
   gl_FragColor=mode<.5?vec4(p,m):mode<1.5?vec4(c,g):mode<2.5?vec4(q,0.):vec4(n,0.);}`);
  gl.useProgram(B);const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,W,H,0,gl.RGBA,gl.FLOAT,pt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);target(W,H);gl.uniform1i(gl.getUniformLocation(B,'T'),0);
  const out=[0,1,2,3].map(m=>{gl.uniform1f(gl.getUniformLocation(B,'mode'),m);gl.drawArrays(gl.TRIANGLES,0,3);const q=new Float32Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,q);return q.subarray(0,nv*4)});if(gl.getError())throw 'gl error';gl.getExtension('WEBGL_lose_context').loseContext();
  const b64=x=>{const u=new Uint8Array(x.buffer,x.byteOffset,x.byteLength);let r='';for(let e=0;e<u.length;e+=32766)r+=btoa(String.fromCharCode(...u.subarray(e,e+32766)));return r};
  const iris=/c=vec3\(\.86,\.82,\.74\);if\(d<q\.z\)c=vec3\(([^)]*)\)/.exec(src);
  return JSON.stringify({meta:{heads,seed,text:s.text,k:s.k,port:!!s.port,mood:s.mood,skin:s.skin,room:s.room,mark:s.mark||'',near:Array.from({length:121},(_,e)=>seed-60+e).filter(e=>e>=0).map(e=>{const d=describeHorse(e);return[e,d.k,!!d.port,d.skin]}),cam,iris:iris?iris[1].split(',').map(Number):[.1,.05,.02],nv,nf:F.length/4,h},v:out.map(b64),f:b64(new Uint32Array(F))})}};
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'horse-')),port=9800+process.pid%150;fs.mkdirSync(path.join(__dirname,'shapes'),{recursive:true});
 fs.writeFileSync(path.join(dir,'p.html'),'<meta charset=utf8><script>'+js+'</script><script>('+page+')()</script>');
 const p=spawn(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+dir+'/u','file://'+dir+'/p.html'],{stdio:'ignore'}),z=ms=>new Promise(r=>setTimeout(r,ms));
 const quit=c=>{p.on('exit',()=>{try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:8,retryDelay:250})}catch{}});p.kill();process.exitCode=c};setTimeout(()=>{console.log('too slow, stopping');quit(1)},100000).unref();
 try{let t;for(let i=0;i<60&&!t;i++){await z(200);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type=='page')}catch{}}
 const s=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>s.onopen=r);let n=0;const cb={};s.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)cb[m.id](m.result||m)};const c=(method,params={})=>new Promise(r=>{cb[++n]=r;s.send(JSON.stringify({id:n,method,params}))});await z(400);
 for(const seed of seeds){const t0=Date.now(),r=await c('Runtime.evaluate',{expression:`model(${seed},${N})`,returnByValue:true});if(!r.result||r.exceptionDetails){console.log('FAILED',seed,JSON.stringify(r.exceptionDetails||r).slice(0,500));continue}
  const o=JSON.parse(r.result.value),w=(x,d)=>fs.writeFileSync(path.join(__dirname,'shapes',seed+'.'+x),d);w('json',JSON.stringify(o.meta));w('bin',Buffer.concat([...o.v,o.f].map(q=>Buffer.from(q,'base64'))));console.log(seed,o.meta.k,o.meta.nv+' points',((Date.now()-t0)/1000).toFixed(1)+'s |',o.meta.text)}s.close()}catch(e){console.log('ERR',e)}quit(0)})();
