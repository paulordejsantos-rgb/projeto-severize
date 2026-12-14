/**
 * COMEMORAR — avisa a equipe da festa na mesa e guarda a data, com o aceite do cliente.
 * Mesmo painel de app/Comemorar.tsx do cardápio acd-pizzaria-premium. Mudou lá, mude aqui.
 * Usa do index.html: OP, comMesaECodigo, tratarFalha, mostrarNotif e narrar.
 */
(function () {
  'use strict';
  var SEM_MESA = 'Para comemorar com a equipe, escaneie o QR Code da sua mesa.';
  function el(id) { return document.getElementById(id); }
  var fundo = el('festa-bg'), form = el('festa-form'), aba = 'hoje', antes = null;

  function tipo() { return form.elements.festa.value; }
  function mostrarAba(nome) {
    aba = nome;
    form.querySelectorAll('[data-aba]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.aba === nome)); });
    el('festa-hoje').hidden = nome !== 'hoje';
    el('festa-data').hidden = nome !== 'data';
    el('fest-enviar').textContent = nome === 'hoje' ? 'Avisar a equipe' : 'Guardar a data';
  }
  function marcarErro(campo, erro) {
    form.querySelectorAll('[aria-invalid]').forEach(function (c) { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); });
    el('fest-erro').textContent = erro;
    if (!campo) return;
    var c = el('fest-' + campo);
    c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', 'fest-erro'); c.focus();
  }
  function abrir() {
    antes = document.activeElement;
    fundo.classList.add('open');
    el('festa-painel').focus();
  }
  // Fechar apaga tudo o que foi escolhido, para a surpresa não ficar na tela do celular.
  function fechar() {
    fundo.classList.remove('open');
    form.reset(); marcarErro('', ''); mostrarAba('hoje'); rotulo();
    if (antes) antes.focus();
  }
  function rotulo() { el('fest-nome-rotulo').textContent = tipo() === 'aniversario' ? 'Seu nome' : 'Nome do casal'; }
  function concluir(m) { fechar(); mostrarNotif(m); narrar(m); }

  function avisarEquipe(festa, segredo) {
    // Na surpresa, a tela e a narração dizem só "Pronto!": nada entrega o segredo.
    function fim(m) { concluir(segredo ? 'Pronto!' : m); }
    function demo() { fim('Equipe avisada! (demonstração)'); }
    async function acao(mesa, codigo) {
      var r = await OP.avisarFesta(mesa, codigo, festa, segredo);
      if (!r.ok) { tratarFalha(r, acao, SEM_MESA, demo); return; }
      fim('Pronto! A equipe já sabe da comemoração.');
    }
    comMesaECodigo(acao, SEM_MESA, demo);
  }
  function guardarData(c) {
    function demo() { concluir('Demonstração: nenhuma data foi guardada.'); }
    async function acao(mesa, codigo) {
      var r = await OP.guardarComemoracao(mesa, codigo, c);
      if (r.erro === 'limite') { concluir('Esta mesa já guardou muitas datas. Fale com a equipe.'); return; }
      if (!r.ok) { tratarFalha(r, acao, SEM_MESA, demo); return; }
      concluir('Data guardada! Vamos lembrar com carinho.');
    }
    comMesaECodigo(acao, SEM_MESA, demo);
  }

  el('festa-abrir').addEventListener('click', abrir);
  fundo.addEventListener('click', function (e) {
    if (e.target === fundo || e.target.closest('[data-fechar]')) { fechar(); return; }
    var b = e.target.closest('[data-aba]'); if (b) mostrarAba(b.dataset.aba);
  });
  fundo.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });
  form.addEventListener('change', function (e) { if (e.target.name === 'festa') rotulo(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (aba === 'hoje') { avisarEquipe(tipo(), el('fest-segredo').checked); return; }
    var c = { tipo: tipo(), nome: el('fest-nome').value, dia: Number(el('fest-dia').value), mes: Number(el('fest-mes').value),
              whatsapp: el('fest-whatsapp').value, aceite: el('fest-aceite').checked };
    var r = OP.conferirComemoracao(c);
    marcarErro(r.campo, r.erro);
    if (r.erro) return;
    c.nome = r.nome; c.whatsapp = r.whatsapp;
    guardarData(c);
  });
})();
