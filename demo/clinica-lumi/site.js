(function(){
const $=id=>document.getElementById(id);
const KEY='lumi-teste-v2',CK='lumi-cfg-v2';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const DEF={svc:[{n:'Clínica geral',d:30,v:150},{n:'Dermatologia',d:40,v:280},{n:'Nutrição',d:50,v:220},{n:'Exames',d:20,v:90}],step:20,lunch:'12:00-13:00',days:{1:['08:00','19:00'],2:['08:00','19:00'],3:['08:00','19:00'],4:['08:00','19:00'],5:['08:00','19:00'],6:['08:00','12:00'],0:null}};
const WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
let cfg,sel={s:null,day:null,t:null},rate={};
const db=()=>get(KEY,[]);
const R=v=>'R$ '+Number(v).toLocaleString('pt-BR');
const toM=s=>{const[h,m]=(s||'0:0').split(':').map(Number);return h*60+(m||0)};
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const D=k=>new Date(k+'T12:00');
const dt=k=>{const d=D(k);return WD[d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1)};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const onlyD=s=>String(s).replace(/\D/g,'');
const fmtCpf=c=>onlyD(c).slice(0,11).replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
function cpfOk(c){c=onlyD(c);if(c.length!==11||/^(\d)\1+$/.test(c))return false;for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=c[i]*(t+1-i);if(((s*10)%11)%10!=c[t])return false}return true}
const busy=a=>['pendente','confirmada','concluida'].includes(a.st);
const STL={pendente:'Aguardando aprovação',confirmada:'Confirmada',concluida:'Concluída',falta:'Faltou',recusada:'Recusada',cancelada:'Cancelada'};
const svcs=()=>cfg.svc.map((s,i)=>({...s,i})).filter(s=>!s.off);

function open(id){cfg=get(CK,DEF);$(id).style.display='flex';document.body.style.overflow='hidden';if(id==='bk'){sel={s:null,day:null,t:null};$('fOk').hidden=true;rS();rD();rH()}}
function close(){document.querySelectorAll('.bk').forEach(b=>b.style.display='none');document.body.style.overflow=''}
document.querySelectorAll('[data-book]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open('bk')}));
document.querySelectorAll('[data-mine]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open('mn')}));
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
document.querySelectorAll('.bk').forEach(b=>b.addEventListener('click',e=>{if(e.target===b)close()}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

function days(){const o=[],d=new Date();let i=0;while(o.length<6&&i<40){if(cfg.days[d.getDay()])o.push(iso(d));d.setDate(d.getDate()+1);i++}return o}
function rS(){$('bS').innerHTML=svcs().map(s=>`<button class="o ${sel.s===s.i?'on':''}" data-i="${s.i}">${esc(s.n)} · ${s.d} min · ${R(s.v)}</button>`).join('');$('bS').querySelectorAll('button').forEach(b=>b.onclick=()=>{sel.s=+b.dataset.i;sel.t=null;rS();rH()})}
function rD(){$('bD').innerHTML=days().map(k=>`<button class="o ${sel.day===k?'on':''}" data-k="${k}">${WD[D(k).getDay()]} ${D(k).getDate()}</button>`).join('');$('bD').querySelectorAll('button').forEach(b=>b.onclick=()=>{sel.day=b.dataset.k;sel.t=null;rD();rH()})}
function rH(){
 if(sel.s===null||!sel.day){ck();return}
 const s=cfg.svc[sel.s],h=cfg.days[D(sel.day).getDay()];if(!h){$('bH').innerHTML='Fechado';return}
 const[o,c]=h.map(toM),[l1,l2]=(cfg.lunch||'').split('-').map(toM),bk=db().filter(a=>a.day===sel.day&&busy(a));
 const now=new Date(),lim=iso(now)===sel.day?now.getHours()*60+now.getMinutes()+120:-1;let out='';
 for(let m=o;m+s.d<=c;m+=+cfg.step){const x=bk.some(a=>m<a.m+a.dur&&a.m<m+s.d)||(l2>l1&&m<l2&&l1<m+s.d)||m<lim;out+=`<button class="o ${sel.t===m?'on':''}" ${x?'disabled':''} data-m="${m}">${hm(m)}</button>`}
 $('bH').innerHTML=out||'<span style="color:#6B5F62;font-size:14px">Sem horários neste dia</span>';
 $('bH').querySelectorAll('button:not([disabled])').forEach(b=>b.onclick=()=>{sel.t=+b.dataset.m;rH()});ck()}
function ck(){const c=$('fC').value;$('fCe').hidden=!(onlyD(c).length===11&&!cpfOk(c));
 $('fGo').disabled=!(sel.s!==null&&sel.day&&sel.t!==null&&$('fN').value.trim().length>2&&cpfOk(c)&&/^\S+@\S+\.\S+$/.test($('fE').value)&&onlyD($('fW').value).length>=10&&$('fM').value.trim().length>2&&$('fL').checked)}
['fN','fE','fW','fM'].forEach(i=>$(i).addEventListener('input',ck));$('fL').addEventListener('change',ck);
$('fC').addEventListener('input',e=>{e.target.value=fmtCpf(e.target.value);ck()});
$('fGo').onclick=()=>{
 const a=db(),s=cfg.svc[sel.s];
 if(a.some(x=>x.day===sel.day&&busy(x)&&sel.t<x.m+x.dur&&x.m<sel.t+s.d)){alert('Esse horário acabou de ser ocupado. Escolha outro.');rH();return}
 a.push({id:Date.now(),day:sel.day,m:sel.t,dur:s.d,svc:s.n,v:s.v,cpf:onlyD($('fC').value),name:$('fN').value.trim(),em:$('fE').value.trim(),ph:$('fW').value.trim(),mot:$('fM').value.trim(),st:'pendente',paid:false,origem:'site'});put(KEY,a);
 $('fOk').hidden=false;$('fOk').innerHTML=`<b>Pedido enviado!</b><br>${esc(s.n)} · ${dt(sel.day)} às ${hm(sel.t)}<br><span style="color:#6B5F62;font-size:14px">O horário fica reservado até a clínica aprovar. A confirmação chega em ${esc($('fE').value)}.</span><br><a href="/demo/clinica-lumi/painel" style="color:#7A2E3B;font-weight:600;font-size:14px">Demonstração: ver o pedido no sistema da clínica →</a>`;
 sel.t=null;rH();$('fOk').scrollIntoView({behavior:'smooth',block:'nearest'});
};

$('mC').addEventListener('input',e=>e.target.value=fmtCpf(e.target.value));
$('mGo').onclick=mine;
function mine(){const c=onlyD($('mC').value);if(!cpfOk(c)){$('mL').innerHTML='<p class="er">CPF inválido</p>';return}
 const L=db().filter(x=>x.cpf===c).sort((p,q)=>(q.day+q.m).localeCompare(p.day+p.m));
 $('mL').innerHTML=L.length?L.map(x=>`<div class="rw"><b style="width:110px">${dt(x.day)} ${hm(x.m)}</b><span style="flex:1">${esc(x.svc)}</span><span style="font-size:12px;font-weight:700;background:#fff;border-radius:999px;padding:5px 11px">${STL[x.st]||x.st}</span>
 ${x.st==='concluida'&&!x.stars?`<div style="width:100%"><span style="font-size:14px">Como foi seu atendimento?</span><div class="st" data-id="${x.id}">${[1,2,3,4,5].map(n=>`<button data-n="${n}" aria-label="${n} estrelas">★</button>`).join('')}</div><textarea id="cm${x.id}" placeholder="Comentário (opcional)"></textarea><button class="go" data-send="${x.id}" style="width:auto;padding:12px 20px;margin-top:8px">Enviar avaliação</button></div>`:''}
 ${x.stars?`<span style="color:#C9932E">${'★'.repeat(x.stars)}</span>`:''}</div>`).join(''):'<p style="color:#6B5F62">Nenhuma consulta com esse CPF.</p>';
 $('mL').querySelectorAll('.st').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{rate[g.dataset.id]=+b.dataset.n;g.querySelectorAll('button').forEach(z=>z.classList.toggle('on',+z.dataset.n<=+b.dataset.n))}));
 $('mL').querySelectorAll('[data-send]').forEach(b=>b.onclick=()=>{const id=+b.dataset.send;if(!rate[id]){alert('Escolha de 1 a 5 estrelas.');return}const a=db(),x=a.find(y=>y.id===id);x.stars=rate[id];x.cmt=$('cm'+id).value.trim();put(KEY,a);mine()});
}
})();
