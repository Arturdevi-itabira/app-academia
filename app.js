/* Ficha de treino: dados no IndexedDB (com localStorage só como reserva). */
var COL=["#e4572e","#2e86ab","#3f9b68","#d99a00","#8a5cc2","#c2477f"];
var DN=["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
function X(a){return a.map(function(r){return{id:r[0],n:r[1],s:r[2],r:r[3],d:r[4]||""}})}
var DEF={week:["a","b",null,"c","d",null,null],ses:[
{id:"a",t:"Peito e tríceps",c:COL[0],ex:X([["seg0","Supino inclinado com halteres",4,"6–10","Principal do dia. Desça até sentir o peito esticar."],["seg1","Supino reto (barra ou máquina)",3,"6–10"],["seg2","Crucifixo no cabo ou peck deck",3,"10–15","Foque no alongamento no início do movimento."],["seg3","Tríceps francês (cabo ou haltere)",3,"10–12","Braço acima da cabeça trabalha a cabeça longa."],["seg4","Tríceps na polia (corda)",3,"10–15"]])},
{id:"b",t:"Costas e bíceps",c:COL[1],ex:X([["ter0","Puxada na frente",4,"8–12"],["ter1","Remada com peito apoiado",3,"6–10","Sem balançar o tronco."],["ter2","Remada no cabo sentado",3,"8–12"],["ter3","Pullover no cabo",3,"10–15","Costas bem alongadas na subida."],["ter4","Rosca inclinada com halteres",3,"8–12","Banco inclinado alonga o bíceps."],["ter5","Rosca martelo",3,"10–12"]])},
{id:"c",t:"Perna",c:COL[2],ex:X([["qui0","Agachamento (livre ou hack)",4,"6–10","Use amplitude completa."],["qui1","Leg press",3,"10–15"],["qui2","Stiff ou RDL",3,"8–10","Posteriores alongados na descida."],["qui3","Mesa flexora",3,"10–15"],["qui4","Cadeira extensora",3,"10–15"],["qui5","Panturrilha",4,"10–15","Pausa de 1 s embaixo, no alongamento."]])},
{id:"d",t:"Ombro",c:COL[3],ex:X([["sex0","Desenvolvimento (halteres ou máquina)",3,"6–10"],["sex1","Elevação lateral no cabo",4,"10–20","Tensão constante, sem impulso."],["sex2","Elevação lateral com halteres",3,"12–20"],["sex3","Crucifixo inverso ou face pull",4,"12–20","Deltoide posterior, que peito e costas pouco pegam."],["sex4","Encolhimento",3,"10–15"]])}
]};
function clone(o){return JSON.parse(JSON.stringify(o))}
function q(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;")}

/* ---------- IndexedDB ---------- */
var DB=null;
function abrir(){return new Promise(function(res){
  if(!window.indexedDB)return res(null);
  try{
    var r=indexedDB.open("treino-db",1);
    r.onupgradeneeded=function(){r.result.createObjectStore("kv")};
    r.onsuccess=function(){res(r.result)};
    r.onerror=r.onblocked=function(){res(null)};
  }catch(e){res(null)}
})}
function ler(k){return new Promise(function(res){
  if(!DB){try{var v=localStorage.getItem("treino:"+k);return res(v?JSON.parse(v):undefined)}catch(e){return res(undefined)}}
  try{
    var rq=DB.transaction("kv").objectStore("kv").get(k);
    rq.onsuccess=function(){res(rq.result)};
    rq.onerror=function(){res(undefined)};
  }catch(e){res(undefined)}
})}
function gravar(k,v){return new Promise(function(res){
  if(!DB){try{localStorage.setItem("treino:"+k,JSON.stringify(v))}catch(e){}return res()}
  try{
    var t=DB.transaction("kv","readwrite");
    t.objectStore("kv").put(v,k);
    t.oncomplete=function(){res()};
    t.onerror=t.onabort=function(){res()};
  }catch(e){res()}
})}

/* ---------- Estado ---------- */
var P=clone(DEF),S={done:{},log:{},t0:{}},H=[],W=[],CFG={alert:"both"},wkg="",wmsg="",wdt=hoje(),ultimo=null,mode="t",sel=(new Date().getDay()+6)%7,arm=false,pend=null,hx=null,flash="",ab={},showWeek=false;
function sP(){gravar("plano",P)}
function sS(){gravar("estado",S)}
function sH(){gravar("hist",H)}
function sW(){gravar("peso",W)}
function sCFG(){gravar("cfg",CFG)}
function ses(id){for(var i=0;i<P.ses.length;i++)if(P.ses[i].id==id)return P.ses[i];return null}
var app=document.getElementById("app");
function hoje(){var n=new Date();return n.getFullYear()+"-"+("0"+(n.getMonth()+1)).slice(-2)+"-"+("0"+n.getDate()).slice(-2)}
function fmtD(d){var p=d.split("-");return p[2]+"/"+p[1]+"/"+p[0]}
function num(s){var n=parseFloat(String(s).replace(",","."));return isNaN(n)?null:n}
function txtSet(a){return (a.k?a.k+" kg":"? kg")+(a.r?" × "+a.r:"")}
function ultimoReg(id){for(var i=H.length-1;i>=0;i--)for(var j=0;j<H[i].ex.length;j++)if(H[i].ex[j].id==id&&H[i].ex[j].sets.length)return{d:H[i].d,sets:H[i].ex[j].sets};return null}
function maxSet(sets){var b=null;sets.forEach(function(a){var k=num(a.k);if(k===null)return;var r=num(a.r)||0;if(!b||k>b.k||(k==b.k&&r>b.r))b={k:k,r:r}});return b}
var LIM=6*3600e3;
function hhmm(ms){return new Date(ms).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}
function fmtDur(m){return m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+("0"+m%60).slice(-2)+" min":"")}
function marcaInicio(s){S.t0=S.t0||{};var t=S.t0[s.id];if(!t||Date.now()-t>LIM)S.t0[s.id]=Date.now()}
function iniciado(s){var t=S.t0&&S.t0[s.id];return t&&Date.now()-t<=LIM?t:0}
function progTxt(s){var f=0,n=0;s.ex.forEach(function(x){if(S.done[x.id])f++;n+=Number(x.s)||0});var t=iniciado(s);return f+"/"+s.ex.length+" exercícios concluídos · "+n+" séries"+(t?" · iniciado às "+hhmm(t):"")}
function setLog(id,i,c,v){var L=S.log[id]=S.log[id]||[];while(L.length<=i)L.push({k:"",r:""});L[i][c]=v}

/* ---------- Gesto: arrastar 2x para baixo para revelar a barra da semana ---------- */
var swY0=0,swCnt=0,swTm=0,swLastDir=0;
document.addEventListener("touchstart",function(e){
  if(mode!="t"||e.touches.length!==1||dg)return;
  swY0=e.touches[0].clientY;
},{passive:true});
document.addEventListener("touchend",function(e){
  if(mode!="t"||!swY0||dg)return;
  var y1=e.changedTouches[0].clientY,dy=y1-swY0;
  swY0=0;
  if(Math.abs(dy)<45)return; // ignora toques curtos
  var dir=dy>0?1:-1; // 1 = arrastou dedo para baixo, -1 = arrastou dedo para cima
  if(dir===swLastDir){swCnt++}else{swCnt=1;swLastDir=dir}
  clearTimeout(swTm);
  swTm=setTimeout(function(){swCnt=0;swLastDir=0},1500);
  if(swCnt>=2){
    swCnt=0;swLastDir=0;
    if(dir===1&&!showWeek){showWeek=true;draw()}
    else if(dir===-1&&showWeek){showWeek=false;draw()}
  }
},{passive:true});

/* ---------- Telas ---------- */
function vT(){
  var h="";
  if(showWeek){
    h+='<div class="week" role="group" aria-label="Dias da semana">';
    for(var i=0;i<7;i++){var s=ses(P.week[i]);h+='<button class="day" style="--c:'+(s?s.c:"#7a7e88")+'" aria-pressed="'+(i==sel)+'" data-day="'+i+'"><b>'+DN[i]+'</b><span>'+(s?q(s.t.split(" ")[0]):"Folga")+'</span></button>'}
    h+='</div>';
  }
  var s=ses(P.week[sel]);
  if(!s){h+='<div class="head" style="--c:#7a7e88"><h2>Folga</h2><p>Sem treino neste dia. Para mudar, use a aba Editar.</p></div>';return h}
  h+='<div class="head" style="--c:'+s.c+'"><h2>'+q(s.t)+'</h2><p>'+progTxt(s)+'</p></div>';
  if(flash){h+='<p class="ok" role="status">'+q(flash)+'</p>';flash=""}
  if(!s.ex.length)h+='<p class="prog">Nenhum exercício ainda. Adicione na aba Editar.</p>';
  s.ex.forEach(function(x){
    var n=Number(x.s)||0,L=S.log[x.id]||[],u=ultimoReg(x.id),f=0,rows="",on=S.done[x.id]===true,id=q(x.id);
    for(var i=0;i<n;i++){var a=L[i]||{k:"",r:""},us=u&&u.sets[i];if(a.k||a.r)f++;
      rows+='<div class="sr"><span>Série '+(i+1)+'</span><input data-k="'+id+'" data-i="'+i+'" inputmode="decimal" placeholder="'+q(us&&us.k||"0")+'" value="'+q(a.k)+'" aria-label="Carga da série '+(i+1)+' em kg"><span class="u">kg</span><input data-r="'+id+'" data-i="'+i+'" inputmode="numeric" placeholder="'+q(us&&us.r||x.r)+'" value="'+q(a.r)+'" aria-label="Repetições da série '+(i+1)+'"><span class="u">reps</span></div>'}
    h+='<div class="ex'+(on?' done':'')+'" style="--c:'+s.c+'" data-xid="'+id+'"><input type="checkbox" id="c_'+id+'" data-id="'+id+'"'+(on?' checked':'')+' aria-label="Concluído"><div class="t"><label class="n" for="c_'+id+'">'+q(x.n)+'</label>'+(x.d?'<div class="d">'+q(x.d)+'</div>':'')+
      (u?'<div class="lst">Último treino ('+fmtD(u.d)+'): '+q(u.sets.map(txtSet).join(" · "))+'</div>':'')+
      (n?'<details data-ex="'+id+'" data-n="'+n+'"'+(ab[x.id]?' open':'')+'><summary>Séries <span>('+f+'/'+n+')</span></summary>'+rows+'</details>':'')+
      '</div><div class="s">'+n+'×'+q(x.r)+'</div><button class="hd" data-x="'+id+'" aria-label="Reordenar '+q(x.n)+': arraste, ou use as setas para cima e para baixo"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>'});
  h+='<button class="btn pri big" data-a="fin">Concluir Treino</button><p class="prog">Abra "Séries" para anotar carga e repetições de cada série. Ao concluir, o treino vai para o Histórico, as marcações são desmarcadas e as cargas ficam preenchidas como referência. Tudo fica salvo neste aparelho.</p>';
  return h}
function listaEx(){var m={},o=[];P.ses.forEach(function(s){s.ex.forEach(function(x){if(!m[x.id]){m[x.id]=1;o.push({id:x.id,n:x.n,g:s.t})}})});
  H.forEach(function(e){e.ex.forEach(function(x){if(!m[x.id]){m[x.id]=1;o.push({id:x.id,n:x.n,g:"Removidos"})}})});return o}
function fmtKg(n){return String(Math.round(n*10)/10).replace(".",",")}
function vPeso(){
  var h='<div class="sec">Peso corporal</div><div class="card"><div class="wrow"><input class="in" id="wkg" inputmode="decimal" placeholder="Ex.: 62,5" value="'+q(wkg)+'" aria-label="Peso corporal em kg"><span class="u">kg</span><input class="in" type="date" id="wdt" value="'+q(wdt)+'" max="'+hoje()+'" aria-label="Data da pesagem"><button class="btn pri" data-a="wsave">Salvar</button></div>';
  if(wmsg){h+='<p class="prog">'+q(wmsg)+'</p>';wmsg=""}
  if(W.length){h+='<ul class="hl">';
    for(var i=W.length-1;i>=Math.max(0,W.length-10);i--){
      var e=W[i],pv=W[i-1],df=pv?num(e.k)-num(pv.k):null,tx="";
      if(df!==null)tx=Math.abs(df)<0.05?"=":(df>0?"+":"−")+fmtKg(Math.abs(df));
      h+='<li><span>'+fmtD(e.d)+'</span><span><b>'+q(e.k)+' kg</b><span class="tr">'+tx+'</span><button class="ib" data-a="wdel" data-d="'+e.d+'" aria-label="Excluir pesagem de '+fmtD(e.d)+'">✕</button></span></li>'}
    h+='</ul>'}
  else h+='<p class="prog">Nenhuma pesagem ainda.</p>';
  return h+'</div>'}
function vRec(){
  if(!H.length)return "";
  var h='<div class="sec">Últimos treinos</div><div class="card"><ul class="hl" style="margin:0">';
  H.slice(-10).reverse().forEach(function(e){h+='<li><span>'+fmtD(e.d)+' · '+q(e.t)+'</span><span><b>'+(e.dur?fmtDur(e.dur):"—")+'</b></span></li>'});
  return h+'</ul></div>'}
function limpaPeso(w){
  if(!Array.isArray(w))return [];
  var m={};
  w.forEach(function(e){if(e&&typeof e.d=="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.d)){var n=num(e.k);if(n!==null&&n>0&&n<500)m[e.d]=fmtKg(n)}});
  return Object.keys(m).sort().map(function(d){return{d:d,k:m[d]}})}
function vH(){
  var o=listaEx();if(!hx||!o.some(function(x){return x.id==hx}))hx=o.length?o[0].id:null;
  var h=vPeso()+vRec()+'<div class="sec">Evolução por exercício</div><div class="card"><select data-hx="1" aria-label="Exercício">';
  o.forEach(function(x){h+='<option value="'+q(x.id)+'"'+(x.id==hx?' selected':'')+'>'+q(x.n)+' ('+q(x.g)+')</option>'});
  h+='</select>';
  var itens=[],prev=null;
  H.forEach(function(e){e.ex.forEach(function(x){if(x.id!=hx)return;var m=maxSet(x.sets);if(!m)return;itens.push({d:e.d,m:m,t:prev===null?"":(m.k>prev?"▲":m.k<prev?"▼":"=")});prev=m.k})});
  if(!itens.length)h+='<p class="prog">Ainda não há registros deste exercício. Conclua um treino com cargas anotadas para começar.</p>';
  else{h+='<p class="prog">Maior carga de cada treino, do mais recente ao mais antigo.</p><ul class="hl">';
    itens.reverse().forEach(function(i){h+='<li><span>'+fmtD(i.d)+'</span><span><b>'+String(i.m.k).replace(".",",")+' kg</b>'+(i.m.r?' × '+i.m.r:'')+'<span class="tr '+(i.t=="▲"?"up":i.t=="▼"?"dw":"")+'">'+i.t+'</span></span></li>'});h+='</ul>'}
  return h+'</div>'}
/* ---------- Calendário ---------- */
var cm={y:new Date().getFullYear(),m:new Date().getMonth()},cd=hoje(),armH=null;
function chave(y,m,d){return y+"-"+("0"+(m+1)).slice(-2)+"-"+("0"+d).slice(-2)}
function dsem(k){var p=k.split("-");return (new Date(+p[0],+p[1]-1,+p[2]).getDay()+6)%7}
function corSes(id){var s=ses(id);return s?s.c:"#7a7e88"}
function vC(){
  var hj=hoje(),y=cm.y,m=cm.m,ini=new Date(y,m,1).getDay(),nd=new Date(y,m+1,0).getDate(),cont=0,dias={};
  var tit0=new Date(y,m,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"}),tit=tit0.charAt(0).toUpperCase()+tit0.slice(1);
  H.forEach(function(e){(dias[e.d]=dias[e.d]||[]).push(e)});
  var h='<div class="cal-h"><button class="ib" data-cal="prev" aria-label="Mês anterior">‹</button><b>'+q(tit)+'</b><button class="ib" data-cal="next" aria-label="Próximo mês">›</button></div><div class="cal">';
  ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].forEach(function(n){h+='<div class="wd">'+n+'</div>'});
  for(var i=0;i<ini;i++)h+='<div></div>';
  for(var d=1;d<=nd;d++){
    var k=chave(y,m,d),es=dias[k]||[],sp=ses(P.week[dsem(k)]),dots="";
    if(es.length)cont++;
    es.forEach(function(e){dots+='<span class="dot" style="--c:'+corSes(e.sid)+'"></span>'});
    if(sp&&k>=hj&&!es.some(function(e){return e.sid==sp.id}))dots+='<span class="dot pl" style="--c:'+sp.c+'"></span>';
    h+='<button class="cd'+(k==hj?' today':'')+'" data-cd="'+k+'" aria-pressed="'+(k==cd)+'" aria-label="'+d+' de '+q(tit)+(es.length?', treino feito':'')+'">'+d+'<span class="dots">'+dots+'</span></button>';
  }
  return h+'</div><p class="prog">'+cont+(cont==1?' dia treinado':' dias treinados')+' neste mês. Bolinha cheia: treino feito. Aro: treino previsto pela rotina semanal. Toque num dia para ver os detalhes e deslize para os lados para trocar de dia.</p><button class="btn" data-cal="today">Ir para hoje</button>'}

/* ---------- Painel do dia ---------- */
var shEl=document.getElementById("sheet"),shT=document.getElementById("shtrack"),shBase=null,shTm=0,shSkip=false;
function addDias(k,n){var p=k.split("-"),dt=new Date(+p[0],+p[1]-1,+p[2]+n);return chave(dt.getFullYear(),dt.getMonth(),dt.getDate())}
function cardDia(k){
  var p=k.split("-"),dt=new Date(+p[0],+p[1]-1,+p[2]),w=dsem(k),hj=hoje(),es=H.filter(function(e){return e.d==k}),sp=ses(P.week[w]),pk="";
  W.forEach(function(e){if(e.d==k)pk=e.k});
  var wd=dt.toLocaleDateString("pt-BR",{weekday:"long"}),mes=dt.toLocaleDateString("pt-BR",{month:"long"});
  var h='<article class="shc" data-k="'+k+'" aria-label="'+fmtD(k)+'"><header><span class="shn">'+(+p[2])+'</span><span class="shw">'+wd+'<small>'+mes+' de '+p[0]+(k==hj?' · hoje':'')+'</small></span><button class="sh-x" data-sh="close" aria-label="Fechar">✕</button></header><div class="shb">';
  es.forEach(function(e){var key=e.d+"|"+e.sid;
    h+='<section class="cdv" style="--c:'+corSes(e.sid)+'"><b>'+q(e.t)+'</b><div class="chips">'+(e.dur?'<span class="chip">Duração: '+fmtDur(e.dur)+'</span>':'<span class="chip mu">Duração não registrada</span>')+(e.ini?'<span class="chip">Início: '+hhmm(e.ini)+'</span>':'')+'</div>';
    e.ex.forEach(function(x){h+='<div class="d"><b>'+q(x.n)+'</b>'+(x.sets.length?': '+q(x.sets.map(txtSet).join(" · ")):"")+'</div>'});
    h+='<button class="btn dg" data-a="delh" data-d="'+e.d+'" data-sid="'+q(e.sid)+'">'+(armH==key?'Toque de novo para excluir':'Excluir registro')+'</button></section>'});
  if(pk)h+='<div class="chips"><span class="chip">Peso corporal: '+q(pk)+' kg</span></div>';
  if(!es.length){
    if(sp)h+='<p class="prog" style="margin:8px 0 0">'+(k>=hj?'Previsto: ':'Sem registro. Rotina do dia: ')+'<b>'+q(sp.t)+'</b>.</p>'+(k>=hj?'<button class="btn" data-a="goto" data-wd="'+w+'">Ver treino</button>':'');
    else h+='<p class="prog" style="margin:8px 0 0">'+(k>=hj?'Folga prevista.':'Sem registro neste dia.')+'</p>';
  }
  return h+'</div></article>'}
function shRender(){var h="";for(var i=-60;i<=60;i++)h+=cardDia(addDias(shBase,i));shT.innerHTML=h}
function shCenter(k){
  var c=[].slice.call(shT.children).filter(function(x){return x.dataset.k==k})[0];if(!c)return;
  shSkip=true;shT.scrollLeft=c.offsetLeft-(shT.clientWidth-c.offsetWidth)/2;setTimeout(function(){shSkip=false},250)}
function shKeep(){var sl=shT.scrollLeft;shSkip=true;shRender();shT.scrollLeft=sl;setTimeout(function(){shSkip=false},250)}
function shVis(){
  var c=app.querySelector('.cd[aria-pressed="true"]');if(!c)return;
  var lim=shT.getBoundingClientRect().top-8,r=c.getBoundingClientRect();
  if(r.bottom>lim)window.scrollBy({top:r.bottom-lim+6,behavior:"smooth"});else if(r.top<50)window.scrollBy({top:r.top-50,behavior:"smooth"})}
function shOpen(k){
  shBase=k;cd=k;shEl.hidden=false;shRender();shCenter(k);
  var b=shT.querySelector('[data-k="'+k+'"] .sh-x');if(b)b.focus({preventScroll:true});
  shVis()}
function shClose(){shEl.hidden=true;armH=null;shT.innerHTML=""}
function shSync(){
  var cs=shT.children;if(!cs.length)return;
  var cx=shT.scrollLeft+shT.clientWidth/2,best=null,bd=1e12;
  for(var i=0;i<cs.length;i++){var dd=Math.abs(cs[i].offsetLeft+cs[i].offsetWidth/2-cx);if(dd<bd){bd=dd;best=cs[i]}}
  if(!best||best.dataset.k==cd)return;
  cd=best.dataset.k;var p=cd.split("-");
  if(+p[0]!=cm.y||+p[1]-1!=cm.m)cm={y:+p[0],m:+p[1]-1};
  draw();shVis()}
shT.addEventListener("scroll",function(){if(shSkip)return;clearTimeout(shTm);shTm=setTimeout(shSync,90)});
shEl.onclick=function(e){
  var b=e.target.closest("[data-sh],button");if(!b)return;var d=b.dataset;
  if(d.sh=="close"){shClose();return}
  if(d.a=="goto"){shClose();sel=+d.wd;mode="t";draw();window.scrollTo(0,0);return}
  if(d.a=="delh"){var key=d.d+"|"+d.sid;
    if(armH!=key){armH=key;shKeep();return}
    H=H.filter(function(x){return!(x.d==d.d&&x.sid==d.sid)});armH=null;sH();info();shKeep();draw()}};
document.addEventListener("keydown",function(e){
  if(e.key=="Escape"){
    if(!cfgModal.hidden)cfgClose();
    else if(!shEl.hidden)shClose();
  }
  else if(!shEl.hidden&&(e.key=="ArrowRight"||e.key=="ArrowLeft")&&shT.firstChild)shT.scrollBy({left:(e.key=="ArrowRight"?1:-1)*(shT.firstChild.offsetWidth+12),behavior:"smooth"})});

/* ---------- Reordenar exercícios arrastando ---------- */
var dg=null,dly=0,dof=0,dty=0,draf=0;
function tyOf(el){var s=(window.getComputedStyle(el).translate||""),m=/(-?[\d.]+)px\s*$/.exec(s);return m?+m[1]:0}
function flip(fn){
  var els=[].slice.call(app.querySelectorAll(".ex")).filter(function(x){return x!==dg}),
      ant=els.map(function(x){return x.getBoundingClientRect().top}),cur=els.map(tyOf);
  fn();
  els.forEach(function(x,i){
    var dy=ant[i]-x.getBoundingClientRect().top+cur[i];
    if(Math.abs(dy-cur[i])<0.5)return;
    x.style.transition="none";x.style.translate="0 "+dy+"px";void x.offsetWidth;
    x.style.transition="";x.style.translate="0 0";
  });
}
app.addEventListener("pointerdown",function(e){
  var h=e.target.closest&&e.target.closest(".hd");if(!h||(e.pointerType=="mouse"&&e.button!==0))return;
  var el=h.closest(".ex");if(!el)return;
  e.preventDefault();
  dg=el;dly=e.clientY;dof=e.clientY-el.getBoundingClientRect().top;dty=0;
  el.classList.add("drag");document.body.classList.add("dragging");
  if(navigator.vibrate)try{navigator.vibrate(8)}catch(x){}
  window.addEventListener("pointermove",dmove,{passive:false});
  window.addEventListener("pointerup",dfim);window.addEventListener("pointercancel",dfim);
  dloop();
});
function dmove(e){if(!dg)return;e.preventDefault();dly=e.clientY}
function dloop(){
  if(!dg)return;
  if(dly<90)window.scrollBy(0,-10);else if(dly>window.innerHeight-90)window.scrollBy(0,10);
  var r=dg.getBoundingClientRect(),top=dly-dof,cy=top+r.height/2,alvo=null,
      lst=[].slice.call(app.querySelectorAll(".ex")).filter(function(x){return x!==dg});
  for(var i=0;i<lst.length;i++){var rr=lst[i].getBoundingClientRect(),lay=rr.top-tyOf(lst[i]);if(cy<lay+rr.height/2){alvo=lst[i];break}}
  var mover=null;
  if(alvo){if(dg.nextElementSibling!==alvo)mover=function(){alvo.parentNode.insertBefore(dg,alvo)}}
  else if(lst.length){var u=lst[lst.length-1];if(u.nextElementSibling!==dg)mover=function(){u.parentNode.insertBefore(dg,u.nextSibling)}}
  if(mover){flip(mover);r=dg.getBoundingClientRect()}
  dty=top-(r.top-dty);dg.style.translate="0 "+dty+"px";
  draf=requestAnimationFrame(dloop);
}
function dfim(){
  if(!dg)return;
  var el=dg;dg=null;cancelAnimationFrame(draf);
  window.removeEventListener("pointermove",dmove);window.removeEventListener("pointerup",dfim);window.removeEventListener("pointercancel",dfim);
  document.body.classList.remove("dragging");
  el.classList.remove("drag");el.classList.add("settle");el.style.translate="0 0";
  setTimeout(function(){el.classList.remove("settle");el.style.translate=""},340);
  var s=ses(P.week[sel]);if(!s)return;
  var mapa={};s.ex.forEach(function(x){mapa[x.id]=x});
  var nov=[].slice.call(app.querySelectorAll(".ex")).map(function(x){return mapa[x.dataset.xid]}).filter(Boolean);
  if(nov.length==s.ex.length&&nov.some(function(x,i){return x!==s.ex[i]})){s.ex=nov;sP()}
}
app.addEventListener("keydown",function(e){
  var h=e.target.closest&&e.target.closest(".hd");if(!h||(e.key!="ArrowUp"&&e.key!="ArrowDown"))return;
  e.preventDefault();var s=ses(P.week[sel]);if(!s)return;
  var id=h.dataset.x,i=s.ex.findIndex(function(x){return x.id==id}),j=i+(e.key=="ArrowUp"?-1:1);
  if(i<0||j<0||j>=s.ex.length)return;
  var t=s.ex[i];s.ex[i]=s.ex[j];s.ex[j]=t;sP();draw();
  [].slice.call(app.querySelectorAll(".hd")).forEach(function(n){if(n.dataset.x==id)n.focus()});
});

function vE(){
  var h='<div class="sec">Dias da semana</div><div class="card">';
  for(var i=0;i<7;i++){h+='<div class="row"><span class="dn">'+DN[i]+'</span><select data-wk="'+i+'" aria-label="Treino de '+DN[i]+'"><option value="">Folga</option>';
    P.ses.forEach(function(s){h+='<option value="'+q(s.id)+'"'+(P.week[i]==s.id?' selected':'')+'>'+q(s.t)+'</option>'});h+='</select></div>'}
  h+='</div><div class="sec">Treinos e exercícios</div>';
  P.ses.forEach(function(s,si){
    h+='<div class="card ses" style="--c:'+s.c+'"><div class="r1"><input class="in nm" data-sn="'+si+'" value="'+q(s.t)+'" aria-label="Nome do treino"></div><div class="sw">';
    COL.forEach(function(c){h+='<button class="sb" style="background:'+c+'" data-col="'+c+'" data-s="'+si+'" aria-pressed="'+(s.c==c)+'" aria-label="Cor"></button>'});
    h+='</div>';
    s.ex.forEach(function(x,ei){var a='data-s="'+si+'" data-e="'+ei+'"';
      h+='<div class="ee"><div class="r1"><input class="in" data-f="n" '+a+' value="'+q(x.n)+'" aria-label="Nome do exercício"><button class="ib" data-a="up" '+a+' aria-label="Subir">↑</button><button class="ib" data-a="dn" '+a+' aria-label="Descer">↓</button><button class="ib" data-a="rm" '+a+' aria-label="Remover">✕</button></div>'+
      '<div class="r2"><label>Séries<input class="in" type="number" min="1" inputmode="numeric" data-f="s" '+a+' value="'+q(x.s)+'"></label><label>Repetições<input class="in" data-f="r" '+a+' value="'+q(x.r)+'"></label></div>'+
      '<input class="in" data-f="d" '+a+' value="'+q(x.d)+'" placeholder="Observação (opcional)" aria-label="Observação"></div>'});
    h+='<button class="btn" data-a="add" data-s="'+si+'">+ Exercício</button><button class="btn dg" data-a="rms" data-s="'+si+'">Excluir treino</button></div>'});
  h+='<button class="btn" data-a="new">+ Novo treino</button><div class="sec">Outros</div><button class="btn" data-a="clr">Desmarcar exercícios</button><button class="btn dg" data-a="rst">'+(arm?'Toque de novo para confirmar':'Restaurar plano padrão')+'</button>';
  return h}
function draw(){app.innerHTML=mode=="t"?vT():mode=="c"?vC():mode=="h"?vH():vE();
  document.getElementById("bk").hidden=mode!="e";
  document.getElementById("rt").hidden=mode!="t";document.body.classList.toggle("rton",mode=="t");
  document.querySelectorAll(".mode button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.m==mode)})}

/* ---------- Concluir treino ---------- */
function concluir(){
  var s=ses(P.week[sel]);if(!s)return;
  var exs=[];
  s.ex.forEach(function(x){
    var L=(S.log[x.id]||[]).map(function(a){return{k:a.k||"",r:a.r||""}});
    while(L.length&&!L[L.length-1].k&&!L[L.length-1].r)L.pop();
    if(L.length||S.done[x.id])exs.push({id:x.id,n:x.n,sets:L});
  });
  if(!exs.length){flash="Nada para salvar ainda. Anote cargas ou marque exercícios.";draw();return}
  var d=hoje();
  H=H.filter(function(e){return!(e.d==d&&e.sid==s.id)});
  var t0=iniciado(s),dur=t0?Math.max(1,Math.round((Date.now()-t0)/60000)):null;
  H.push({d:d,sid:s.id,t:s.t,ex:exs,dur:dur,ini:t0||null});
  if(S.t0)delete S.t0[s.id];
  H.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});
  s.ex.forEach(function(x){delete S.done[x.id];S.log[x.id]=(S.log[x.id]||[]).map(function(a){return{k:a.k,r:""}})});
  sH();sS();flash="Treino salvo no histórico em "+fmtD(d)+(dur?" · duração: "+fmtDur(dur):"")+".";draw();window.scrollTo(0,0);
}

/* ---------- Eventos ---------- */
document.querySelectorAll(".mode button").forEach(function(b){b.onclick=function(){mode=b.dataset.m;arm=false;armH=null;showWeek=false;draw();window.scrollTo(0,0)}});
app.addEventListener("toggle",function(e){var t=e.target;if(t.dataset&&t.dataset.ex)ab[t.dataset.ex]=t.open},true);
app.onclick=function(e){var b=e.target.closest("button");if(!b)return;var d=b.dataset;
  if(d.day!=null){sel=+d.day;draw();return}
  if(d.cal){if(d.cal=="prev"){cm.m--;if(cm.m<0){cm.m=11;cm.y--}}else if(d.cal=="next"){cm.m++;if(cm.m>11){cm.m=0;cm.y++}}else{var hj=new Date();cm={y:hj.getFullYear(),m:hj.getMonth()};cd=hoje()}armH=null;draw();return}
  if(d.cd){cd=d.cd;armH=null;draw();shOpen(d.cd);return}
  if(d.col){P.ses[+d.s].c=d.col;sP();draw();return}
  var a=d.a;if(!a)return;if(a!="rst")arm=false;
  if(a=="fin"){concluir();return}
  if(a=="wsave"){var pn=num(wkg);
    if(pn===null||pn<=0||pn>=500){wmsg="Digite um peso válido, por exemplo 62,5.";draw();return}
    W=W.filter(function(x){return x.d!=wdt});W.push({d:wdt,k:fmtKg(pn)});W.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:0});
    sW();wmsg="Peso salvo em "+fmtD(wdt)+": "+fmtKg(pn)+" kg.";wkg="";draw();return}
  if(a=="wdel"){W=W.filter(function(x){return x.d!=d.d});sW();draw();return}
  if(a=="goto"){sel=+d.wd;mode="t";draw();window.scrollTo(0,0);return}
  if(a=="delh"){var key=d.d+"|"+d.sid;if(armH!=key){armH=key;draw();return}H=H.filter(function(e){return!(e.d==d.d&&e.sid==d.sid)});armH=null;sH();info();draw();return}
  var s=P.ses[+d.s],i=+d.e,t;
  if(a=="up"&&i>0){t=s.ex[i];s.ex[i]=s.ex[i-1];s.ex[i-1]=t}
  else if(a=="dn"&&i<s.ex.length-1){t=s.ex[i];s.ex[i]=s.ex[i+1];s.ex[i+1]=t}
  else if(a=="rm")s.ex.splice(i,1);
  else if(a=="add")s.ex.push({id:"x"+Date.now(),n:"Novo exercício",s:3,r:"8–12",d:""});
  else if(a=="rms"){var id=s.id;P.ses.splice(+d.s,1);P.week=P.week.map(function(w){return w==id?null:w})}
  else if(a=="new")P.ses.push({id:"s"+Date.now(),t:"Novo treino",c:COL[P.ses.length%6],ex:[]});
  else if(a=="clr"){S.done={};sS()}
  else if(a=="rst"){if(!arm){arm=true;draw();return}P=clone(DEF);arm=false}
  sP();draw()};
app.oninput=function(e){var t=e.target,d=t.dataset;
  if(t.id=="wkg"){wkg=t.value;return}
  if(d.k!=null||d.r!=null){var id=d.k!=null?d.k:d.r;setLog(id,+d.i,d.k!=null?"k":"r",t.value);sS();
    var s0=ses(P.week[sel]);if(t.value&&s0&&!iniciado(s0)){marcaInicio(s0);sS();var hp=app.querySelector(".head p");if(hp)hp.textContent=progTxt(s0)}
    var dt=t.closest("details"),L=S.log[id],n=+dt.dataset.n,f=0;for(var i=0;i<n;i++)if(L[i]&&(L[i].k||L[i].r))f++;
    dt.querySelector("summary span").textContent="("+f+"/"+n+")";return}
  if(d.sn!=null){var s=P.ses[+d.sn];s.t=t.value;sP();app.querySelectorAll("select[data-wk] option").forEach(function(o){if(o.value==s.id)o.textContent=t.value});return}
  if(d.f){var x=P.ses[+d.s].ex[+d.e];x[d.f]=d.f=="s"?(parseInt(t.value)||0):t.value;sP()}};
app.onchange=function(e){var t=e.target,d=t.dataset;
  if(d.id){if(t.checked){S.done[d.id]=true;var s1=ses(P.week[sel]);if(s1)marcaInicio(s1)}else delete S.done[d.id];sS();t.closest(".ex").classList.toggle("done",t.checked);
    var p=app.querySelector(".head p"),s=ses(P.week[sel]);if(p&&s)p.textContent=progTxt(s)}
  else if(t.id=="wdt"){wdt=t.value||hoje()}
  else if(d.wk!=null){P.week[+d.wk]=t.value||null;sP()}
  else if(d.hx!=null){hx=t.value;draw()}};

/* ---------- Configurações ---------- */
var cfgModal=document.getElementById("cfgmodal"),cfgBtn=document.getElementById("cfgbtn");
function cfgRender(){
  cfgModal.querySelectorAll(".cfg-opt").forEach(function(b){
    b.setAttribute("aria-pressed",b.dataset.alert==CFG.alert);
  });
}
function cfgOpen(){cfgRender();cfgModal.hidden=false}
function cfgClose(){cfgModal.hidden=true}
cfgBtn.onclick=cfgOpen;
cfgModal.onclick=function(e){
  var b=e.target.closest("[data-cfg],[data-alert],#cfgtest");if(!b)return;
  if(b.dataset.cfg=="close"){cfgClose();return}
  if(b.dataset.alert){CFG.alert=b.dataset.alert;sCFG();cfgRender();return}
  if(b.id=="cfgtest"){initAudio();alarme();return}
};

/* ---------- Backup ---------- */
var bmsg=document.getElementById("bmsg"),binfo=document.getElementById("bkinfo"),bfile=document.getElementById("bfile");
function fmt(iso){try{return new Date(iso).toLocaleDateString("pt-BR")}catch(e){return iso}}
function info(){binfo.textContent=(ultimo?"Último backup exportado em "+fmt(ultimo)+". ":"Nenhum backup exportado ainda. ")+H.length+" treino(s) no histórico."}
function msg(t){bmsg.innerHTML="";var p=document.createElement("p");p.textContent=t;bmsg.appendChild(p)}
function exportar(){
  var o={app:"treino-hipertrofia",versao:2,exportadoEm:new Date().toISOString(),plano:P,estado:S,historico:H,peso:W};
  var blob=new Blob([JSON.stringify(o,null,2)],{type:"application/json"});
  var url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="backup-treino-"+o.exportadoEm.slice(0,10)+".json";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url)},2000);
  ultimo=o.exportadoEm;gravar("ultimoBackup",ultimo);info();msg("Backup exportado. Guarde o arquivo fora do celular, como no Drive ou no e-mail.");
}
function limpaPlano(p){
  if(!p||!Array.isArray(p.week)||p.week.length!=7||!Array.isArray(p.ses))return null;
  var ses=p.ses.map(function(s){return{id:String(s.id),t:String(s.t||"Treino"),c:COL.indexOf(s.c)>=0?s.c:COL[0],
    ex:s.ex.map(function(x){return{id:String(x.id),n:String(x.n||""),s:parseInt(x.s)||0,r:String(x.r||""),d:String(x.d||"")}})}});
  var ids=ses.map(function(s){return s.id});
  return{week:p.week.map(function(w){return ids.indexOf(w)>=0?w:null}),ses:ses};
}
function limpaEstado(e){var o={done:{},log:{},t0:{}};
  if(e&&e.done&&typeof e.done=="object")for(var k in e.done)if(e.done[k]===true)o.done[k]=true;
  if(e&&e.log&&typeof e.log=="object")for(var j in e.log)if(Array.isArray(e.log[j]))o.log[j]=e.log[j].map(function(a){return{k:String(a&&a.k||""),r:String(a&&a.r||"")}});
  if(e&&e.t0&&typeof e.t0=="object")for(var m in e.t0)if(typeof e.t0[m]=="number"&&isFinite(e.t0[m]))o.t0[m]=e.t0[m];
  return o}
