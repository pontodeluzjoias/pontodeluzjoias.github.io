'use strict';
/* =====================================================================
   Ponto de Luz Semijoias: funcionamento da loja, da sacola e do painel
   Seções: 1 Core · 2 Categorias · 3 Estado · 4 Janelas · 5 Vitrine e peça
           6 Sacola e pedido · 7 Painel · 8 Envio para o site · 9 Eventos · 10 Início
   ===================================================================== */

/* ===== 1. CORE (funções puras — dá para testar em Node) ===== */
/*CORE-START*/
const SEMFOTO='imagens/sem-foto.svg';
/* Repositório no GitHub. Vazio = descobre sozinho pelo endereço quando o site está no GitHub Pages.
   Com domínio próprio, escreva aqui: https://github.com/dono/repositorio */
const REPO_FIXO='';
const REPO=REPO_FIXO||(h=>{const m=h.match(/^([\w-]+)\.github\.io$/);if(!m)return '';const p=location.pathname.split('/')[1];return 'https://github.com/'+m[1]+'/'+(p&&!/\./.test(p)?p:h)})(typeof location==='undefined'?'':location.hostname);
const RAMO='main';
const norm=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const brl=c=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const clone=o=>JSON.parse(JSON.stringify(o));
const fromCents=c=>(c/100).toFixed(2).replace('.',',');
const toCents=v=>{let s=String(v).trim().replace(/[R$\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=Math.round(parseFloat(s)*100);return Number.isFinite(n)&&n>0?n:NaN};
const toCents0=v=>String(v).trim()===''?0:(/^0+([.,]0+)?$/.test(String(v).trim())?0:toCents(v));
const safeFoto=u=>/^(imagens\/[\w\-./]+|https:\/\/[^\s"'<>]+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/.test(u||'')&&!/\.\./.test(u)?u:SEMFOTO;
const emPromo=p=>!!p.precoConfirmado&&p.precoAntigoCentavos>p.precoCentavos;
const desconto=p=>Math.round((1-p.precoCentavos/p.precoAntigoCentavos)*100);
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'produto';
const idUnico=(b,l)=>{let id=b,i=2;while(l.some(p=>p.id===id))id=b+'-'+i++;return id};
/* Contatos: só mostra o que a loja preencheu */
function contato(cfg){cfg=cfg||{};const r=cfg.retirada||{};return{instagram:String(cfg.instagram||'').replace(/^@/,''),retirada:{endereco:String(r.endereco||''),cep:String(r.cep||'')}}}
const enderecoRetirada=cfg=>{const r=contato(cfg).retirada;return r.endereco+(r.cep?', CEP '+r.cep:'')};
const mapsUrl=cfg=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(enderecoRetirada(cfg));
const instaUrl=cfg=>'https://www.instagram.com/'+encodeURIComponent(contato(cfg).instagram)+'/';
/* Tamanhos separados por vírgula e espaço, ponto e vírgula ou barra viram opções: "14, 16, 18" */
const opcoesTam=p=>{const l=String(p.tamanho||'').split(/\s*;\s*|,\s+|\s+\/\s+/).map(s=>s.trim()).filter(Boolean);return l.length>1?[...new Set(l)]:[]};
/* Jeitos de receber e de pagar que a loja realmente informou; sem isso, fica para combinar na conversa */
const modosDe=cfg=>{const l=[];if(contato(cfg).retirada.endereco)l.push('Retirada');if(cfg&&cfg.fazEntrega)l.push('Entrega');return l.length?l:['A combinar']};
const PAGS=['Pix','Cartão','Dinheiro'];
const pagsDe=cfg=>{const l=PAGS.filter(x=>((cfg&&cfg.pagamentos)||[]).includes(x));return l.length?l:['A combinar']};
function validate(c){const e=[];if(!c||typeof c!=='object'||Array.isArray(c))return{ok:false,erros:['O arquivo não é um catálogo válido.']};
 if(!Number.isInteger(c.versao))e.push('Campo "versao" ausente ou inválido.');
 if(!Array.isArray(c.produtos))e.push('Lista de peças ausente.');
 const ids=new Set();(Array.isArray(c.produtos)?c.produtos:[]).forEach((p,i)=>{const r='Peça '+(i+1)+': ';
  if(!p||typeof p!=='object'){e.push(r+'inválido.');return}
  if(!/^[a-z0-9-]{2,100}$/.test(p.id||''))e.push(r+'id inválido.');else if(ids.has(p.id))e.push(r+'id duplicado ('+p.id+').');ids.add(p.id);
  if(!String(p.nome||'').trim())e.push(r+'nome vazio.');if(!['brincos','colares','aneis','pulseiras','conjuntos'].includes(p.categoria))e.push(r+'categoria inválida.');
  if(!Number.isInteger(p.precoCentavos)||p.precoCentavos<0||(p.precoConfirmado&&!p.precoCentavos))e.push(r+'preço deve ser um número inteiro de centavos maior que zero.');
  if(p.precoAntigoCentavos!=null&&(!Number.isInteger(p.precoAntigoCentavos)||p.precoAntigoCentavos<=p.precoCentavos))e.push(r+'preço anterior deve ser maior que o atual.');
  if(typeof p.emEstoque!=='boolean')e.push(r+'"emEstoque" deve ser true ou false.')});
 (Array.isArray(c.cupons)?c.cupons:[]).forEach((k,i)=>{if(!k||!/^[A-Z0-9]{3,20}$/.test(k.codigo||'')||!['percentual','fixo'].includes(k.tipo)||!(k.valor>0)||(k.tipo==='percentual'&&k.valor>100))e.push('Cupom '+(i+1)+' inválido (código A–Z/0–9, tipo e valor).')});
 if(!c.config||!/^\d{12,13}$/.test(String(c.config.whatsapp||'')))e.push('WhatsApp inválido em "config".');
 else if(!c.config.beneficio||!Number.isInteger(c.config.beneficio.minimoCentavos))e.push('Benefício ausente em "config".');
 else{if(c.config.instagram&&!/^@?[A-Za-z0-9._]{1,30}$/.test(String(c.config.instagram)))e.push('Instagram inválido em "config".');
  if(c.config.retirada!=null&&typeof c.config.retirada!=='object')e.push('Endereço de retirada inválido em "config".')}
 return{ok:!e.length,erros:e}}
function aplicaCupom(k,sub,dia){dia=dia||hoje();
 if(!k||!k.ativo)return{ok:false,msg:'Cupom inválido ou inativo.'};if(k.validade&&dia>k.validade)return{ok:false,msg:'Este cupom venceu.'};
 if(sub<(k.minimoCentavos||0))return{ok:false,msg:'Este cupom exige compra mínima de '+brl(k.minimoCentavos)+'.'};
 const d=k.tipo==='percentual'?Math.round(sub*k.valor/100):k.valor;return{ok:true,desconto:Math.min(d,sub)}}
function totais(cart,prods,cupom){const m=new Map(prods.map(p=>[p.id,p])),linhas=[],bloq=[];let sub=0;
 for(const it of cart){const p=m.get(it.id);if(!p)continue;
  if(!p.emEstoque)bloq.push(p.nome+' está esgotado. Remova para continuar.');
  if(opcoesTam(p).length&&!opcoesTam(p).includes(it.tam))bloq.push('Escolha de novo o tamanho de '+p.nome+'.');if(!p.precoConfirmado)bloq.push(p.nome+' está com preço a confirmar. Remova para continuar.');
  linhas.push({p,tam:it.tam||'',k:it.id+'|'+(it.tam||''),qtd:it.qtd,total:p.precoCentavos*it.qtd});sub+=p.precoCentavos*it.qtd}
 let desc=0,cupomMsg='';if(cupom&&linhas.length){const r=aplicaCupom(cupom,sub);if(r.ok)desc=r.desconto;else cupomMsg=r.msg}
 return{linhas,sub,desc,total:sub-desc,bloq,cupomMsg,itens:linhas.reduce((s,l)=>s+l.qtd,0)}}
function validaPedido(d,cfg){const e={},ok=v=>String(v||'').trim().length>=2;
 if(!ok(d.nome))e.nome='Informe seu nome (mínimo 2 letras).';if(!ok(d.sobrenome))e.sobrenome='Informe seu sobrenome (mínimo 2 letras).';
 if(!modosDe(cfg).includes(d.modo))e.modo='Escolha como quer receber.';
 if(d.modo==='Entrega'){if(String(d.cep||'').replace(/\D/g,'').length!==8)e.cep='O CEP deve ter 8 números.';if(!ok(d.cidade))e.cidade='Informe a cidade.';if(!ok(d.bairro))e.bairro='Informe o bairro.';if(!ok(d.rua))e.rua='Informe a rua ou avenida.';if(!String(d.numero||'').trim())e.numero='Informe o número (ou S/N).'}
 if(!pagsDe(cfg).includes(d.pag))e.pag='Escolha a forma de pagamento.';return e}
/* Valida só os campos de uma etapa do pedido: "entrega" ou "dados" */
const CAMPOS_ETAPA={entrega:['modo','cep','cidade','bairro','rua','numero'],dados:['nome','sobrenome','pag']};
function validaEtapa(d,etapa,cfg){const e=validaPedido(d,cfg),r={};CAMPOS_ETAPA[etapa].forEach(k=>{if(e[k])r[k]=e[k]});return r}
/* Número curto do pedido, ex.: PL-1042 (gerado no aparelho da cliente) */
function numeroPedido(usados,rnd){rnd=rnd||Math.random;usados=usados||[];for(let i=0;i<50;i++){const n='PL-'+(1000+Math.floor(rnd()*9000));if(!usados.includes(n))return n}return 'PL-'+Date.now().toString().slice(-6)}
function mensagem(cfg,t,d,cupom,num){const L=['*Pedido'+(num?' #'+num:'')+' | '+cfg.loja+'*','','*Itens*'];
 t.linhas.forEach(l=>L.push(l.qtd+'x '+l.p.nome+(l.tam?' (tamanho '+l.tam+')':'')+(l.p.prontaEntrega?' [pronta entrega]':' [por encomenda]')+' - '+brl(l.total)+(l.qtd>1?' ('+brl(l.p.precoCentavos)+' cada)':'')));
 L.push('','Subtotal: '+brl(t.sub));if(t.desc)L.push('Cupom '+cupom.codigo+': -'+brl(t.desc));L.push('*Total: '+brl(t.total)+'*','');
 L.push('*Cliente:* '+String(d.nome||'').trim()+' '+String(d.sobrenome||'').trim());
 if(d.modo==='Entrega')L.push('*Frete:* a combinar');if(d.modo==='Entrega')L.push('*Entrega em casa:* '+d.rua.trim()+', '+d.numero.trim()+(d.compl&&d.compl.trim()?' ('+d.compl.trim()+')':'')+' - '+d.bairro.trim()+', '+d.cidade.trim()+' - CEP '+d.cep);
 else if(d.modo==='Retirada')L.push('*Retirada:* '+enderecoRetirada(cfg));else L.push('*Entrega ou retirada:* a combinar');
 L.push('*Pagamento:* '+d.pag+(d.pag==='Dinheiro'&&d.troco&&String(d.troco).trim()?' (troco para '+String(d.troco).trim()+')':''));
 if(d.obs&&d.obs.trim())L.push('*Observações:* '+d.obs.trim());L.push('','Pedido sujeito à confirmação de estoque e valores pela loja.');return L.join('\n')}
/* Junta as mudanças deste aparelho (meu, feito a partir de base) com o que já está no site (deles),
   para um aparelho não apagar o que outro mandou antes. */
function juntar(base,meu,deles){const r=JSON.parse(JSON.stringify(deles)),J=x=>JSON.stringify(x),bm=new Map(base.produtos.map(p=>[p.id,p])),mm=new Map(meu.produtos.map(p=>[p.id,p]));
 r.produtos=r.produtos.filter(p=>!(bm.has(p.id)&&!mm.has(p.id)));
 const novos=[];meu.produtos.forEach(p=>{const b=bm.get(p.id);if(b&&J(b)===J(p))return;const i=r.produtos.findIndex(x=>x.id===p.id);if(i>=0)r.produtos[i]=JSON.parse(J(p));else novos.push(JSON.parse(J(p)))});
 r.produtos=novos.concat(r.produtos);
 ['config','cupons'].forEach(k=>{if(J(base[k])!==J(meu[k]))r[k]=JSON.parse(J(meu[k]))});return r}
/* Nome da peça com letras padronizadas: "COLAR CORAÇÃO" vira "Colar Coração" */
const MINUSC=new Set(['e','de','da','do','das','dos','com','para','em','mm','cm','g']);
function nomeBonito(s){return String(s||'').trim().replace(/\s+/g,' ').split(' ').map((w,i)=>{const l=w.toLocaleLowerCase('pt-BR');
 if(/\d/.test(w))return w;if(MINUSC.has(l)&&w!==l)return i?l:l.charAt(0).toLocaleUpperCase('pt-BR')+l.slice(1);
 const so=w.replace(/[^\p{L}]/gu,'');if(!so)return w;
 if(!i&&so===l)return l.charAt(0).toLocaleUpperCase('pt-BR')+l.slice(1);if(so===so.toLocaleUpperCase('pt-BR')&&so.length>3)return l.replace(/(^|[-'’])(\p{L})/gu,(m,a,b)=>a+b.toLocaleUpperCase('pt-BR'));
 return w}).join(' ')}
/*CORE-END*/
/* ===== 2. CATEGORIAS (veludos, frases, ilustrações) E CONTATO ===== */
/* Todas as categorias usam o mesmo branco, preto e dourado.
   p = botões e destaques, pd = ao passar o mouse, pl = fundo claro, pe = fundo suave. */
const TEMAS={
 '':{nome:'Início',p:'#856012',pd:'#6B4C0C',pl:'#FBFAF6',pe:'#F7F2E4'},
 brincos:{nome:'Brincos',p:'#856012',pd:'#6B4C0C',pl:'#FBFAF6',pe:'#F7F2E4',titulo:'Luz perto do rosto',sub:'Dos pontos de luz discretos às argolas.'},
 colares:{nome:'Colares',p:'#856012',pd:'#6B4C0C',pl:'#FBFAF6',pe:'#F7F2E4',titulo:'O brilho no centro',sub:'Para usar sozinhos ou em camadas.'},
 aneis:{nome:'Anéis',p:'#856012',pd:'#6B4C0C',pl:'#FBFAF6',pe:'#F7F2E4',titulo:'Brilho na ponta dos dedos',sub:'Escolha o modelo e confira o tamanho antes de pedir.'},
 pulseiras:{nome:'Pulseiras',p:'#856012',pd:'#6B4C0C',pl:'#FBFAF6',pe:'#F7F2E4',titulo:'Luz em movimento',sub:'Para acompanhar cada gesto.'},
 conjuntos:{nome:'Conjuntos',p:'#856012',pd:'#6B4C0C',pl:'#FBFAF6',pe:'#F7F2E4',titulo:'Peças que já combinam',sub:'Colar, brincos e anel pensados para usar juntos.'}};
const CATEGORIAS=['brincos','colares','aneis','pulseiras','conjuntos'];
const tema=k=>TEMAS[k]||TEMAS[''];
const nomeCat=k=>tema(k).nome;
/* A capa da categoria é a foto da primeira peça dela; categoria sem peça não aparece no site */
const comPecas=()=>CATEGORIAS.filter(k=>cat().produtos.some(p=>p.categoria===k));
const arte=k=>{const p=cat().produtos.find(p=>p.categoria===k&&safeFoto(p.foto)!==SEMFOTO);return p?esc(safeFoto(p.foto)):SEMFOTO};
/* As quatro informações que toda peça mostra. Vazio não aparece no site, só no painel como informação que falta. */
const FICHA=[['banho','Banho'],['pedra','Pedra'],['tamanho','Tamanho'],['garantia','Garantia']];
/* O banho é o mesmo em todas as peças: vem dos dados da loja, a não ser que a peça tenha um banho próprio */
const dado=(p,k)=>String(p[k]||(k==='banho'&&!p.exemplo&&(S.adm&&!S.prev&&S.draft||cat()).config.banho)||'').trim();
/* Toda peça é por encomenda, a não ser que a loja marque "Pronta entrega" */
const modoVenda=p=>p.prontaEntrega?'Pronta entrega':'Por encomenda';
const falta=p=>FICHA.filter(x=>/^(a confirmar|a informar)?$/i.test(dado(p,x[0]))).map(x=>x[1].toLowerCase());
const marca3=cls=>'<img class="'+cls+'" src="imagens/logo-topo-claro.webp" alt="" width="624" height="306">';

/* ===== 3. ESTADO E ARMAZENAMENTO ===== */
/* Usado só se o catalogo.json não carregar */
const FALLBACK={"versao":1,"atualizadoEm":"","config":{"loja":"Ponto de Luz Semijoias","whatsapp":"5511986058106","instagram":"pontodeluz_semijoiaas","banner":"Elegância em cada detalhe","sub":"Escolha suas peças aqui e feche o pedido pelo WhatsApp.","fazEntrega":true,"entregaTexto":"Enviamos para todo o Brasil. Frete e prazo são combinados pelo WhatsApp.","retirada":{"endereco":"","cep":""},"pagamentos":[],"encomendaTexto":"Nossas peças são feitas por encomenda. Algumas podem ter pronta entrega: procure o selo na foto ou pergunte no WhatsApp.","garantiaTexto":"","banho":"","banhoTexto":"","cuidados":"","beneficio":{"ativo":false,"minimoCentavos":10000,"texto":"Faltam {valor} para ganhar seu benefício!"},"previa":false},"cupons":[],"produtos":[]};
/* Guarda no aparelho; se o navegador bloquear, guarda só enquanto a página está aberta */
/* Memória cheia não é o mesmo que memória bloqueada: se já há coisas guardadas, continua lendo o que está lá (senão a chave e a lista pareceriam ter sumido). */
const MEM={};let semLS=false;try{localStorage.setItem('pdl:t','1');localStorage.removeItem('pdl:t')}catch(e){try{semLS=localStorage.length===0}catch(x){semLS=true}}
const LS={get(k,d){try{const v=semLS||k in MEM?MEM[k]:localStorage.getItem('pdl:'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
 set(k,v){try{const j=JSON.stringify(v);if(semLS)MEM[k]=j;else{localStorage.setItem('pdl:'+k,j);delete MEM[k]}return true}catch(e){toast('Não foi possível salvar neste aparelho (memória cheia). O que já estava salvo continua aqui.','err');return false}},
 del(k){try{delete MEM[k];if(!semLS)localStorage.removeItem('pdl:'+k)}catch(e){}}};
const S={pub:null,draft:null,prev:false,adm:false,f:{q:'',cat:'',ord:'',banho:'',pedra:'',promo:false,fav:false,est:false,pronta:false,col:''},
 cart:LS.get('cart',[]),favs:LS.get('favs',[]),cupom:null,co:Object.assign({modo:'',pag:''},LS.get('cliente',{})),lembrar:LS.get('lembrar',true),
 step:'itens',num:null,enviado:false,edit:null,nv:null,aba:(()=>{try{return sessionStorage.getItem('pdl:aba')||'prod'}catch(e){return 'prod'}})(),altOpen:false,altOk:false,nAlt:0,pq:'',dirty:false,aq:'',am:'',ftsE:[],soFalta:false};
const $=s=>document.querySelector(s);
const cat=()=>S.prev&&S.draft?S.draft:S.pub;
const naoPublicado=()=>!!S.draft&&alteracoes().length>0;
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ensureDraft=()=>{if(!S.draft){S.draft=clone(S.pub);LS.set('base',S.pub)}};
function salvarDraft(){S.draft.atualizadoEm=hoje();const n=JSON.stringify(S.draft).length;if(n>3e6)toast('Atenção: as fotos enviadas deste aparelho estão ocupando muito espaço. Toque em Salvar e Atualizar Loja logo.','err');return LS.set('draft',S.draft)}
let RESERVA=false;
async function carregarPublicado(){RESERVA=false;try{const r=await fetch('catalogo.json?v='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();if(!validate(j).ok)throw 0;return j}catch(e){RESERVA=true;return clone(FALLBACK)}}
let tt;function toast(m,t){const e=$('#toast');if(S.adm&&!$('#adm').hidden)m=String(m).replace(/^[^\p{L}\p{N}]+/u,'');e.textContent=m;e.className='on '+(t||'');clearTimeout(tt);tt=setTimeout(()=>{e.className=''},t==='err'?7000:t==='ok'?3600:2800)}
async function copiarTexto(txt,msg){try{await navigator.clipboard.writeText(txt);toast(msg||'Copiado!')}catch(e){const a=document.createElement('textarea');a.value=txt;a.setAttribute('readonly','');a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}a.remove();toast(ok?(msg||'Copiado!'):'Não foi possível copiar. Selecione o texto e copie manualmente.',ok?'':'err')}}
/* Troca o endereço da página sem quebrar quando o site é aberto dentro de outra página (ex.: prévia) */
function trocaEndereco(u){try{history.replaceState(null,'',u)}catch(e){}}
const waLink=(txt)=>'https://wa.me/'+cat().config.whatsapp+(txt?'?text='+encodeURIComponent(txt):'');

/* Pergunta de sim ou não dentro da página */
function confirmar(t,sim){return new Promise(ok=>{const d=document.createElement('dialog');d.className='conf';d.innerHTML='<p>'+esc(t)+'</p><div class="acts"><button class="btn alt" value="n">Cancelar</button><button class="btn" value="s">'+esc(sim||'Sim, continuar')+'</button></div>';document.body.appendChild(d);let v=false;
 d.addEventListener('click',e=>{const b=e.target.closest('button');if(b){v=b.value==='s';d.close()}});d.addEventListener('close',()=>{d.remove();ok(v)});d.addEventListener('keydown',e=>e.stopPropagation());d.showModal()})}

/* ===== 4. JANELAS: MODAL, GAVETA DA SACOLA E MENU LATERAL ===== */
let lastFocus;
function openModal(html,label){if($('#modal').hidden)lastFocus=document.activeElement;const m=$('#modal');m.innerHTML='<div class="box" role="dialog" aria-modal="true" aria-label="'+esc(label)+'"><button class="x" data-act="close" aria-label="Fechar">×</button>'+html+'</div>';m.hidden=false;document.body.classList.add('lock');const f=m.querySelector('[autofocus]')||m.querySelector('.x');f.focus()}
function closeModal(){const m=$('#modal');m.hidden=true;m.innerHTML='';if(!algumPainelAberto())document.body.classList.remove('lock');if(lastFocus&&lastFocus.focus)lastFocus.focus()}
const algumPainelAberto=()=>!$('#gaveta').hidden||!$('#menu').hidden;
const focoPainel={};
function abrirPainel(id){const el=$('#'+id);if(!el.hidden)return;focoPainel[id]=document.activeElement;el.hidden=false;document.body.classList.add('lock');requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')))}
function fecharPainel(id){const el=$('#'+id);if(el.hidden)return;el.classList.remove('on');setTimeout(()=>{el.hidden=true;if(!algumPainelAberto()&&$('#modal').hidden)document.body.classList.remove('lock')},260);const f=focoPainel[id];if(f&&f.focus)f.focus()}
/* ===== 5. VITRINE ===== */
function aplicarTema(k){const t=tema(k),st=document.body.style;['p','pd','pl','pe'].forEach(x=>st.setProperty('--'+x,t[x]));document.body.dataset.cat=k||'inicio';const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t.pe}
const COLECOES=[
 {k:'promo',nome:'Ofertas',f:p=>emPromo(p)},
 {k:'mv',nome:'Mais vendidos',f:p=>!!p.maisVendido},
 {k:'novo',nome:'Novidades',f:p=>!!p.novo}];
const daCat=p=>!S.f.cat||p.categoria===S.f.cat;
const limpo=()=>({q:'',cat:'',ord:'',banho:'',pedra:'',promo:false,fav:false,est:false,pronta:false,col:''});
function filtrados(){const f=S.f,q=norm(f.q),col=COLECOES.find(x=>x.k===f.col);
 const l=cat().produtos.filter(p=>(!q||norm([p.nome,nomeCat(p.categoria),dado(p,'banho'),p.pedra].concat(p.tags||[]).join(' ')).includes(q))&&daCat(p)&&(!f.banho||dado(p,'banho')===f.banho)&&(!f.pedra||p.pedra===f.pedra)&&(!f.promo||emPromo(p))&&(!f.fav||S.favs.includes(p.id))&&(!f.est||p.emEstoque)&&(!f.pronta||p.prontaEntrega)&&(!col||col.f(p)));
 if(!f.ord)l.sort((a,b)=>(b.emEstoque-a.emEstoque)||(!!b.destaque-!!a.destaque)||(!!b.maisVendido-!!a.maisVendido));
 const pr=(p,v)=>p.precoConfirmado?p.precoCentavos:v;
 if(f.ord==='menor')l.sort((a,b)=>pr(a,1e12)-pr(b,1e12));if(f.ord==='maior')l.sort((a,b)=>pr(b,-1)-pr(a,-1));
 if(f.ord==='desc')l.sort((a,b)=>(emPromo(b)?desconto(b):0)-(emPromo(a)?desconto(a):0));return l}
const imgTag=(p,w)=>'<img src="'+esc(safeFoto(p.foto))+'" alt="'+esc(p.nome)+'" loading="lazy" width="'+w+'" height="'+w+'" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\';this.parentNode.classList.add(\'nofoto\')">';
const precoHTML=p=>p.precoConfirmado?'<p class="preco">'+(emPromo(p)?'<s>'+brl(p.precoAntigoCentavos)+'</s>':'')+brl(p.precoCentavos)+'</p>':'<p class="preco consulta">Consulte o preço</p>';
const botao=p=>!p.emEstoque?'<button class="btn alt" data-act="avise" data-id="'+p.id+'">Avise-me quando chegar</button>':!p.precoConfirmado?'<button class="btn alt" data-act="consultar" data-id="'+p.id+'">Consultar no WhatsApp</button>':opcoesTam(p).length?'<button class="btn" data-act="det" data-id="'+p.id+'">Escolher tamanho</button>':'<button class="btn" data-act="add" data-id="'+p.id+'">'+ICO.sacola+' Adicionar</button>';
const seloModo=p=>'<span class="modo'+(p.prontaEntrega?' pronta':'')+'">'+modoVenda(p)+'</span>';
function selos(p){const s=[];if(p.exemplo)s.push('<span class="selo ex">Exemplo</span>');if(emPromo(p))s.push('<span class="selo promo">-'+desconto(p)+'%</span>');if(p.maisVendido)s.push('<span class="selo mv">Mais vendido</span>');if(p.novo)s.push('<span class="selo novo">Novidade</span>');return s.length?'<span class="selos">'+s.join('')+'</span>':''}
const fichaMini=p=>'<dl class="mini-ficha">'+FICHA.filter(x=>dado(p,x[0])).map(x=>'<div><dt>'+x[1]+'</dt><dd>'+esc(dado(p,x[0]))+'</dd></div>').join('')+'</dl>';
const coracao='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.300-9.200C1.400 7.900 3.600 4.500 7 4.500c2 0 3.600 1.100 5 2.900 1.400-1.800 3-2.900 5-2.900 3.400 0 5.600 3.400 4.300 6.800-1.800 4.600-9.300 9.200-9.300 9.200z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/></svg>';
const favBt=p=>{const f=S.favs.includes(p.id);return '<button class="fav" data-act="fav" data-id="'+p.id+'" aria-pressed="'+f+'" aria-label="Favoritar '+esc(p.nome)+'">'+coracao+'</button>'};
function card(p,i){const sf=safeFoto(p.foto)===SEMFOTO;
 return '<article class="card rv" style="--d:'+((i||0)%4)*80+'ms"><button class="img foto'+(sf?' nofoto':'')+'" data-act="det" data-id="'+p.id+'" aria-label="Ver detalhes de '+esc(p.nome)+'">'+imgTag(p,300)+((p.fotos||[]).length?'<img class="img2" src="'+esc(safeFoto(p.fotos[0]))+'" alt="" loading="lazy" width="300" height="300" onerror="this.remove()">':'')+'<i class="cint" aria-hidden="true"></i>'+selos(p)+(!p.emEstoque?'<span class="tag off">Esgotado</span>':seloModo(p))+'</button>'+favBt(p)
 +'<div class="info"><small>'+esc(nomeCat(p.categoria))+'</small><h3 data-act="det" data-id="'+p.id+'">'+esc(p.nome)+'</h3>'+fichaMini(p)+precoHTML(p)+botao(p)+'</div></article>'}
function rNav(){const f=S.f,todos=[''].concat(comPecas()),cols=COLECOES.filter(o=>cat().produtos.some(o.f));
 $('#cats').innerHTML=todos.map(k=>'<button class="mk'+(f.cat===k&&!f.col?' on':'')+'" data-act="cat" data-v="'+k+'"'+(f.cat===k?' aria-current="true"':'')+'>'+nomeCat(k)+'</button>').join('')+cols.map(o=>'<button class="mk col'+(f.col===o.k?' on':'')+'" data-act="col" data-v="'+o.k+'">'+o.nome+'</button>').join('');
 $('#menu-cats').innerHTML=todos.map(k=>'<button class="mm'+(f.cat===k?' on':'')+'" data-act="cat" data-v="'+k+'"><i style="background:'+tema(k).pe+'"></i>'+nomeCat(k)+'</button>').join('');
 const bar=$('#cats'),on=bar.querySelector('.on');if(on)bar.scrollLeft=on.offsetLeft-bar.offsetLeft-(bar.clientWidth-on.offsetWidth)/2}
const emPalavras=t=>esc(t).split(' ').map((w,i)=>'<span class="pal"><span style="--i:'+i+'">'+w+'</span></span>').join(' ');
/* Topo: foto em arco com a linha dourada que se desenha; a medalha mostra uma peça da loja */
const ARCO='<svg class="arco-l" viewBox="0 0 400 520" preserveAspectRatio="none" aria-hidden="true"><path d="M8 516V200A192 192 0 0 1 392 200V516" pathLength="1"/><path class="brilho" d="M8 516V200A192 192 0 0 1 392 200V516" pathLength="1"/></svg>';
function rHero(){const k=S.f.cat,t=tema(k),c=cat().config,l=cat().produtos.filter(daCat),n=l.length,m=l.find(p=>p.emEstoque&&safeFoto(p.foto)!==SEMFOTO);
 $('#hero').className='hero '+(k?'h-cat':'h-ini');
 $('#hero').innerHTML='<canvas id="luzes" aria-hidden="true"></canvas><div class="wrap hero-in"><div class="hero-tx"><h1>'+emPalavras(k?t.titulo:c.banner)+'</h1><p class="sub">'+esc(k?t.sub:(c.sub||''))+'</p><div class="cta">'
 +(k?'<button class="btn luz" data-act="irprod">Ver '+esc(t.nome.toLowerCase())+' ('+n+')</button><button class="btn vidro" data-act="cat" data-v="">Todas as categorias</button>'
  :'<button class="btn luz" data-act="irprod">Ver as peças</button><button class="btn vidro" data-act="irwa">'+ICO.wa+' Falar no WhatsApp</button>')+'</div></div>'
 +'<div class="hero-fotos">'+ARCO+'<div class="arco"><img src="'+(k?arte(k):'imagens/clima/loja-topo.webp')+'" alt="" width="944" height="1312"></div>'
 +(!k&&m?'<button class="medalha" data-act="det" data-id="'+m.id+'"><span><img src="'+esc(safeFoto(m.foto))+'" alt="" width="300" height="300"></span><b>'+esc(m.nome)+'</b></button>':'')+(k?'':'<small class="ilus">Foto ilustrativa</small>')+'</div></div>'}
/* Rodapé e faixa também mostram só as categorias que têm peças */
function rCatsFixas(){const l=comPecas();document.querySelectorAll('.f-cats li').forEach(li=>{li.hidden=!l.includes(li.firstElementChild.dataset.v)});document.querySelectorAll('.faixa span').forEach(e=>{const k=CATEGORIAS.find(k=>nomeCat(k)===e.textContent);if(k)e.hidden=e.nextElementSibling.hidden=!l.includes(k)})}
/* Categorias em arcos */
function rCaixas(){rCatsFixas();const el=$('#caixas-sec');el.hidden=!!S.f.cat;if(el.hidden)return;
 $('#caixas').innerHTML=comPecas().map((k,i)=>{const t=tema(k),n=cat().produtos.filter(p=>p.categoria===k).length;
  return '<button class="caixa rv" style="--v:'+t.pe+';--vc:'+t.p+';--d:'+i*140+'ms" data-act="cat" data-v="'+k+'"><span class="caixa-f"><img src="'+arte(k)+'" alt="" loading="lazy" width="900" height="900"></span><b>'+esc(t.nome)+'</b><small>'+n+(n===1?' peça':' peças')+'</small></button>'}).join('')}
function rOfertas(){const l=cat().produtos.filter(p=>daCat(p)&&emPromo(p)&&p.emEstoque).sort((a,b)=>desconto(b)-desconto(a)).slice(0,12);$('#ofertas').hidden=!l.length;
 $('#oftrilho').innerHTML=l.map(card).join('');$('#oftrilho').scrollLeft=0}
function rFiltros(){const c=cat(),f=S.f,vals=k=>[...new Set(c.produtos.filter(daCat).map(p=>dado(p,k)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR')),bs=vals('banho'),ps=vals('pedra');
 if(f.banho&&!bs.includes(f.banho))f.banho='';if(f.pedra&&!ps.includes(f.pedra))f.pedra='';
 const ativos=!!(f.q||f.cat||f.ord||f.promo||f.fav||f.est||f.pronta||f.col||f.banho||f.pedra),sel=(id,rot,l,v)=>l.length?'<select id="'+id+'" aria-label="'+rot+'"><option value="">'+rot+': todos</option>'+l.map(x=>'<option'+(x===v?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select>':'';
 $('#filtros').innerHTML='<div class="chips" role="group" aria-label="Categorias"><button class="chip'+(!f.cat?' on':'')+'" data-act="catir" data-v="">Todas</button>'+comPecas().map(k=>'<button class="chip'+(f.cat===k?' on':'')+'" data-act="catir" data-v="'+k+'">'+nomeCat(k)+'</button>').join('')+'</div>'
 +'<div class="fbar">'+sel('fbanho','Banho',bs,f.banho)+sel('fpedra','Pedra',ps,f.pedra)+'<select id="ford" aria-label="Ordenar"><option value="">Ordem da loja</option>'+[['menor','Menor preço'],['maior','Maior preço'],['desc','Maior desconto']].map(o=>'<option value="'+o[0]+'"'+(f.ord===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select>'
 +[['promo','Em oferta']].concat(cat().produtos.some(p=>p.prontaEntrega)?[['pronta','Pronta entrega']]:[]).concat([['fav','Favoritos']]).map(o=>'<label class="tg"><input type="checkbox" data-tg="'+o[0]+'"'+(f[o[0]]?' checked':'')+'><span>'+o[1]+'</span></label>').join('')+(ativos?'<button class="lnk" data-act="limpar">Limpar filtros</button>':'')+'</div>'}
/* Contatos e informações da loja. O que a loja ainda não informou some do site; só na prévia aparece como pendente. */
function rContato(){const c=cat().config,ct=contato(c),end=!!ct.retirada.endereco,pr=!!c.previa;
 document.querySelectorAll('[data-insta]').forEach(a=>{a.hidden=!ct.instagram;a.href=instaUrl(c);a.querySelector('span').textContent='@'+ct.instagram});
 document.querySelectorAll('[data-retirada]').forEach(el=>{el.innerHTML=end?retiradaHTML(c):'';const b=el.closest('[data-bloco]');if(b)b.hidden=!end});
 $('#faixa-previa').hidden=!pr;$('#enc-tx').textContent=c.encomendaTexto||'';$('#enc-sec').hidden=!c.encomendaTexto;
 const pg=c.pagamentos||[],it=[['Entrega',(c.fazEntrega?'<p>'+esc(c.entregaTexto||'Entregamos no seu endereço. O frete é combinado pelo WhatsApp.')+'</p>':'')+(end?'<p>Retirada em '+esc(ct.retirada.endereco)+'.</p>':''),'endereço de retirada, prazos e frete',ICO.caixa,!end],
  ['Pagamento',pg.length?'<p>'+esc(pg.join(', ').replace(/, ([^,]*)$/,' ou $1'))+'. Você combina na conversa.</p>':'','formas de pagamento e parcelamento',ICO.cartao,!pg.length],
  ['Garantia e trocas',c.garantiaTexto?'<p>'+esc(c.garantiaTexto)+'</p>':'','condições da garantia, prazo e como trocar',ICO.escudo,!c.garantiaTexto],
  ['Cuidados com a peça',c.cuidados?'<p>'+esc(c.cuidados)+'</p>':'','lista de cuidados da loja',ICO.brilho,!c.cuidados]].filter(x=>x[1]);
 $('#infos').innerHTML=it.map((x,i)=>'<article class="rv" style="--d:'+i*80+'ms"><h3>'+x[0]+'</h3>'+x[1]+'</article>').join('');$('#infos-sec').hidden=!it.length}
function retiradaHTML(c){const r=contato(c).retirada;return '<p class="end"><b>'+esc(r.endereco)+'</b>'+(r.cep?'<br>CEP '+esc(r.cep):'')+'</p><div class="endbt"><a class="btn alt s" href="'+esc(mapsUrl(c))+'" target="_blank" rel="noopener">'+ICO.pin+' Ver no mapa</a><button type="button" class="btn alt s" data-act="copiaend">'+ICO.copia+' Copiar endereço</button></div>'}
/* A grade mostra 24 peças por vez */
const POR_VEZ=24;let gradeN=POR_VEZ,gradeF='';
function limite(){const f=JSON.stringify(S.f);if(f!==gradeF){gradeF=f;gradeN=POR_VEZ}return gradeN}
function rVerMais(total){const el=$('#vermais'),falta=total-gradeN;el.hidden=falta<=0;if(falta>0)el.querySelector('button').textContent='Mostrar mais '+Math.min(POR_VEZ,falta)}
function verMais(){const l=filtrados(),de=gradeN;gradeN+=POR_VEZ;$('#grade').insertAdjacentHTML('beforeend',l.slice(de,gradeN).map(card).join(''));rVerMais(l.length);revelar();const n=$('#grade').children[de];if(n)n.querySelector('button').focus({preventScroll:true})}
function rLoja(){tituloPagina();const w=waLink();$('#wa').href=w;document.querySelectorAll('[data-wa]').forEach(a=>a.href=w);const h=LS.get('wahide',false);$('#waw').hidden=h;$('#bwa').hidden=!h;
 const l=filtrados(),k=S.f.cat,col=COLECOES.find(x=>x.k===S.f.col);$('#ptitulo').textContent=(col?col.nome:k?nomeCat(k):'Todas as peças')+(col&&k?' em '+nomeCat(k).toLowerCase():'');
 $('#cont').textContent=l.length+(l.length===1?' peça':' peças');$('#grade').innerHTML=l.length?l.slice(0,limite()).map(card).join(''):'<div class="vazio"><p><b>Nenhuma peça encontrada.</b></p><p class="hint">Limpe os filtros ou pergunte no WhatsApp se a loja tem o que você procura.</p><div class="acts"><button class="btn alt" data-act="limpar">Limpar filtros</button><button class="btn wa" data-act="irwa">Perguntar no WhatsApp</button></div></div>';
 rVerMais(l.length);$('#nfav').textContent=S.favs.length;$('#nfav').hidden=!S.favs.length;document.querySelector('[data-act=favs]').classList.toggle('on',S.f.fav);rHub();revelar()}
function rVitrine(){aplicarTema(S.f.cat);rNav();rHero();rCaixas();rOfertas();rFiltros();rLoja();rContato()}
/* Trocar de categoria passa um véu com o nome dela */
function escolherCat(k,rolar){const mudou=k!==S.f.cat||!!S.ficha;S.f=Object.assign(limpo(),{ord:S.f.ord,cat:k});$('#q').value='';fecharPainel('menu');const troca=()=>{fecharProduto();if(location.hash!=='#admin')trocaEndereco(enderecoVitrine());rVitrine();if(rolar)scrollTo({top:0,behavior:'instant'})};
 if(rolar&&mudou&&window.Efeitos)Efeitos.caixinha(tema(k),nomeCat(k),troca);else troca()}
function escolherColecao(k){sairDoProduto();S.f.col=S.f.col===k?'':k;rNav();rFiltros();rLoja();$('#produtos').scrollIntoView({behavior:'smooth'})}
/* Entrada suave ao rolar */
let obs=null;function revelar(){const els=document.querySelectorAll('.rv:not(.vis)');if(!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('vis'));return}
 if(!obs)obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('vis');obs.unobserve(e.target)}}),{rootMargin:'0px 0px -30px 0px'});els.forEach(e=>obs.observe(e))}
/* A peça voa para a sacola */
function voar(img){if(!img||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const alvo=!$('#hub').hidden?$('#hub'):document.querySelector('[data-act=cart]');if(!alvo)return;const a=img.getBoundingClientRect(),b=alvo.getBoundingClientRect();if(!a.width)return;
 const c=img.cloneNode();c.className='voa';c.removeAttribute('loading');Object.assign(c.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px'});document.body.appendChild(c);
 const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2);
 const an=c.animate([{transform:'none',opacity:1},{transform:'translate('+dx*.5+'px,'+(dy*.5-80)+'px) scale(.5)',opacity:.95,offset:.55},{transform:'translate('+dx+'px,'+dy+'px) scale(.1)',opacity:.2}],{duration:750,easing:'cubic-bezier(.5,0,.3,1)'});an.onfinish=()=>c.remove()}
/* ----- PÁGINA DO PRODUTO -----
   Abre dentro da própria loja, no endereço #produto-<id> (o botão voltar do celular funciona).
   Tudo o que aparece aqui é preenchido no painel. */
let homeY=0;
const acharProduto=id=>cat().produtos.find(x=>x.id===id);
const fotosDe=p=>[p.foto].concat(p.fotos||[]).map(safeFoto).filter((f,i)=>i===0||f!==SEMFOTO);
function tituloPagina(){const p=S.ficha&&acharProduto(S.ficha),l=cat().config.loja;document.title=p?p.nome+' | '+l:l}
function abrirProduto(id){if(!acharProduto(id))return;if(S.ficha===id)return scrollTo({top:0,behavior:'smooth'});
 if(!S.ficha)homeY=scrollY;try{history.scrollRestoration='manual';history.pushState({pdl:1},'','#produto-'+id)}catch(e){}mostrarProduto(id)}
function mostrarProduto(id){if(!acharProduto(id)){fecharProduto();trocaEndereco(enderecoVitrine());toast('Esta peça não está mais na loja.','err');return}
 S.ficha=id;S.fotoN=0;S.qtdF=1;S.tamF='';document.body.classList.add('na-ficha');$('#ficha').hidden=false;rFicha();scrollTo({top:0,behavior:'instant'});const t=$('#ficha h1');if(t)t.focus({preventScroll:true})}
/* volta = true devolve a pessoa ao ponto da vitrine em que ela estava */
function fecharProduto(volta){if(!S.ficha)return;const id=S.ficha;S.ficha=null;document.body.classList.remove('na-ficha');$('#ficha').hidden=true;$('#ficha').innerHTML='';aplicarTema(S.f.cat);tituloPagina();
 if(volta){scrollTo({top:homeY,behavior:'instant'});const b=document.querySelector('#grade [data-act=det][data-id="'+id+'"]');if(b)b.focus({preventScroll:true})}}
const enderecoVitrine=()=>S.f.cat?'#categoria-'+S.f.cat:location.pathname+location.search;
function sairDoProduto(){if(!S.ficha)return;fecharProduto();trocaEndereco(enderecoVitrine())}
function voltarDoProduto(){let h=null;try{h=history.state}catch(e){}if(h&&h.pdl&&location.hash)history.back();else{fecharProduto(true);trocaEndereco(enderecoVitrine())}}
/* Peças que combinam: mesma categoria primeiro, depois mesmo banho ou pedra */
function parecidos(p){const pts=x=>(x.categoria===p.categoria?3:0)+(dado(p,'banho')&&dado(x,'banho')===dado(p,'banho')?2:0)+(p.pedra&&x.pedra===p.pedra?2:0)+(x.categoria==='conjuntos'?1:0);
 return cat().produtos.filter(x=>x.id!==p.id&&x.emEstoque&&pts(x)>0).sort((a,b)=>pts(b)-pts(a)).slice(0,4)}
function rFicha(){const p=acharProduto(S.ficha);if(!p){sairDoProduto();return}
 const k=p.categoria,cfg=cat().config,fotos=fotosDe(p),compra=p.emEstoque&&p.precoConfirmado,par=parecidos(p),tams=opcoesTam(p),end=!!contato(cfg).retirada.endereco;
 S.fotoN=Math.min(S.fotoN||0,fotos.length-1);aplicarTema(k);
 const bloco=(t,h)=>h?'<section class="fi-bloco"><h2>'+t+'</h2>'+h+'</section>':'';
 $('#ficha').innerHTML='<div class="wrap"><nav class="fi-trilha" aria-label="Você está em"><button class="fi-voltar" data-act="voltarprod"><span aria-hidden="true">←</span> Voltar</button><button data-act="cat" data-v="'+k+'">'+esc(nomeCat(k))+'</button></nav>'
 +'<div class="fi-topo"><div class="fi-gal"><div class="fi-palco"><button class="fi-foto foto img'+(fotos[0]===SEMFOTO?' nofoto':'')+'" data-act="zoom" aria-label="Ampliar a foto">'+fotoFicha(p,fotos[S.fotoN])+'<i class="cint" aria-hidden="true"></i></button>'+selos(p)+favBt(p)+(fotos.length>1?'<span class="fi-conta" aria-hidden="true">'+(S.fotoN+1)+' / '+fotos.length+'</span>':'')+'</div>'
 +(p.exemplo?'<p class="hint">Imagem ilustrativa. A foto real da peça entra pelo painel.</p>':'')
 +(fotos.length>1?'<div class="fi-minis" role="group" aria-label="Fotos da peça">'+fotos.map((f,i)=>'<button data-act="fifoto" data-v="'+i+'" aria-label="Foto '+(i+1)+' de '+fotos.length+'" aria-pressed="'+(i===S.fotoN)+'"><img src="'+esc(f)+'" alt="" width="64" height="64" onerror="this.parentNode.remove()"></button>').join('')+'</div>':'')+'</div>'
 +'<div class="fi-compra"><h1 tabindex="-1">'+esc(p.nome)+'</h1>'+precoHTML(p)+(emPromo(p)?'<p class="fi-eco">Você economiza '+brl(p.precoAntigoCentavos-p.precoCentavos)+' ('+desconto(p)+'%)</p>':'')
 +'<dl class="fi-dados">'+FICHA.filter(x=>dado(p,x[0])).map(x=>{const v=dado(p,x[0]);return '<div><dt>'+x[1]+'</dt><dd>'+esc(v)+'</dd></div>'}).join('')+'</dl>'
 +'<p class="fi-est'+(p.emEstoque?'':' off')+'">'+(p.emEstoque?modoVenda(p)+(p.prontaEntrega?'':'<small>O prazo é combinado com a loja pelo WhatsApp.</small>'):'Esgotada no momento')+'</p>'
 +(compra?(tams.length?'<fieldset class="fi-tam"><legend>Escolha o tamanho</legend><div>'+tams.map(t=>'<label><input type="radio" name="fitam" value="'+esc(t)+'"'+(S.tamF===t?' checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</div><small class="err" id="fi-tamerr" role="alert"></small></fieldset>':'')
  +'<div class="fi-qtd"><span id="fi-ql">Quantidade</span><div class="qty" role="group" aria-labelledby="fi-ql"><button data-act="fimenos" aria-label="Diminuir quantidade">−</button><b id="fi-q" aria-live="polite">'+S.qtdF+'</b><button data-act="fimais" aria-label="Aumentar quantidade">+</button></div></div><button class="btn grande" data-act="comprar" data-id="'+p.id+'">Comprar agora</button><button class="btn alt grande" data-act="addficha" data-id="'+p.id+'">'+ICO.sacola+' Adicionar à sacola</button>':botao(p).replace('class="btn','class="btn grande'))
 +'<div class="fi-acoes"><button class="lnk" data-act="duvida" data-id="'+p.id+'">'+ICO.wa+' Tirar dúvida</button><button class="lnk" data-act="sharewa" data-id="'+p.id+'">'+ICO.coracao+' Indicar</button><button class="lnk" data-act="share" data-id="'+p.id+'">'+ICO.link+' Copiar link</button></div></div></div>'
 +'<div class="fi-textos">'+bloco('Sobre a peça',p.descricao?'<p class="fi-desc">'+esc(p.descricao)+'</p>':'')
 +bloco('Banho',!p.exemplo&&dado(p,'banho')?'<p class="fi-desc"><b>'+esc(dado(p,'banho'))+'</b>'+(cfg.banhoTexto?'\n'+esc(cfg.banhoTexto):'')+'</p>':'')
 +bloco('Garantia e trocas',cfg.garantiaTexto?'<p class="fi-desc">'+esc(cfg.garantiaTexto)+'</p>':'')
 +bloco('Entrega',(cfg.fazEntrega?'<p>'+esc(cfg.entregaTexto||'Entregamos no seu endereço. O frete é combinado pelo WhatsApp.')+'</p>':'')+(end?'<p>Retirada em '+esc(contato(cfg).retirada.endereco)+'.</p>':''))
 +bloco('Cuidados',cfg.cuidados?'<p class="fi-desc">'+esc(cfg.cuidados)+'</p>':'')+'</div>'
 +(par.length?'<section class="fi-par"><div class="sec-titulo"><h2>Combina com</h2></div><div class="grade">'+par.map(card).join('')+'</div></section>':'')+'</div>';tituloPagina();revelar()}
const fotoFicha=(p,f)=>'<img src="'+esc(f)+'" alt="'+esc(p.nome)+'" width="900" height="900" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\'">';
function trocarFoto(i){const p=acharProduto(S.ficha),ms=[...document.querySelectorAll('.fi-minis button')],b=ms.find(x=>+x.dataset.v===i);if(!p||!b)return;S.fotoN=i;ms.forEach(x=>x.setAttribute('aria-pressed',x===b));
 const im=$('.fi-foto img');im.src=fotosDe(p)[i];const c=$('.fi-conta');if(c)c.textContent=(ms.indexOf(b)+1)+' / '+ms.length}
function passarFoto(n){const ms=[...document.querySelectorAll('.fi-minis button')],i=ms.findIndex(x=>x.getAttribute('aria-pressed')==='true');if(ms.length>1)trocarFoto(+ms[(i+n+ms.length)%ms.length].dataset.v)}
function ampliarFoto(){const im=$('.fi-foto img');if(im&&im.src.indexOf(SEMFOTO)<0)openModal('<img class="fi-zoom" src="'+esc(im.getAttribute('src'))+'" alt="'+esc(im.alt)+'">','Foto ampliada: '+im.alt)}
function mudarQtdFicha(n){S.qtdF=Math.max(1,Math.min(99,S.qtdF+n));$('#fi-q').textContent=S.qtdF}
/* Peça com mais de um tamanho só vai para a sacola com o tamanho escolhido */
function faltaTam(id){const p=acharProduto(id);if(!p||!opcoesTam(p).length||S.tamF)return false;const e=$('#fi-tamerr');if(e){e.textContent='Escolha o tamanho antes de continuar.';const r=$('.fi-tam input');if(r)r.focus()}return true}
function comprarAgora(id){if(faltaTam(id))return;const it=S.cart.find(i=>i.id===id&&(i.tam||'')===S.tamF),f=S.qtdF-(it?it.qtd:0);if(f>0&&!adicionar(id,null,f,S.tamF))return;abrirGaveta('itens')}
const abrirLink=u=>{const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()};
const fala=(id,t)=>{const p=acharProduto(id);if(p)abrirLink(waLink(t(p)))};
const duvida=id=>fala(id,p=>'Olá! Tenho uma dúvida sobre esta peça: '+p.nome+'. '+linkProduto(id));
const consultar=id=>fala(id,p=>'Olá! Gostaria de saber o preço e a disponibilidade de: '+p.nome+'. '+linkProduto(id));
const avise=id=>fala(id,p=>'Olá! Quero saber quando chegar: '+p.nome+'. '+linkProduto(id));
function adicionar(id,b,n,tam){n=n||1;tam=tam||'';const p=acharProduto(id);if(!p)return;if(!p.emEstoque)return toast('Peça esgotada.','err');if(!p.precoConfirmado)return toast('Preço a confirmar: consulte pelo WhatsApp.','err');
 if(opcoesTam(p).length&&!tam)return abrirProduto(id);
 const it=S.cart.find(i=>i.id===id&&(i.tam||'')===tam);if(it){if(it.qtd>=99)return toast('Quantidade máxima atingida.','err');it.qtd=Math.min(99,it.qtd+n)}else S.cart.push(tam?{id,tam,qtd:n}:{id,qtd:n});S.num=null;S.enviado=false;LS.set('cart',S.cart);
 const im=b&&(b.closest('.card,.fi-topo')||document).querySelector('.img img');rHub();if(b)voar(im);if(b&&window.Efeitos)Efeitos.estouro(b);
 if(b&&b.classList.contains('btn')&&!b.classList.contains('feito')){const o=b.innerHTML;b.classList.add('feito');b.innerHTML='Adicionado';setTimeout(()=>{b.classList.remove('feito');b.innerHTML=o},1300)}
 const hub=$('#hub');hub.classList.remove('pulo');void hub.offsetWidth;hub.classList.add('pulo');toast(p.nome+' foi para a sacola.');if(!$('#gaveta').hidden)rGaveta();return true}
const linkProduto=id=>location.href.split('#')[0]+'#produto-'+id;
function indicarWa(id){const p=acharProduto(id);if(p)abrirLink('https://wa.me/?text='+encodeURIComponent('Olha esta peça da '+cat().config.loja+': '+p.nome+(p.precoConfirmado?' por '+brl(p.precoCentavos):'')+' '+linkProduto(id)))}
async function compartilhar(id){const p=acharProduto(id),u=linkProduto(id);try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:p.nome,text:p.nome+' | '+cat().config.loja,url:u});return}}catch(e){if(e&&e.name==='AbortError')return}copiarTexto(u,'Link copiado.')}

/* ===== 6. SACOLA (HUB + GAVETA) E PEDIDO EM ETAPAS ===== */
const cfgL=()=>cat().config;
const T=()=>totais(S.cart,cat().produtos,S.cupom);
function rHub(){const t=T(),hub=$('#hub'),n=t.itens;$('#ncart').textContent=n;$('#ncart').hidden=!n;hub.hidden=!n||S.adm&&!S.prev;if(!n)return;
 $('#hub-mini').innerHTML=t.linhas.slice(-3).reverse().map(l=>'<span class="mini-img'+(safeFoto(l.p.foto)===SEMFOTO?' nofoto':'')+'">'+imgTag(l.p,36)+'</span>').join('');
 $('#hub-txt').innerHTML='<b>'+n+(n===1?' item':' itens')+'</b><span>'+brl(t.total)+'</span>'}
const ETAPAS=[['itens','Itens'],['entrega','Entrega'],['dados','Pagamento'],['resumo','Enviar']];
/* Aviso só da prévia: pedidos de teste não devem ir para a loja */
function abrirGaveta(step){S.step=step||'itens';rGaveta();abrirPainel('gaveta');setTimeout(()=>{const f=$('#gaveta .gv-x');if(f)f.focus()},30)}
function barraEtapas(){const i=ETAPAS.findIndex(e=>e[0]===S.step);return '<ol class="etapas" aria-label="Etapas do pedido">'+ETAPAS.map((e,j)=>'<li class="'+(j<i?'ok':j===i?'on':'')+'"'+(j===i?' aria-current="step"':'')+'><i>'+(j<i?'✓':j+1)+'</i><span>'+e[1]+'</span></li>').join('')+'</ol>'}
const campo=(id,l,x,ph)=>'<div class="fld" data-f="'+id+'"><label for="c_'+id+'">'+l+'</label><input id="c_'+id+'" name="'+id+'" value="'+esc(S.co[id]||'')+'" '+(ph?'placeholder="'+esc(ph)+'" ':'')+(x||'')+'><small class="err" id="e_'+id+'"></small></div>';
const opcao=(nome,v,tit,sub,ico)=>'<label class="opc'+(S.co[nome]===v?' on':'')+'"><input type="radio" name="'+nome+'" value="'+v+'"'+(S.co[nome]===v?' checked':'')+'><span class="oi" aria-hidden="true">'+ico+'</span><span><b>'+tit+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span></label>';
function rGaveta(){const t=T(),cfg=cat().config,s=S.step;let corpo='',pe='';
 const cab='<div class="gv-cab"><h2>'+(s==='itens'?'Sua sacola':'Finalizar pedido')+'</h2><button class="gv-x x" data-act="fechagv" aria-label="Fechar sacola">×</button></div>'+(t.linhas.length?barraEtapas():'');
 if(!t.linhas.length&&s!=='resumo'){S.step='itens';corpo='<div class="gv-vazia">'+marca3('gv-gema')+'<p><b>Sua sacola está vazia.</b></p><p class="hint">Escolha uma peça e toque em “Adicionar à sacola”.</p><button class="btn" data-act="fechagv">Ver as peças</button></div>'+historico()}
 else if(s==='itens'){const b=cfg.beneficio;
  corpo=t.linhas.map(l=>'<div class="li"><span class="li-img'+(safeFoto(l.p.foto)===SEMFOTO?' nofoto':'')+'">'+imgTag(l.p,60)+'</span><div class="li-tx"><b>'+esc(l.p.nome)+'</b><small>'+(l.tam?'Tamanho '+esc(l.tam)+' · ':'')+brl(l.p.precoCentavos)+'</small>'+(!l.p.emEstoque?'<span class="pill w">Esgotado</span>':'')+(!l.p.precoConfirmado?'<span class="pill w">Preço a confirmar</span>':'')
   +'<div class="li-bt"><div class="qty"><button data-act="menos" data-id="'+esc(l.k)+'" aria-label="Diminuir quantidade de '+esc(l.p.nome)+'">−</button><b aria-live="polite">'+l.qtd+'</b><button data-act="mais" data-id="'+esc(l.k)+'" aria-label="Aumentar quantidade de '+esc(l.p.nome)+'">+</button></div><button class="lnk" data-act="rm" data-id="'+esc(l.k)+'">Remover</button></div></div><b class="li-tot">'+brl(l.total)+'</b></div>').join('')
  +(b.ativo?(t.sub>=b.minimoCentavos?'<p class="ben ok">Você atingiu o valor do benefício!</p>':'<p class="ben">'+esc(b.texto.replace('{valor}',brl(b.minimoCentavos-t.sub)))+'</p><div class="prog"><i style="width:'+Math.round(t.sub*100/b.minimoCentavos)+'%"></i></div>'):'')
  +'<details class="cupom"'+(S.cupom?' open':'')+'><summary>Tem cupom de desconto?</summary><div class="cuprow"><input id="cup" value="'+esc(S.cupom?S.cupom.codigo:'')+'" autocapitalize="characters" aria-label="Código do cupom" placeholder="Digite o código"><button class="btn alt" data-act="cupom">Aplicar</button></div><small class="err">'+esc(t.cupomMsg)+'</small></details>'
  +(t.bloq.length?'<ul class="blk">'+t.bloq.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+historico();
  pe=totaisHTML(t)+'<button class="btn grande" data-act="next"'+(t.bloq.length?' disabled':'')+'>Continuar →</button><button class="lnk cont" data-act="fechagv">Continuar comprando</button>'}
 else if(s==='entrega'){const ms=modosDe(cfg);if(!ms.includes(S.co.modo))S.co.modo=ms.length===1?ms[0]:'';const ent=S.co.modo==='Entrega',ret=S.co.modo==='Retirada';
  corpo='<form id="coform" novalidate><p class="pergunta">Como você quer receber?</p><div class="opcs" data-f="modo">'+ms.map(m=>m==='Retirada'?opcao('modo',m,'Retirar','No endereço da loja',ICO.loja):m==='Entrega'?opcao('modo',m,'Receber em casa','Frete combinado no WhatsApp',ICO.caixa):opcao('modo',m,'Combinar no WhatsApp','A loja explica as opções na conversa',ICO.wa)).join('')+'</div><small class="err" id="e_modo"></small>'
  +(ent?'<p class="hint aviso-frete">O valor do frete e o prazo são combinados com a loja no WhatsApp, antes de você pagar.</p>':'')+(ret?'<div class="caixa-ret"><p class="hint">Endereço para retirada:</p>'+retiradaHTML(cfg)+'<p class="hint">Combine o melhor horário pelo WhatsApp depois de enviar o pedido.</p></div>':'')
  +(ent?'<div class="caixa-ent">'+campo('cep','CEP','inputmode="numeric" maxlength="9" autocomplete="postal-code"','00000-000')+'<small class="hint" id="cepst" aria-live="polite">Digite o CEP que a gente preenche o resto.</small><div class="g2">'+campo('cidade','Cidade','autocomplete="address-level2"')+campo('bairro','Bairro')+'</div>'+campo('rua','Rua ou avenida','autocomplete="address-line1"')+'<div class="g2">'+campo('numero','Número','inputmode="numeric"')+campo('compl','Complemento (opcional)','','Apto, bloco…')+'</div></div>':'')+'</form>';
  pe=totaisHTML(t,true)+'<div class="pe2"><button class="btn alt" data-act="back">← Voltar</button><button class="btn grande" data-act="next">Continuar →</button></div>'}
 else if(s==='dados'){const d=S.co,pgs=pagsDe(cfg);if(!pgs.includes(d.pag))d.pag=pgs.length===1?pgs[0]:'';
  corpo='<form id="coform" novalidate><p class="pergunta">Seus dados</p><div class="g2">'+campo('nome','Nome','autocomplete="given-name"')+campo('sobrenome','Sobrenome','autocomplete="family-name"')+'</div>'
  +'<p class="pergunta">Como vai pagar?</p><div class="opcs'+(pgs.length>2?' tres':'')+'" data-f="pag">'+pgs.map(x=>opcao('pag',x,x==='A combinar'?'Combinar no WhatsApp':x,x==='A combinar'?'A loja informa as formas de pagamento na conversa':'',({Pix:ICO.pix,'Cartão':ICO.cartao,Dinheiro:ICO.dinheiro})[x]||ICO.wa)).join('')+'</div><small class="err" id="e_pag"></small>'
  +(d.pag==='Dinheiro'?campo('troco','Troco para quanto? (opcional)','inputmode="decimal"','Ex.: R$ 100,00'):'')
  +'<div class="fld"><label for="c_obs">Observações (opcional)</label><textarea id="c_obs" name="obs" rows="2" placeholder="Ex.: é para presente">'+esc(d.obs||'')+'</textarea></div>'
  +'<label class="chk lembrar"><input type="checkbox" id="c_lembrar"'+(S.lembrar?' checked':'')+'> Lembrar meus dados neste aparelho para a próxima compra</label><p class="hint">O pagamento é combinado e confirmado com a loja pelo WhatsApp.</p></form>';
  pe=totaisHTML(t,true)+'<div class="pe2"><button class="btn alt" data-act="back">← Voltar</button><button class="btn grande" data-act="next">Ver resumo →</button></div>'}
 else{if(!S.num)S.num=numeroPedido(LS.get('orders',[]).map(o=>o.id));const m=mensagem(cfg,t,S.co,S.cupom,S.num);
  corpo='<p class="pergunta">Pedido <b>#'+esc(S.num)+'</b> pronto!</p><ol class="passos zap"><li class="'+(S.enviado?'ok':'on')+'">Toque no botão verde <b>Enviar pedido pelo WhatsApp</b>.</li><li>No WhatsApp, toque na setinha de <b>enviar</b>. Só abrir o WhatsApp não envia o pedido.</li><li>Volte aqui e confirme que enviou.</li></ol>'+(S.co.modo==='Entrega'?'<p class="hint">O frete é combinado com a loja no WhatsApp.</p>':'')+'<p class="hint">Confira o pedido:</p><pre id="resumo">'+esc(m)+'</pre>'
  +(S.enviado?'<div class="caixa-ok"><p><b>Já tocou em enviar lá no WhatsApp?</b> Então está tudo certo! A loja vai confirmar seu pedido por lá.</p><button class="btn alt" data-act="limparsacola">Sim, já enviei. Esvaziar a sacola</button><p class="hint">Não enviou? Toque de novo no botão verde.</p></div>':'');
  pe='<button class="btn wa grande" data-act="zap">'+ICO.wa+' Enviar pedido pelo WhatsApp</button><div class="pe2"><button class="btn alt" data-act="back">← Corrigir</button><button class="btn alt" data-act="copiar">'+ICO.copia+' Copiar resumo</button></div>'}
 $('#gvc').innerHTML=cab+'<div class="gv-corpo">'+corpo+'</div>'+(pe?'<div class="gv-pe">'+pe+'</div>':'')}
function totaisHTML(t,curto){return '<div class="tots">'+(curto?'':'<div class="tot"><span>Subtotal</span><span>'+brl(t.sub)+'</span></div>'+(t.desc?'<div class="tot"><span>Desconto ('+esc(S.cupom.codigo)+')</span><span>-'+brl(t.desc)+'</span></div>':''))+'<div class="tot g"><span>Total'+(curto?' ('+t.itens+(t.itens===1?' item':' itens')+')':'')+'</span><span>'+brl(t.total)+'</span></div></div>'}
function historico(){const ord=LS.get('orders',[]).slice(0,5);return ord.length?'<details class="hist"><summary>Meus pedidos neste aparelho</summary><p class="hint">O histórico fica só neste aparelho.</p>'+ord.map(o=>'<div class="tot"><span>#'+esc(o.id)+' · '+new Date(o.data).toLocaleDateString('pt-BR')+' · '+brl(o.total)+'</span><button class="lnk" data-act="refazer" data-id="'+esc(o.id)+'">Pedir de novo</button></div>').join('')+'</details>':''}
function mostraErros(er){document.querySelectorAll('#coform .err').forEach(x=>x.textContent='');document.querySelectorAll('#coform [aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));document.querySelectorAll('#coform .bad').forEach(x=>x.classList.remove('bad'));
 const ks=Object.keys(er);ks.forEach(k=>{const e=$('#e_'+k);if(e)e.textContent=er[k];const f=$('#c_'+k);if(f){f.setAttribute('aria-invalid','true');f.parentNode.classList.add('bad')}else{const g=document.querySelector('#coform [data-f='+k+']');if(g)g.classList.add('bad')}});
 if(ks.length){const f=$('#c_'+ks[0])||document.querySelector('#coform [name='+ks[0]+']');if(f)f.focus();toast('Confira os campos destacados.','err')}return ks.length}
function guardarCliente(){LS.set('lembrar',S.lembrar);if(S.lembrar){const d={};['nome','sobrenome','modo','cep','cidade','bairro','rua','numero','compl','pag'].forEach(k=>{if(S.co[k])d[k]=S.co[k]});LS.set('cliente',d)}else LS.del('cliente')}
function avancar(){const s=S.step;if(s==='itens'){if(T().bloq.length)return;S.step='entrega'}
 else if(s==='entrega'){if(mostraErros(validaEtapa(S.co,'entrega',cfgL())))return;S.step='dados'}
 else if(s==='dados'){if(mostraErros(validaEtapa(S.co,'dados',cfgL())))return;guardarCliente();S.step='resumo'}
 const tt=$('#toast');if(tt.classList.contains('err'))tt.className='';rGaveta();$('#gaveta .gv-corpo').scrollTop=0}
function voltar(){const i=ETAPAS.findIndex(e=>e[0]===S.step);S.step=ETAPAS[Math.max(0,i-1)][0];rGaveta()}
function setQtd(k,d){const ch=i=>i.id+'|'+(i.tam||''),it=S.cart.find(i=>ch(i)===k);if(!it)return;it.qtd+=d;if(it.qtd<1)S.cart=S.cart.filter(i=>i!==it);if(it.qtd>99)it.qtd=99;S.num=null;S.enviado=false;LS.set('cart',S.cart);rLoja();rGaveta()}
async function viaCep(cep){const st=$('#cepst');if(!st)return;st.textContent='Buscando endereço…';const ac=new AbortController(),to=setTimeout(()=>ac.abort(),6000);
 try{const r=await fetch('https://viacep.com.br/ws/'+cep+'/json/',{signal:ac.signal});const j=await r.json();if(j.erro){st.textContent='CEP não encontrado. Preencha o endereço manualmente.';return}
  [['cidade',j.localidade],['bairro',j.bairro],['rua',j.logradouro]].forEach(([k,v])=>{if(v&&$('#c_'+k)){S.co[k]=v;$('#c_'+k).value=v}});st.textContent='Endereço preenchido. Confira e corrija se precisar.';const n=$('#c_numero');if(n)n.focus()}
 catch(e){st.textContent='Não foi possível consultar o CEP agora. Preencha o endereço manualmente.'}finally{clearTimeout(to)}}
function enviar(){const t=T(),er=validaPedido(S.co,cfgL());if(!t.linhas.length||t.bloq.length||Object.keys(er).length){S.step='itens';rGaveta();return toast('Revise a sacola e os dados antes de enviar.','err')}
 if(!S.num)S.num=numeroPedido(LS.get('orders',[]).map(o=>o.id));const msg=mensagem(cat().config,t,S.co,S.cupom,S.num),ord=LS.get('orders',[]).filter(o=>o.id!==S.num);
 ord.unshift({id:S.num,data:new Date().toISOString(),itens:t.linhas.map(l=>({id:l.p.id,tam:l.tam,nome:l.p.nome,qtd:l.qtd})),total:t.total,modo:S.co.modo,status:'enviado pelo WhatsApp'});LS.set('orders',ord.slice(0,20));
 abrirLink(waLink(msg));S.enviado=true;rGaveta();toast('Abrimos o WhatsApp com seu pedido. É só tocar em enviar.')}
function refazer(id){const o=LS.get('orders',[]).find(x=>x.id===id);if(!o)return;let n=0;o.itens.forEach(i=>{const p=cat().produtos.find(x=>x.id===i.id);if(p&&p.emEstoque&&p.precoConfirmado){const it=S.cart.find(c=>c.id===i.id&&(c.tam||'')===(i.tam||''));if(it)it.qtd=Math.min(99,it.qtd+i.qtd);else S.cart.push(i.tam?{id:i.id,tam:i.tam,qtd:i.qtd}:{id:i.id,qtd:i.qtd});n++}});S.num=null;LS.set('cart',S.cart);rLoja();S.step='itens';rGaveta();toast(n?'Itens adicionados à sacola.':'Nenhum item deste pedido está disponível agora.',n?'':'err')}

/* ===== 7. PAINEL DA LOJA (tudo numa página só, separado por partes) ===== */
/* A senha do painel não fica no código: cada aparelho cria a sua, guardada só como código embaralhado (PBKDF2).
   Quem muda o site de verdade é o GitHub (envio automático ou manual), que tem a sua própria senha. */
const b64b=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
async function hashSenha(senha,sal){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha),'PBKDF2',false,['deriveBits']);return b64b(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(sal),iterations:150000,hash:'SHA-256'},k,256))}
async function conferirSenha(senha){const g=LS.get('senha',null);return !!(g&&g.h&&await hashSenha(senha,g.s)===g.h)}
async function criarSenha(senha){const sal=b64b(crypto.getRandomValues(new Uint8Array(16)));return LS.set('senha',{s:sal,h:await hashSenha(senha,sal)})}
function gate(){const tem=!!LS.get('senha',null);
 openModal(tem?'<h2>Área da loja</h2><form id="gateform"><p class="hint">Digite a senha deste aparelho para entrar. Suas mudanças ficam guardadas aqui até você tocar em <b>Salvar e Atualizar Loja</b>.</p><div class="fld"><label for="gs">Senha</label><input id="gs" type="password" autocomplete="current-password" autofocus><small class="err" id="gerr"></small></div><label class="chk"><input type="checkbox" id="glembrar" checked> Lembrar neste aparelho</label><button class="btn grande" type="submit">Entrar</button><button type="button" class="lnk cont" data-act="esqueci">Esqueci a senha</button></form>'
 :'<h2>Criar a senha da loja</h2><form id="gateform" data-novo="1"><p class="hint">É a primeira vez neste aparelho. Crie uma senha (pelo menos 6 letras ou números). Ela fica guardada só aqui e não aparece no site.</p><div class="fld"><label for="gs">Nova senha</label><input id="gs" type="password" autocomplete="new-password" autofocus></div><div class="fld"><label for="gs2">Repita a senha</label><input id="gs2" type="password" autocomplete="new-password"><small class="err" id="gerr"></small></div><label class="chk"><input type="checkbox" id="glembrar" checked> Lembrar neste aparelho</label><button class="btn grande" type="submit">Criar senha e entrar</button></form>','Área da loja')}
function esqueci(){openModal('<h2>Esqueceu a senha?</h2><p>Sem problema. Você cria uma senha nova para este aparelho. <b>As peças e as mudanças guardadas continuam aqui</b>, nada é apagado.</p><div class="acts"><button class="btn" data-act="novasenha">Criar senha nova</button><button class="btn alt" data-act="fmodal">Voltar</button></div>','Esqueci a senha')}
async function enviarGate(){const f=$('#gateform'),a=$('#gs').value,er=$('#gerr');er.textContent='';
 if(f.dataset.novo){if(a.length<6){er.textContent='Use pelo menos 6 letras ou números.';return $('#gs').focus()}if(a!==$('#gs2').value){er.textContent='As duas senhas estão diferentes. Digite de novo.';return $('#gs2').focus()}
  if(!(await criarSenha(a))){er.textContent='Não consegui guardar a senha neste aparelho.';return}toast('Senha criada! Guarde-a bem.','ok');return entrar($('#glembrar').checked)}
 if(await conferirSenha(a))entrar($('#glembrar').checked);else{er.textContent='Senha incorreta. Tente de novo.';$('#gs').focus()}}
function entrar(lembrar){S.adm=true;try{sessionStorage.setItem('pdl:adm','1')}catch(e){}if(lembrar)LS.set('adm',1);closeModal();atualizar();$('#adm').scrollTop=0}
async function sair(){if(S.dirty&&!await confirmar('Você começou a cadastrar uma peça e não salvou. Sair mesmo assim?'))return;S.dirty=false;S.adm=false;S.prev=false;S.altOpen=false;try{sessionStorage.removeItem('pdl:adm')}catch(e){}LS.del('adm');trocaEndereco(location.pathname);atualizar()}
function barra(){const b=$('#prevbar');let h='';if(RESERVA&&!S.adm)h='Não conseguimos carregar a lista mais nova agora. Preços e estoque são confirmados no WhatsApp.';if(S.prev)h='Você está vendo a loja como a cliente vai ver (com suas mudanças). <button class="mini" data-act="admback">Voltar ao painel</button>';else if(S.adm&&naoPublicado()&&$('#adm').hidden)h='● Há mudanças que ainda não estão no site. <button class="mini" data-act="admback">Abrir painel</button>';b.innerHTML=h;b.hidden=!h}
function atualizar(){rVitrine();if(S.ficha)rFicha();adm();barra()}
const enviadoRecente=()=>{const e=LS.get('enviado',null);return !!(e&&e.ok&&Date.now()-e.em<15*60e3&&JSON.stringify(e.cat)===JSON.stringify(S.draft||S.pub))};
function contaMudancas(){return alteracoes().length}
/* Ícones do painel (desenho de linha, combinam com as fontes) */
const AI=(()=>{const s=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';return{
 prod:s('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>'),
 novo:s('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
 promo:s('<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
 loja:s('<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6"/>'),
 ajustes:s('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
 olho:s('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
 sair:s('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
 lista:s('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'),
 nuvem:s('<path d="M16 16l-4-4-4 4M12 12v9"/><path d="M20.4 18.4A5 5 0 0 0 18 9h-1.3A8 8 0 1 0 3 16.3"/>'),
 desfazer:s('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>'),
 editar:s('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
 lixo:s('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'),
 check:s('<path d="M20 6L9 17l-5-5"/>'),
 busca:s('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
 foto:s('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'),
 x:s('<path d="M18 6L6 18M6 6l12 12"/>'),
 chave:s('<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M16 7l3 3M18 5l2 2"/>'),
 cofre:s('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
 cupom:s('<path d="M3 9a3 3 0 0 0 0 6v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3a3 3 0 0 1 0-6V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z"/><path d="M13 5v2M13 11v2M13 17v2"/>'),
 down:s('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
 up:s('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
 alerta:s('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>'),
 cadeado:s('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
 seta:s('<path d="M5 12h14M13 6l6 6-6 6"/>')}})();

/* "Carrinho de alterações": tudo o que mudou e ainda não foi para o site, em palavras simples */
function alteracoes(){if(!S.draft||!S.pub)return[];const A=[],pub=S.pub,d=S.draft,pm=new Map(pub.produtos.map(p=>[p.id,p])),dm=new Map(d.produtos.map(p=>[p.id,p])),pr=p=>p.precoConfirmado?brl(p.precoCentavos):'sem preço';
 d.produtos.forEach(p=>{const o=pm.get(p.id);if(!o){A.push({k:'p:'+p.id,t:'novo',tit:p.nome,lin:['Peça nova · '+pr(p)+(p.emEstoque?'':' · esgotado')],foto:p.foto});return}
  if(JSON.stringify(o)===JSON.stringify(p))return;const L=[],pa=emPromo(o),pb=emPromo(p);
  if(!pa&&pb)L.push('Entrou em promoção: de '+brl(p.precoAntigoCentavos)+' por '+brl(p.precoCentavos)+' (-'+desconto(p)+'%)');
  else if(pa&&!pb)L.push('Saiu da promoção: agora '+pr(p));
  else if(pa&&pb&&(o.precoCentavos!==p.precoCentavos||o.precoAntigoCentavos!==p.precoAntigoCentavos))L.push('Promoção mudou: de '+brl(p.precoAntigoCentavos)+' por '+brl(p.precoCentavos));
  else if(o.precoCentavos!==p.precoCentavos||o.precoConfirmado!==p.precoConfirmado)L.push('Preço: '+pr(o)+' → '+pr(p));
  else if(o.precoAntigoCentavos!==p.precoAntigoCentavos)L.push('Preço antigo mudou');
  if(o.emEstoque!==p.emEstoque)L.push(p.emEstoque?'Voltou a ficar disponível':'Marcada como esgotada');
  if(!!o.prontaEntrega!==!!p.prontaEntrega)L.push('Agora: '+modoVenda(p).toLowerCase());
  FICHA.forEach(x=>{if((o[x[0]]||'')!==(p[x[0]]||''))L.push(x[1]+': '+(p[x[0]]||'a informar'))});if(o.foto!==p.foto||JSON.stringify(o.fotos||[])!==JSON.stringify(p.fotos||[]))L.push('Fotos alteradas');
  if(o.nome!==p.nome)L.push('Nome mudou (antes: '+o.nome+')');
  if(['categoria','descricao','tags','novo','maisVendido','destaque','exemplo'].some(k=>JSON.stringify(o[k])!==JSON.stringify(p[k])))L.push('Outros detalhes editados');
  if(!L.length)L.push('Detalhes editados');A.push({k:'p:'+p.id,t:!pa&&pb?'promo':'edit',tit:p.nome,lin:L,foto:p.foto})});
 pub.produtos.forEach(o=>{if(!dm.has(o.id))A.push({k:'p:'+o.id,t:'del',tit:o.nome,lin:['Peça apagada'],foto:o.foto})});
 if(JSON.stringify(pub.config)!==JSON.stringify(d.config))A.push({k:'config',t:'loja',tit:'Dados da loja',lin:['Nome, WhatsApp, endereço ou frases do site']});
 if(JSON.stringify(pub.cupons)!==JSON.stringify(d.cupons))A.push({k:'cupons',t:'cupom',tit:'Cupons de desconto',lin:['Cupons alterados']});
 return A}
function desfazer(k){if(!S.draft)return;const d=S.draft,pub=S.pub;
 if(k==='config')d.config=clone(pub.config);else if(k==='cupons')d.cupons=clone(pub.cupons);
 else{const id=k.slice(2),o=pub.produtos.find(p=>p.id===id),i=d.produtos.findIndex(p=>p.id===id);
  if(!o){if(i>=0)d.produtos.splice(i,1)}else if(i>=0)d.produtos[i]=clone(o);else d.produtos.splice(Math.min(pub.produtos.indexOf(o),d.produtos.length),0,clone(o))}
 if(!alteracoes().length){S.draft=null;LS.del('draft');LS.del('base')}else salvarDraft();toast('Alteração desfeita.','ok');atualizar()}
/* Só é chamada depois de conferir que o repositório recebeu tudo (ok:true). Aí a lista começa do zero. */
function concluirEnvio(antes){LS.del('base');const novo=clone(S.draft||S.pub);LS.set('enviado',{em:Date.now(),ok:true,cat:novo,antes:JSON.stringify(antes||S.pub)});S.recup=0;S.pub=novo;S.draft=null;LS.del('draft');S.altOk=true;S.altOpen=true;atualizar()}
function abrirAlt(){S.altOk=false;S.altOpen=true;const el=$('#altp');if(!el)return;el.innerHTML=altHTML();el.hidden=false;void el.offsetWidth;el.classList.add('on');setTimeout(()=>{const b=el.querySelector('.ap-gv-cab .ap-ib');if(b)b.focus()},60)}
function fecharAlt(ja){S.altOpen=false;S.altOk=false;const el=$('#altp');if(!el)return;el.classList.remove('on');if(ja)el.hidden=true;else setTimeout(()=>{if(!S.altOpen)el.hidden=true},280)}
function altHTML(){const A=alteracoes(),tk=LS.get('ghtoken',''),n=A.length;let corpo;
 if(S.altOk&&!n)corpo='<div class="alt-ok"><span class="alt-selo">'+AI.check+'</span><h3>Loja atualizada!</h3><p>Conferi: o site recebeu tudo. Em alguns minutos as clientes já veem. A sua lista de alterações começou do zero.</p><button class="btn" data-act="fechalt">Continuar</button></div>';
 else if(!n)corpo='<div class="alt-vazio"><span class="alt-selo">'+AI.lista+'</span><h3>Nenhuma alteração</h3><p>Quando você mudar um preço, colocar uma promoção ou adicionar uma peça, a mudança aparece aqui até você salvar.</p></div>';
 else corpo='<ul class="alt-l">'+A.map((x,i)=>'<li class="alt-i t-'+x.t+'" style="--i:'+i+'">'+(x.foto!=null?'<img src="'+esc(safeFoto(x.foto))+'" alt="" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\'">':'<span class="alt-ic">'+(x.t==='cupom'?AI.cupom:AI.loja)+'</span>')+'<div class="alt-tx"><span class="alt-tipo">'+({novo:'Novo',promo:'Promoção',edit:'Alterado',del:'Apagado',loja:'Loja',cupom:'Cupons'})[x.t]+'</span><b>'+esc(x.tit)+'</b>'+x.lin.map(l=>'<small>'+esc(l)+'</small>').join('')+'</div><button class="alt-des" data-act="desfazer" data-v="'+esc(x.k)+'" aria-label="Desfazer: '+esc(x.tit)+'">'+AI.desfazer+'<span>Desfazer</span></button></li>').join('')+'</ul>';
 const pe=n&&!GH?AINDANAO:n?(tk?'<button class="btn grande ap-salvar" data-act="pubauto" id="pubauto">'+AI.nuvem+' Salvar e atualizar a loja</button><p class="hint" id="pubmsg" aria-live="polite">Tudo desta lista vai para o site de uma vez.</p><details class="mais"><summary>Não funcionou? Outros jeitos</summary>'+semChave()+'</details>'
   :'<p class="ap-alerta">'+AI.alerta+'<span><b>As clientes ainda não veem estas mudanças.</b> Elas estão guardadas só neste aparelho. '+esc(porqueSemChave())+'</span></p><button class="btn alt" data-act="irchave">'+AI.chave+' Colar a chave de novo</button>'+semChave()):'';
 return '<div class="fundo" data-act="fechalt"></div><aside class="ap-gv-in" role="dialog" aria-modal="true" aria-label="Suas alterações"><div class="ap-gv-cab"><div><h2>Suas alterações</h2><p>'+(n?n+(n===1?' mudança guardada neste aparelho':' mudanças guardadas neste aparelho'):'Nada esperando para ir ao site')+'</p></div><button class="ap-ib" data-act="fechalt" aria-label="Fechar">'+AI.x+'</button></div>'
 +(RESERVA?'<p class="ap-alerta">'+AI.alerta+'<span>Não consegui ler a lista que está no site agora. Feche e abra de novo daqui a pouco antes de salvar.</span></p>':'')
 +'<div class="ap-gv-corpo">'+corpo+'</div>'+(pe?'<div class="ap-gv-pe">'+pe+'</div>':'')+'</aside>'}

const ABAS=[['prod','Peças','prod'],['novo','Nova peça','novo'],['promo','Promoções','promo'],['loja','Loja e cupons','loja'],['ajustes','Ajustes','ajustes']];
const cab=(t,sub)=>'<div class="ap-h"><h1>'+t+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>';
const cartao=(ico,t,sub,corpo,cls)=>'<section class="ap-card'+(cls?' '+cls:'')+'"><div class="ap-card-h"><span class="ap-card-ic">'+AI[ico]+'</span><div><h2>'+t+'</h2>'+(sub?'<p>'+sub+'</p>':'')+'</div></div>'+corpo+'</section>';
function pagina(ab,c){
 if(ab==='novo')return cab('Nova peça','Só nome e categoria são obrigatórios. O resto pode completar depois.')+'<section class="ap-card">'+formNovo(c)+'</section>';
 if(ab==='promo')return cab('Promoções','Escolha a peça e o desconto. A loja mostra o preço antigo riscado e o selo de desconto.')+'<label class="abusca">'+AI.busca+'<input id="apr" type="search" value="'+esc(S.pq)+'" placeholder="Procurar peça" aria-label="Procurar peça" autocomplete="off"></label><div id="aprom"></div>';
 if(ab==='loja')return cab('Loja e cupons','Informações que aparecem no site e na hora do pedido.')+cartao('loja','Dados da loja','Rodapé, menu e mensagem do pedido.',formLoja(c))+cartao('cupom','Cupons de desconto','A cliente digita o código na sacola. Deixe ligados só os que valem agora.',formCupons(c));
 if(ab==='ajustes')return cab('Ajustes','Opções usadas de vez em quando.')+cartao('chave','Envio automático','Com ele ligado, salvar manda tudo para o site com um toque.',blocoChave())+cartao('cadeado','Senha deste aparelho','A senha fica guardada só aqui e não aparece no site.','<button class="btn alt" data-act="esqueci">Trocar a senha</button>')+cartao('cofre','Cópia de segurança','Use se algo der errado. Na dúvida, peça ajuda antes.',blocoCopia());
 return cab('Peças','Mude preço e estoque direto aqui. Cada mudança vai para a sua lista de alterações.')+'<label class="abusca">'+AI.busca+'<input id="ap" type="search" value="'+esc(S.aq)+'" placeholder="Procurar pelo nome" aria-label="Procurar peça" autocomplete="off"></label>'+filtroCatsAdm()+'<div id="alista"></div>'}
function adm(){const root=$('#adm');root.hidden=!S.adm||S.prev;$('#hub').hidden=$('#hub').hidden||!root.hidden;if(root.hidden){S.altOpen=false;return}
 const c=S.draft||S.pub,n=alteracoes().length,ab=ABAS.some(a=>a[0]===S.aba)?S.aba:'prod',st=root.scrollTop,nova=root.dataset.aba!==ab,cresceu=n>S.nAlt;root.dataset.aba=ab;S.nAlt=n;const env=enviadoRecente();
 root.innerHTML='<div class="ap"><header class="ap-top"><div class="ap-marca">'+marca3('ap-logo')+'<span class="ap-tag">Painel da loja</span></div><div class="ap-acoes"><button class="ap-ib" data-act="prevon">'+AI.olho+'<span>Ver loja</span></button><button class="ap-ib" data-act="sair">'+AI.sair+'<span>Sair</span></button></div></header>'
 +'<nav class="ap-abas" role="tablist" aria-label="Partes do painel">'+ABAS.map(a=>'<button role="tab" aria-selected="'+(a[0]===ab)+'" class="'+(a[0]===ab?'on':'')+'" data-act="aba" data-v="'+a[0]+'">'+AI[a[2]]+'<span>'+a[1]+'</span></button>').join('')+'</nav>'
 +'<main class="ap-main" tabindex="-1">'+(RESERVA?'<p class="ap-alerta">'+AI.alerta+'<span><b>Não consegui ler a lista que está no site agora</b> (internet fraca ou site fora do ar). Feche e abra de novo daqui a pouco antes de mudar preços.</span></p>':'')
 +(S.recup&&n?'<p class="ap-alerta">'+AI.alerta+'<span><b>Encontrei mudanças que não tinham chegado ao site.</b> Elas voltaram para a sua lista. Toque em “Revisar e salvar”, confira e envie.</span></p>':'')+'<div class="ap-pag'+(nova?' entra':'')+'">'+pagina(ab,c)+'</div></main>'
 +'<button class="ap-cesta'+(n?' tem':'')+(cresceu?' pulo':'')+'" data-act="alt"><span class="ap-cesta-ic">'+AI.lista+(n?'<i>'+n+'</i>':'')+'</span><span class="ap-cesta-tx"><b>'+(n?n+(n===1?' alteração':' alterações'):env?'Site atualizando':'Nenhuma alteração')+'</b><small>'+(n?'Revisar e salvar':env?'Em 1 a 2 minutos':'Tudo igual ao site')+'</small></span>'+(n?'<span class="ap-cesta-ir">'+AI.seta+'</span>':'')+'</button></div>'
 +'<button class="ap-topo'+(st>500&&!nova?' on':'')+'" data-act="topo" aria-label="Voltar ao topo"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>'
 +'<div id="altp" class="ap-gv'+(S.altOpen?' on':'')+'"'+(S.altOpen?'':' hidden')+'>'+(S.altOpen?altHTML():'')+'</div>';
 rListaAdm();rPromoAdm();root.scrollTop=nova?0:st}
function irAba(v){S.aba=v;try{sessionStorage.setItem('pdl:aba',v)}catch(e){}adm();const m=$('#adm .ap-main');if(m)m.focus({preventScroll:true})}
function irSecao(id){irAba(({'sec-prod':'prod','sec-novo':'novo','sec-loja':'loja','sec-cup':'loja','sec-mais':'ajustes'})[id]||'prod')}
function filtroCatsAdm(){return '<div class="chips amarcas" role="group" aria-label="Filtrar">'+[['','Todas']].concat(CATEGORIAS.map(k=>[k,nomeCat(k)])).map(o=>'<button class="chip'+(S.am===o[0]?' on':'')+'" data-act="amarca" data-v="'+o[0]+'">'+o[1]+'</button>').join('')+'<button class="chip'+(S.soFalta?' on':'')+'" data-act="sofalta" aria-pressed="'+S.soFalta+'">Falta informação</button></div>'}
function listaAdm(){const c=S.draft||S.pub,q=norm(S.aq);return c.produtos.filter(p=>(!q||norm(p.nome+' '+nomeCat(p.categoria)).includes(q))&&(!S.am||p.categoria===S.am)&&(!S.soFalta||falta(p).length||!p.precoConfirmado))}
const alteradosIds=()=>new Set(alteracoes().filter(x=>x.k.indexOf('p:')===0).map(x=>x.k.slice(2)));
function rListaAdm(){const el=$('#alista');if(!el)return;const l=listaAdm(),alt=alteradosIds();
 el.innerHTML=l.length?l.map((p,i)=>{const mc=tema(p.categoria).p,fl=falta(p);
  return '<article class="pc'+(alt.has(p.id)?' mudou':'')+'" id="ap-'+p.id+'" style="--i:'+Math.min(i,12)+'"><div class="pc-top"><img src="'+esc(safeFoto(p.foto))+'" alt="" width="72" height="72" loading="lazy" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\'"><div class="pc-tx"><small style="--mc:'+mc+'" class="amarca">'+esc(nomeCat(p.categoria))+'</small><b>'+esc(p.nome)+'</b><div class="pc-tags">'+(emPromo(p)?'<span class="tg tg-promo">-'+desconto(p)+'% · antes '+brl(p.precoAntigoCentavos)+'</span>':'')+(!p.precoConfirmado?'<span class="tg tg-w">Sem preço: a cliente vê “Consulte”</span>':'')+(p.exemplo?'<span class="tg tg-w">Peça de exemplo</span>':'')+(fl.length?'<span class="tg tg-w">Falta: '+fl.join(', ')+'</span>':'')+(alt.has(p.id)?'<span class="tg tg-alt">Alterado</span>':'')+'</div></div></div>'
  +'<div class="pc-ctl"><form class="pform-i" data-id="'+p.id+'" novalidate><label for="pi-'+p.id+'">Preço</label><span class="rs-i">R$</span><input id="pi-'+p.id+'" inputmode="decimal" autocomplete="off" value="'+(p.precoConfirmado?fromCents(p.precoCentavos):'')+'" placeholder="0,00"><button class="btn s">Salvar</button></form>'
  +'<label class="sw"><input type="checkbox" data-est="'+p.id+'"'+(p.emEstoque?' checked':'')+'><span class="sw-t" aria-hidden="true"></span><span class="sw-l"><b>'+(p.emEstoque?'Disponível':'Esgotada')+'</b><small>'+(p.emEstoque?'Toque se acabou':'Toque se chegou')+'</small></span></label></div>'
  +'<div class="pc-acts"><button class="ap-b" data-act="promo" data-id="'+p.id+'">'+AI.promo+(emPromo(p)?'Mudar promoção':'Promoção')+'</button>'+(emPromo(p)?'<button class="ap-b" data-act="tirapromo" data-id="'+p.id+'">'+AI.x+'Tirar promoção</button>':'')+'<button class="ap-b" data-act="editar" data-id="'+p.id+'">'+AI.editar+'Editar</button><button class="ap-b danger" data-act="del" data-id="'+p.id+'">'+AI.lixo+'Apagar</button></div></article>'}).join(''):'<p class="ap-vazio">Nenhuma peça encontrada.</p>'}
function rPromoAdm(){const el=$('#aprom');if(!el)return;const c=S.draft||S.pub,q=norm(S.pq),l=c.produtos.filter(p=>!q||norm(p.nome+' '+nomeCat(p.categoria)).includes(q)),em=l.filter(emPromo),fora=l.filter(p=>!emPromo(p));
 const linha=(p,i)=>'<div class="pr'+(emPromo(p)?' ativa':'')+'" style="--i:'+Math.min(i,12)+'"><img src="'+esc(safeFoto(p.foto))+'" alt="" width="52" height="52" loading="lazy" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\'"><div class="pr-tx"><b>'+esc(p.nome)+'</b><small>'+(emPromo(p)?'<s>'+brl(p.precoAntigoCentavos)+'</s> '+brl(p.precoCentavos)+' <em>-'+desconto(p)+'%</em>':p.precoConfirmado?brl(p.precoCentavos):'Sem preço')+'</small></div><div class="pr-bt"><button class="ap-b'+(emPromo(p)?'':' forte')+'" data-act="promo" data-id="'+p.id+'">'+(emPromo(p)?AI.editar+'Mudar':AI.promo+'Colocar')+'</button>'+(emPromo(p)?'<button class="ap-b" data-act="tirapromo" data-id="'+p.id+'" aria-label="Tirar promoção">'+AI.x+'</button>':'')+'</div></div>';
 el.innerHTML=(em.length?'<h3 class="ap-sub">Em promoção agora <span>'+em.length+'</span></h3><div class="ap-lista">'+em.map(linha).join('')+'</div>':'<p class="ap-vazio">Nenhuma peça em promoção agora.</p>')+(fora.length?'<h3 class="ap-sub">Outras peças</h3><div class="ap-lista">'+fora.map(linha).join('')+'</div>':'')}
function salvarPrecoInline(f){const i=f.querySelector('input'),v=toCents(i.value);if(isNaN(v)){toast('Digite o preço assim: 89,90','err');i.focus();return}
 mudarProduto(f.dataset.id,p=>{p.precoCentavos=v;p.precoConfirmado=true;if(p.precoAntigoCentavos!=null&&p.precoAntigoCentavos<=v)delete p.precoAntigoCentavos},'Preço salvo!')}
function dlgPromo(id){const p=(S.draft||S.pub).produtos.find(x=>x.id===id);if(!p)return;const normal=emPromo(p)?p.precoAntigoCentavos:(p.precoConfirmado?p.precoCentavos:0);
 openModal('<h2>Promoção</h2><p class="hint"><b>'+esc(p.nome)+'</b></p><form id="promoform" data-id="'+p.id+'" novalidate><div class="fld"><label for="pn">Preço normal (R$)</label><input id="pn" inputmode="decimal" placeholder="Ex.: 99,90" value="'+(normal?fromCents(normal):'')+'"><small class="err" id="pnerr"></small></div>'
 +'<p class="pergunta">Quanto de desconto?</p><div class="pcts">'+[10,15,20,30].map(x=>'<button type="button" class="btn alt" data-act="pct" data-v="'+x+'">'+x+'%</button>').join('')+'</div>'
 +'<div class="fld"><label for="pp">Preço na promoção (R$)</label><input id="pp" class="gigante" inputmode="decimal" placeholder="Ex.: 79,90" value="'+(emPromo(p)?fromCents(p.precoCentavos):'')+'" autofocus><small class="err" id="pperr"></small></div><button class="btn grande fogo" type="submit">Salvar promoção</button><button class="btn alt grande" type="button" data-act="close">Cancelar</button></form>','Promoção')}
function mudarProduto(id,fn,msg){ensureDraft();const l=S.draft.produtos,i=l.findIndex(x=>x.id===id);if(i<0)return false;const antes=clone(l[i]);fn(l[i]);if(!salvarDraft()){l[i]=antes;return false}if(msg)toast(msg,'ok');atualizar();const r=$('#ap-'+id);if(r){r.classList.add('brilho')}return true}
function salvarPromo(f){const n=toCents($('#pn').value),v=toCents($('#pp').value);let ok=true;$('#pnerr').textContent='';$('#pperr').textContent='';
 if(isNaN(n)){$('#pnerr').textContent='Digite o preço normal assim: 99,90';ok=false}if(isNaN(v)){$('#pperr').textContent='Digite o preço da promoção assim: 79,90';ok=false}else if(!isNaN(n)&&v>=n){$('#pperr').textContent='O preço da promoção precisa ser menor que o normal.';ok=false}
 if(!ok)return;closeModal();mudarProduto(f.dataset.id,p=>{p.precoAntigoCentavos=n;p.precoCentavos=v;p.precoConfirmado=true},'Peça em promoção!')}
/* Fotos da peça: até 5, a primeira é a capa */
const FMAX=5;
const fts=()=>$('#pform')?S.ftsE:(S.nv||(S.nv={cat:'',fts:[]})).fts;
function ftsHTML(l){return l.map((f,i)=>'<div class="ft"><img src="'+esc(safeFoto(f))+'" alt="Foto '+(i+1)+'"><button type="button" class="ft-x" data-act="ftrm" data-v="'+i+'" aria-label="Tirar foto '+(i+1)+'">'+AI.x+'</button>'+(i?'<button type="button" class="ft-c" data-act="ftcapa" data-v="'+i+'">Usar de capa</button>':'<span class="ft-c">Capa</span>')+'</div>').join('')}
const blocoFotos=(l,n)=>'<div class="fld fotofld"><span class="lbl">'+n+'</span><div class="fts" data-fts>'+ftsHTML(l)+'</div><label class="btn alt" for="ft_file'+(n==='Fotos'?'e':'n')+'">'+AI.foto+' Tirar ou escolher fotos</label><input type="file" id="ft_file'+(n==='Fotos'?'e':'n')+'" data-ftin accept="image/*" multiple class="escondido"><small class="hint">Até '+FMAX+' fotos. Fundo claro e liso valoriza o brilho.</small></div>';
const rFts=()=>{const e=document.querySelector($('#pform')?'#pform [data-fts]':'#novoform [data-fts]');if(e)e.innerHTML=ftsHTML(fts())};
/* Banho, pedra, tamanho e garantia: sugere o que a loja já usou em outras peças */
const DICAS={banho:'Vazio: usa o banho da loja',pedra:'Nome da pedra, ou “sem pedra”',tamanho:'Ex.: 45 cm. Vários: 14, 16, 18',garantia:'Prazo e condição desta peça'};
function camposFicha(pre,p,c){return '<div class="g2">'+FICHA.map(x=>{const k=x[0],us=[...new Set(c.produtos.map(o=>String(o[k]||'').trim()).filter(Boolean))];return '<div class="fld"><label for="'+pre+k+'">'+x[1]+'</label><input id="'+pre+k+'" value="'+esc(p[k]||'')+'" placeholder="'+DICAS[k]+'" list="dl_'+pre+k+'" autocomplete="off"><datalist id="dl_'+pre+k+'">'+us.map(u=>'<option value="'+esc(u)+'">').join('')+'</datalist></div>'}).join('')+'</div><p class="hint">Deixe vazio o que você não sabe: o campo não aparece no site.</p>'}
/* Cadastrar peça: formulário simples na mesma página */
function formNovo(c){const nv=S.nv||(S.nv={cat:'',fts:[]});
 return '<form id="novoform" novalidate>'
 +'<div class="fld"><label for="nv_nome">Nome da peça</label><input id="nv_nome" class="gigante" placeholder="Ex.: Colar coração" autocomplete="off"><small class="err" id="nverr_nome"></small></div>'
 +'<div class="fld"><span class="lbl">Categoria</span><div class="marcabt">'+CATEGORIAS.map(k=>'<button type="button" class="mb'+(nv.cat===k?' on':'')+'" data-act="nvcat" data-v="'+k+'" style="--mc:'+TEMAS[k].p+'" aria-pressed="'+(nv.cat===k)+'">'+TEMAS[k].nome+'</button>').join('')+'</div><small class="err" id="nverr_cat"></small></div>'
 +'<div class="fld"><label for="nv_preco">Preço de venda</label><div class="rs"><span>R$</span><input id="nv_preco" class="gigante" inputmode="decimal" placeholder="0,00" autocomplete="off"></div><small class="hint">Sem preço, a cliente vê “Consulte o preço” e fala com a loja.</small><small class="err" id="nverr_preco"></small></div>'
 +'<div class="fld"><span class="lbl">Detalhes da peça</span></div>'+camposFicha('nv_',{},c)
 +blocoFotos(nv.fts,'Fotos da peça')
 +'<label class="chk grande"><input type="checkbox" id="nv_est" checked> À venda no site</label><label class="chk grande"><input type="checkbox" id="nv_pronta"> Pronta entrega (desmarcado: por encomenda)</label>'
 +'<details class="mais"><summary>Mais opções</summary><div class="fld"><label for="nv_desc">Descrição (aparece na página da peça)</label><textarea id="nv_desc" rows="3"></textarea></div><div class="fld"><label for="nv_antigo">Preço antigo (para mostrar desconto)</label><input id="nv_antigo" inputmode="decimal" placeholder="0,00"></div>'
 +'<label class="chk"><input type="checkbox" id="nv_novo"> Selo “Novidade”</label><label class="chk"><input type="checkbox" id="nv_mv"> Selo “Mais vendido”</label><label class="chk"><input type="checkbox" id="nv_dest"> Mostrar entre as primeiras</label><div class="fld"><label for="nv_tags">Palavras para a busca (separe com vírgula)</label><input id="nv_tags" placeholder="Ex.: coração, presente"></div></details>'
 +'<button class="btn grande destaque" type="submit">Salvar peça</button><div id="nvok" aria-live="polite"></div></form>'}
/* Lê os campos comuns do cadastro e da edição */
function lerPeca(pre,id,categoria){const v=i=>$('#'+pre+i).value.trim(),k=i=>$('#'+pre+i).checked,er={},nome=nomeBonito(v('nome')),tp=v('preco'),preco=tp?toCents(tp):0,ta=v('antigo'),ant=ta?toCents(ta):0;
 if(nome.length<2)er.nome='Escreva o nome da peça.';if(!CATEGORIAS.includes(categoria))er.cat='Escolha a categoria.';if(isNaN(preco))er.preco='Digite o preço assim: 89,90';else if(ta&&!(ant>preco&&preco>0))er.preco='O preço antigo precisa ser maior que o preço de venda.';
 const l=fts().slice(0,FMAX),p={id,nome,categoria,tags:v('tags').split(',').map(s=>s.trim()).filter(Boolean),precoCentavos:preco||0,precoConfirmado:preco>0,descricao:v('desc'),foto:l[0]||SEMFOTO,emEstoque:k('est'),prontaEntrega:k('pronta'),destaque:k('dest'),novo:k('novo'),maisVendido:k('mv')};
 FICHA.forEach(x=>p[x[0]]=v(x[0]));if(l.length>1)p.fotos=l.slice(1);if(ta&&ant>preco)p.precoAntigoCentavos=ant;return{er,p}}
function mostraErrosPeca(f,pre,er){f.querySelectorAll('.err').forEach(x=>x.textContent='');const ks=Object.keys(er);if(!ks.length)return false;ks.forEach(k=>{const e=$('#'+pre+'err_'+k)||$('#'+(pre==='nv_'?'nverr_':'fe_')+k);if(e)e.textContent=er[k]});const a=$('#'+pre+ks[0]);if(a)a.focus();toast(er[ks[0]],'err');return true}
function salvarNovo(){const c0=S.draft||S.pub,{er,p}=lerPeca('nv_','x',S.nv.cat);if(mostraErrosPeca($('#novoform'),'nv_',er))return;
 ensureDraft();const c=S.draft;p.id=idUnico(slug(p.nome),c.produtos);c.produtos.unshift(p);if(!salvarDraft()){c.produtos.shift();return}
 S.nv=null;S.dirty=false;S.aq='';S.am='';toast('Peça salva!','ok');atualizar();
 const ok=$('#nvok');if(ok){ok.innerHTML='<div class="ap-sucesso"><span class="alt-selo">'+AI.check+'</span><div><b>“'+esc(p.nome)+'” foi adicionada.</b><p>Ela entrou na sua lista de alterações. O formulário já está limpo para a próxima.</p><button type="button" class="ap-b forte" data-act="alt">'+AI.lista+'Ver alterações</button></div></div>';ok.scrollIntoView({block:'center',behavior:'smooth'})}}
/* Edição completa (abre numa janela por cima) */
function dlgEditar(id){const c=S.draft||S.pub,p=c.produtos.find(x=>x.id===id);if(!p)return;S.edit=id;S.ftsE=fotosDe(p).filter(f=>f!==SEMFOTO);const F=(i,l,v,x)=>'<div class="fld"><label for="f_'+i+'">'+l+'</label><input id="f_'+i+'" value="'+esc(v)+'" '+(x||'')+'><small class="err" id="fe_'+i+'"></small></div>',K=(i,l,v)=>'<label class="chk"><input type="checkbox" id="f_'+i+'"'+(v?' checked':'')+'> '+l+'</label>';
 openModal('<h2>Editar peça</h2><form id="pform" novalidate>'+F('nome','Nome da peça',p.nome)
 +'<div class="g2"><div class="fld"><label for="f_cat">Categoria</label><select id="f_cat">'+CATEGORIAS.map(k=>'<option value="'+k+'"'+(p.categoria===k?' selected':'')+'>'+nomeCat(k)+'</option>').join('')+'</select><small class="err" id="fe_cat"></small></div>'+F('preco','Preço de venda (R$)',p.precoConfirmado?fromCents(p.precoCentavos):'','inputmode="decimal" placeholder="Vazio = Consulte"')+'</div>'
 +camposFicha('f_',p,c)+blocoFotos(S.ftsE,'Fotos')+K('est','À venda no site',p.emEstoque)+K('pronta','Pronta entrega (desmarcado: por encomenda)',p.prontaEntrega)
 +'<details class="mais"><summary>Mais opções</summary><div class="fld"><label for="f_desc">Descrição (aparece na página da peça)</label><textarea id="f_desc" rows="3">'+esc(p.descricao)+'</textarea></div>'+F('antigo','Preço antigo (para mostrar desconto)',p.precoAntigoCentavos?fromCents(p.precoAntigoCentavos):'','inputmode="decimal"')
 +K('novo','Selo “Novidade”',p.novo)+K('mv','Selo “Mais vendido”',p.maisVendido)+K('dest','Mostrar entre as primeiras',p.destaque)+F('tags','Palavras para a busca (separe com vírgula)',(p.tags||[]).join(', '))+'</details>'
 +'<button class="btn grande destaque" type="submit">Salvar peça</button><button class="btn alt grande" type="button" data-act="close">Cancelar</button></form>','Editar peça')}
function salvarProd(){const {er,p}=lerPeca('f_',S.edit,$('#f_cat').value);if(mostraErrosPeca($('#pform'),'f_',er))return;
 ensureDraft();const l=S.draft.produtos,i=l.findIndex(x=>x.id===S.edit);if(i<0)return;const antes=l[i];if(antes.exemplo&&p.foto===antes.foto)p.exemplo=true;l[i]=p;if(!salvarDraft()){l[i]=antes;return}S.edit=null;S.dirty=false;closeModal();toast('Peça salva!','ok');atualizar()}
function comprimir(file){return new Promise((res,rej)=>{if(!/^image\//.test(file.type||'image/'))return rej(new Error('Escolha uma foto (JPG ou PNG).'));const img=new Image(),u=URL.createObjectURL(file);
 img.onload=()=>{URL.revokeObjectURL(u);for(const [w,q] of [[1000,.82],[800,.76],[640,.66]]){const r=Math.min(1,w/Math.max(img.width,img.height)),cv=document.createElement('canvas');cv.width=Math.round(img.width*r);cv.height=Math.round(img.height*r);const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(img,0,0,cv.width,cv.height);const d=cv.toDataURL('image/jpeg',q);if(d.length<220000||w===640)return res(d)}};
 img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Não foi possível abrir esta foto. Tente outra.'))};img.src=u})}
function formCupons(c){return '<form id="cupform" novalidate>'+((c.cupons||[]).map((k,i)=>'<fieldset class="cup"><legend>Cupom '+(i+1)+'</legend><div class="g2"><div class="fld"><label>Código (letras e números)</label><input data-k="codigo" value="'+esc(k.codigo)+'" autocapitalize="characters"></div><div class="fld"><label>Tipo de desconto</label><select data-k="tipo"><option value="percentual"'+(k.tipo==='percentual'?' selected':'')+'>Porcentagem (%)</option><option value="fixo"'+(k.tipo==='fixo'?' selected':'')+'>Valor em reais (R$)</option></select></div><div class="fld"><label>Quanto (% ou R$)</label><input data-k="valor" inputmode="decimal" value="'+(k.tipo==='fixo'?fromCents(k.valor):k.valor)+'"></div><div class="fld"><label>Compra mínima (R$)</label><input data-k="min" inputmode="decimal" value="'+fromCents(k.minimoCentavos||0)+'"></div></div><div class="fld"><label>Vale até</label><input data-k="validade" type="date" value="'+esc(k.validade||'')+'"></div><label class="chk"><input type="checkbox" data-k="ativo"'+(k.ativo?' checked':'')+'> Ligado</label> <button type="button" class="btn alt s danger" data-act="rmcup" data-i="'+i+'">Apagar cupom</button></fieldset>').join('')||'<p class="dica">Nenhum cupom ainda.</p>')+'<div class="acts"><button type="button" class="btn alt" data-act="addcup">Novo cupom</button><button class="btn" type="submit">Salvar cupons</button></div></form>'}
function lerCup(){return[...document.querySelectorAll('#cupform .cup')].map(f=>{const g=k=>f.querySelector('[data-k='+k+']'),t=g('tipo').value;return{codigo:g('codigo').value.trim().toUpperCase(),tipo:t,valor:t==='fixo'?(toCents(g('valor').value)||0):(parseInt(g('valor').value,10)||0),minimoCentavos:toCents0(g('min').value)||0,validade:g('validade').value,ativo:g('ativo').checked}})}
function formLoja(c){const g=c.config,b=g.beneficio,ct=contato(g),F=(i,l,v,x)=>'<div class="fld"><label for="g_'+i+'">'+l+'</label><input id="g_'+i+'" value="'+esc(v)+'" '+(x||'')+'><small class="err" id="ge_'+i+'"></small></div>';
 const pg=g.pagamentos||[],TA=(i,l,v,h)=>'<div class="fld"><label for="g_'+i+'">'+l+'</label><textarea id="g_'+i+'" rows="3">'+esc(v||'')+'</textarea>'+(h?'<small class="hint">'+h+'</small>':'')+'</div>',H=t=>'<h3 class="ap-sub">'+t+'</h3>';
 return '<form id="gform" novalidate>'+H('Contato')+'<div class="g2">'+F('loja','Nome da loja',g.loja)+F('whatsapp','WhatsApp dos pedidos (55 + DDD + número)',g.whatsapp,'inputmode="numeric" placeholder="5511999999999"')+'</div>'+F('insta','Instagram (sem o @)',ct.instagram,'autocapitalize="none"')
 +H('Início do site')+F('banner','Frase grande',g.banner)+F('sub','Frase menor',g.sub||'')
 +H('Encomenda e pronta entrega')+TA('enc','Aviso sobre encomenda',g.encomendaTexto,'Aparece na página inicial. Para marcar uma peça como pronta entrega, edite a peça.')
 +H('Entrega e pagamento')+'<label class="chk"><input type="checkbox" id="g_ent"'+(g.fazEntrega?' checked':'')+'> A loja entrega ou envia</label>'+TA('entxt','Sobre a entrega (prazo, frete, regiões)',g.entregaTexto)+'<div class="g2">'+F('end','Endereço para retirada (vazio = não tem)',ct.retirada.endereco)+F('cep','CEP da retirada',ct.retirada.cep,'inputmode="numeric"')+'</div><div class="fld"><span class="lbl">Formas de pagamento</span><div class="acts">'+PAGS.map(x=>'<label class="chk"><input type="checkbox" data-pg="'+x+'"'+(pg.includes(x)?' checked':'')+'> '+x+'</label>').join('')+'</div></div>'
 +H('Banho das peças')+F('banho','Banho (igual em todas as peças)',g.banho||'')+TA('bantx','Texto do banho',g.banhoTexto,'Aparece na página de todas as peças, separado da descrição. Mude aqui uma vez e vale para todas.')
 +H('Garantia e cuidados')+TA('gar','Garantia e trocas',g.garantiaTexto,'Escreva prazo, o que cobre e como trocar. Vazio não aparece no site.')+TA('cui','Cuidados com as peças',g.cuidados)
 +'<details class="mais"><summary>Barra de benefício na sacola (opcional)</summary><p class="hint">Mostra quanto falta para a cliente ganhar um benefício. Ligue só se a loja realmente oferecer.</p><label class="chk"><input type="checkbox" id="g_bat"'+(b.ativo?' checked':'')+'> Mostrar a barra</label>'+F('bmin','Valor mínimo (R$)',fromCents(b.minimoCentavos),'inputmode="decimal"')+F('btxt','Texto (use {valor} para o que falta)',b.texto)+'</details><button class="btn" type="submit">Salvar dados da loja</button></form>'}
function salvarCfg(){const v=i=>$('#g_'+i).value.trim(),er={};if(!v('loja'))er.loja='Escreva o nome da loja.';if(!/^\d{12,13}$/.test(v('whatsapp')))er.whatsapp='Use só números: 55 + DDD + número (12 ou 13 números).';if(!v('banner'))er.banner='Escreva a frase do início.';
 if(v('insta')&&!/^@?[A-Za-z0-9._]{1,30}$/.test(v('insta')))er.insta='Escreva só o nome do Instagram, sem espaços.';if(v('cep')&&String(v('cep')).replace(/\D/g,'').length!==8)er.cep='O CEP deve ter 8 números.';
 document.querySelectorAll('#gform .err').forEach(x=>x.textContent='');const ks=Object.keys(er);if(ks.length){ks.forEach(k=>{$('#ge_'+k).textContent=er[k]});$('#g_'+ks[0]).focus();return toast('Confira os campos destacados.','err')}
 const m=toCents(v('bmin'));if(isNaN(m))return toast('Valor mínimo do benefício inválido.','err');ensureDraft();const antes=clone(S.draft.config),cep=v('cep').replace(/\D/g,'');
 S.draft.config={...S.draft.config,loja:v('loja'),whatsapp:v('whatsapp'),banner:v('banner'),sub:v('sub'),fazEntrega:$('#g_ent').checked,entregaTexto:v('entxt'),encomendaTexto:v('enc'),garantiaTexto:v('gar'),banho:v('banho'),banhoTexto:v('bantx'),cuidados:v('cui'),pagamentos:[...document.querySelectorAll('#gform [data-pg]')].filter(x=>x.checked).map(x=>x.dataset.pg),instagram:v('insta').replace(/^@/,''),retirada:{endereco:v('end'),cep:cep?cep.slice(0,5)+'-'+cep.slice(5):''},beneficio:{ativo:$('#g_bat').checked,minimoCentavos:m,texto:v('btxt')||'Faltam {valor} para ganhar seu benefício!'}};
 if(!salvarDraft()){S.draft.config=antes;return}S.dirty=false;toast('Dados da loja salvos!','ok');atualizar()}
function blocoCopia(){const b=LS.get('backup',null);return '<div class="pilha"><button class="btn alt" data-act="expbkp">Guardar uma cópia no aparelho</button><label class="btn alt" for="impf">Usar uma cópia guardada</label><input type="file" id="impf" class="escondido" accept="application/json,.json,text/plain,.txt"><div id="imperr" class="err" role="alert"></div>'
 +'<button class="btn alt" data-act="bkprestore"'+(b?'':' disabled')+'>Voltar como estava antes'+(b?' ('+esc(new Date(b.em).toLocaleDateString('pt-BR'))+')':'')+'</button>'
 +'<button class="btn alt danger" data-act="descartar"'+(S.draft?'':' disabled')+'>Desfazer tudo que não foi para o site</button></div>'}
function salvarLoja(){abrirAlt()}

/* ===== 8. SALVAR E ATUALIZAR LOJA (envio para o site) ===== */
const GH=(()=>{const m=REPO.match(/github\.com\/([^/]+)\/([^/#?]+)/);return m?{dono:m[1],repo:m[2]}:null})();
const AINDANAO='<p class="ap-estado">Disponível depois que o site for publicado. Nesta prévia, as mudanças ficam só neste aparelho.</p>';
/* Sem envio automático: mandar o arquivo para quem cuida do site é o jeito mais simples */
function semChave(){return '<button class="btn grande ap-salvar" data-act="sharefile">'+AI.up+' Mandar para quem cuida do site</button><p class="hint">Escolha o WhatsApp e envie o arquivo. A lista continua aqui até as mudanças aparecerem no site.</p><details class="mais"><summary>Tenho acesso ao GitHub</summary>'+passosManuais()+'</details><button class="btn alt" data-act="pubmanualok" id="pubconf">'+AI.check+' Conferir se já chegou ao site</button><p class="hint" id="confmsg" aria-live="polite"></p>'}
function passosManuais(){return '<ol class="passos grande"><li><b>Toque para baixar o arquivo da loja.</b><button class="btn" data-act="exp">'+AI.down+' Baixar arquivo da loja</button></li>'
 +'<li><b>Abra a página de envio, escolha o arquivo “catalogo.json” que baixou e toque no botão verde “Commit changes”.</b><a class="btn" href="'+REPO+'/upload/'+RAMO+'" target="_blank" rel="noopener">'+AI.up+' Abrir página de envio</a></li></ol>'}
/* A chave do envio automático fica só neste navegador (nunca no site nem no repositório), em dois lugares: se um falhar, o outro devolve. */
const COFRE={abrir:()=>new Promise((ok,no)=>{const r=indexedDB.open('pdl',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>no(r.error)}),
 async usar(modo,f){let d;try{d=await COFRE.abrir();return await new Promise((ok,no)=>{const t=d.transaction('k',modo),q=f(t.objectStore('k'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}catch(e){return null}finally{if(d)d.close()}},
 ler:()=>COFRE.usar('readonly',o=>o.get('chave')),por:v=>COFRE.usar('readwrite',o=>o.put(v,'chave')),tirar:()=>COFRE.usar('readwrite',o=>o.delete('chave'))};
async function guardarChave(v){try{localStorage.setItem('pdl:ghtoken',JSON.stringify(v));delete MEM.ghtoken}catch(e){MEM.ghtoken=JSON.stringify(v)}LS.del('chavefora');await COFRE.por(v);try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}}
async function devolverChave(){const v=LS.get('ghtoken','');if(v){COFRE.por(v);return}if(LS.get('chavefora',0))return;const c=await Promise.race([COFRE.ler(),new Promise(k=>setTimeout(k,1500))]);if(c)await guardarChave(c)}
async function desligarChave(){LS.del('ghtoken');LS.set('chavefora',Date.now());await COFRE.tirar()}
/* Diz por que este navegador está sem a chave */
const dentroDeApp=()=>/Instagram|FBAN|FBAV|FB_IAB|WhatsApp|; wv\)/.test(navigator.userAgent)||/iPhone|iPad/.test(navigator.userAgent)&&!/Safari\//.test(navigator.userAgent);
function porqueSemChave(){const f=LS.get('chavefora',0);if(f)return 'O envio automático foi desligado neste aparelho em '+new Date(f).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+'.';
 if(dentroDeApp())return 'Você abriu o painel por dentro de outro aplicativo, e a chave colada no navegador não aparece aqui. Abra pelo Safari ou Chrome, onde a chave foi colada.';
 return 'Este navegador não tem a chave do envio automático. Ela fica só onde foi colada: use sempre o mesmo navegador, fora da aba privada, e não limpe os dados dele.'}
function blocoChave(){if(!GH)return AINDANAO;const tk=LS.get('ghtoken','');return '<p class="ap-estado '+(tk?'ok':'')+'">'+(tk?AI.check+' Ligado neste aparelho':'Desligado neste aparelho')+'</p>'+(tk?'':'<p class="hint">'+esc(porqueSemChave())+'</p>')+'<details class="mais"'+(tk?'':' open')+'><summary>'+(tk?'Trocar a chave':'Como ligar')+'</summary><p class="hint">Configuração feita uma vez, por quem cuida do site.</p>'
 +'<ol class="passos"><li>No GitHub, crie um <b>token fine-grained</b> com dono <b>'+esc(GH.dono)+'</b>, só para o repositório <b>'+esc(GH.repo)+'</b>, com <b>Contents: Read and write</b>.</li><li>Cole abaixo e toque em <b>Testar e guardar</b>. Se o celular oferecer <b>salvar a senha</b>, aceite: na próxima vez ele preenche sozinho.</li><li>Guarde o token em lugar seguro. Se gerar outro no lugar dele, o antigo para de funcionar em todos os aparelhos.</li></ol>'
 +'<a class="btn alt s" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Abrir página do token</a><form id="tkform" novalidate><input class="escondido" type="text" name="username" autocomplete="username" value="chave-do-painel" readonly tabindex="-1" aria-hidden="true"><div class="fld"><label for="tk">Token</label><input id="tk" name="password" type="password" autocomplete="current-password" value="'+esc(tk)+'" placeholder="github_pat_…"><small class="err" id="tkerr"></small></div><div class="acts"><button class="btn" type="submit">Testar e guardar</button>'+(tk?'<button type="button" class="btn alt danger" data-act="tkdel">Desligar</button>':'')+'</div></form></details>'}
async function gh(path,opt){opt=opt||{};const tk=opt.tk||LS.get('ghtoken','');const r=await fetch('https://api.github.com/repos/'+GH.dono+'/'+GH.repo+path,{method:opt.method||'GET',body:opt.body,cache:'no-store',headers:Object.assign({Accept:'application/vnd.github+json',Authorization:'Bearer '+tk,'X-GitHub-Api-Version':'2022-11-28'},opt.body?{'Content-Type':'application/json'}:{})});
 if(!r.ok){const e=new Error('GitHub '+r.status);e.status=r.status;throw e}return r.status===204?null:r.json()}
const b64=s=>{const b=new TextEncoder().encode(s);let x='';for(let i=0;i<b.length;i+=0x8000)x+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(x)};
async function shaDe(path){try{return (await gh('/contents/'+path+'?ref='+RAMO)).sha}catch(e){if(e.status===404)return null;throw e}}
/* Lê o catálogo que está mesmo no repositório (não a cópia do site, que demora). O repositório é público: se a chave falhar, lê sem ela. */
async function lerSite(){const ler=tk=>fetch('https://api.github.com/repos/'+GH.dono+'/'+GH.repo+'/contents/catalogo.json?ref='+RAMO,{cache:'no-store',headers:Object.assign({Accept:'application/vnd.github.raw+json'},tk?{Authorization:'Bearer '+tk}:{})});
 const tk=LS.get('ghtoken','');let r=await ler(tk);if(!r.ok&&tk)r=await ler('');if(!r.ok){const e=new Error('GitHub '+r.status);e.status=r.status;throw e}return r.json()}
/* Compara o que está no repositório com o que está neste aparelho. Só limpa a lista se não faltar nada; senão, guarda o que falta. */
async function conferirEnvio(){const site=await lerSite();if(!validate(site).ok)throw new Error('catálogo inválido');if(!S.draft)return true;const antes=S.pub;
 S.draft=juntar(LS.get('base',null)||S.pub,S.draft,site);S.pub=site;LS.set('base',site);salvarDraft();
 if(alteracoes().length)return false;concluirEnvio(antes);return true}
async function conferirManual(){const b=$('#pubconf'),m=$('#confmsg');if(b)b.disabled=true;if(m)m.textContent='Conferindo no site…';let t;
 try{if(await conferirEnvio())return toast('Conferi: o site recebeu tudo!','ok');t='Ainda não chegou ao site. Nada foi apagado: as mudanças que faltam continuam nesta lista.';atualizar()}catch(e){t='Não consegui conferir agora. Tente de novo daqui a pouco. Nada foi apagado.'}
 const b2=$('#pubconf'),m2=$('#confmsg');if(b2)b2.disabled=false;if(m2)m2.textContent=t;toast(t,'err')}
async function putArq(path,conteudo64,msg){for(let t=0;t<2;t++){const sha=await shaDe(path);try{return await gh('/contents/'+path,{method:'PUT',body:JSON.stringify(Object.assign({message:msg,content:conteudo64,branch:RAMO},sha?{sha}:{}))})}catch(e){if(e.status!==409||t)throw e}}}
async function publicarDireto(){const bt=$('#pubauto'),msg=$('#pubmsg'),diz=m=>{if(msg)msg.textContent=m};if(!S.draft||!naoPublicado())return;
 const v=validate(S.draft);if(!v.ok)return toast('Algo no catálogo precisa de ajuste: '+v.erros[0],'err');if(bt)bt.disabled=true;
 try{diz('Conferindo o que já está no site…');const site=await lerSite();if(validate(site).ok){const base=LS.get('base',null)||S.pub;S.draft=juntar(base,S.draft,site);S.pub=site;LS.set('base',site);salvarDraft()}
  const ehNova=f=>/^data:image\//.test(f||''),fotos=S.draft.produtos.flatMap(p=>[ehNova(p.foto)?[p,-1]:null].concat((p.fotos||[]).map((f,j)=>ehNova(f)?[p,j]:null)).filter(Boolean));for(let i=0;i<fotos.length;i++){const [p,j]=fotos[i],dado=j<0?p.foto:p.fotos[j],ext=/^data:image\/png/.test(dado)?'png':/^data:image\/webp/.test(dado)?'webp':'jpg',cam='imagens/fotos/'+p.id+'-'+Date.now().toString(36)+(j<0?'':'-'+(j+2))+'.'+ext;
   diz('Enviando foto '+(i+1)+' de '+fotos.length+'…');await putArq(cam,dado.split(',')[1],'Foto: '+p.nome);if(j<0)p.foto=cam;else p.fotos[j]=cam;salvarDraft()}
  diz('Enviando peças e preços…');S.draft.atualizadoEm=hoje();await putArq('catalogo.json',b64(JSON.stringify(S.draft,null,2)+'\n'),'Atualiza a loja pelo painel ('+hoje()+')');
  salvarDraft();diz('Conferindo se chegou…');if(!await conferirEnvio()){const e=new Error('não chegou');e.falta=true;throw e}toast('Conferi: o site recebeu tudo!','ok')}
 catch(e){if(bt)bt.disabled=false;const m=e.falta?'O site ainda não mostrou tudo o que foi enviado. Nada foi apagado: toque de novo para tentar outra vez.':e.status===401?'O GitHub não aceitou a chave: ela venceu, foi apagada ou foi trocada por outra. Ela continua guardada aqui. Peça para quem cuida do site conferir, ou use os outros jeitos abaixo.':e.status===403?'A chave do envio automático ainda não tem permissão para mudar o site (pode estar esperando aprovação). Peça para quem cuida do site conferir, ou use os outros jeitos abaixo.':e.status===404?'Não achei o site no GitHub. Confira a chave do envio automático, ou use os outros jeitos abaixo.':'Não foi possível enviar agora. Confira a internet e tente de novo. Nada foi perdido.';atualizar();diz(m);const x=$('#pubmsg');if(x)x.textContent=m;toast(m,'err')}}
async function testarChave(){const er=$('#tkerr'),b=$('#tkform [type=submit]'),bruto=$('#tk').value.trim(),m=bruto.match(/github_pat_\w{82}(?!\w)/)||bruto.replace(/[\s\u200B-\u200D\uFEFF]/g,'').match(/(github_pat_|gh[a-z]_)\w+/),v=m?m[0]:'';er.textContent='';
 if(!bruto){er.textContent='Cole o token.';return}if(!v){er.textContent='Isto não parece um token do GitHub. Ele começa com github_pat_ e precisa ser copiado inteiro.';return}
 b.disabled=true;er.textContent='Testando…';
 try{await gh('',{tk:v});/* Testa a escrita de verdade: cria um pedacinho solto no repositório (não muda nenhum arquivo do site) */
  await gh('/git/blobs',{tk:v,method:'POST',body:JSON.stringify({content:'teste do painel',encoding:'utf-8'})});await guardarChave(v);er.textContent='';toast('Envio automático ligado neste aparelho!','ok');adm()}
 catch(e){/* A chave que já estava guardada continua como estava */b.disabled=false;er.textContent=e.status===401?'O GitHub não aceitou este token: ele foi copiado incompleto, venceu, foi apagado ou foi trocado por outro. Veja em github.com/settings/personal-access-tokens.':e.status===403||e.status===404?'Este token ainda não consegue alterar o repositório '+GH.dono+'/'+GH.repo+'. Confira: (1) em Repository access, o repositório está escolhido; (2) em Contents, está Read and write; (3) se a organização pede aprovação, aprove em github.com/organizations/'+GH.dono+'/settings/personal-access-token-requests.':'Não foi possível testar agora. Confira a internet e toque de novo.'}}
function baixar(nome,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
async function exportar(bk){if(!bk&&S.draft){try{const r=await fetch('catalogo.json?v='+Date.now(),{cache:'no-store'});const site=await r.json();if(validate(site).ok&&JSON.stringify(site)!==JSON.stringify(S.pub)){S.draft=juntar(LS.get('base',null)||S.pub,S.draft,site);S.pub=site;LS.set('base',site);salvarDraft()}}catch(e){}}const c=S.draft||S.pub,v=validate(c);if(!v.ok)return toast('Algo no catálogo precisa de ajuste: '+v.erros[0],'err');baixar(bk?'copia-ponto-de-luz-'+hoje()+'.json':'catalogo.json',JSON.stringify(bk?{tipo:'backup',geradoEm:hoje(),catalogo:c}:c,null,2));toast(bk?'Cópia guardada na pasta de downloads.':'Arquivo baixado! Agora faça o passo 2.','ok')}
async function enviarArquivo(){const t=JSON.stringify(S.draft||S.pub,null,2),fs=[new File([t],'catalogo.json',{type:'application/json'}),new File([t],'catalogo.txt',{type:'text/plain'})];
 /* Alguns celulares não deixam compartilhar .json; aí vai o mesmo conteúdo em .txt */
 try{const f=navigator.canShare&&fs.find(f=>navigator.canShare({files:[f]}));if(f)await navigator.share({files:[f]});else{baixar('catalogo.json',t);toast('O arquivo foi baixado. Mande o “catalogo.json” pelo WhatsApp para quem cuida do site.')}}catch(e){if(e&&e.name!=='AbortError'){baixar('catalogo.json',t);toast('O arquivo foi baixado. Mande o “catalogo.json” pelo WhatsApp para quem cuida do site.')}}}
function guardarBackup(){return LS.set('backup',{em:new Date().toISOString(),catalogo:S.draft||S.pub})}
function trocarDraft(novo,msg){const antes=S.draft;if(!guardarBackup())return;S.draft=novo;if(!salvarDraft()){S.draft=antes;return}toast(msg,'ok');atualizar()}
async function importar(file){const er=$('#imperr');er.textContent='';try{const j=JSON.parse(await file.text()),c=j&&j.tipo==='backup'?j.catalogo:j,v=validate(c);
 if(!v.ok){er.innerHTML='<b>Este arquivo não serve:</b><ul style="margin-left:18px">'+v.erros.slice(0,8).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';return}
 if(await confirmar('Usar esta cópia no lugar do que está aqui? (O que está aqui agora fica guardado, caso precise voltar.)'))trocarDraft(c,'Cópia recuperada. Confira antes de atualizar a loja.')}catch(e){er.textContent='Este arquivo não é uma cópia da loja.'}}

/* Ícones pequenos usados nos botões */
const ICO={coracao:coracao.replace('<path','<path fill="none"'),brilho:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.6 5 3 7.400 8 8-5 .6-7.400 3-8 8-.6-5-3-7.400-8-8 5-.6 7.400-3 8-8z" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/></svg>',escudo:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.600-3 8-7 10-4-2-7-5.400-7-10V6zM9 12l2.200 2.200L15.500 10" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"/></svg>',caixa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/></svg>',link:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.5L12 3.500l4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',sacola:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
 pin:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
 copia:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
 loja:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
 pix:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l4 4-4 4-4-4zM12 13l4 4-4 4-4-4zM3 12l4-4 4 4-4 4zM13 12l4-4 4 4-4 4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 cartao:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M7 15h4" stroke="currentColor" stroke-width="1.8"/></svg>',
 dinheiro:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'};

/* ===== 9. EVENTOS ===== */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id,v=b.dataset.v;if(b.tagName==='A'&&b.getAttribute('href')==='#')e.preventDefault();
 switch(a){case'close':closeModal();break;
 case'fav':S.favs=S.favs.includes(id)?S.favs.filter(x=>x!==id):[...S.favs,id];LS.set('favs',S.favs);if(S.f.fav)rLoja();$('#nfav').textContent=S.favs.length;$('#nfav').hidden=!S.favs.length;document.querySelectorAll('.fav[data-id="'+id+'"]').forEach(x=>{const f=S.favs.includes(id);x.setAttribute('aria-pressed',f)});break;
 case'favs':if(S.ficha){sairDoProduto();S.f.fav=false}S.f.fav=!S.f.fav;rFiltros();rLoja();$('#produtos').scrollIntoView();break;
 case'cart':abrirGaveta('itens');break;case'fechagv':fecharPainel('gaveta');break;case'menu':abrirPainel('menu');setTimeout(()=>{const x=$('#menu .x');if(x)x.focus()},30);break;case'fechamenu':fecharPainel('menu');break;
 case'det':abrirProduto(id);break;case'voltarprod':voltarDoProduto();break;case'fifoto':trocarFoto(+v);break;case'zoom':ampliarFoto();break;case'fimais':mudarQtdFicha(1);break;case'fimenos':mudarQtdFicha(-1);break;case'addficha':if(!faltaTam(id))adicionar(id,b,S.qtdF,S.tamF);break;case'comprar':comprarAgora(id);break;case'duvida':duvida(id);break;case'add':adicionar(id,b);break;case'consultar':consultar(id);break;case'avise':avise(id);break;case'sharewa':indicarWa(id);break;case'share':compartilhar(id);break;
 case'cat':escolherCat(v,true);break;case'col':escolherColecao(v);break;case'irprod':$('#produtos').scrollIntoView({behavior:'smooth'});break;case'catir':{S.f.cat=v;S.f.col='';if(location.hash!=='#admin')trocaEndereco(enderecoVitrine());rNav();rFiltros();rLoja();break}case'vermais':verMais();break;
 case'ofant':case'ofprox':{const t=$('#oftrilho');t.scrollBy({left:(a==='ofprox'?1:-1)*t.clientWidth*.8,behavior:'smooth'});break}
 
 case'irwa':abrirLink(waLink());break;case'copiaend':copiarTexto(enderecoRetirada(cat().config),'Endereço copiado!');break;
 case'limpar':{const c=S.f.cat;S.f=limpo();$('#q').value='';if(location.hash!=='#admin')trocaEndereco(enderecoVitrine());if(c)rVitrine();else{rNav();rFiltros();rLoja()}break}
 case'mais':setQtd(id,1);break;case'menos':setQtd(id,-1);break;case'rm':setQtd(id,-999);break;
 case'cupom':{const k=(cat().cupons||[]).find(x=>norm(x.codigo)===norm($('#cup').value));if(!$('#cup').value.trim()){S.cupom=null}else if(!k){S.cupom=null;rGaveta();toast('Cupom não encontrado.','err');break}else S.cupom=k;S.num=null;rGaveta();break}
 case'next':avancar();break;case'back':voltar();break;case'zap':enviar();break;case'copiar':copiarTexto(mensagem(cat().config,T(),S.co,S.cupom,S.num),'Resumo copiado! Cole no WhatsApp quando quiser.');break;
 case'esqueci':esqueci();break;
 case'novasenha':LS.del('senha');gate();break;
 case'fmodal':closeModal();if(!S.adm)gate();break;
 case'limparsacola':S.cart=[];S.cupom=null;S.num=null;S.enviado=false;LS.set('cart',S.cart);rLoja();fecharPainel('gaveta');toast('Obrigada pela compra!','ok');break;case'refazer':refazer(id);break;
 case'hidewa':LS.set('wahide',true);rLoja();break;case'showwa':LS.set('wahide',false);rLoja();break;
 /* painel */
 case'sair':sair();break;case'prevon':S.prev=true;atualizar();scrollTo(0,0);break;case'admback':S.prev=false;if(!S.adm){location.hash='#admin';break}atualizar();break;
 case'irsec':irSecao(v);break;case'salvarloja':salvarLoja();break;case'aba':irAba(v);break;case'irchave':fecharAlt(true);irAba('ajustes');setTimeout(()=>{const t=$('#tk');if(t)t.focus()},80);break;case'topo':{const r=S.adm&&!$('#adm').hidden?$('#adm'):window;r.scrollTo({top:0,behavior:'smooth'});break}
 case'alt':abrirAlt();break;case'fechalt':fecharAlt();break;case'desfazer':desfazer(v);if(S.altOpen){const el=$('#altp');if(el)el.innerHTML=altHTML()}break;
 case'pubmanualok':conferirManual();break;
 case'amarca':S.am=v;adm();break;
 case'editar':dlgEditar(id);break;case'promo':dlgPromo(id);break;
 
 case'sofalta':S.soFalta=!S.soFalta;adm();break;case'ftrm':fts().splice(+v,1);S.dirty=true;rFts();break;case'ftcapa':{const l=fts();l.unshift(l.splice(+v,1)[0]);S.dirty=true;rFts();break}
 case'nvcat':S.nv.cat=v;document.querySelectorAll('#novoform .mb.cat').forEach(x=>{x.classList.toggle('on',x.dataset.v===v);x.setAttribute('aria-pressed',x.dataset.v===v)});$('#nverr_cat').textContent='';S.dirty=true;break;
 case'pct':{const n=toCents($('#pn').value);if(isNaN(n)){$('#pnerr').textContent='Digite primeiro o preço normal.';$('#pn').focus();break}$('#pp').value=fromCents(Math.round(n*(100-(+v))/100));$('#pp').focus();break}
 case'tirapromo':mudarProduto(id,p=>{if(p.precoAntigoCentavos)p.precoCentavos=p.precoAntigoCentavos;delete p.precoAntigoCentavos},'Peça saiu da promoção.');break;
 case'estoque':{let novo;mudarProduto(id,p=>{p.emEstoque=!p.emEstoque;novo=p.emEstoque},null);toast(novo?'Marcada como disponível!':'Marcada como esgotada!','ok');break}
 case'del':{const p=(S.draft||S.pub).produtos.find(x=>x.id===id);if(!p||!await confirmar('Apagar “'+p.nome+'” da loja?'))break;ensureDraft();guardarBackup();const antes=S.draft.produtos.slice();S.draft.produtos=antes.filter(x=>x.id!==id);if(salvarDraft()){toast('Peça apagada.','ok');atualizar()}else S.draft.produtos=antes;break}
 case'addcup':{ensureDraft();S.draft.cupons=[...lerCup(),{codigo:'NOVO10',tipo:'percentual',valor:10,minimoCentavos:0,validade:'',ativo:false}];salvarDraft();S.dirty=false;adm();break}
 case'rmcup':{if(!await confirmar('Apagar este cupom?'))break;ensureDraft();const l=lerCup();l.splice(+b.dataset.i,1);S.draft.cupons=l;salvarDraft();S.dirty=false;adm();break}
 case'exp':exportar(false);break;case'expbkp':exportar(true);break;case'sharefile':enviarArquivo();break;case'pubauto':publicarDireto();break;
 case'tkdel':if(await confirmar('Desligar o envio automático neste aparelho?')){await desligarChave();adm()}break;
 case'bkprestore':{const k=LS.get('backup',null);if(k&&await confirmar('Voltar como estava em '+new Date(k.em).toLocaleDateString('pt-BR')+'?'))trocarDraft(k.catalogo,'Pronto, voltou como estava.');break}
 case'descartar':if(await confirmar('Desfazer todas as mudanças que ainda não foram para o site?')){LS.del('draft');LS.del('base');S.draft=null;toast('Mudanças desfeitas. Está igual ao site.','ok');atualizar()}break}});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='q'){sairDoProduto();S.f.q=t.value;rFiltros();rLoja();if(t.value&&window.scrollY<($('#produtos').offsetTop-160))$('#produtos').scrollIntoView({behavior:'smooth'})}
 else if(t.closest('#coform')&&t.name){if(t.name==='cep'){const d=t.value.replace(/\D/g,'').slice(0,8);t.value=d.length>5?d.slice(0,5)+'-'+d.slice(5):d;S.co.cep=t.value;if(d.length===8)viaCep(d)}else if(t.type!=='radio')S.co[t.name]=t.value;if(S.step==='resumo')S.num=null}
 else if(t.id==='ap'){S.aq=t.value;rListaAdm()}
 else if(t.id==='apr'){S.pq=t.value;rPromoAdm()}
  else if(t.closest('#novoform'))S.dirty=true});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.id==='fbanho'||t.id==='fpedra'){S.f[t.id.slice(1)]=t.selectedIndex?t.value:'';rFiltros();rLoja()}else if(t.name==='fitam'){S.tamF=t.value;$('#fi-tamerr').textContent=''}else if(t.id==='ford'){S.f.ord=t.value;rFiltros();rLoja()}else if(t.dataset.tg){S.f[t.dataset.tg]=t.checked;rFiltros();rLoja()}
 else if(t.closest('#coform')&&t.type==='radio'){S.co[t.name]=t.value;rGaveta();const f=document.querySelector('#coform input[name='+t.name+'][value="'+t.value+'"]');if(f)f.focus();if(t.name==='modo'&&t.value==='Entrega'){const c=$('#c_cep');if(c&&!c.value)c.focus()}}
 else if(t.id==='c_lembrar'){S.lembrar=t.checked;if(!t.checked){LS.del('cliente');LS.set('lembrar',false)}}
 else if(t.dataset.ftin!=null&&t.files.length){const l=fts();for(const f of t.files){if(l.length>=FMAX){toast('Limite de '+FMAX+' fotos por peça.','err');break}try{l.push(await comprimir(f));S.dirty=true}catch(x){toast(x.message,'err')}}t.value='';rFts()}
 else if(t.id==='impf'&&t.files[0]){importar(t.files[0]);t.value=''}
 else if(t.dataset.est){const id=t.dataset.est,v=t.checked;mudarProduto(id,p=>{p.emEstoque=v},v?'Marcada como disponível.':'Marcada como esgotada.')}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,id=f.id;
 if(id==='coform')avancar();
 else if(id==='gateform'){enviarGate()}
 else if(f.classList.contains('pform-i'))salvarPrecoInline(f);else if(id==='novoform')salvarNovo();else if(id==='promoform')salvarPromo(f);else if(id==='tkform')testarChave();
 else if(id==='pform')salvarProd();else if(id==='gform')salvarCfg();
 else if(id==='cupform'){const l=lerCup();ensureDraft();const antes=S.draft.cupons,t=clone(S.draft);t.cupons=l;const v=validate(t);if(!v.ok)return toast(v.erros.find(x=>/^Cupom/.test(x))||v.erros[0],'err');S.draft.cupons=l;if(salvarDraft()){S.dirty=false;toast('Cupons salvos!','ok');atualizar()}else S.draft.cupons=antes}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#modal').hidden)closeModal();else if(S.altOpen)fecharAlt();else if(!$('#gaveta').hidden)fecharPainel('gaveta');else if(!$('#menu').hidden)fecharPainel('menu');else if(S.prev){S.prev=false;atualizar()}}
 if(e.key==='Tab'){const r=!$('#modal').hidden?$('#modal'):S.altOpen&&$('#altp')?$('#altp'):!$('#gaveta').hidden?$('#gaveta'):!$('#menu').hidden?$('#menu'):(S.adm&&!$('#adm').hidden?$('#adm'):null);if(!r)return;const f=[...r.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not(.escondido),select,textarea,summary,label.btn')].filter(x=>x.offsetParent);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
document.addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
/* Arrastar o banner e as fotos do produto com o dedo */
let tx0=null,txF=false;document.addEventListener('touchstart',e=>{txF=!!e.target.closest('.fi-palco');if(txF||e.target.closest('#hero .car'))tx0=e.touches[0].clientX},{passive:true});
document.addEventListener('touchend',e=>{if(tx0==null)return;const dx=e.changedTouches[0].clientX-tx0;tx0=null;if(Math.abs(dx)>45){if(txF)passarFoto(dx<0?1:-1);else carIr(carI+(dx<0?1:-1))}},{passive:true});
window.addEventListener('beforeunload',e=>{if(S.dirty){e.preventDefault();e.returnValue=''}});
window.addEventListener('hashchange',rota);
window.addEventListener('scroll',()=>{document.body.classList.toggle('rolou',scrollY>40);const t=$('#topo');if(t)t.classList.toggle('on',scrollY>700)},{passive:true});
/* No painel, o botão de voltar ao topo aparece quando a página desce */
document.addEventListener('scroll',e=>{if(e.target&&e.target.id==='adm'){const b=$('#adm .ap-topo');if(b)b.classList.toggle('on',e.target.scrollTop>500)}},{passive:true,capture:true});
function rota(){let h='';try{h=decodeURIComponent(location.hash)}catch(e){}if(h==='#admin'){fecharProduto();S.adm?atualizar():gate()}else if(h.indexOf('#produto-')===0){if(S.ficha!==h.slice(9))mostrarProduto(h.slice(9))}
 else{fecharProduto(true);const k=h.indexOf('#categoria-')===0?h.slice(11):'';if((k===''||TEMAS[k])&&k!==S.f.cat){S.f.cat=k;rVitrine()}}}

/* A primeira versão do painel dizia "Loja atualizada" sem conferir e limpava a lista. Roda uma vez por aparelho:
   traz de volta o que ficou guardado e não está no site, para a loja revisar e enviar. Não apaga as cópias antigas. */
async function recuperar(){const e=LS.get('enviado',null),k=LS.get('backup',null),bom=c=>c&&validate(c).ok,cat=e&&!e.ok&&bom(e.cat)?e.cat:null,bk=k&&bom(k.catalogo)?k.catalogo:null;
 if(!cat&&!bk){LS.set('recuperado',1);return}
 let ini;try{const r=await fetch('catalogo-inicial.json',{cache:'no-store'});ini=await r.json();if(!r.ok||!bom(ini))return}catch(x){return}
 let novo=clone(S.pub);if(bk)novo=juntar(ini,bk,novo);if(cat)novo=juntar(ini,cat,novo);
 if(S.draft)novo=juntar(LS.get('base',null)||cat||S.pub,S.draft,novo);
 const antes=S.draft,n0=antes?alteracoes().length:0;S.draft=novo;const n=alteracoes().length;
 if(n&&!salvarDraft())return;/* sem espaço para gravar: mostra agora e tenta de novo na próxima vez */
 LS.set('base',S.pub);LS.set('recuperado',1);if(n>n0||cat&&n)S.recup=n}

/* ===== 10. INICIALIZAÇÃO ===== */
(async()=>{const chave=devolverChave();S.pub=await carregarPublicado();await chave;{const e=LS.get('enviado',null);/* Logo depois de enviar, o site pode demorar a mostrar a mudança: usa a cópia enviada só se o site ainda está exatamente como era antes do envio. Se o site já tem algo diferente (envio de outro aparelho), vale o site. */
 if(e&&e.ok&&e.cat&&e.antes&&Date.now()-e.em<15*60e3&&JSON.stringify(S.pub)===e.antes&&validate(e.cat).ok)S.pub=e.cat}
 const d=LS.get('draft',null);if(d&&Array.isArray(d.produtos)&&d.config)S.draft=d;else if(d)toast('As mudanças guardadas neste aparelho estavam com defeito e foram ignoradas.','err');
 if(!RESERVA&&!LS.get('recuperado',0))await recuperar();
 if(S.draft){let base=LS.get('base',null);const e=LS.get('enviado',null);if(!base&&e&&e.cat)base=e.cat;
  if(base&&base.produtos&&JSON.stringify(base)!==JSON.stringify(S.pub)){LS.set('backup',{em:new Date().toISOString(),catalogo:clone(S.draft)});S.draft=juntar(base,S.draft,S.pub);LS.set('draft',S.draft)}
  LS.set('base',S.pub)}
 if(S.draft&&!naoPublicado()){S.draft=null;LS.del('draft');LS.del('base')}
 try{S.adm=sessionStorage.getItem('pdl:adm')==='1'||(LS.get('adm',0)===1&&location.hash==='#admin')}catch(e){}
 const ids=new Set(S.pub.produtos.concat(S.draft?S.draft.produtos:[]).map(p=>p.id));S.cart=S.cart.filter(i=>ids.has(i.id)&&Number.isInteger(i.qtd)&&i.qtd>0&&i.qtd<=99);S.favs=S.favs.filter(x=>ids.has(x));
 const h=decodeURIComponent(location.hash);if(h.indexOf('#categoria-')===0&&TEMAS[h.slice(11)])S.f.cat=h.slice(11);
 document.body.classList.add('iniciado');atualizar();if(h.indexOf('#categoria-')!==0&&h.length>1&&h!=='#grade')rota()})();
