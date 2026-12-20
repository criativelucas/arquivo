import test from 'node:test'; import assert from 'node:assert/strict';
import { htmlLista, tituloPagina } from '../src/lista.js';
import { PROJETOS, CONTATO } from '../src/dados.js';
import { PAGINAS } from '../src/roteiro.js';

test('lista simples (sem 3D) traz os 12 projetos em nova aba, WhatsApp e Pix', () => {
  const h = htmlLista();
  for (const p of PROJETOS) assert.ok(h.includes(`href="${p.url}" target="_blank" rel="noopener"`), p.id);
  assert.ok(h.includes(`href="${CONTATO.whatsapp}"`));
  assert.ok(h.includes(`data-copiar="${CONTATO.pixChave}"`));
  assert.doesNotMatch(h.replace(/(href|src)="[^"]*"/g, ''), /github|código/i);
});

test('toda página tem um título para leitor de tela', () => {
  PAGINAS.forEach((_, n) => assert.ok(tituloPagina(n).length > 2, `página ${n}`));
});