function migra(s){
  if(s&&s.done&&s.log)return limpaEstado(s);
  var o={done:{},log:{},t0:{}};
  if(s&&typeof s=="object")for(var k in s){
    if(s[k]===true)o.done[k]=true;
    else if(typeof s[k]=="string"&&k.charAt(0)=="w"&&s[k])o.log[k.slice(1)]=[{k:s[k],r:""}];
  }
  return o}
function limpaHist(h){
  if(!Array.isArray(h))return [];
  var o=[];
  h.forEach(function(e){
    if(!e||typeof e.d!="string"||!/^\d{4}-\d{2}-\d{2}$/.test(e.d)||!Array.isArray(e.ex))return;
    o.push({d:e.d,sid:String(e.sid||""),t:String(e.t||""),dur:(+e.dur>0&&isFinite(+e.dur))?Math.round(+e.dur):null,ini:(+e.ini>0&&isFinite(+e.ini))?+e.ini:null,ex:e.ex.filter(function(x){return x&&Array.isArray(x.sets)}).map(function(x){
      return{id:String(x.id),n:String(x.n||""),sets:x.sets.map(function(a){return{k:String(a&&a.k||""),r:String(a&&a.r||"")}})}})});
  });
  o.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});
  return o}
function lerArquivo(f){
  if(!f)return;
  var r=new FileReader();
  r.onload=function(){
    try{
      var o=JSON.parse(r.result);
      if(!o||o.app!="treino-hipertrofia")throw 0;
      var p=limpaPlano(o.plano);if(!p)throw 0;
      pend={P:p,S:migra(o.estado),H:Array.isArray(o.historico)?limpaHist(o.historico):H,W:Array.isArray(o.peso)?limpaPeso(o.peso):W};
      bmsg.innerHTML="";
      var t=document.createElement("p");
      t.textContent="Backup de "+fmt(o.exportadoEm)+" pronto. Importar substitui o plano, as anotações, o histórico e os pesos atuais.";
      bmsg.appendChild(t);
      bmsg.insertAdjacentHTML("beforeend",'<button class="btn pri" data-b="ok">Substituir dados atuais</button><button class="btn" data-b="no">Cancelar</button>');
    }catch(e){pend=null;msg("Arquivo inválido. Escolha um backup exportado por este app.")}
  };
  r.onerror=function(){msg("Não foi possível ler o arquivo.")};
  r.readAsText(f);
}
document.getElementById("bdl").onclick=exportar;
document.getElementById("brs").onclick=function(){bfile.value="";bfile.click()};
bfile.onchange=function(){lerArquivo(bfile.files[0])};
bmsg.onclick=function(e){var b=e.target.closest("button");if(!b||!pend)return;
  if(b.dataset.b=="ok"){P=pend.P;S=pend.S;H=pend.H;W=pend.W;pend=null;sP();sS();sH();sW();draw();info();msg("Dados importados.")}
  else if(b.dataset.b=="no"){pend=null;msg("Importação cancelada.")}};

