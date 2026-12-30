/* =====================================================================
   Ponto de Luz Semijoias: animações
   1. Topo: folhas de ouro que caem, pontos de luz e fotos que se movem de leve
   2. Véu que passa ao trocar de categoria
   3. Brilhos dourados ao colocar na sacola
   4. Leitura das fotos (fundo branco some, foto com cenário preenche)
   Quem pede "reduzir movimento" no aparelho vê tudo parado.
   ===================================================================== */
(()=>{'use strict';
const calmo=matchMedia('(prefers-reduced-motion: reduce)'),TAU=Math.PI*2,sorteio=(a,b)=>a+Math.random()*(b-a);
const hero=document.getElementById('hero');

/* ===== 1. TOPO ===== */
/* Folha de ouro e ponto de luz desenhados uma vez e carimbados a cada quadro (leve no celular) */
function carimbo(w,f){const c=document.createElement('canvas');c.width=c.height=w;const x=c.getContext('2d');x.translate(w/2,w/2);f(x,w/2);return c}
/* Lasquinha de folha de ouro: contorno irregular e reflexo metálico */
const folha=ps=>carimbo(64,(x,r)=>{const g=x.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#B8862B');g.addColorStop(.35,'#E9C66E');g.addColorStop(.5,'#FFF6D8');g.addColorStop(.65,'#E0B34E');g.addColorStop(1,'#A87722');x.fillStyle=g;x.beginPath();ps.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a*r,b*r));x.closePath();x.fill()});
const FOLHAS=[folha([[-.7,-.2],[-.1,-.8],[.6,-.5],[.8,.2],[.1,.7],[-.5,.5]]),folha([[-.9,.1],[-.2,-.4],[.9,-.3],[.5,.3],[-.3,.4]]),folha([[-.4,-.8],[.4,-.6],[.5,.3],[0,.9],[-.5,.2]])];
const LUZ=carimbo(96,(x,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r*.5);g.addColorStop(0,'#FFF6DF');g.addColorStop(.3,'#F0CB8480');g.addColorStop(1,'#F0CB8400');x.fillStyle=g;x.fillRect(-r,-r,2*r,2*r);x.fillStyle='#E2B163';for(const a of [0,Math.PI/2]){x.save();x.rotate(a);x.beginPath();x.moveTo(-r,0);x.quadraticCurveTo(0,-r*.07,r,0);x.quadraticCurveTo(0,r*.07,-r,0);x.fill();x.restore()}});
let tela,ctx,L=0,A=0,folhas=[],luzes=[],visivel=true,rodando=false,antes=0,t=0,vento=0,mx=0;
const nasce=(p,y)=>Object.assign(p,{x:sorteio(-.1,1.05)*L,y,z:sorteio(.45,1),g:sorteio(0,TAU),vg:sorteio(-.7,.7),v:sorteio(0,TAU),vv:sorteio(.6,1.5),b:sorteio(.3,.8),im:FOLHAS[Math.random()*3|0]});
function medir(){if(!tela)return;const r=hero.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.75);L=r.width;A=r.height;tela.width=L*d;tela.height=A*d;ctx.setTransform(d,0,0,d,0,0);
 folhas=Array.from({length:L<820?16:34},()=>nasce({},Math.random()*A));luzes=Array.from({length:L<820?16:34},()=>({x:Math.random()*L,y:Math.random()*A,z:sorteio(.4,1),f:sorteio(.5,1.3),p:sorteio(0,TAU)}))}
function desenhar(dt){t+=dt;ctx.clearRect(0,0,L,A);vento*=Math.pow(.25,dt);
 for(const l of luzes){const b=Math.pow(.5+.5*Math.sin(t*l.f+l.p),5),s=38*l.z*(.5+b*.5);ctx.globalAlpha=b*.95;ctx.drawImage(LUZ,l.x-s/2-mx*10*l.z,l.y-s/2,s,s)}
 for(const p of folhas){p.y+=(12+20*p.z)*dt;p.x+=(Math.sin(t*p.b+p.g)*16+10+vento*60*p.z+mx*12*p.z)*dt;p.g+=p.vg*dt;p.v+=p.vv*dt;if(p.y>A+30||p.x>L+60)nasce(p,-30);
  const s=11*p.z,giro=Math.cos(p.v);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.g);ctx.scale(.15+.85*Math.abs(giro),1);ctx.globalAlpha=.35+.6*Math.abs(giro);ctx.drawImage(p.im,-s/2,-s/2,s,s);ctx.restore()}
 ctx.globalAlpha=1}
function pegaTela(){const n=document.getElementById('luzes');if(n!==tela){tela=n;ctx=n&&n.getContext('2d');medir()}return !!tela}
function quadro(q){if(!visivel||document.hidden||calmo.matches){rodando=false;return}const dt=Math.min((q-antes)/1000,.05);antes=q;if(pegaTela())desenhar(dt);requestAnimationFrame(quadro)}
function ligar(){if(calmo.matches){if(pegaTela())desenhar(.001);return}if(rodando||!visivel||document.hidden)return;rodando=true;antes=performance.now();requestAnimationFrame(quadro)}
new IntersectionObserver(es=>{visivel=es[es.length-1].isIntersecting;ligar()}).observe(hero);
new MutationObserver(ligar).observe(hero,{childList:true});
document.addEventListener('visibilitychange',ligar);calmo.addEventListener('change',ligar);
new ResizeObserver(()=>{if(tela){medir();if(calmo.matches)desenhar(.001)}}).observe(hero);
hero.addEventListener('pointermove',e=>{mx=e.clientX/L*2-1},{passive:true});hero.addEventListener('pointerleave',()=>{mx=0});
/* Rolar a página sopra as folhas e move as fotos com data-par bem de leve */
const PAR=[...document.querySelectorAll('[data-par]')];let ry=scrollY,pede=false;
function mover(){pede=false;if(calmo.matches)return;for(const i of PAR){const r=i.parentNode.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)i.style.setProperty('--par',((r.top+r.height/2-innerHeight/2)/innerHeight*-i.dataset.par).toFixed(1)+'px')}}
addEventListener('scroll',()=>{vento=Math.max(-2,Math.min(2,vento+(scrollY-ry)*.004));ry=scrollY;if(!pede){pede=true;requestAnimationFrame(mover)}},{passive:true});mover();

