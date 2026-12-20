import test from 'node:test'; import assert from 'node:assert/strict';
import { PAGINAS, FOLHAS, ABAS, folhaDaFrente, folhaDoVerso, ladoEsquerdo, ladoDireito, focoParaAbertura } from '../src/roteiro.js';
import { PROJETOS } from '../src/dados.js';

test('22 páginas: forro da capa, 20 faces de 10 folhas, forro da contracapa', () => {
  assert.equal(PAGINAS.length, 22);
  assert.equal(FOLHAS, 10);
  assert.equal(PAGINAS[0].tipo, 'sobre');
  assert.equal(PAGINAS[21].tipo, 'contracapa');
});

test('cada projeto aparece uma vez, na ordem', () => {
  const ids = PAGINAS.filter(p => p.tipo === 'projeto').map(p => p.projeto.id);
  assert.deepEqual(ids, PROJETOS.map(p => p.id));
});

test('folha k: frente é a página 2k+1, verso é a 2k+2', () => {
  assert.equal(folhaDaFrente(0), 1);
  assert.equal(folhaDoVerso(0), 2);
  assert.equal(folhaDoVerso(FOLHAS - 1), 20);
});

test('abertura k mostra páginas 2k (esquerda) e 2k+1 (direita)', () => {
  assert.equal(ladoEsquerdo(0), 0);
  assert.equal(ladoDireito(0), 1);
  assert.equal(ladoDireito(FOLHAS), 21);
});

test('cada aba leva a uma abertura onde a seção começa', () => {
  const titulo = { jogos: 'Jogos', sites: 'Sites', apps: 'Apps' };
  for (const aba of ABAS) {
    const esq = PAGINAS[ladoEsquerdo(aba.abertura)], dir = PAGINAS[ladoDireito(aba.abertura)];
    if (aba.secao === 'indice') assert.equal(dir.tipo, 'indice');
    else if (aba.secao === 'contato') assert.equal(esq.tipo, 'contato');
    else {
      assert.equal(esq.tipo, 'secao'); assert.equal(esq.secao, aba.secao);
      assert.equal(dir.tipo, 'projeto'); assert.equal(dir.projeto.categoria, aba.secao, titulo[aba.secao]);
    }
  }
  assert.deepEqual(ABAS.map(a => a.numero), ['01', '02', '03', '04', '05']);
});

test('no celular, a página em foco n fica na abertura floor(n/2)', () => {
  assert.equal(focoParaAbertura(0), 0);
  assert.equal(focoParaAbertura(1), 0);
  assert.equal(focoParaAbertura(2), 1);
  assert.equal(focoParaAbertura(21), 10);
});
