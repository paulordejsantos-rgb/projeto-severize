// Rode com: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const { conferirComemoracao, diasDoMes } = require('../operacao.js');

const certo = { tipo: 'aniversario', nome: ' Lúcia ', dia: 13, mes: 12, whatsapp: '(21) 98765-4321', aceite: true };

test('cadastro completo passa, sem espaços nem símbolos', () => {
  assert.deepStrictEqual(conferirComemoracao(certo), { erro: '', campo: '', nome: 'Lúcia', whatsapp: '21987654321' });
  assert.strictEqual(conferirComemoracao({ ...certo, whatsapp: '+55 21 98765-4321' }).whatsapp, '21987654321');
});
test('cada falta aponta o campo, na ordem da tela', () => {
  assert.strictEqual(conferirComemoracao({ ...certo, nome: '  ' }).campo, 'nome');
  assert.strictEqual(conferirComemoracao({ ...certo, dia: 0 }).campo, 'dia');
  assert.strictEqual(conferirComemoracao({ ...certo, mes: 0 }).campo, 'mes');
  assert.strictEqual(conferirComemoracao({ ...certo, dia: 31, mes: 4 }).campo, 'dia');
  assert.strictEqual(conferirComemoracao({ ...certo, whatsapp: '98765-4321' }).campo, 'whatsapp');
  assert.strictEqual(conferirComemoracao({ ...certo, whatsapp: '0219876543' }).campo, 'whatsapp');
  assert.strictEqual(conferirComemoracao({ ...certo, aceite: false }).campo, 'aceite');
});
test('29 de fevereiro existe', () => {
  assert.strictEqual(diasDoMes(2), 29);
  assert.strictEqual(conferirComemoracao({ ...certo, dia: 29, mes: 2 }).erro, '');
});
