/* =====================================================================
   Ponto de Luz Semijoias: animações
   1. Topo: corrente com o ponto de luz que balança, raios do logo e luzes no ar
   2. Caixinha de veludo que fecha e abre ao trocar de categoria
   3. Faíscas ao colocar na sacola
   4. Leitura das fotos (fundo branco some, foto com cenário preenche)
   Quem pede "reduzir movimento" no aparelho vê tudo parado.
   ===================================================================== */
(()=>{'use strict';
const calmo=matchMedia('(prefers-reduced-motion: reduce)'),TAU=Math.PI*2,sorteio=(a,b)=>a+Math.random()*(b-a);
const hero=document.getElementById('hero');

/* ===== 1. TOPO ===== */
/* Desenhos prontos, feitos uma vez e carimbados a cada quadro (leve no celular) */
function carimbo(w,f){const c=document.createElement('canvas');c.width=c.height=w;const x=c.getContext('2d');x.translate(w/2,w/2);f(x,w/2);return c}
const LUZ=carimbo(64,(x,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#ffffff');g.addColorStop(.14,'#FFF3D0');g.addColorStop(.4,'#E9C87750');g.addColorStop(1,'#E9C87700');x.fillStyle=g;x.fillRect(-r,-r,2*r,2*r)});
const CINTILA=carimbo(160,(x,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r*.42);g.addColorStop(0,'#ffffff');g.addColorStop(.3,'#FFF1C870');g.addColorStop(1,'#FFF1C800');x.fillStyle=g;x.fillRect(-r,-r,2*r,2*r);x.fillStyle='#fff';for(const a of [0,Math.PI/2]){x.save();x.rotate(a);x.beginPath();x.moveTo(-r,0);x.quadraticCurveTo(0,-r*.045,0,-r*.05);x.quadraticCurveTo(0,-r*.045,r,0);x.quadraticCurveTo(0,r*.045,0,r*.05);x.quadraticCurveTo(0,r*.045,-r,0);x.fill();x.restore()}});
/* Dois elos (de frente e de lado), com luz vinda de cima */
const elo=lado=>carimbo(48,(x)=>{const g=x.createLinearGradient(0,-12,0,12);g.addColorStop(0,'#FFF0C2');g.addColorStop(.45,'#D9AE55');g.addColorStop(1,'#7A5316');x.strokeStyle=g;x.lineWidth=lado?6:5;x.lineCap='round';x.beginPath();x.ellipse(0,0,17,lado?1.5:9,0,0,TAU);x.stroke()});
const ELOS=[elo(false),elo(true)];
const pedra=new Image();pedra.src='imagens/pedra.webp';
/* Facetas da pedra onde a luz bate: posição (raio, ângulo), ritmo e fase */
const FACETAS=Array.from({length:11},(_,i)=>({r:.22+.6*((i*.618)%1),a:i*2.4,f:.5+((i*.37)%1)*.9,p:i*1.7}));
const RAIOS=Array.from({length:28},(_,i)=>({a:i/28*TAU,l:i%2?.62:1,p:i*2.1}));
let tela,ctx,L=0,A=0,luzes=[],visivel=true,rodando=false,antes=0,t=0,ang=.32,vel=0,mx=0,forca=0,clarao=0,inicio=true;
function medir(){if(!tela)return;cabH=document.getElementById('cab').offsetHeight;const r=hero.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.75);L=r.width;A=r.height;tela.width=L*d;tela.height=A*d;ctx.setTransform(d,0,0,d,0,0);
 const n=Math.round(Math.min(90,L*A/11000));luzes=Array.from({length:n},()=>({x:Math.random()*L,y:Math.random()*A,z:sorteio(.25,1),f:sorteio(.3,1.3),p:sorteio(0,TAU),vx:sorteio(-3,3),vy:sorteio(-5,-1)}))}
const soma=(im,x,y,s,al)=>{if(al<=.01)return;ctx.globalAlpha=al;ctx.drawImage(im,x-s/2,y-s/2,s,s)};
function corrente(ax,ay,bx,by,sentido){/* metade da corrente: da borda do topo até a argola */
 const cx=ax+(bx-ax)*.28,cy=by*.92+ay*.08,pas=11,pt=u=>{const v=1-u;return[v*v*ax+2*v*u*cx+u*u*bx,v*v*ay+2*v*u*cy+u*u*by]};
 let [px,py]=pt(0),ac=0,k=0;const M=260;for(let i=1;i<=M;i++){const [x,y]=pt(i/M);ac+=Math.hypot(x-px,y-py);if(ac>=pas){ac-=pas;const a=Math.atan2(y-py,x-px),im=ELOS[k%2];k++;
   const br=.5+.5*Math.sin(i*.09*sentido-t*1.1+ang*9);ctx.globalAlpha=(.72+.28*br)*Math.min(1,Math.max(.16,(y-cabH*.72)/(cabH*.5)));ctx.setTransform(ctx.getTransform().translate(x,y).rotate(a*180/Math.PI));ctx.drawImage(im,-10.5,-10.5,21,21);ctx.setTransform(base);
   if(br>.985&&k%3===0&&y>cabH)brilhos.push([x,y])}px=x;py=y}}
let base,brilhos=[],cabH=76;
function desenhar(dt){t+=dt;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;base=ctx.getTransform();ctx.clearRect(0,0,L,A);
 ctx.globalCompositeOperation='lighter';
 for(const p of luzes){p.x+=(p.vx-mx*14*p.z)*dt;p.y+=p.vy*p.z*dt;if(p.y<-10)p.y=A+10;if(p.x<-10)p.x=L+10;if(p.x>L+10)p.x=-10;const b=Math.pow(.5+.5*Math.sin(t*p.f+p.p),3);soma(LUZ,p.x,p.y,(4+p.z*13)*(.7+b*.6),.12+b*.75*p.z);if(b>.94&&p.z>.82)soma(CINTILA,p.x,p.y,34*p.z,(b-.94)*14)}
 if(!inicio||!pedra.complete||!pedra.naturalWidth)return;
 const cel=L<=820,ax=cel?L*.5:Math.min(L*.72,L/2+330),R=cel?Math.min(82,A*.115):Math.min(128,A*.165),comp=cel?A*.315:A*.47;
 /* pêndulo com atrito; o mouse e a rolagem empurram */
 vel+=(-ang*5.2+forca)*dt;vel*=Math.pow(.42,dt);ang+=vel*dt;forca*=Math.pow(.02,dt);const an=ang+Math.sin(t*.8)*.012;
 const giro=comp*1.5,bx=ax+Math.sin(an)*giro*.5,by=comp-R-10+(1-Math.cos(an))*giro*.4;
 const px=bx+Math.sin(an)*(R+12),py=by+Math.cos(an)*(R+12);
 hero.style.setProperty('--lx',(px/L*100).toFixed(2)+'%');hero.style.setProperty('--ly',(py/A*100).toFixed(2)+'%');
 clarao*=Math.pow(.12,dt);
 /* raios do logo, atrás da pedra */
 for(const r of RAIOS){const f=.35+.65*Math.pow(.5+.5*Math.sin(t*.7+r.p),2),c=R*(1.3+r.l*(1.05+f*.75)+clarao*1.3),a=r.a+an*.6,cs=Math.cos(a),sn=Math.sin(a),i=R*1.2,m=i+(c-i)*.3,w=1.5;
  const g=ctx.createLinearGradient(px+cs*i,py+sn*i,px+cs*c,py+sn*c);g.addColorStop(0,'#F6E2A800');g.addColorStop(.3,'#F6E2A8');g.addColorStop(1,'#D9AE5500');ctx.globalAlpha=Math.min(1,.22+f*.5+clarao);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(px+cs*i,py+sn*i);ctx.lineTo(px+cs*m-sn*w,py+sn*m+cs*w);ctx.lineTo(px+cs*c,py+sn*c);ctx.lineTo(px+cs*m+sn*w,py+sn*m-cs*w);ctx.fill()}
 soma(LUZ,px,py,R*6.2,.32+clarao*.5);
 ctx.globalCompositeOperation='source-over';brilhos=[];const ab=cel?L*.42:Math.min(L*.21,310);corrente(ax-ab,-14,bx,by,1);corrente(ax+ab,-14,bx,by,-1);
 /* argola e pedra */
 ctx.globalAlpha=1;ctx.strokeStyle='#E2BA66';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(bx+Math.sin(an)*5,by+Math.cos(an)*5,6,9,-an,0,TAU);ctx.stroke();
 ctx.save();ctx.translate(px,py);ctx.rotate(-an);ctx.drawImage(pedra,-R*1.06,-R*1.06,R*2.12,R*2.12);ctx.restore();
 ctx.globalCompositeOperation='lighter';
 for(const f of FACETAS){const b=Math.pow(Math.max(0,Math.sin(t*f.f+f.p+an*16)),14)+clarao*.6,a=f.a-an;soma(CINTILA,px+Math.cos(a)*f.r*R,py+Math.sin(a)*f.r*R,R*(.7+f.r*.9),Math.min(1,b))}
 for(const [x,y] of brilhos)soma(CINTILA,x,y,30,.8);
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1}
function pegaTela(){const n=document.getElementById('luzes');if(n!==tela){tela=n;ctx=n&&n.getContext('2d');inicio=hero.classList.contains('h-ini');if(!inicio){hero.style.setProperty('--lx','72%');hero.style.setProperty('--ly','48%')}medir()}return !!tela}
function quadro(q){if(!visivel||document.hidden||calmo.matches){rodando=false;return}const dt=Math.min((q-antes)/1000,.05);antes=q;if(pegaTela())desenhar(dt);requestAnimationFrame(quadro)}
function ligar(){if(calmo.matches){ang=0;if(pegaTela())desenhar(.001);return}if(rodando||!visivel||document.hidden)return;rodando=true;antes=performance.now();requestAnimationFrame(quadro)}
new IntersectionObserver(es=>{visivel=es[es.length-1].isIntersecting;ligar()}).observe(hero);
new MutationObserver(ligar).observe(hero,{childList:true});
pedra.onload=ligar;document.addEventListener('visibilitychange',ligar);calmo.addEventListener('change',ligar);
new ResizeObserver(()=>{if(tela){medir();if(calmo.matches)desenhar(.001)}}).observe(hero);
let ux=null;hero.addEventListener('pointermove',e=>{const x=e.clientX/L*2-1;if(ux!=null)forca=Math.max(-5,Math.min(5,forca+(x-ux)*26));ux=x;mx=x},{passive:true});
hero.addEventListener('pointerleave',()=>{ux=null;mx=0});
hero.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))clarao=1});
let ry=scrollY;addEventListener('scroll',()=>{forca=Math.max(-3,Math.min(3,forca+(scrollY-ry)*.012));ry=scrollY},{passive:true});

/* ===== 2. CAIXINHA ===== */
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

/* ===== 3. FAÍSCAS ===== */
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