/* ---------- Cronômetro de descanso ---------- */
var rtEl=document.getElementById("rt"),rtt=document.getElementById("rtt"),rtbar=document.getElementById("rtbar"),rtpb=document.getElementById("rtp"),rtzb=document.getElementById("rtz");
var T={fim:0,rest:0,run:false,tot:0,ic:""},tIv=0,actx=null;
var IC_PAUSA='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10M11 3v10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
var IC_PLAY='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z" fill="currentColor"/></svg>';
rtzb.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 3v3h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function fmtT(s){s=Math.max(0,Math.ceil(s));return("0"+Math.floor(s/60)).slice(-2)+":"+("0"+s%60).slice(-2)}
function tRest(){return T.run?Math.max(0,(T.fim-Date.now())/1000):T.rest}
function tShow(){
  var r=tRest(),fim=T.tot>0&&!T.run&&T.rest<=0;
  rtt.textContent=T.tot?fmtT(r):"—";
  rtbar.style.width=T.tot?Math.min(100,r/T.tot*100)+"%":"0%";
  rtEl.classList.toggle("fim",fim);
  var ic=T.run?IC_PAUSA:IC_PLAY;if(T.ic!=ic){T.ic=ic;rtpb.innerHTML=ic}
  rtpb.setAttribute("aria-label",T.run?"Pausar":"Retomar");
  rtpb.disabled=!(T.run||T.rest>0);rtzb.disabled=!T.tot}