/* ===== 2. VÉU ===== */
let ocupada=false;
async function caixinha(tm,nome,troca){const c=document.getElementById('caixinha');if(calmo.matches||ocupada||!c.animate){troca();return}
 ocupada=true;let foi=false;const ja=()=>{if(!foi){foi=true;troca()}};
 try{const [a,b,l,s]=c.children;c.style.setProperty('--v',tm.pe);s.textContent=nome;c.hidden=false;const cv='cubic-bezier(.7,0,.2,1)',op={duration:480,easing:cv,fill:'both'};
  await Promise.all([a.animate([{transform:'translateY(-101%)'},{transform:'none'}],op).finished,b.animate([{transform:'translateY(101%)'},{transform:'none'}],op).finished]);
  l.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:420,easing:'ease-out',fill:'both'});s.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:320,fill:'both'});
  ja();await new Promise(r=>setTimeout(r,560));
  s.animate([{opacity:1},{opacity:0}],{duration:180,fill:'both'});l.animate([{opacity:1},{opacity:0}],{duration:300,fill:'both'});
  await Promise.all([a.animate([{transform:'none'},{transform:'translateY(-101%)'}],{duration:620,easing:cv,fill:'both'}).finished,b.animate([{transform:'none'},{transform:'translateY(101%)'}],{duration:620,easing:cv,fill:'both'}).finished]);
 }finally{ja();c.hidden=true;[...c.children].forEach(f=>f.getAnimations().forEach(x=>x.cancel()));ocupada=false}}

/* ===== 3. BRILHOS ===== */
function estouro(b){if(calmo.matches||!b.animate)return;const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 for(let i=0;i<14;i++){const e=document.createElement('i');e.className='estrela';e.style.left=x+'px';e.style.top=y+'px';document.body.appendChild(e);
  const a=sorteio(0,TAU),d=sorteio(50,150),dx=Math.cos(a)*d,dy=Math.sin(a)*d*.8;
  e.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:`translate(${dx}px,${dy}px) rotate(90deg) scale(${sorteio(.6,1.6)})`,opacity:1,offset:.5},{transform:`translate(${dx*1.2}px,${dy*1.2}px) rotate(180deg) scale(0)`,opacity:0}],{duration:sorteio(600,1100),easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish=()=>e.remove()}}

/* ===== 4. FOTOS ===== */
const provaC=document.createElement('canvas');provaC.width=provaC.height=64;const prova=provaC.getContext('2d',{willReadFrequently:true});
function fundoBranco(im){if(/sem-foto\.svg/.test(im.src))return true;try{prova.fillStyle='#fff';prova.fillRect(0,0,64,64);prova.drawImage(im,0,0,64,64);const d=prova.getImageData(0,0,64,64).data;let n=0;for(let i=0;i<64;i++)for(const [x,y] of [[i,0],[0,i],[63,i]]){const k=(y*64+x)*4;if(Math.min(d[k],d[k+1],d[k+2])>=244)n++}return n/192>.6}catch(e){return true}}
document.addEventListener('load',e=>{const im=e.target,f=im.tagName==='IMG'&&im.closest('.foto');if(f){const b=fundoBranco(im);f.classList.toggle('f-branco',b);f.classList.toggle('f-cena',!b)}},true);

window.Efeitos={caixinha,estouro};
})();
