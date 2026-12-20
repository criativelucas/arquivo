// A ordem das páginas do fichário. Tudo que é 3D e tudo que é lista simples sai daqui.
//
// PAGINAS[0]  = forro de dentro da capa (aparece à esquerda quando o fichário abre)
// PAGINAS[1..2F] = as faces das F folhas: folha k tem frente 2k+1 e verso 2k+2
// PAGINAS[última] = forro de dentro da contracapa (à direita depois da última folha)
// Abertura k (0..F) = capa aberta + k folhas viradas: mostra PAGINAS[2k] à esquerda e PAGINAS[2k+1] à direita.
import { PROJETOS, CATEGORIAS, ORDEM } from './dados.js';

const proj = cat => PROJETOS.filter(p => p.categoria === cat).map(p => ({ tipo: 'projeto', projeto: p }));
const secao = (s, n) => ({ tipo: 'secao', secao: s, numero: n });

// Monta a sequência e encaixa uma página "nota" onde for preciso para que divisórias e contato
// caiam sempre à esquerda, e o último verso fique antes da contracapa. Projeto novo não desalinha nada.
function montar() {
  const lista = [{ tipo: 'sobre' }, { tipo: 'indice' }];
  const naEsquerda = pag => { if (lista.length % 2 === 1) lista.push({ tipo: 'nota' }); lista.push(pag); };
  for (const [i, s] of ORDEM.entries()) {
    naEsquerda(secao(s, String(i + 2).padStart(2, '0')));
    lista.push(...proj(s));
  }
  naEsquerda({ tipo: 'contato' });
  lista.push({ tipo: 'apoiar' });
  naEsquerda({ tipo: 'bastidores' });
  lista.push({ tipo: 'contracapa' });
  return lista;
}

export const PAGINAS = montar();

export const FOLHAS = (PAGINAS.length - 2) / 2;

export const folhaDaFrente = k => 2 * k + 1;
export const folhaDoVerso = k => 2 * k + 2;
export const ladoEsquerdo = abertura => 2 * abertura;
export const ladoDireito = abertura => 2 * abertura + 1;
export const focoParaAbertura = n => Math.floor(n / 2);

const aberturaOnde = (teste) => focoParaAbertura(PAGINAS.findIndex(teste));

// As cinco abas coloridas. Cada uma fica presa na folha que está por cima, à direita, na sua abertura.
const COR = { jogos: '#ff6b4a', sites: '#ffc94a', apps: '#7fb8ff' };
export const ABAS = [
  { numero: '01', secao: 'indice', titulo: 'Índice', cor: '#c8ff3e', abertura: 0 },
  ...ORDEM.map((s, i) => ({
    numero: String(i + 2).padStart(2, '0'), secao: s, titulo: CATEGORIAS[s].titulo, cor: COR[s],
    abertura: aberturaOnde(p => p.secao === s),
  })),
  { numero: '05', secao: 'contato', titulo: 'Contato', cor: '#c9a7ff', abertura: aberturaOnde(p => p.tipo === 'contato') },
];

export const corDaSecao = s => (ABAS.find(a => a.secao === s) || ABAS[0]).cor;

// Número "de capa" do projeto: 01..12, na ordem do arquivo.
export const numeroDoProjeto = p => String(PROJETOS.indexOf(p) + 1).padStart(2, '0');
