// Mindspyre Cursos: conta (login por código no e-mail), chamadas à API e utilidades
(function () {
  const API = 'https://opus.mindspyre.com/api';
  const CHAVE = 'mscursos_conta';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function conta() { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch { return null; } }
  function salvarConta(c) { try { c ? localStorage.setItem(CHAVE, JSON.stringify(c)) : localStorage.removeItem(CHAVE); } catch {} }

  async function api(acao, dados = {}, metodo = 'POST') {
    const c = conta();
    const h = { 'Content-Type': 'application/json' };
    if (c?.token) h.Authorization = 'Bearer ' + c.token;
    let url = `${API}/cursos`;
    const op = { method: metodo, headers: h };
    if (metodo === 'GET') url += '?' + new URLSearchParams({ acao, ...dados });
    else op.body = JSON.stringify({ acao, ...dados });
    const r = await fetch(url, op);
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && c) { salvarConta(null); }
    if (!r.ok) { const e = new Error(j.erro || 'Falha na conexão'); e.status = r.status; e.dados = j; throw e; }
    return j;
  }
  async function apiApps(fn, dados) {
    const r = await fetch(`${API}/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ app: 'cursos', ...dados }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'Falha na conexão');
    return j;
  }

  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3200);
  }

  // ---------- caixa de acesso ----------
  let aoEntrar = null;
  function montarOverlay() {
    if ($('#ovAcesso')) return;
    const d = document.createElement('div');
    d.className = 'ov'; d.id = 'ovAcesso';
    d.innerHTML = `<div class="cx" role="dialog" aria-modal="true" aria-labelledby="ovTit">
      <button class="fechar" aria-label="Fechar">×</button>
      <div id="passoEmail">
        <h2 id="ovTit">Entrar</h2>
        <p>Digite o seu e-mail. Enviamos um código de 6 números para você entrar, sem senha.</p>
        <label for="ovEmail">Seu e-mail</label>
        <input type="email" id="ovEmail" autocomplete="email" placeholder="voce@exemplo.com">
        <button class="btn btn-l" id="ovEnviar">Receber código</button>
        <div class="erro" id="ovErro1"></div>
      </div>
      <div id="passoCod" hidden>
        <h2>Confira o seu e-mail</h2>
        <p>Enviamos o código para <b id="ovEmailMostra"></b>. Ele vale por 15 minutos. Veja também a caixa de spam.</p>
        <label for="ovCod">Código</label>
        <input type="text" id="ovCod" class="cod" inputmode="numeric" maxlength="6" autocomplete="one-time-code">
        <button class="btn btn-l" id="ovEntrar">Entrar</button>
        <div class="erro" id="ovErro2"></div>
        <button class="lnk" id="ovTrocar">Usar outro e-mail</button>
      </div>
    </div>`;
    document.body.appendChild(d);
    const fechar = () => d.classList.remove('on');
    $('.fechar', d).onclick = fechar;
    d.addEventListener('click', (e) => { if (e.target === d) fechar(); });
    $('#ovEnviar').onclick = async () => {
      const email = $('#ovEmail').value.trim().toLowerCase();
      $('#ovErro1').textContent = '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $('#ovErro1').textContent = 'Confira o e-mail digitado.'; return; }
      $('#ovEnviar').disabled = true;
      try {
        await apiApps('app-codigo', { email });
        $('#ovEmailMostra').textContent = email;
        $('#passoEmail').hidden = true; $('#passoCod').hidden = false; $('#ovCod').focus();
      } catch (e) { $('#ovErro1').textContent = e.message; }
      $('#ovEnviar').disabled = false;
    };
    $('#ovEmail').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#ovEnviar').click(); });
    $('#ovCod').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); if (e.target.value.length === 6) $('#ovEntrar').click(); });
    $('#ovEntrar').onclick = async () => {
      const email = $('#ovEmailMostra').textContent, codigo = $('#ovCod').value;
      $('#ovErro2').textContent = '';
      if (codigo.length !== 6) { $('#ovErro2').textContent = 'Digite os 6 números do código.'; return; }
      $('#ovEntrar').disabled = true;
      try {
        const r = await apiApps('app-verificar', { email, codigo });
        salvarConta({ email: r.email, token: r.token });
        fechar(); desenharConta(); toast('Pronto, você entrou.');
        if (aoEntrar) { const f = aoEntrar; aoEntrar = null; f(); }
      } catch (e) { $('#ovErro2').textContent = e.message; }
      $('#ovEntrar').disabled = false;
    };
    $('#ovTrocar').onclick = () => { $('#passoCod').hidden = true; $('#passoEmail').hidden = false; $('#ovCod').value = ''; };
  }
  function entrar(depois, titulo) {
    montarOverlay();
    aoEntrar = depois || null;
    $('#ovTit').textContent = titulo || 'Entrar';
    $('#passoCod').hidden = true; $('#passoEmail').hidden = false;
    $('#ovAcesso').classList.add('on');
    setTimeout(() => $('#ovEmail').focus(), 50);
  }
  function sair() { salvarConta(null); location.reload(); }

  function desenharConta() {
    const el = $('#conta'); if (!el) return;
    const c = conta();
    el.innerHTML = c
      ? `<span class="em">${esc(c.email)}</span><button class="btn btn-s btn-mini" id="btSair">Sair</button>`
      : `<button class="btn btn-s btn-mini" id="btEntrar">Entrar</button>`;
    if (c) $('#btSair').onclick = sair; else $('#btEntrar').onclick = () => entrar(() => location.reload());
  }
  document.addEventListener('DOMContentLoaded', desenharConta);

  function baixarBase64(nome, tipo, b64) {
    const bin = atob(b64); const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u], { type: tipo }));
    const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const reais = (v) => 'R$ ' + Number(v).toFixed(2).replace('.', ',');

  window.MS = { API, $, esc, conta, api, apiApps, entrar, sair, toast, baixarBase64, reais };
})();
