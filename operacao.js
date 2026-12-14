/**
 * OPERAÇÃO EM TEMPO REAL — envia pedido e chamados ao Caixa e à Cozinha
 * (painel.acasaedesigner.com/bistro-elegante/caixa.html e cozinha.html).
 * Funções do banco: migracoes/2026-12-10_operacao_tempo_real.sql no repo Painel-Avaliacoes.
 * Mesma lógica de app/operacao.ts do cardápio acd-pizzaria-premium. Mudou lá, mude aqui.
 * Testes: node --test tests/operacao.test.js
 */
(function (raiz) {
  'use strict';

  var SUPABASE_URL = 'https://chwxepwdsyspcdkalaic.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNod3hlcHdkc3lzcGNka2FsYWljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjUxOTksImV4cCI6MjA5MjA0MTE5OX0.sCcGeN9AxTBTNDMlOia2JPJR-HRxo2vQDHB6ojhbXWk';

  var RESTAURANTE = 'Bistrô Elegante';

  // Demonstração: quem abre sem o QR Code da mesa (?mesa=N) faz um pedido de mentira,
  // com aviso na tela. Num restaurante de verdade, troque para false.
  var DEMO_SEM_MESA = true;

  var MENSAGEM_ERRO = {
    mesa_fechada: 'Peça ao garçom para abrir a sua mesa.',
    codigo_errado: 'Código incorreto — confira com o garçom.',
    bloqueada: 'Muitas tentativas. Chame o garçom.',
    itens_invalidos: 'Não foi possível enviar este pedido.',
    limite: 'Muitos pedidos seguidos. Aguarde um pouco.',
    mesa_inexistente: 'Mesa não encontrada.',
    dados_invalidos: 'Confira os dados e tente de novo.',
    sem_aceite: 'Marque que aceita receber a mensagem.',
    rede: 'Sem conexão. Tente de novo.'
  };

  function mensagemErro(erro) {
    return (erro && MENSAGEM_ERRO[erro]) || 'Não foi possível concluir. Tente de novo.';
  }

  function emDemonstracao(mesa, demoLigada) {
    if (demoLigada === undefined) demoLigada = DEMO_SEM_MESA;
    return !!demoLigada && mesa === null;
  }

  function lerMesa(busca) {
    var v = new URLSearchParams(busca || '').get('mesa');
    if (!v || !/^\d+$/.test(v)) return null;
    var n = parseInt(v, 10);
    return n > 0 ? n : null;
  }

  // Carrinho do cardápio ({id: {nome, qty, preco, obs}}) → itens de fazer_pedido.
  // Limites iguais aos do banco: nome até 80, qtd 1–50, obs até 200.
  function itensDoCarrinho(carrinho) {
    return Object.keys(carrinho).map(function (k) {
      var i = carrinho[k];
      var item = { nome: String(i.nome).slice(0, 80), qtd: Math.max(1, Math.min(50, i.qty)), preco: Math.round(i.preco * 100) / 100 };
      if (i.obs && String(i.obs).trim()) item.obs = String(i.obs).trim().slice(0, 200);
      return item;
    });
  }

  function tokensQueFicam(atuais, enviados, devolvidos) {
    var sumiram = enviados.filter(function (t) { return devolvidos.indexOf(t) === -1; });
    return atuais.filter(function (t) { return sumiram.indexOf(t) === -1; });
  }

  // ── guardado no aparelho ──
  var CHAVE_TOKENS = 'acd_pedidos_tokens';
  function chaveCodigo(mesa) { return 'acd_codigo_mesa_' + mesa; }

  function codigoGuardado(mesa) {
    try { var c = localStorage.getItem(chaveCodigo(mesa)); return c && /^\d{4}$/.test(c) ? c : null; } catch (e) { return null; }
  }
  function guardarCodigo(mesa, codigo) { try { localStorage.setItem(chaveCodigo(mesa), codigo); } catch (e) {} }
  function esquecerCodigo(mesa) { try { localStorage.removeItem(chaveCodigo(mesa)); } catch (e) {} }

  function tokensGuardados() {
    try {
      var t = JSON.parse(localStorage.getItem(CHAVE_TOKENS) || '[]');
      return Array.isArray(t) ? t.filter(function (x) { return typeof x === 'string'; }).slice(-20) : [];
    } catch (e) { return []; }
  }
  function definirTokens(tokens) { try { localStorage.setItem(CHAVE_TOKENS, JSON.stringify(tokens.slice(-20))); } catch (e) {} }
  function guardarToken(token) {
    definirTokens(tokensGuardados().filter(function (t) { return t !== token; }).concat([token]));
  }

  // ── chamadas ao banco (nunca lançam erro: devolvem {ok:false, erro}) ──
  function rpc(nome, args) {
    return fetch(SUPABASE_URL + '/rest/v1/rpc/' + nome, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY },
      body: JSON.stringify(args)
    }).then(function (r) {
      if (!r.ok) return { ok: false, erro: 'rede' };
      return r.json().then(function (d) { return d && typeof d === 'object' ? d : { ok: false, erro: 'rede' }; });
    }).catch(function () { return { ok: false, erro: 'rede' }; });
  }

  function conferirCodigo(mesa, codigo) { return rpc('conferir_codigo', { p_restaurante: RESTAURANTE, p_mesa: mesa, p_codigo: codigo }); }
  function fazerPedido(mesa, codigo, itens) { return rpc('fazer_pedido', { p_restaurante: RESTAURANTE, p_mesa: mesa, p_codigo: codigo, p_itens: itens }); }
  function chamar(mesa, codigo, tipo) { return rpc('chamar', { p_restaurante: RESTAURANTE, p_mesa: mesa, p_codigo: codigo, p_tipo: tipo }); }
  function verMeusPedidos(tokens) { return rpc('ver_meus_pedidos', { p_tokens: tokens.slice(-20) }); }

  // ── comemorações (migracoes/2026-12-13_comemoracoes.sql no repo Painel-Avaliacoes) ──
  function diasDoMes(mes) { return mes === 2 ? 29 : [4, 6, 9, 11].indexOf(mes) >= 0 ? 30 : 31; }

  // As mesmas regras do banco, para avisar antes de enviar. `campo` diz onde pôr o foco.
  function conferirComemoracao(c) {
    var nome = c.nome.trim().replace(/\s+/g, ' ');
    var whatsapp = c.whatsapp.replace(/\D/g, '');
    if (/^55\d{10,11}$/.test(whatsapp)) whatsapp = whatsapp.slice(2);
    function falta(campo, erro) { return { erro: erro, campo: campo, nome: nome, whatsapp: whatsapp }; }
    if (!nome) return falta('nome', 'Escreva o nome.');
    if (!c.dia) return falta('dia', 'Escolha o dia.');
    if (!c.mes) return falta('mes', 'Escolha o mês.');
    if (c.dia > diasDoMes(c.mes)) return falta('dia', 'Esse dia não existe neste mês.');
    if (!/^[1-9]\d{9,10}$/.test(whatsapp)) return falta('whatsapp', 'Confira o WhatsApp, com o DDD.');
    if (!c.aceite) return falta('aceite', 'Marque que aceita receber a mensagem.');
    return falta('', '');
  }
  function avisarFesta(mesa, codigo, festa, segredo) {
    return rpc('avisar_festa', { p_restaurante: RESTAURANTE, p_mesa: mesa, p_codigo: codigo, p_festa: festa, p_segredo: segredo });
  }
  function guardarComemoracao(mesa, codigo, c) {
    return rpc('guardar_comemoracao', {
      p_restaurante: RESTAURANTE, p_mesa: mesa, p_codigo: codigo, p_tipo: c.tipo, p_nome: c.nome,
      p_dia: c.dia, p_mes: c.mes, p_whatsapp: c.whatsapp, p_aceite: c.aceite
    });
  }

  var Operacao = {
    diasDoMes: diasDoMes, conferirComemoracao: conferirComemoracao, avisarFesta: avisarFesta, guardarComemoracao: guardarComemoracao,
    RESTAURANTE: RESTAURANTE, mensagemErro: mensagemErro, emDemonstracao: emDemonstracao, lerMesa: lerMesa,
    itensDoCarrinho: itensDoCarrinho, tokensQueFicam: tokensQueFicam,
    codigoGuardado: codigoGuardado, guardarCodigo: guardarCodigo, esquecerCodigo: esquecerCodigo,
    tokensGuardados: tokensGuardados, definirTokens: definirTokens, guardarToken: guardarToken,
    conferirCodigo: conferirCodigo, fazerPedido: fazerPedido, chamar: chamar, verMeusPedidos: verMeusPedidos
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Operacao;
  else raiz.Operacao = Operacao;
})(typeof window !== 'undefined' ? window : this);
