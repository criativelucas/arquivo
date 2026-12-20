// Versão em lista (sem 3D) e títulos das páginas para leitor de tela.
import { PROJETOS, CATEGORIAS, CONTATO, MESA } from './dados.js';
import { PAGINAS } from './roteiro.js';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const texto = id => esc(MESA.find(m => m.id === id).texto);

export function tituloPagina(n) {
  const p = PAGINAS[n];
  return {
    projeto: () => p.projeto.nome,
    secao: () => `Seção ${CATEGORIAS[p.secao].titulo}`,
    indice: () => 'Índice', sobre: () => 'Sobre mim', bastidores: () => 'Bastidores',
    contato: () => 'Contato', apoiar: () => 'Apoiar', nota: () => 'Página reservada', contracapa: () => 'Contracapa',
  }[p.tipo]();
}

export function htmlLista() {
  const secoes = ['jogos', 'sites', 'apps'].map(cat => `
  <section>
    <h2>${CATEGORIAS[cat].titulo}${cat === 'jogos' ? ' <small>gratuitos</small>' : ''}</h2>
    <ul>${PROJETOS.filter(p => p.categoria === cat).map(p => `
      <li>
        <img src="${p.img}" alt="" loading="lazy" width="640" height="480">
        <h3>${esc(p.nome)}</h3>
        <p>${esc(p.texto)}</p>
        <a class="botao" href="${p.url}" target="_blank" rel="noopener">Experimentar ↗</a>
      </li>`).join('')}
    </ul>
  </section>`).join('');
  return `
  <header class="lista-topo">
    <h1>Lucas Antonio</h1>
    <p>${texto('sobre')}</p>
  </header>${secoes}
  <section class="lista-contato">
    <div>
      <h2>Contato</h2>
      <p>${texto('contato')}</p>
      <a class="botao" href="${CONTATO.whatsapp}" target="_blank" rel="noopener">Chamar no WhatsApp ↗</a>
    </div>
    <div>
      <h2>Apoiar</h2>
      <p>${texto('doacao')}</p>
      <img class="qr" src="pix.svg" alt="QR Code do Pix" width="180" height="180">
      <button class="botao" data-copiar="${CONTATO.pixChave}">Copiar chave Pix</button>
      <p class="miudo">Chave (telefone) ${CONTATO.pixExibicao} · ${CONTATO.nome}</p>
    </div>
  </section>`;
}
