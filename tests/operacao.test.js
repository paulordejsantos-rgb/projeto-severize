// Rode com: node --test tests/operacao.test.js
const test = require('node:test');
const assert = require('node:assert');
const OP = require('../operacao.js');

test('o restaurante é o Bistrô Elegante', () => {
  assert.strictEqual(OP.RESTAURANTE, 'Bistrô Elegante');
});

test('sem mesa no endereço, a demonstração simula; com mesa, é de verdade', () => {
  assert.strictEqual(OP.emDemonstracao(null, true), true);
  assert.strictEqual(OP.emDemonstracao(4, true), false);
  assert.strictEqual(OP.emDemonstracao(null, false), false);
});

test('mesa do endereço só aceita número inteiro positivo', () => {
  assert.strictEqual(OP.lerMesa('?mesa=7'), 7);
  assert.strictEqual(OP.lerMesa('?mesa=0'), null);
  assert.strictEqual(OP.lerMesa('?mesa=abc'), null);
  assert.strictEqual(OP.lerMesa(''), null);
});

test('carrinho vira a lista de itens do pedido, com observação e limites do banco', () => {
  const itens = OP.itensDoCarrinho({
    1: { nome: 'Moqueca de peixe', qty: 2, preco: 89.9, obs: 'sem coentro' },
    12: { nome: 'Água mineral', qty: 60, preco: 6, obs: '' },
  });
  assert.deepStrictEqual(itens, [
    { nome: 'Moqueca de peixe', qtd: 2, preco: 89.9, obs: 'sem coentro' },
    { nome: 'Água mineral', qtd: 50, preco: 6 },
  ]);
});

test('um pedido feito durante a consulta não perde o acompanhamento', () => {
  assert.deepStrictEqual(OP.tokensQueFicam(['a', 'b', 'c'], ['a', 'b'], ['b']), ['b', 'c']);
});

test('erro desconhecido vira mensagem genérica', () => {
  assert.strictEqual(OP.mensagemErro('codigo_errado'), 'Código incorreto — confira com o garçom.');
  assert.strictEqual(OP.mensagemErro('xyz'), 'Não foi possível concluir. Tente de novo.');
});
