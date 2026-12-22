import test from 'node:test'; import assert from 'node:assert/strict';
import { PAGINAS, FOLHAS, ABAS, folhaDaFrente, folhaDoVerso, ladoEsquerdo, ladoDireito, focoParaAbertura } from '../src/roteiro.js';
import { PROJETOS } from '../src/dados.js';

test('18 projetos: 7 jogos, 7 sites, 4 apps', () => {
  const n = c => PROJETOS.filter(p => p.categoria === c).length;
  assert.deepEqual([PROJETOS.length, n('jogos'), n('sites'), n('apps')], [18, 7, 7, 4]);
});

test('forro da capa, faces das folhas, forro da contracapa', () => {
  assert.equal(PAGINAS.length, 2 * FOLHAS + 2);
  assert.equal(PAGINAS[0].tipo, 'sobre');
  assert.equal(PAGINAS.at(-1).tipo, 'contracapa');
  assert.equal(PAGINAS.at(-2).tipo, 'bastidores');
});

test('cada projeto aparece uma vez, na ordem', () => {
  const ids = PAGINAS.filter(p => p.tipo === 'projeto').map(p => p.projeto.id);
  assert.deepEqual(ids, PROJETOS.map(p => p.id));
});

test('folha k: frente é a página 2k+1, verso é a 2k+2', () => {
  assert.equal(folhaDaFrente(0), 1);
  assert.equal(folhaDoVerso(0), 2);
  assert.equal(folhaDoVerso(FOLHAS - 1), PAGINAS.length - 2);
});

test('abertura k mostra páginas 2k (esquerda) e 2k+1 (direita)', () => {
  assert.equal(ladoEsquerdo(0), 0);
  assert.equal(ladoDireito(0), 1);
  assert.equal(ladoDireito(FOLHAS), PAGINAS.length - 1);
});

test('divisórias e contato sempre caem na página da esquerda', () => {
  PAGINAS.forEach((p, n) => {
    if (p.tipo === 'secao' || p.tipo === 'contato') assert.equal(n % 2, 0, `${p.tipo} ${p.secao || ''} na página ${n}`);
  });
});

test('cada aba leva a uma abertura onde a seção começa', () => {
  for (const aba of ABAS) {
    const esq = PAGINAS[ladoEsquerdo(aba.abertura)], dir = PAGINAS[ladoDireito(aba.abertura)];
    if (aba.secao === 'indice') assert.equal(dir.tipo, 'indice');
    else if (aba.secao === 'contato') assert.equal(esq.tipo, 'contato');
    else {
      assert.equal(esq.tipo, 'secao'); assert.equal(esq.secao, aba.secao);
      assert.equal(dir.tipo, 'projeto'); assert.equal(dir.projeto.categoria, aba.secao);
    }
  }
  assert.deepEqual(ABAS.map(a => a.numero), ['01', '02', '03', '04', '05']);
});

test('no celular, a página em foco n fica na abertura floor(n/2)', () => {
  assert.equal(focoParaAbertura(0), 0);
  assert.equal(focoParaAbertura(1), 0);
  assert.equal(focoParaAbertura(2), 1);
  assert.equal(focoParaAbertura(PAGINAS.length - 1), FOLHAS);
});

test('ordem do arquivo: Sites, depois Apps, por fim Jogos', () => {
  assert.deepEqual(PAGINAS.filter(p => p.tipo === 'secao').map(p => p.secao), ['sites', 'apps', 'jogos']);
  assert.deepEqual(ABAS.map(a => a.secao), ['indice', 'sites', 'apps', 'jogos', 'contato']);
  assert.equal(PROJETOS[0].categoria, 'sites');
  assert.equal(PROJETOS.at(-1).categoria, 'jogos');
});