function initAudio(){
  try{var AC=window.AudioContext||window.webkitAudioContext;if(!actx&&AC)actx=new AC();if(actx&&actx.state=="suspended")actx.resume()}catch(e){}
}
function alarme(){
  var modo=CFG.alert||"both";
  if(modo=="both"||modo=="vibrate"){
    try{if(navigator.vibrate)navigator.vibrate([250,120,250,120,400])}catch(e){}
  }
  if(modo=="both"||modo=="sound"){
    try{if(actx){var t=actx.currentTime;[0,.28,.56].forEach(function(o){
      var os=actx.createOscillator(),g=actx.createGain();os.frequency.value=880;os.connect(g);g.connect(actx.destination);
      g.gain.setValueAtTime(.0001,t+o);g.gain.exponentialRampToValueAtTime(.25,t+o+.02);g.gain.exponentialRampToValueAtTime(.0001,t+o+.2);
      os.start(t+o);os.stop(t+o+.22)})}}catch(e){}
  }
}
function tTick(){
  if(!T.run)return;
  if(T.fim-Date.now()<=0){T.run=false;T.rest=0;clearInterval(tIv);tIv=0;alarme()}
  tShow()}
function tRoda(){clearInterval(tIv);tIv=setInterval(tTick,250)}
function tStart(s){
  initAudio();
  T.tot=s;T.rest=s;T.fim=Date.now()+s*1000;T.run=true;tRoda();tShow()}
