/* OnCall · Sistema — dados na planilha Google (Apps Script). Sem IA, sem custo. */
(function () {
  var PLANILHA = 'https://docs.google.com/spreadsheets/d/1LH1kPGANbbuy1OTML9c2x8XHKGuXCqJroA6F-Ad6dAs/edit';
  var cfg = null; try { cfg = JSON.parse(localStorage.getItem('oc_cfg') || 'null'); } catch (e) {}
  (function () { var h = new URLSearchParams(location.hash.slice(1)); if (h.get('u') && h.get('k')) { cfg = { url: h.get('u'), senha: h.get('k') }; localStorage.setItem('oc_cfg', JSON.stringify(cfg)); localStorage.removeItem('oc_db'); history.replaceState(null, '', location.pathname); } })();
  var db = { Leads: [], Tarefas: [], Documentos: [] }; try { db = JSON.parse(localStorage.getItem('oc_db') || 'null') || db; } catch (e) {}
  var subs = [], syncTxt = cfg ? 'Atualizando…' : 'Não conectado', lastSync = 0;
  function emit() { try { localStorage.setItem('oc_db', JSON.stringify(db)); } catch (e) {} subs.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  function api(body) {
    body.senha = cfg.senha;
    return fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.erro || 'Erro'); return j; });
  }
  function hoje() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function dm(iso) { if (!iso) return ''; var p = iso.slice(0, 10).split('-'); return p[2] + '/' + p[1]; }
  function carregar() {
    if (!cfg) return Promise.resolve();
    syncTxt = 'Atualizando…'; emit();
    return api({ acao: 'tudo' }).then(function (j) { db = { Leads: j.Leads, Tarefas: j.Tarefas, Documentos: j.Documentos || [] }; lastSync = Date.now(); syncTxt = 'Sincronizado agora'; emit(); })
      .catch(function (e) { syncTxt = 'Sem conexão'; emit(); toast(e.message); });
  }
  function salvar(aba, d) {
    var arr = db[aba] || (db[aba] = []), old = d.id && arr.find(function (x) { return x.id === d.id; });
    if (!d.id) d.id = Math.random().toString(36).slice(2, 10);
    if (old) Object.assign(old, d); else { d.criado_em = new Date().toISOString(); arr.unshift(d); }
    emit();
    return api({ acao: 'salvar', aba: aba, dados: old || d }).then(function () { toast('Salvo'); lastSync = Date.now(); syncTxt = 'Sincronizado agora'; emit(); })
      .catch(function (e) { toast('Não salvou: ' + e.message); carregar(); });
  }
  function apagar(aba, id) {
    db[aba] = (db[aba] || []).filter(function (x) { return x.id !== id; }); emit();
    return api({ acao: 'apagar', aba: aba, id: id }).then(function () { toast('Apagado'); }).catch(function (e) { toast(e.message); carregar(); });
  }
  function hist(l, txt) { l.historico = (dm(hoje()) + '|' + txt) + (l.historico ? '\n' + l.historico : ''); return l; }
  setInterval(function () { if (lastSync) { var m = Math.round((Date.now() - lastSync) / 60000); syncTxt = m < 1 ? 'Sincronizado agora' : 'Sincronizado há ' + m + ' min'; emit(); } }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && cfg) carregar(); });

  /* ---------- UI comum: aviso, login e formulário ---------- */
  var css = document.createElement('style');
  css.textContent = '.ocx{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(11,11,11,.55);font-family:"Plus Jakarta Sans",sans-serif;color:#0b0b0b}' +
    '.ocx form{background:#fff;border-radius:22px;padding:26px;width:min(560px,94vw);max-height:92vh;overflow:auto;display:grid;gap:12px;box-shadow:0 20px 60px rgba(0,0,0,.25)}' +
    '.ocx h2{margin:0;font-family:Outfit,sans-serif;font-size:24px}.ocx p{margin:0;color:#5d5d58;font-size:14px;line-height:1.5}' +
    '.ocx label{display:grid;gap:6px;font-size:12px;font-weight:600;color:#5d5d58;text-transform:uppercase;letter-spacing:.05em}' +
    '.ocx input,.ocx select,.ocx textarea{font:500 14px "Plus Jakarta Sans",sans-serif;color:#0b0b0b;border:1.5px solid #e2e1db;border-radius:12px;padding:11px 13px;background:#faf9f6;text-transform:none;letter-spacing:0}' +
    '.ocx input:focus,.ocx select:focus,.ocx textarea:focus{outline:none;border-color:#16a34a;background:#fff}' +
    '.ocx .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ocx .ac{display:flex;justify-content:space-between;gap:10px;margin-top:6px}' +
    '.ocx button{font:600 14px "Plus Jakarta Sans",sans-serif;border-radius:999px;padding:11px 18px;cursor:pointer;border:1.5px solid #0b0b0b;background:#fff;color:#0b0b0b}' +
    '.ocx button.p{background:#16a34a;border-color:#16a34a;color:#fff}.ocx .er{color:#b42318;font-size:13px;min-height:16px}' +
    '.oct{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#0b0b0b;color:#fff;padding:11px 20px;border-radius:999px;font:600 14px "Plus Jakarta Sans",sans-serif;z-index:10000;opacity:0;transition:.25s;pointer-events:none}.oct.on{opacity:1}' +
    '.ocsair{position:fixed;right:14px;bottom:12px;z-index:50;font:500 12px "Plus Jakarta Sans",sans-serif;color:#8a8a84;background:none;border:0;cursor:pointer}';
  document.head.appendChild(css);
  var tEl;
  function toast(t) { if (!tEl) { tEl = document.createElement('div'); tEl.className = 'oct'; document.body.appendChild(tEl); } tEl.textContent = t; tEl.classList.add('on'); clearTimeout(tEl._t); tEl._t = setTimeout(function () { tEl.classList.remove('on'); }, 2400); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function modal(html, onSubmit) {
    var w = document.createElement('div'); w.className = 'ocx'; w.innerHTML = '<form>' + html + '</form>';
    var f = w.querySelector('form');
    f.addEventListener('submit', function (e) { e.preventDefault(); onSubmit(f, function () { w.remove(); }); });
    w.addEventListener('click', function (e) { if (e.target === w && !w.dataset.lock) w.remove(); });
    w.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { w.remove(); }; });
    document.body.appendChild(w); var i = f.querySelector('input,select'); if (i) i.focus(); return w;
  }
  function login() {
    var w = modal('<h2>Sistema OnCall</h2><p>Para entrar, abra a planilha OnCall · Leads e Clientes e clique no menu <b>OnCall › Conectar o sistema</b>. Ou cole aqui o link e a chave.</p>' +
      '<label>Link do Apps Script<input name="url" type="url" required placeholder="https://script.google.com/macros/s/…/exec"></label>' +
      '<label>Chave de acesso<input name="senha" type="password" required autocomplete="off"></label><div class="er"></div>' +
      '<div class="ac"><span></span><button class="p">Entrar</button></div>', function (f, close) {
        var er = f.querySelector('.er'); var u = f.url.value.trim(); if (!/^https:\/\/script\.google\.com\/.+\/exec/.test(u)) { er.textContent = 'Esse não é o link certo. Use o link que aparece depois de Implantar no Apps Script, começa com script.google.com e termina em /exec.'; return; }
        cfg = { url: u, senha: f.senha.value }; er.textContent = 'Conferindo…';
        api({ acao: 'tudo' }).then(function (j) { localStorage.setItem('oc_cfg', JSON.stringify(cfg)); db = { Leads: j.Leads, Tarefas: j.Tarefas, Documentos: j.Documentos || [] }; lastSync = Date.now(); syncTxt = 'Sincronizado agora'; emit(); close(); addSair(); })
          .catch(function (e) { er.textContent = e.message === 'Failed to fetch' ? 'Não consegui abrir o link. Confira se é o link /exec da implantação.' : e.message; cfg = null; });
      });
    w.dataset.lock = 1;
  }
  function addSair() {
    if (document.querySelector('.ocsair')) return;
    var b = document.createElement('button'); b.className = 'ocsair'; b.textContent = 'Sair deste aparelho';
    b.onclick = function () { if (confirm('Sair deste aparelho? Os dados continuam na planilha.')) { localStorage.removeItem('oc_cfg'); localStorage.removeItem('oc_db'); location.reload(); } };
    document.body.appendChild(b);
  }
  var SEL = {
    tipo: ['Prospecção', 'Lead'],
    status: ['Novo', 'Enviado', 'Em conversa', 'Sem resposta'],
    origem: ['Instagram', 'Indicação', 'Google', 'WhatsApp', 'Site', 'Outro'],
    etapa: ['', 'Novo lead', 'Contato feito', 'Diagnóstico', 'Proposta enviada', 'Negociação', 'Fechado', 'Perdido']
  };
  function opts(list, v) { return list.map(function (o) { return '<option value="' + esc(o) + '"' + (o === v ? ' selected' : '') + '>' + esc(o || 'Fora do funil') + '</option>'; }).join(''); }
  function editarLead(l, preset) {
    l = Object.assign({ tipo: 'Lead', status: 'Novo', origem: 'Instagram', etapa: '' }, preset || {}, l || {});
    var novo = !l.id;
    modal('<h2>' + (novo ? 'Novo' : 'Editar') + '</h2>' +
      '<div class="g2"><label>Tipo<select name="tipo">' + opts(SEL.tipo, l.tipo) + '</select></label><label>Status<select name="status">' + opts(SEL.status, l.status) + '</select></label></div>' +
      '<label>Nome do negócio<input name="nome" value="' + esc(l.nome) + '" placeholder="Ex.: Barbearia do Zé"></label>' +
      '<div class="g2"><label>Instagram<input name="instagram" value="' + esc(l.instagram) + '" placeholder="@perfil" autocapitalize="off"></label><label>Segmento<input name="segmento" value="' + esc(l.segmento) + '" placeholder="Ex.: Barbearia"></label></div>' +
      '<div class="g2"><label>Cidade<input name="cidade" value="' + esc(l.cidade || localStorage.getItem('oc_cidade') || '') + '"></label><label>Origem<select name="origem">' + opts(SEL.origem, l.origem) + '</select></label></div>' +
      '<label>Interesse / oportunidade<input name="interesse" value="' + esc(l.interesse) + '" placeholder="Ex.: Não tem site, Sistema de agenda"></label>' +
      '<div class="g2"><label>Etapa do funil<select name="etapa">' + opts(SEL.etapa, l.etapa) + '</select></label><label>Valor (R$)<input name="valor" inputmode="decimal" value="' + esc(l.valor) + '" placeholder="Ex.: 2800"></label></div>' +
      '<div class="g2"><label>Contato (pessoa)<input name="contato" value="' + esc(l.contato) + '"></label><label>WhatsApp<input name="whatsapp" inputmode="tel" value="' + esc(l.whatsapp) + '"></label></div>' +
      '<label>Próximo contato<input name="proximo_contato" type="date" value="' + esc(l.proximo_contato) + '"></label>' +
      '<label>Observações<textarea name="observacoes" rows="3">' + esc(l.observacoes) + '</textarea></label>' +
      '<div class="ac">' + (novo ? '<span></span>' : '<button type="button" data-del>Apagar</button>') + '<span style="display:flex;gap:8px"><button type="button" data-x>Fechar</button><button class="p">Salvar</button></span></div>',
      function (f, close) {
        var d = Object.assign({}, l); ['tipo', 'status', 'nome', 'instagram', 'segmento', 'cidade', 'origem', 'interesse', 'etapa', 'valor', 'contato', 'whatsapp', 'proximo_contato', 'observacoes'].forEach(function (k) { d[k] = f[k].value.trim(); });
        if (d.instagram && d.instagram[0] !== '@') d.instagram = '@' + d.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/[/?].*$/, '');
        if (!d.nome && !d.instagram) { toast('Coloque o nome ou o @'); return; }
        if (d.cidade) localStorage.setItem('oc_cidade', d.cidade);
        if (novo) hist(d, 'Cadastrado (' + d.tipo + ')'); else if (d.etapa !== l.etapa && d.etapa) hist(d, 'Funil: ' + d.etapa);
        salvar('Leads', d); close();
      });
    var del = document.querySelector('.ocx [data-del]');
    if (del) del.onclick = function () { if (confirm('Apagar da planilha?')) { apagar('Leads', l.id); del.closest('.ocx').remove(); } };
  }
  var PASTAS = ['Contratos', 'Propostas', 'Processos', 'Modelos'];
  function editarDoc(dc, preset) {
    dc = Object.assign({ pasta: 'Contratos', status: 'Ativo' }, preset || {}, dc || {}); var novo = !dc.id;
    modal('<h2>' + (novo ? 'Novo documento' : 'Editar documento') + '</h2>' +
      '<label>Nome<input name="nome" required value="' + esc(dc.nome) + '" placeholder="Ex.: Contrato · Barbearia do Zé"></label>' +
      '<div class="g2"><label>Pasta<select name="pasta">' + opts(PASTAS, dc.pasta) + '</select></label><label>Cliente<input name="cliente" value="' + esc(dc.cliente) + '" placeholder="OnCall ou nome do cliente"></label></div>' +
      '<label>Link (Google Drive, Docs ou outro)<input name="link" type="url" value="' + esc(dc.link) + '" placeholder="https://…"></label>' +
      '<div class="g2"><label>Status<select name="status">' + opts(['Ativo', 'Rascunho', 'Enviado', 'Assinado'], dc.status) + '</select></label><label>Data<input name="data" type="date" value="' + esc(dc.data || hoje()) + '"></label></div>' +
      '<div class="ac">' + (novo ? '<span></span>' : '<button type="button" data-del>Apagar</button>') + '<span style="display:flex;gap:8px"><button type="button" data-x>Fechar</button><button class="p">Salvar</button></span></div>',
      function (f, close) { var d = Object.assign({}, dc); ['nome', 'pasta', 'cliente', 'link', 'status', 'data'].forEach(function (k) { d[k] = f[k].value.trim(); }); salvar('Documentos', d); close(); });
    var del = document.querySelector('.ocx [data-del]');
    if (del) del.onclick = function () { if (confirm('Tirar este documento do sistema? O arquivo continua onde está.')) { apagar('Documentos', dc.id); del.closest('.ocx').remove(); } };
  }
  function moverEtapa(l, etapa) {
    var d = Object.assign({}, l, { etapa: etapa, tipo: etapa ? 'Lead' : l.tipo });
    if (etapa === 'Fechado' && l.etapa !== 'Fechado') { d.status = 'Em conversa'; hist(d, 'Fechou negócio'); toast('Virou cliente'); }
    else hist(d, etapa ? 'Funil: ' + etapa : 'Saiu do funil');
    return salvar('Leads', d);
  }

  window.OC = {
    db: function () { return db; }, sync: function () { return syncTxt; }, hoje: hoje, dm: dm, hist: hist,
    on: function (f) { subs.push(f); return function () { subs = subs.filter(function (x) { return x !== f; }); }; },
    salvar: salvar, apagar: apagar, editarDoc: editarDoc, abrir: function (u) { if (u) window.open(u, '_blank', 'noopener'); }, carregar: carregar, editarLead: editarLead, moverEtapa: moverEtapa, toast: toast,
    planilha: function () { window.open(PLANILHA, '_blank', 'noopener'); },
    num: function (v) { return parseFloat(String(v || '').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.')) || 0; },
    brl: function (v) { return 'R$ ' + Math.round(v).toLocaleString('pt-BR'); }
  };
  function start() { if (!cfg) login(); else { addSair(); carregar(); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
