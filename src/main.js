// Liga o fichário 3D à interface: abas, setas, links da página aberta, Pix e a versão em lista.
import { ABAS, PAGINAS, FOLHAS } from './roteiro.js';
import { CONTATO } from './dados.js';
import { tituloPagina } from './lista.js';

const raiz = document.documentElement;
const $ = id => document.getElementById(id);
const dica = $('dica'), painel = $('painel'), nesta = $('nesta'), abasEl = $('abas');
let fichario = null, ultimo = null;

function semTresD() {
  raiz.classList.add('sem-3d');
  $('carregando').classList.add('pronto');
}
$('ver-lista').addEventListener('click', () => {
  const lista = raiz.classList.toggle('sem-3d');
  $('ver-lista').textContent = lista ? 'ver o fichário' : 'ver em lista';
  if (!fichario && !lista) location.reload();
  scrollTo(0, 0);
});

// Pix: na lista simples e nos links da página aberta.
let tempoAviso = 0;
function avisar(texto) {
  const a = $('aviso');
  a.textContent = texto; a.classList.add('visivel');
  clearTimeout(tempoAviso); tempoAviso = setTimeout(() => a.classList.remove('visivel'), 2600);
}
async function copiarPix() {
  try {
    await navigator.clipboard.writeText(CONTATO.pixChave);
    avisar('Chave Pix copiada');
  } catch {
    prompt('Copie a chave Pix:', CONTATO.pixChave);
  }
}
document.addEventListener('click', e => { if (e.target.closest('[data-copiar]')) copiarPix(); });

function agir(alvo) {
  if (alvo.acao === 'link') window.open(alvo.url, '_blank', 'noopener');
  else if (alvo.acao === 'copiar') copiarPix();
}

// ---------- interface ----------
const botoes = [{ titulo: 'Capa', numero: '00', cor: '#ecebe6', abertura: -1 }, ...ABAS].map(aba => {
  const b = document.createElement('button');
  b.style.setProperty('--cor', aba.cor);
  b.innerHTML = `<i></i>${aba.numero === '00' ? '' : aba.numero + ' '}<span>${aba.titulo}</span>`;
  b.setAttribute('aria-label', aba.titulo);
  b.addEventListener('click', () => (aba.abertura < 0 ? fichario.irPara(-1) : fichario.irParaAba(aba)));
  abasEl.append(b);
  return { b, aba };
});
$('voltar').addEventListener('click', () => fichario.voltar());
$('avancar').addEventListener('click', () => fichario.avancar());
addEventListener('keydown', e => {
  if (!fichario || raiz.classList.contains('sem-3d') || e.target.closest('input, textarea')) return;
  if (e.key === 'ArrowRight') fichario.avancar();
  else if (e.key === 'ArrowLeft') fichario.voltar();
  else if (e.key === 'Escape') fichario.irPara(-1);
});

function mudou(est) {
  const celular = est.modo === 'celular';
  dica.textContent = est.abertura < 0
    ? (celular ? 'toque na capa para abrir' : 'clique ou arraste a capa para abrir')
    : (celular ? 'deslize para folhear' : 'arraste a página · clique nas abas');

  let atual = botoes[0];
  for (const x of botoes) if (x.aba.abertura <= est.abertura) atual = x;
  botoes.forEach(x => x.b.setAttribute('aria-current', String(x === atual)));
  atual.b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('voltar').disabled = est.abertura < 0;
  $('avancar').disabled = est.abertura >= FOLHAS && (!celular || est.foco % 2 === 1);

  // links do que está aberto agora (os mesmos carimbos e fotos clicáveis da página)
  // (página com muitos links, como a tira de Bastidores, fica sem botões: os quadros já são clicáveis)
  const vistos = new Set();
  const alvos = est.alvosPorPagina.flatMap(lista => {
    const unicos = [...new Map(lista.filter(a => a.acao !== 'ir').map(a => [a.rotulo, a])).values()];
    return unicos.length > 3 ? [] : unicos;
  });
  nesta.replaceChildren(...alvos.filter(a => !vistos.has(a.rotulo) && vistos.add(a.rotulo)).map(a => {
    const el = document.createElement(a.acao === 'link' ? 'a' : 'button');
    if (a.acao === 'link') { el.href = a.url; el.target = '_blank'; el.rel = 'noopener'; el.textContent = `${a.rotulo} ↗`; }
    else { el.textContent = a.rotulo; el.addEventListener('click', copiarPix); }
    return el;
  }));

  // no celular a ficha datilografada fica pequena: o texto do projeto em foco aparece legível embaixo
  const pag = celular && est.abertura >= 0 ? PAGINAS[est.foco] : null;
  const legenda = $('legenda');
  legenda.hidden = !(pag && pag.tipo === 'projeto');
  if (!legenda.hidden) legenda.innerHTML = `<b>${pag.projeto.nome}.</b> ${pag.projeto.texto}`;

  const chave = est.visiveis.join(',');
  if (chave !== ultimo) {
    ultimo = chave;
    $('anuncio').textContent = est.abertura < 0 ? 'Fichário fechado' : est.visiveis.map(tituloPagina).join(' e ');
  }
}

// ---------- partida ----------
async function comecar() {
  if (!window.WebGL2RenderingContext) return semTresD();
  try {
    const [{ iniciarFichario }, { carregarRecursos, esperarFontes }] = await Promise.all([import('./fichario.js'), import('./paginas.js')]);
    await esperarFontes();
    const recursos = await carregarRecursos();
    fichario = await iniciarFichario({ canvas: $('cena'), recursos, aoMudar: mudou, aoAgir: agir });
    painel.hidden = false;
    $('carregando').classList.add('pronto');
  } catch (erro) {
    console.error(erro);
    semTresD();
  }
}
comecar();
