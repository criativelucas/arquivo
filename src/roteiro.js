// A ordem das páginas do fichário. Tudo que é 3D e tudo que é lista simples sai daqui.
//
// PAGINAS[0]  = forro de dentro da capa (aparece à esquerda quando o fichário abre)
// PAGINAS[1..20] = as 20 faces das 10 folhas: folha k tem frente 2k+1 e verso 2k+2
// PAGINAS[21] = forro de dentro da contracapa (à direita depois da última folha)
// Abertura k (0..10) = capa aberta + k folhas viradas: mostra PAGINAS[2k] à esquerda e PAGINAS[2k+1] à direita.
import { PROJETOS, CATEGORIAS } from './dados.js';

const proj = cat => PROJETOS.filter(p => p.categoria === cat).map(p => ({ tipo: 'projeto', projeto: p }));
const secao = (s, n) => ({ tipo: 'secao', secao: s, numero: n });

export const PAGINAS = [
  { tipo: 'sobre' },
  { tipo: 'indice' },
  secao('jogos', '02'), ...proj('jogos'),
  secao('sites', '03'), ...proj('sites'),
  { tipo: 'bastidores' },
  secao('apps', '04'), ...proj('apps'),
  { tipo: 'contato' },
  { tipo: 'apoiar' },
  { tipo: 'fim' },
  { tipo: 'contracapa' },
];

export const FOLHAS = (PAGINAS.length - 2) / 2;

export const folhaDaFrente = k => 2 * k + 1;
export const folhaDoVerso = k => 2 * k + 2;
export const ladoEsquerdo = abertura => 2 * abertura;
export const ladoDireito = abertura => 2 * abertura + 1;
export const focoParaAbertura = n => Math.floor(n / 2);

const aberturaOnde = (teste) => focoParaAbertura(PAGINAS.findIndex(teste));

// As cinco abas coloridas. Cada uma fica presa na folha que está por cima, à direita, na sua abertura.
export const ABAS = [
  { numero: '01', secao: 'indice', titulo: 'Índice', cor: '#c8ff3e', abertura: 0 },
  { numero: '02', secao: 'jogos', titulo: CATEGORIAS.jogos.titulo, cor: '#ff6b4a', abertura: aberturaOnde(p => p.secao === 'jogos') },
  { numero: '03', secao: 'sites', titulo: CATEGORIAS.sites.titulo, cor: '#ffc94a', abertura: aberturaOnde(p => p.secao === 'sites') },
  { numero: '04', secao: 'apps', titulo: CATEGORIAS.apps.titulo, cor: '#7fb8ff', abertura: aberturaOnde(p => p.secao === 'apps') },
  { numero: '05', secao: 'contato', titulo: 'Contato', cor: '#c9a7ff', abertura: aberturaOnde(p => p.tipo === 'contato') },
];

export const corDaSecao = s => (ABAS.find(a => a.secao === s) || ABAS[0]).cor;

// Número "de capa" do projeto: 01..12, na ordem do arquivo.
export const numeroDoProjeto = p => String(PROJETOS.indexOf(p) + 1).padStart(2, '0');
