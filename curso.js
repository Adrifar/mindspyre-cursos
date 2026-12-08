// Página do curso: vendas (visitante) e área do aluno (matriculado ou aula gratuita)
(() => {
  const { $, esc, api, conta, entrar, toast, baixarBase64, reais, API } = MS;
  const id = (location.pathname.match(/\/curso\/([a-z0-9-]+)/) || [])[1] || new URLSearchParams(location.search).get('c') || 'consultorio';
  let D = null; // resposta da API
  let feitas = new Set();
  const app = $('#app');
  const aulas = () => D.curso.modulos.flatMap((m) => m.aulas.map((a) => ({ ...a, modulo: m.titulo })));
  const minTotal = () => aulas().reduce((s, a) => s + (a.min || 0), 0);

  async function carregar() {
    try {
      D = await api('curso', { id }, 'GET');
    } catch (e) {
      app.innerHTML = `<div class="carregando">${e.status === 404 ? 'Curso não encontrado.' : 'Não foi possível carregar o curso agora. Tente recarregar a página.'}</div>`;
      return;
    }
    feitas = new Set(D.concluidas || []);
    document.title = `${D.curso.titulo} · Mindspyre Cursos`;
    rota();
  }
  window.addEventListener('hashchange', () => D && rota());

  function rota() {
    const h = location.hash.slice(1);
    if (h === 'avaliacao' && D.liberado) return avaliacao();
    if (h.startsWith('aula-')) return player(h.slice(5));
    if (D.liberado) return player(proxima()?.id || aulas()[0].id);
    vendas();
  }
  const proxima = () => aulas().find((a) => !feitas.has(a.id));

  // ---------- vendas ----------
  function vendas() {
    $('#btMenu').hidden = true;
    const c = D.curso, aberto = c.status === 'aberto' && c.preco > 0;
    const livre = aulas().find((a) => a.livre);
    let n = 0;
    app.innerHTML = `
    <main class="wrap">
      <section class="cv-hero">
        <div>
          ${aberto ? '<span class="selo">Inscrições abertas</span>' : '<span class="selo breve">Em breve</span>'}
          <h1>${esc(c.titulo).replace('na Prática', '<b>na Prática</b>')}</h1>
          <p class="sub">${esc(c.subtitulo)}</p>
          <p class="base">${esc(c.base)} · por ${esc(c.autor)}</p>
          <div class="fatos">
            <div class="fato"><b>${aulas().length}</b>aulas</div>
            <div class="fato"><b>${c.horas} h</b>certificado</div>
            <div class="fato"><b>${c.kit.length}</b>modelos editáveis</div>
            <div class="fato"><b>${c.modulos.length - 1}</b>módulos</div>
          </div>
          <div class="cta">
            ${aberto ? `<span class="preco">${reais(c.preco)} <small>acesso vitalício</small></span><button class="btn btn-p" id="btComprar">Quero me inscrever</button>` : ''}
            ${livre ? `<a class="btn btn-s" href="#aula-${livre.id}">Ver aula grátis</a>` : ''}
          </div>
          ${aberto ? '' : '<div class="aviso-breve">As inscrições abrem em breve. Assista às aulas de amostra e entre com o seu e-mail para acompanhar o lançamento.</div>'}
        </div>
        <img src="${esc(c.capa)}" alt="Capa do curso ${esc(c.titulo)}">
      </section>
      <section class="sec"><h2>O que você vai aprender</h2><ul class="lista-ok">${c.aprendizados.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section class="sec"><h2>Conteúdo do curso</h2>
        ${c.modulos.map((m, i) => `<details class="modulo" ${i < 2 ? 'open' : ''}><summary>${esc(m.titulo)}<span>${m.aulas.length} ${m.aulas.length > 1 ? 'aulas' : 'aula'} · ${m.aulas.reduce((s, a) => s + a.min, 0)} min</span></summary>
          <ol>${m.aulas.map((a) => `<li><span class="t"><span class="n">${String(n++).padStart(2, '0')}</span><span>${esc(a.titulo)}</span></span><span class="d">${a.livre ? `<a class="amostra" href="#aula-${a.id}">Grátis</a>` : ''}${a.min} min</span></li>`).join('')}</ol></details>`).join('')}
        <details class="modulo"><summary>Avaliação final e certificado<span>${c.questoes_prova} questões</span></summary><ol><li><span class="t">Nota mínima de ${c.nota_minima}% · certificado de ${c.horas} h com código de validação</span></li></ol></details>
      </section>
      <section class="sec"><h2>Para quem é</h2><ul class="lista-ok">${c.publico.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section class="sec"><h2>Kit de implantação incluído</h2><ul class="lista-ok">${c.kit.map((k) => `<li>${esc(k.nome)} <small style="color:var(--suave)">(${esc(k.tipo)})</small></li>`).join('')}</ul></section>
      <section class="sec"><h2>Quem ensina</h2>
        <div class="autor"><div class="av">${esc(c.autor.split(' ').map((p) => p[0]).filter((x) => /[A-Z]/.test(x)).slice(0, 2).join(''))}</div><div><b class="urb" style="font-size:20px">${esc(c.autor)}</b><p>${esc(c.autor_bio)}</p></div></div>
        <div class="livro-ref"><img src="/img/capa-livro-guia.jpg" alt="Capa do livro Guia Prático do Consultório Farmacêutico"><p>O curso segue a estrutura do livro <b style="color:#fff">Guia Prático do Consultório Farmacêutico (2ª edição)</b>: Fundamentos, Prática clínica e Gestão, com os apêndices transformados em modelos editáveis.</p></div>
      </section>
      <section class="sec" style="text-align:center;padding-bottom:70px">
        ${aberto ? `<button class="btn btn-p" id="btComprar2">Quero me inscrever · ${reais(c.preco)}</button>` : livre ? `<a class="btn btn-p" href="#aula-${livre.id}">Assistir à aula grátis</a>` : ''}
        ${D.logado ? '' : '<p style="color:var(--suave);font-size:14.5px;margin-top:14px">Já é aluno? <a href="#" id="lnkEntrar" style="color:var(--turquesa)">Entre com o seu e-mail</a>.</p>'}
      </section>
    </main>
    <footer class="rodape"><span>© Mindspyre · Inovação que inspira</span><span><a href="/">Todos os cursos</a> · <a href="/certificado/">Validar certificado</a></span></footer>`;
    window.scrollTo(0, 0);
    const comprar = () => (conta() ? pagar() : entrar(async () => { await carregar(); if (!D.liberado) pagar(); }, 'Entre para se inscrever'));
    $('#btComprar') && ($('#btComprar').onclick = comprar);
    $('#btComprar2') && ($('#btComprar2').onclick = comprar);
    $('#lnkEntrar') && ($('#lnkEntrar').onclick = (e) => { e.preventDefault(); entrar(carregar); });
  }

  // ---------- Pix ----------
  let polling = null;
  async function pagar() {
    try {
      const r = await api('comprar', { curso: id });
      if (r.ja_liberado) { toast('Sua matrícula já está ativa.'); return carregar(); }
      $('#pixQr').src = 'data:image/png;base64,' + r.qr_base64;
      $('#pixCod').value = r.pix_copia_cola || '';
      $('#pixStatus').textContent = 'Aguardando pagamento…';
      $('#ovPix').classList.add('on');
      $('#pixCopiar').onclick = async () => { try { await navigator.clipboard.writeText($('#pixCod').value); toast('Código Pix copiado.'); } catch { $('#pixCod').select(); } };
      clearInterval(polling);
      polling = setInterval(async () => {
        if (!$('#ovPix').classList.contains('on')) return clearInterval(polling);
        try {
          const s = await (await fetch(`${API}/status-colaboracao?ref=${encodeURIComponent(r.referencia)}`)).json();
          if (s.status === 'approved') {
            clearInterval(polling); $('#pixStatus').textContent = 'Pagamento confirmado! Liberando o curso…';
            setTimeout(() => { $('#ovPix').classList.remove('on'); location.hash = ''; carregar(); toast('Matrícula liberada. Bons estudos!'); }, 1200);
          }
        } catch {}
      }, 4000);
    } catch (e) { toast(e.message); }
  }

  // ---------- área do aluno ----------
  function lateral(atual) {
    const total = aulas().length, ok = aulas().filter((a) => feitas.has(a.id)).length;
    const pct = Math.round((ok / total) * 100);
    let html = `<h2>${esc(D.curso.titulo)}</h2>
      <div class="prog"><div class="barra"><i style="width:${pct}%"></i></div><small>${ok} de ${total} aulas concluídas · ${pct}%</small></div>`;
    D.curso.modulos.forEach((m) => {
      html += `<div class="lat-mod">${esc(m.titulo)}</div>`;
      m.aulas.forEach((a) => {
        const tranc = !a.html;
        html += `<button class="lat-aula ${a.id === atual ? 'ativa' : ''} ${feitas.has(a.id) ? 'feita' : ''} ${tranc ? 'trancada' : ''}" data-a="${a.id}"><span class="ck">${feitas.has(a.id) ? '✓' : tranc ? '🔒' : ''}</span><span>${esc(a.titulo)}<span class="mi">${a.min} min${a.livre && !D.liberado ? ' · grátis' : ''}</span></span></button>`;
      });
    });
    if (D.liberado) {
      html += D.certificado
        ? `<div class="lat-final">🎓 Curso concluído!<a class="btn btn-p btn-mini" href="/certificado/${esc(D.certificado.codigo)}">Ver certificado</a></div>`
        : `<div class="lat-final"><b>Avaliação final</b><br><span style="color:var(--suave)">${ok === total ? 'Tudo pronto: faça a avaliação.' : 'Liberada ao concluir todas as aulas.'}</span><a class="btn btn-p btn-mini" href="#avaliacao" ${ok === total ? '' : 'style="pointer-events:none;opacity:.5"'}>Fazer avaliação</a></div>`;
    } else {
      html += `<div class="lat-final">Você está vendo as aulas de amostra.<a class="btn btn-p btn-mini" href="#">Conhecer o curso</a></div>`;
    }
    return html;
  }

  function embedHTML(v, auto) {
    const al = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    if (v.tipo === 'youtube') return `<iframe src="https://www.youtube-nocookie.com/embed/${esc(v.id)}?rel=0&modestbranding=1${auto ? '&autoplay=1' : ''}" allow="${al}" allowfullscreen title="Vídeo da aula"></iframe>`;
    if (v.tipo === 'iframe') { let u = v.url; if (auto) u = /autoplay=/.test(u) ? u.replace(/autoplay=[^&]*/, 'autoplay=true') : u + (u.includes('?') ? '&' : '?') + 'autoplay=true'; return `<iframe src="${esc(u)}" allow="${al}" allowfullscreen title="Vídeo da aula"></iframe>`; }
    if (v.tipo === 'mp4') return `<video src="${esc(v.url)}" controls controlslist="nodownload" playsinline ${auto ? 'autoplay' : ''}></video>`;
    return '';
  }

  function videoHTML(v) {
    if (!v) return `<div class="sem"><div class="ic">▶</div><b style="color:#fff">Vídeo em produção</b><span>O conteúdo escrito desta aula já está disponível abaixo.</span></div>`;
    if (v.capa) return `<button type="button" class="capa-v" aria-label="Assistir ao vídeo da aula"><img src="${esc(v.capa)}" alt=""><span class="play" aria-hidden="true"></span></button>`;
    return embedHTML(v, false);
  }

  function player(aulaId) {
    const lista = aulas();
    const i = Math.max(0, lista.findIndex((a) => a.id === aulaId));
    const a = lista[i];
    $('#btMenu').hidden = false;
    app.innerHTML = `<div class="player"><aside class="lateral" id="lateral">${lateral(a.id)}</aside><section class="conteudo"><div class="in" id="aula"></div></section></div>`;
    $('#btMenu').onclick = () => $('#lateral').classList.toggle('on');
    app.querySelectorAll('.lat-aula').forEach((b) => (b.onclick = () => { location.hash = 'aula-' + b.dataset.a; }));
    const ant = lista[i - 1], prox = lista[i + 1];
    const el = $('#aula');
    if (!a.html) {
      el.innerHTML = `<div class="au-cab"><small>${esc(a.modulo)}</small><h1>${esc(a.titulo)}</h1></div>
        <div class="trancada-box"><div style="font-size:34px">🔒</div><h2>Aula para alunos matriculados</h2>
        <p>${D.curso.status === 'aberto' ? 'Inscreva-se para liberar todas as aulas, o kit de modelos e o certificado.' : 'As inscrições abrem em breve. Enquanto isso, assista às aulas de amostra.'}</p>
        <a class="btn btn-l" href="#">Conhecer o curso</a></div>`;
      window.scrollTo(0, 0); return;
    }
    const ckKey = `mscursos_ck_${id}_${a.id}`;
    let marc = []; try { marc = JSON.parse(localStorage.getItem(ckKey) || '[]'); } catch {}
    el.innerHTML = `
      <div class="video">${videoHTML(a.video)}</div>
      <div class="au-cab"><small>${esc(a.modulo)} · ${a.min} min</small><h1>${esc(a.titulo)}</h1>${a.sub ? `<p>${esc(a.sub)}</p>` : ''}</div>
      <div class="texto">${a.html}</div>
      ${a.materiais && a.materiais.length ? `<div class="bloco"><h3>Materiais para baixar</h3><div class="mats">${a.materiais.map((mid) => { const k = D.curso.kit.find((x) => x.id === mid); return k ? `<button class="mat" data-m="${k.id}"><span class="ext ${k.tipo === 'Excel' ? 'x' : ''}">${k.tipo === 'Excel' ? 'XLSX' : 'DOCX'}</span><span><b>${esc(k.nome)}</b><small>${esc(k.tipo)} · editável</small></span></button>` : ''; }).join('')}</div></div>` : ''}
      ${a.checklist && a.checklist.length ? `<div class="bloco chk"><h3>Checklist da aula</h3>${a.checklist.map((t, j) => `<label><input type="checkbox" data-j="${j}" ${marc.includes(j) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>` : ''}
      ${a.quiz && a.quiz.length ? `<div class="bloco" id="quiz"><h3>Teste rápido</h3>${a.quiz.map((q, j) => { const ord = q.o.map((t, k) => ({ t, k })).sort(() => Math.random() - 0.5); return `<div class="q" data-j="${j}"><p>${j + 1}. ${esc(q.p)}</p>${ord.map((o) => `<button class="op" data-k="${o.k}">${esc(o.t)}</button>`).join('')}<div class="exp" hidden></div></div>`; }).join('')}</div>` : ''}
      <div class="nav-aula">
        ${ant ? `<a class="btn btn-s" href="#aula-${ant.id}">← Anterior</a>` : '<span></span>'}
        <button class="btn ${feitas.has(a.id) ? 'btn-ok' : 'btn-l'}" id="btFeito">${feitas.has(a.id) ? '✓ Aula concluída' : 'Marcar como concluída'}</button>
        ${prox ? `<a class="btn btn-s" href="#aula-${prox.id}">Próxima →</a>` : D.liberado ? '<a class="btn btn-s" href="#avaliacao">Avaliação final →</a>' : '<span></span>'}
      </div>`;
    window.scrollTo(0, 0);
    const cv = el.querySelector('.capa-v');
    if (cv) cv.onclick = () => { cv.parentElement.innerHTML = embedHTML(a.video, true); };
    el.querySelectorAll('.chk input').forEach((c) => (c.onchange = () => {
      const s = new Set(marc); c.checked ? s.add(+c.dataset.j) : s.delete(+c.dataset.j); marc = [...s];
      try { localStorage.setItem(ckKey, JSON.stringify(marc)); } catch {}
    }));
    el.querySelectorAll('.q').forEach((qd) => qd.querySelectorAll('.op').forEach((b) => (b.onclick = () => {
      const q = a.quiz[+qd.dataset.j], k = +b.dataset.k;
      qd.querySelectorAll('.op').forEach((x) => { x.disabled = true; if (+x.dataset.k === q.c) x.classList.add('certa'); });
      if (k !== q.c) b.classList.add('errada');
      const ex = qd.querySelector('.exp'); ex.hidden = false; ex.textContent = (k === q.c ? 'Isso! ' : 'Não foi dessa vez. ') + q.e;
    })));
    el.querySelectorAll('.mat').forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try { const r = await api('material', { curso: id, id: b.dataset.m }); baixarBase64(r.nome, r.tipo, r.base64); }
      catch (e) { toast(e.message); }
      b.disabled = false;
    }));
    $('#btFeito').onclick = async () => {
      if (!conta()) return entrar(async () => { await carregar(); location.hash = 'aula-' + a.id; }, 'Entre para salvar o seu progresso');
      const feito = !feitas.has(a.id);
      $('#btFeito').disabled = true;
      try {
        await api('concluir', { curso: id, aula: a.id, feito });
        feito ? feitas.add(a.id) : feitas.delete(a.id);
        if (feito && prox) { toast('Aula concluída!'); location.hash = 'aula-' + prox.id; }
        else player(a.id);
        if (feito && D.liberado && feitas.size === lista.length) toast('Todas as aulas concluídas! A avaliação final está liberada.');
      } catch (e) { toast(e.message); $('#btFeito').disabled = false; }
    };
  }

  // ---------- avaliação final ----------
  async function avaliacao() {
    $('#btMenu').hidden = false;
    app.innerHTML = `<div class="player"><aside class="lateral" id="lateral">${lateral('')}</aside><section class="conteudo"><div class="in" id="aula"><div class="carregando" style="color:var(--tinta-2)">Preparando a avaliação…</div></div></section></div>`;
    $('#btMenu').onclick = () => $('#lateral').classList.toggle('on');
    app.querySelectorAll('.lat-aula').forEach((b) => (b.onclick = () => { location.hash = 'aula-' + b.dataset.a; }));
    const el = $('#aula');
    if (D.certificado) { el.innerHTML = `<div class="trancada-box"><div style="font-size:40px">🎓</div><h2>Você já foi aprovado</h2><p>Seu certificado está disponível.</p><a class="btn btn-l" href="/certificado/${esc(D.certificado.codigo)}">Ver certificado</a></div>`; return; }
    let P;
    try { P = await api('prova', { curso: id }); }
    catch (e) {
      el.innerHTML = `<div class="trancada-box"><h2>Avaliação ainda não liberada</h2><p>${esc(e.message)}</p>${e.dados?.faltam ? `<p style="font-size:14.5px">Faltam: ${e.dados.faltam.map(esc).join(' · ')}</p>` : ''}</div>`;
      return;
    }
    el.innerHTML = `<div class="au-cab"><small>Avaliação final</small><h1>${esc(D.curso.titulo)}</h1><p>${P.questoes.length} questões · nota mínima ${P.minimo}% · você pode refazer quantas vezes precisar.</p></div>
      <div class="bloco"><h3>Nome para o certificado</h3><p style="margin:0 0 8px;color:var(--tinta-2);font-size:15px">Escreva o nome completo, como deve aparecer no certificado.</p>
      <input type="text" id="nomeCert" maxlength="120" style="width:100%;height:48px;border-radius:12px;border:1.5px solid var(--linha);padding:0 14px;font-size:16px;font-family:inherit" placeholder="Nome completo"></div>
      <div class="bloco" id="prova">${P.questoes.map((q, j) => `<div class="q" data-q="${esc(q.id)}"><p>${j + 1}. ${esc(q.p)}</p>${q.o.map((o) => `<label class="op" style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="radio" name="q${j}" value="${o.i}" style="margin-top:4px;accent-color:var(--roxo-2)"><span>${esc(o.t)}</span></label>`).join('')}</div>`).join('')}</div>
      <div class="nav-aula"><span id="faltamQ" style="color:var(--tinta-2);font-size:14.5px"></span><button class="btn btn-l" id="btEnviar">Enviar respostas</button></div>
      <div id="resultado"></div>`;
    window.scrollTo(0, 0);
    const contar = () => { const n = el.querySelectorAll('#prova input:checked').length; $('#faltamQ').textContent = `${n} de ${P.questoes.length} respondidas`; return n; };
    el.querySelector('#prova').addEventListener('change', contar); contar();
    $('#btEnviar').onclick = async () => {
      const nome = $('#nomeCert').value.trim();
      if (contar() < P.questoes.length) return toast('Responda todas as questões.');
      if (nome.length < 5 || !nome.includes(' ')) { $('#nomeCert').focus(); return toast('Escreva o seu nome completo para o certificado.'); }
      const respostas = [...el.querySelectorAll('#prova .q')].map((qd) => ({ q: qd.dataset.q, r: +qd.querySelector('input:checked').value }));
      $('#btEnviar').disabled = true;
      try {
        const r = await api('enviar-prova', { curso: id, respostas, nome });
        if (r.aprovado && r.certificado) {
          D.certificado = r.certificado;
          $('#resultado').innerHTML = `<div class="trancada-box" style="margin-top:22px"><div style="font-size:40px">🎉</div><h2>Aprovado com ${String(r.nota).replace('.', ',')}%</h2><p>Você acertou ${r.acertos} de ${r.total}. Seu certificado foi emitido.</p><a class="btn btn-l" href="/certificado/${esc(r.certificado.codigo)}">Ver e baixar o certificado</a></div>`;
          $('#lateral').innerHTML = lateral('');
        } else {
          $('#resultado').innerHTML = `<div class="trancada-box" style="margin-top:22px"><h2>${String(r.nota).replace('.', ',')}%: ainda não foi desta vez</h2><p>Você acertou ${r.acertos} de ${r.total}. Revise as aulas e tente de novo; as questões mudam a cada tentativa.</p><button class="btn btn-l" onclick="location.reload()">Fazer nova tentativa</button></div>`;
        }
        $('#resultado').scrollIntoView({ behavior: 'smooth' });
      } catch (e) { toast(e.message); $('#btEnviar').disabled = false; }
    };
  }

  carregar();
})();