function tPausa(){
  if(T.run){T.rest=Math.max(0,(T.fim-Date.now())/1000);T.run=false;clearInterval(tIv);tIv=0}
  else if(T.rest>0){T.fim=Date.now()+T.rest*1000;T.run=true;tRoda()}
  tShow()}
function tZera(){T.run=false;T.rest=0;T.tot=0;clearInterval(tIv);tIv=0;tShow()}
rtEl.onclick=function(e){var b=e.target.closest("button");if(!b||b.disabled)return;
  if(b.dataset.t)tStart(+b.dataset.t);else if(b.id=="rtp")tPausa();else if(b.id=="rtz")tZera()};
document.addEventListener("visibilitychange",function(){if(!document.hidden)tTick()});
tShow();

/* ---------- Início ---------- */
(async function(){
  DB=await abrir();
  var p=await ler("plano"),s=await ler("estado"),h=await ler("hist"),w=await ler("peso"),c=await ler("cfg");
  ultimo=(await ler("ultimoBackup"))||null;
  P=limpaPlano(p)||clone(DEF);S=migra(s);H=limpaHist(h);W=limpaPeso(w);
  if(c&&["both","sound","vibrate"].indexOf(c.alert)>=0)CFG=c;
  if(s&&!(s.done&&s.log))sS();
  draw();info();
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
})();
if("serviceWorker" in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js")});
