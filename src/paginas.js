// Pinta cada página do fichário num canvas 2D, como colagem: papel, foto presa com clipe ou fita,
// ficha datilografada, recibo, carimbo, adesivos e anotação à mão.
// Cada página devolve também os "alvos": retângulos clicáveis (em 0..1 da página) e o que eles fazem.
import { PAGINAS, ABAS, corDaSecao, numeroDoProjeto, focoParaAbertura } from './roteiro.js';
import { PROJETOS, CONTATO, MESA } from './dados.js';

export const PROPORCAO = 1.414;                 // altura / largura (A4)
export const FUROS = [0.13, 0.3, 0.7, 0.87];    // altura dos furos (0 = topo); as argolas 3D usam os mesmos valores
export const FURO_X = 0.032;                    // distância do furo até a borda da lombada, em fração da largura

const GROT = '"Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif';
const MONO = '"DM Mono", ui-monospace, Menlo, monospace';
const MAO = 'Caveat, "Bradley Hand", "Comic Sans MS", cursive';
const SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';
const TINTA = '#141414', CANETA = '#2141c8', CINZA = '#6e6a62';
const TIPO = { jogos: 'JOGO', sites: 'SITE', apps: 'APP' };
const NOTA = {
  jogos: 'joga direto no navegador ✶',
  sites: 'cliente real · no ar',
  apps: 'abre no celular também',
};

// ---------- utilidades ----------
function sorteio(texto) {
  let a = 0;
  for (const c of texto) a = Math.imul(a ^ c.charCodeAt(0), 2654435761);
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function quebrar(ctx, texto, largura) {
  const linhas = [];
  for (const par of texto.split('\n')) {
    let linha = '';
    for (const palavra of par.split(' ')) {
      const teste = linha ? linha + ' ' + palavra : palavra;
      if (ctx.measureText(teste).width > largura && linha) { linhas.push(linha); linha = palavra; }
      else linha = teste;
    }
    linhas.push(linha);
  }
  return linhas;
}

function fonte(ctx, peso, tam, familia, espaco = 0) {
  ctx.font = `${peso} ${tam}px ${familia}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${espaco}px`;
}

function sombra(ctx, u, forte = 1) {
  ctx.shadowColor = `rgba(0,0,0,${0.22 * forte})`;
  ctx.shadowBlur = 1.4 * u * forte;
  ctx.shadowOffsetX = 0.25 * u;
  ctx.shadowOffsetY = 0.5 * u * forte;
}
const semSombra = ctx => { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; };

// Gira em torno de (cx, cy), desenha, desfaz.
function girado(ctx, cx, cy, ang, desenho) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); desenho(); ctx.restore();
}

// Caixa (sem giro) que cobre um retângulo w×h girado ang em torno do centro.
function caixaGirada(cx, cy, w, h, ang) {
  const c = Math.abs(Math.cos(ang)), s = Math.abs(Math.sin(ang));
  const W = w * c + h * s, H = w * s + h * c;
  return { x: cx - W / 2, y: cy - H / 2, w: W, h: H };
}

function misturar(hex, alvo, k) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(alvo.slice(1), 16);
  const m = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return `rgb(${m(16)},${m(8)},${m(0)})`;
}

// ---------- papel ----------
function papel(ctx, L, A, u, tipo, rnd, cor) {
  const base = { branco: '#f3f0e8', quadriculado: '#f1efe6', pautado: '#f4f1e9', kraft: '#c7a47a', cor: cor, forro: '#1b1b1d' }[tipo];
  ctx.fillStyle = base; ctx.fillRect(0, 0, L, A);

  // fibras e manchas leves
  const escuro = tipo === 'forro';
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = escuro
      ? `rgba(255,255,255,${0.012 + rnd() * 0.02})`
      : `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.015 + rnd() * 0.03})`;
    const x = rnd() * L, y = rnd() * A;
    ctx.fillRect(x, y, 0.25 * u + rnd() * 0.6 * u, 0.12 * u);
  }
  const g = ctx.createRadialGradient(L * 0.5, A * 0.45, L * 0.2, L * 0.5, A * 0.5, L * 0.95);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, escuro ? 'rgba(0,0,0,0.35)' : 'rgba(80,60,30,0.10)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, L, A);

  ctx.lineWidth = Math.max(1, 0.09 * u);
  if (tipo === 'quadriculado') {
    ctx.strokeStyle = 'rgba(70,120,190,0.16)';
    ctx.beginPath();
    for (let x = 2.5 * u; x < L; x += 2.5 * u) { ctx.moveTo(x, 0); ctx.lineTo(x, A); }
    for (let y = 2.5 * u; y < A; y += 2.5 * u) { ctx.moveTo(0, y); ctx.lineTo(L, y); }
    ctx.stroke();
  }
  if (tipo === 'pautado') {
    ctx.strokeStyle = 'rgba(70,120,190,0.22)';
    ctx.beginPath();
    for (let y = 14 * u; y < A - 4 * u; y += 3.4 * u) { ctx.moveTo(0, y); ctx.lineTo(L, y); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(210,60,60,0.35)';
    ctx.beginPath(); ctx.moveTo(10 * u, 0); ctx.lineTo(10 * u, A); ctx.stroke();
  }
  if (tipo === 'kraft') {
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(60,35,10,${0.03 + rnd() * 0.05})`;
      ctx.fillRect(rnd() * L, rnd() * A, 0.2 * u, 1.2 * u * rnd());
    }
  }
}

// Furos com anel de reforço, do lado da lombada. Os furos são buracos de verdade (transparentes).
function furos(ctx, L, A, u, lado) {
  const x = lado === 'R' ? FURO_X * L : L - FURO_X * L;
  for (const f of FUROS) {
    const y = f * A;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 0.15 * u;
    ctx.beginPath(); ctx.arc(x, y, 2.5 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(x, y, 1.35 * u, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ---------- objetos da colagem ----------
function fita(ctx, cx, cy, w, h, ang, cor, rnd) {
  girado(ctx, cx, cy, ang, () => {
    ctx.beginPath();
    const dentes = 7, dh = h / dentes;
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    for (let i = 1; i <= dentes; i++) ctx.lineTo(w / 2 + (i % 2 ? 1 : -1) * dh * 0.35 * (0.6 + rnd()), -h / 2 + i * dh);
    ctx.lineTo(-w / 2, h / 2);
    for (let i = dentes - 1; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2 ? -1 : 1) * dh * 0.35 * (0.6 + rnd()), -h / 2 + i * dh);
    ctx.closePath();
    ctx.fillStyle = cor; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-w / 2, -h / 2, w, h * 0.18);
  });
}

function clipe(ctx, x, y, ang, u) {
  girado(ctx, x, y, ang, () => {
    const l = 3.2 * u, c = 12 * u;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const caminho = () => {
      ctx.beginPath();
      ctx.moveTo(l * 0.35, c * 0.72);
      ctx.lineTo(l * 0.35, l * 0.5);
      ctx.arc(0, l * 0.5, l * 0.35, 0, Math.PI, true);
      ctx.lineTo(-l * 0.35, c - l * 0.6);
      ctx.arc(0, c - l * 0.6, l * 0.35, Math.PI, 0, true);
      ctx.lineTo(l * 0.35 + 0.001, c * 0.18);
      ctx.moveTo(-l * 0.62, c * 0.82);
      ctx.lineTo(-l * 0.62, l * 0.18);
      ctx.arc(0, l * 0.18, l * 0.62, Math.PI, 0);
      ctx.lineTo(l * 0.62, c - l * 0.3);
      ctx.arc(0, c - l * 0.3, l * 0.62, 0, Math.PI);
    };
    ctx.lineWidth = 0.7 * u; ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.save(); ctx.translate(0.25 * u, 0.4 * u); caminho(); ctx.stroke(); ctx.restore();
    const g = ctx.createLinearGradient(-l, 0, l, c);
    g.addColorStop(0, '#f5f5f5'); g.addColorStop(0.45, '#9a9a9a'); g.addColorStop(0.7, '#e2e2e2'); g.addColorStop(1, '#7c7c7c');
    ctx.lineWidth = 0.55 * u; ctx.strokeStyle = g; caminho(); ctx.stroke();
  });
}

// Foto com borda branca. Devolve a caixa ocupada (sem giro) para virar alvo clicável.
function foto(ctx, img, cx, cy, w, ang, u, cor) {
  const h = w * 0.75, b = 1.5 * u;
  girado(ctx, cx, cy, ang, () => {
    sombra(ctx, u, 1.2);
    ctx.fillStyle = '#fbfaf6'; ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b + 1.2 * u);
    semSombra(ctx);
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = cor; ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    // brilho de papel fotográfico
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.06)');
    ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
  });
  return caixaGirada(cx, cy, w + 2 * b, h + 2 * b, ang);
}

function cartao(ctx, x, y, w, h, ang, u, conteudo) {
  girado(ctx, x + w / 2, y + h / 2, ang, () => {
    sombra(ctx, u, 0.8);
    ctx.fillStyle = '#fcfbf6'; ctx.fillRect(-w / 2, -h / 2, w, h);
    semSombra(ctx);
    ctx.strokeStyle = 'rgba(70,120,190,0.3)'; ctx.lineWidth = 0.1 * u;
    ctx.beginPath();
    for (let yy = -h / 2 + 8 * u; yy < h / 2 - 1 * u; yy += 3.1 * u) { ctx.moveTo(-w / 2, yy); ctx.lineTo(w / 2, yy); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(210,60,60,0.55)'; ctx.lineWidth = 0.16 * u;
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 5.4 * u); ctx.lineTo(w / 2, -h / 2 + 5.4 * u); ctx.stroke();
    ctx.translate(-w / 2, -h / 2);
    conteudo();
  });
}

function codigoDeBarras(ctx, x, y, w, h, rnd) {
  ctx.fillStyle = TINTA;
  let p = x;
  while (p < x + w) {
    const larg = (rnd() < 0.6 ? 1 : rnd() < 0.7 ? 2 : 3) * (w / 110);
    if (rnd() < 0.62) ctx.fillRect(p, y, larg, h);
    p += larg + w / 140;
  }
}

// Recibo de papel térmico. linhas: strings, ou [esquerda, direita] para linha com pontilhado.
function recibo(ctx, x, y, w, linhas, ang, u, rnd, rodape) {
  const lh = 2.55 * u, pad = 2 * u;
  const h = pad * 2 + linhas.length * lh + (rodape ? 9 * u : 0);
  girado(ctx, x + w / 2, y + h / 2, ang, () => {
    ctx.translate(-w / 2, -h / 2);
    sombra(ctx, u, 0.7);
    ctx.fillStyle = '#fdfdfa';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h);
    const dentes = 14;
    for (let i = dentes; i >= 0; i--) ctx.lineTo(i * w / dentes, h + (i % 2 ? 0.9 * u : 0));
    ctx.closePath(); ctx.fill();
    semSombra(ctx);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
    fonte(ctx, 400, 1.75 * u, MONO, 0.05 * u);
    ctx.fillStyle = '#2b2b2b'; ctx.textBaseline = 'alphabetic';
    linhas.forEach((l, i) => {
      const yy = pad + (i + 0.8) * lh;
      if (l === '-') {
        ctx.fillText('-'.repeat(40), pad, yy);
      } else if (Array.isArray(l)) {
        ctx.textAlign = 'left'; ctx.fillText(l[0], pad, yy);
        ctx.textAlign = 'right'; ctx.fillText(l[1], w - pad, yy);
        ctx.textAlign = 'left';
        const a = ctx.measureText(l[0]).width, b = ctx.measureText(l[1]).width;
        ctx.fillStyle = 'rgba(40,40,40,0.4)';
        for (let d = pad + a + 0.8 * u; d < w - pad - b - 0.8 * u; d += 0.9 * u) ctx.fillRect(d, yy - 0.2 * u, 0.22 * u, 0.22 * u);
        ctx.fillStyle = '#2b2b2b';
      } else {
        ctx.fillText(l, pad, yy);
      }
    });
    if (rodape) {
      const yy = pad + linhas.length * lh + 1.5 * u;
      codigoDeBarras(ctx, pad, yy, w - 2 * pad, 5 * u, rnd);
      fonte(ctx, 400, 1.3 * u, MONO, 0.3 * u);
      ctx.textAlign = 'center'; ctx.fillText(rodape, w / 2, yy + 7 * u); ctx.textAlign = 'left';
    }
    ctx.restore();
  });
  return h;
}

// Carimbo de tinta: dois círculos, texto em volta, seta no meio. Feito num canvas à parte para "falhar" a tinta.
function carimbo(ctx, cx, cy, r, texto, centro, cor, ang, u, rnd) {
  const s = Math.ceil(r * 2.4);
  const c = document.createElement('canvas'); c.width = c.height = s;
  const k = c.getContext('2d');
  k.translate(s / 2, s / 2);
  k.strokeStyle = cor; k.fillStyle = cor;
  k.lineWidth = r * 0.07; k.beginPath(); k.arc(0, 0, r, 0, Math.PI * 2); k.stroke();
  k.lineWidth = r * 0.035; k.beginPath(); k.arc(0, 0, r * 0.62, 0, Math.PI * 2); k.stroke();
  fonte(k, 500, r * 0.17, MONO, r * 0.02);
  const letras = [...texto];
  const passo = (Math.PI * 2) / letras.length;
  letras.forEach((l, i) => {
    k.save(); k.rotate(i * passo - Math.PI / 2 + passo / 2); k.translate(0, -r * 0.79);
    k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(l, 0, 0); k.restore();
  });
  fonte(k, 800, r * (centro.length > 2 ? 0.34 : 0.62), GROT, 0);
  k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(centro, 0, r * 0.04);
  // tinta falhada
  k.setTransform(1, 0, 0, 1, 0, 0);
  k.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < s * 3; i++) {
    k.fillStyle = `rgba(0,0,0,${0.25 + rnd() * 0.6})`;
    k.fillRect(rnd() * s, rnd() * s, 0.08 * u + rnd() * 0.3 * u, 0.08 * u + rnd() * 0.2 * u);
  }
  girado(ctx, cx, cy, ang, () => {
    ctx.globalAlpha = 0.88;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(c, -s / 2, -s / 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  });
  return { x: cx - r * 1.05, y: cy - r * 1.05, w: r * 2.1, h: r * 2.1 };
}

function adesivo(ctx, texto, cx, cy, cor, ang, u, tam = 2.1) {
  fonte(ctx, 800, tam * u, GROT, 0.06 * u);
  const w = ctx.measureText(texto).width + 3 * u, h = tam * u * 1.75;
  girado(ctx, cx, cy, ang, () => {
    sombra(ctx, u, 0.7);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(-w / 2 - 0.6 * u, -h / 2 - 0.6 * u, w + 1.2 * u, h + 1.2 * u, h / 2 + 0.6 * u); ctx.fill();
    semSombra(ctx);
    ctx.fillStyle = cor;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = TINTA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(texto, 0, 0.1 * u);
  });
  return caixaGirada(cx, cy, w + 1.2 * u, h + 1.2 * u, ang);
}

// Etiqueta de rotulador (fita plástica com letra em relevo).
function rotulo(ctx, texto, x, y, cor, ang, u) {
  fonte(ctx, 500, 1.9 * u, MONO, 0.45 * u);
  const w = ctx.measureText(texto).width + 3 * u, h = 3.3 * u;
  girado(ctx, x + w / 2, y + h / 2, ang, () => {
    sombra(ctx, u, 0.6);
    ctx.fillStyle = cor; ctx.fillRect(-w / 2, -h / 2, w, h);
    semSombra(ctx);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillText(texto, 0.12 * u, 0.25 * u);
    ctx.fillStyle = '#f7f7f2'; ctx.fillText(texto, 0, 0.1 * u);
  });
}

function aMao(ctx, texto, x, y, ang, u, tam = 3.4, cor = CANETA) {
  girado(ctx, x, y, ang, () => {
    fonte(ctx, 600, tam * u, MAO, 0);
    ctx.fillStyle = cor; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    texto.split('\n').forEach((l, i) => ctx.fillText(l, 0, i * tam * u * 1.05));
  });
}

function cabecalho(ctx, L, u, esquerda, direita, claro) {
  fonte(ctx, 500, 1.55 * u, MONO, 0.22 * u);
  ctx.fillStyle = claro ? 'rgba(255,255,255,0.55)' : CINZA; ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left'; ctx.fillText(esquerda, 8 * u, 6.4 * u);
  ctx.textAlign = 'right'; ctx.fillText(direita, L - 8 * u, 6.4 * u);
  ctx.textAlign = 'left';
  ctx.fillStyle = claro ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.25)';
  ctx.fillRect(8 * u, 7.6 * u, L - 16 * u, Math.max(1, 0.1 * u));
}

function rodapePagina(ctx, L, A, u, n, claro) {
  fonte(ctx, 400, 1.45 * u, MONO, 0.22 * u);
  ctx.fillStyle = claro ? 'rgba(255,255,255,0.45)' : CINZA; ctx.textAlign = 'center';
  ctx.fillText(`— ${String(n).padStart(2, '0')} —`, L / 2, A - 4.5 * u);
  ctx.textAlign = 'left';
}


// ---------- páginas ----------
function paginaProjeto(ctx, L, A, u, pag, n, rec, rnd) {
  const p = pag.projeto, cor = corDaSecao(p.categoria), num = numeroDoProjeto(p);
  const alvos = [], abrir = { acao: 'link', url: p.url, rotulo: `Experimentar ${p.nome}` };
  papel(ctx, L, A, u, { jogos: 'quadriculado', sites: 'branco', apps: 'pautado' }[p.categoria], rnd);
  cabecalho(ctx, L, u, 'LUCAS ANTONIO — ARQUIVO 2026', `Nº ${num} / ${PROJETOS.length}`);

  const par = Number(num) % 2 === 0;
  const angFoto = (par ? 1 : -1) * (1 + rnd() * 1.6) * Math.PI / 180;
  const fx = L / 2 + (par ? -1 : 1) * 1.5 * u, fy = 40 * u, fw = 76 * u;
  const caixa = foto(ctx, rec.imgs[p.id], fx, fy, fw, angFoto, u, cor);
  alvos.push({ ...caixa, ...abrir });
  if (par) {
    clipe(ctx, fx - fw * 0.38, fy - fw * 0.375 - 4.5 * u, -0.12, u);
    fita(ctx, fx + fw * 0.46, fy + fw * 0.33, 14 * u, 4.2 * u, 0.7, 'rgba(255,214,90,0.62)', rnd);
  } else {
    fita(ctx, fx - fw * 0.45, fy - fw * 0.34, 15 * u, 4.4 * u, -0.6, 'rgba(232,232,224,0.7)', rnd);
    fita(ctx, fx + fw * 0.45, fy - fw * 0.34, 15 * u, 4.4 * u, 0.6, 'rgba(232,232,224,0.7)', rnd);
  }

  adesivo(ctx, p.categoria === 'jogos' ? 'JOGO GRÁTIS' : TIPO[p.categoria], L - 17 * u, 15.5 * u, cor, 0.1 + rnd() * 0.08, u);
  alvos.push({ ...carimbo(ctx, fx + fw * 0.36, fy + fw * 0.33, 10.5 * u, 'EXPERIMENTAR · ABRIR O PROJETO · ', '↗', '#d62e1f', -0.18 + rnd() * 0.2, u, rnd), ...abrir });

  // título
  fonte(ctx, 500, 1.7 * u, MONO, 0.25 * u);
  ctx.fillStyle = CINZA; ctx.fillText(`Nº ${num}`, 8 * u, 76 * u);
  let tam = 9;
  do { fonte(ctx, 800, tam * u, GROT, -0.04 * tam * u); tam -= 0.25; } while (ctx.measureText(p.nome).width > L - 16 * u && tam > 4);
  ctx.fillStyle = TINTA; ctx.fillText(p.nome, 7.6 * u, 76 * u + tam * u * 1.02);


  // ficha com o texto
  cartao(ctx, 7 * u, 95 * u, 55 * u, 36 * u, -0.012 - rnd() * 0.012, u, () => {
    fonte(ctx, 500, 1.5 * u, MONO, 0.25 * u);
    ctx.fillStyle = '#b23a3a'; ctx.fillText('SOBRE O PROJETO', 2.4 * u, 4 * u);
    fonte(ctx, 400, 1.95 * u, MONO, 0);
    ctx.fillStyle = '#262626';
    quebrar(ctx, p.texto, 50 * u).slice(0, 9).forEach((l, i) => ctx.fillText(l, 2.4 * u, 10.3 * u + i * 3.1 * u));
  });

  // recibo
  const linhasRecibo = [
    'FICHA TÉCNICA', '-',
    ['TIPO', TIPO[p.categoria]],
    p.categoria === 'jogos' ? ['ACESSO', 'GRÁTIS'] : p.categoria === 'sites' ? ['PARA', p.para || 'CLIENTE'] : ['USO', 'DIÁRIO'],
    ['SITUAÇÃO', 'NO AR'],
    ['ONDE', 'NAVEGADOR'], '-',
    'TOQUE NO CARIMBO ↗',
  ];
  recibo(ctx, 65 * u, 96 * u, 28 * u, linhasRecibo, 0.025 + rnd() * 0.02, u, rnd, `LA-2026-${num}`);
  aMao(ctx, p.nota || NOTA[p.categoria], 9 * u, 92.4 * u, -0.025, u, 2.8);

  rodapePagina(ctx, L, A, u, n);
  return alvos;
}

function paginaSecao(ctx, L, A, u, pag, n, rec, rnd) {
  const cor = corDaSecao(pag.secao), aba = ABAS.find(a => a.secao === pag.secao);
  papel(ctx, L, A, u, 'cor', rnd, misturar(cor, '#f3f0e8', 0.25));
  cabecalho(ctx, L, u, 'DIVISÓRIA', `SEÇÃO ${aba.numero}`);
  const alvos = [];

  fonte(ctx, 800, 44 * u, GROT, -2 * u);
  ctx.lineWidth = 0.35 * u; ctx.strokeStyle = TINTA;
  ctx.strokeText(aba.numero, 7 * u, 50 * u);
  fonte(ctx, 800, 15 * u, GROT, -0.6 * u);
  ctx.fillStyle = TINTA; ctx.fillText(aba.titulo.toUpperCase(), 7 * u, 68 * u);
  const sub = { jogos: 'todos gratuitos, direto no navegador', sites: 'clientes de verdade e ideias próprias', apps: 'para usar todo dia' }[pag.secao];
  aMao(ctx, sub + ' ✶', 8 * u, 77 * u, -0.03, u, 3.6, TINTA);

  const itens = PROJETOS.filter(p => p.categoria === pag.secao);
  fonte(ctx, 500, 1.6 * u, MONO, 0.25 * u);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText('NESTA SEÇÃO', 8 * u, 90 * u);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(8 * u, 91.5 * u, L - 16 * u, Math.max(1, 0.1 * u));
  const passo = Math.min(5.2, 31.2 / (itens.length - 1)) * u; // mais de 7 itens: aperta as linhas para não encostar na fita
  itens.forEach((p, i) => {
    const y = 97.5 * u + i * passo;
    const alvoAbertura = focoParaAbertura(PAGINAS.findIndex(q => q.projeto === p));
    fonte(ctx, 500, 1.8 * u, MONO, 0.1 * u); ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(`Nº ${numeroDoProjeto(p)}`, 8 * u, y);
    fonte(ctx, 700, 2.7 * u, GROT, -0.05 * u); ctx.fillStyle = TINTA;
    ctx.fillText(p.nome, 18 * u, y);
    const w = ctx.measureText(p.nome).width;
    fonte(ctx, 500, 1.8 * u, MONO, 0.1 * u);
    ctx.textAlign = 'right'; ctx.fillText(`p. ${String(PAGINAS.findIndex(q => q.projeto === p)).padStart(2, '0')}`, L - 8 * u, y); ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let d = 18 * u + w + 1.2 * u; d < L - 15 * u; d += 1.1 * u) ctx.fillRect(d, y - 0.3 * u, 0.25 * u, 0.25 * u);
    alvos.push({ x: 7 * u, y: y - 0.7 * passo, w: L - 14 * u, h: 0.96 * passo, acao: 'ir', abertura: alvoAbertura, rotulo: `Ir para ${p.nome}` });
  });

  if (pag.secao === 'jogos') adesivo(ctx, 'TODOS GRATUITOS', 70 * u, 20 * u, '#c8ff3e', 0.16, u, 2.3);
  fita(ctx, L - 14 * u, A - 6 * u, 18 * u, 5 * u, -0.3, 'rgba(255,255,255,0.45)', rnd);
  rodapePagina(ctx, L, A, u, n);
  return alvos;
}

function paginaIndice(ctx, L, A, u, pag, n, rec, rnd) {
  papel(ctx, L, A, u, 'branco', rnd);
  cabecalho(ctx, L, u, 'LUCAS ANTONIO — ARQUIVO 2026', 'ÍNDICE');
  const alvos = [];
  fonte(ctx, 400, 24 * u, SERIF, -0.6 * u);
  ctx.fillStyle = TINTA; ctx.fillText('Arquivo', 7 * u, 34 * u);
  fonte(ctx, 400, 9 * u, SERIF, 0); ctx.font = `italic 400 ${9 * u}px ${SERIF}`;
  ctx.fillText('de projetos', 9 * u, 44 * u);
  fonte(ctx, 500, 1.6 * u, MONO, 0.3 * u);
  ctx.fillStyle = CINZA;
  ctx.fillText('JOGOS · SITES · APPS · DESIGN', 9 * u, 51.5 * u);

  const qtos = c => `${PROJETOS.filter(p => p.categoria === c).length} projetos`;
  const linhas = ABAS.map(aba =>
    aba.secao === 'indice' ? [aba, 'Índice', ''] : aba.secao === 'contato' ? [aba, 'Contato & apoio', 'WhatsApp · Pix'] : [aba, aba.titulo, qtos(aba.secao)]);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(8 * u, 62 * u, L - 16 * u, Math.max(1, 0.1 * u));
  linhas.forEach(([aba, nome, info], i) => {
    const y = 70 * u + i * 9 * u;
    ctx.fillStyle = aba.cor;
    ctx.beginPath(); ctx.roundRect(8 * u, y - 4.2 * u, 7 * u, 5.4 * u, 1 * u); ctx.fill();
    fonte(ctx, 500, 2 * u, MONO, 0.1 * u); ctx.fillStyle = TINTA; ctx.textAlign = 'center';
    ctx.fillText(aba.numero, 11.5 * u, y - 0.6 * u); ctx.textAlign = 'left';
    fonte(ctx, 700, 4.2 * u, GROT, -0.1 * u); ctx.fillText(nome, 18 * u, y);
    fonte(ctx, 400, 1.7 * u, MONO, 0.1 * u); ctx.fillStyle = CINZA; ctx.textAlign = 'right';
    ctx.fillText(info.toUpperCase(), L - 8 * u, y - 0.6 * u); ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(8 * u, y + 3.4 * u, L - 16 * u, Math.max(1, 0.08 * u));
    if (i > 0) alvos.push({ x: 7 * u, y: y - 5 * u, w: L - 14 * u, h: 8 * u, acao: 'ir', abertura: aba.abertura, rotulo: `Ir para ${nome}` });
  });

  aMao(ctx, 'arraste a página\npara virar →', L - 37 * u, A - 22 * u, -0.06, u, 3.6);
  adesivo(ctx, 'MANAUS · AM', 80 * u, 50.5 * u, '#ffffff', -0.1, u, 1.9);
  rodapePagina(ctx, L, A, u, n);
  return alvos;
}

function paginaSobre(ctx, L, A, u, pag, n, rec, rnd) {
  papel(ctx, L, A, u, 'forro', rnd);
  const alvos = [];
  rotulo(ctx, 'PROPRIEDADE DE LUCAS ANTONIO', 8 * u, 9 * u, '#111', -0.015, u);

  // ficha de identificação, metade dentro do bolso
  const cx = 8 * u, cy = 26 * u, cw = L - 18 * u, ch = 78 * u;
  girado(ctx, cx + cw / 2, cy + ch / 2, -0.025, () => {
    ctx.translate(-cw / 2, -ch / 2);
    sombra(ctx, u, 1.4);
    ctx.fillStyle = '#f2efe6'; ctx.fillRect(0, 0, cw, ch);
    semSombra(ctx);
    ctx.fillStyle = '#d62e1f'; ctx.fillRect(0, 0, cw, 1.2 * u);
    fonte(ctx, 500, 1.6 * u, MONO, 0.3 * u); ctx.fillStyle = CINZA;
    ctx.fillText('FICHA Nº 001', 4 * u, 6.5 * u);
    ctx.textAlign = 'right'; ctx.fillText('ARQUIVO 2026', cw - 4 * u, 6.5 * u); ctx.textAlign = 'left';
    fonte(ctx, 800, 7.4 * u, GROT, -0.25 * u); ctx.fillStyle = TINTA;
    ctx.fillText('Sobre mim', 4 * u, 16 * u);
    const campos = [['NOME', 'Lucas Antonio'], ['OFÍCIO', 'jogos, sites e design'], ['BASE', 'Manaus, AM'], ['STATUS', 'aberto a projetos']];
    campos.forEach(([k, v], i) => {
      const y = 24 * u + i * 4.6 * u;
      fonte(ctx, 500, 1.6 * u, MONO, 0.25 * u); ctx.fillStyle = CINZA; ctx.fillText(k, 4 * u, y);
      fonte(ctx, 400, 2.3 * u, MONO, 0); ctx.fillStyle = TINTA; ctx.fillText(v, 20 * u, y);
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(20 * u, y + 1.1 * u, cw - 50 * u, Math.max(1, 0.08 * u));
    });
    if (rec.foto) {
      const fw = 22 * u, fh = fw * 4 / 3, fx = cw - fw - 5 * u, fy = 10 * u;
      girado(ctx, fx + fw / 2, fy + fh / 2, 0.045, () => {
        sombra(ctx, u, 1);
        ctx.fillStyle = '#fbfaf6'; ctx.fillRect(-fw / 2 - u, -fh / 2 - u, fw + 2 * u, fh + 2 * u);
        semSombra(ctx);
        const img = rec.foto, k = Math.max(fw / img.width, fh / img.height);
        const sw = fw / k, sh = fh / k;
        ctx.drawImage(img, (img.width - sw) / 2, Math.min(img.height - sh, img.height * 0.08), sw, sh, -fw / 2, -fh / 2, fw, fh);
      });
      clipe(ctx, fx + fw * 0.7, fy - 4.5 * u, 0.1, u);
    }
    fonte(ctx, 400, 2.05 * u, MONO, 0); ctx.fillStyle = '#2a2a2a';
    quebrar(ctx, MESA[0].texto, cw - 8 * u).forEach((l, i) => ctx.fillText(l, 4 * u, 47 * u + i * 3.2 * u));
  });

  // bolso de papelão
  const py = A * 0.6;
  ctx.save();
  sombra(ctx, u, 1.6);
  ctx.fillStyle = '#2a2a2d';
  ctx.beginPath(); ctx.moveTo(0, py + 8 * u); ctx.quadraticCurveTo(L * 0.5, py - 3 * u, L, py + 2 * u); ctx.lineTo(L, A); ctx.lineTo(0, A); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.setLineDash([0.8 * u, 0.8 * u]); ctx.lineWidth = 0.2 * u;
  ctx.beginPath(); ctx.moveTo(0, py + 10 * u); ctx.quadraticCurveTo(L * 0.5, py - 1 * u, L, py + 4 * u); ctx.stroke();
  ctx.setLineDash([]);

  adesivo(ctx, 'JOGOS · SITES · DESIGN', L * 0.42, py + 22 * u, '#c8ff3e', -0.06, u, 2.1);
  aMao(ctx, 'abra as abas →\nou vire as páginas', 10 * u, py + 38 * u, -0.04, u, 3.6, 'rgba(255,255,255,0.78)');
  recibo(ctx, L - 33 * u, py + 30 * u, 25 * u, ['VISITA Nº', '-', ['HOJE', 'BEM-VINDO'], ['ENTRADA', 'LIVRE']], 0.06, u, rnd);
  return alvos;
}

function paginaBastidores(ctx, L, A, u, pag, n, rec, rnd) {
  papel(ctx, L, A, u, 'kraft', rnd);
  cabecalho(ctx, L, u, 'LUCAS ANTONIO — ARQUIVO 2026', 'BASTIDORES');
  const alvos = [];
  fonte(ctx, 800, 9 * u, GROT, -0.3 * u); ctx.fillStyle = TINTA;
  ctx.fillText('Bastidores', 7 * u, 19 * u);
  aMao(ctx, 'tudo o que está neste arquivo', 9 * u, 25 * u, -0.02, u, 3, TINTA);

  // tira de contato com todos os projetos (cada quadro abre o projeto)
  const cols = PROJETOS.length > 12 ? 5 : 4, rows = Math.ceil(PROJETOS.length / cols);
  const tx = 6 * u, ty = 30 * u, tw = L - 12 * u;
  const qw = (tw - 6 * u) / cols, qh = qw * 0.75, passo = qh + 2.6 * u;
  const th = rows * passo + 4.6 * u;
  girado(ctx, tx + tw / 2, ty + th / 2, 0.012, () => {
    ctx.translate(-tw / 2, -th / 2);
    sombra(ctx, u, 1.2); ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, tw, th); semSombra(ctx);
    ctx.fillStyle = '#f0e6c8';
    for (let x = 1.5 * u; x < tw - u; x += 3 * u) { ctx.fillRect(x, 0.6 * u, 1.4 * u, 1.2 * u); ctx.fillRect(x, th - 1.8 * u, 1.4 * u, 1.2 * u); }
    PROJETOS.forEach((p, i) => {
      const x = 3 * u + (i % cols) * qw, y = 3 * u + Math.floor(i / cols) * passo;
      const img = rec.imgs[p.id];
      if (img) ctx.drawImage(img, x + 0.4 * u, y, qw - 0.8 * u, qh);
      else { ctx.fillStyle = corDaSecao(p.categoria); ctx.fillRect(x + 0.4 * u, y, qw - 0.8 * u, qh); }
      fonte(ctx, 500, 1.1 * u, MONO, 0.15 * u); ctx.fillStyle = '#f0b84a';
      ctx.fillText(`${numeroDoProjeto(p)}A`, x + 0.6 * u, y + qh + 1.8 * u);
    });
  });
  PROJETOS.forEach((p, i) => {
    alvos.push({ x: tx + 3 * u + (i % cols) * qw, y: ty + 3 * u + Math.floor(i / cols) * passo, w: qw, h: qh, acao: 'link', url: p.url, rotulo: `Experimentar ${p.nome}` });
  });

  const qtos = c => String(PROJETOS.filter(p => p.categoria === c).length);
  const yr = ty + th + 5 * u;
  recibo(ctx, 8 * u, yr, 38 * u, [
    'RECIBO DO ESTÚDIO', '-',
    ['PROJETOS', String(PROJETOS.length)], ['JOGOS GRÁTIS', qtos('jogos')], ['SITES NO AR', qtos('sites')], ['APPS', qtos('apps')], '-',
    ['TOTAL', 'MUITAS IDEIAS'],
  ], -0.03, u, rnd, 'OBRIGADO PELA VISITA');
  fita(ctx, 27 * u, yr - 0.5 * u, 13 * u, 4 * u, 0.08, 'rgba(255,255,255,0.5)', rnd);
  adesivo(ctx, 'FEITO EM MANAUS', 72 * u, yr + 4 * u, '#ff6b4a', 0.14, u, 2.2);
  aMao(ctx, 'próximo projeto:\ntalvez o seu? →', 54 * u, yr + 15 * u, -0.05, u, 3.4);
  alvos.push({ x: 52 * u, y: yr + 10 * u, w: 40 * u, h: 10 * u, acao: 'ir', abertura: ABAS[4].abertura, rotulo: 'Ir para contato' });
  alvos.push({ ...carimbo(ctx, 80 * u, Math.min(yr + 31 * u, A - 12 * u), 7.5 * u, 'VOLTAR À CAPA · FECHAR · ', '↺', '#1b1b1b', 0.1, u, rnd), acao: 'ir', abertura: -1, rotulo: 'Fechar o fichário' });
  rodapePagina(ctx, L, A, u, n);
  return alvos;
}

function paginaContato(ctx, L, A, u, pag, n, rec, rnd) {
  papel(ctx, L, A, u, 'quadriculado', rnd);
  cabecalho(ctx, L, u, 'LUCAS ANTONIO — ARQUIVO 2026', 'CONTATO');
  const alvos = [];
  fonte(ctx, 800, 13 * u, GROT, -0.6 * u); ctx.fillStyle = TINTA;
  ctx.fillText('VAMOS', 7 * u, 26 * u);
  ctx.fillText('CONVERSAR', 7 * u, 38 * u);
  aMao(ctx, 'jogo, site ou uma ideia sem forma', 9 * u, 46 * u, -0.025, u, 3.4);

  cartao(ctx, 8 * u, 54 * u, 52 * u, 28 * u, -0.02, u, () => {
    fonte(ctx, 500, 1.5 * u, MONO, 0.25 * u);
    ctx.fillStyle = '#b23a3a'; ctx.fillText('RECADO', 2.4 * u, 4 * u);
    fonte(ctx, 400, 2.05 * u, MONO, 0); ctx.fillStyle = '#262626';
    quebrar(ctx, MESA[1].texto, 47 * u).forEach((l, i) => ctx.fillText(l, 2.4 * u, 10.3 * u + i * 3.1 * u));
  });
  alvos.push({ ...carimbo(ctx, L - 22 * u, 68 * u, 14 * u, 'WHATSAPP · CHAMAR AGORA · ', '↗', '#1f9d55', 0.12, u, rnd), acao: 'link', url: CONTATO.whatsapp, rotulo: 'Chamar no WhatsApp' });

  recibo(ctx, 9 * u, 92 * u, 40 * u, [
    'CONTATO', '-',
    ['CANAL', 'WHATSAPP'], ['NÚMERO', CONTATO.pixExibicao], ['CIDADE', 'MANAUS, AM'], ['FAZ', 'JOGOS · SITES · DESIGN'],
  ], 0.02, u, rnd, 'LA-2026-CONTATO');
  adesivo(ctx, 'ABERTO A PROJETOS', 72 * u, 104 * u, '#c9a7ff', -0.12, u, 2.2);
  rodapePagina(ctx, L, A, u, n);
  return alvos;
}

function paginaApoiar(ctx, L, A, u, pag, n, rec, rnd) {
  papel(ctx, L, A, u, 'kraft', rnd);
  cabecalho(ctx, L, u, 'LUCAS ANTONIO — ARQUIVO 2026', 'APOIAR');
  const alvos = [];
  fonte(ctx, 800, 13 * u, GROT, -0.6 * u); ctx.fillStyle = TINTA;
  ctx.fillText('APOIAR', 7 * u, 26 * u);
  fonte(ctx, 400, 2.15 * u, MONO, 0); ctx.fillStyle = '#2a1d10';
  quebrar(ctx, MESA[2].texto, L - 16 * u).forEach((l, i) => ctx.fillText(l, 8 * u, 35 * u + i * 3.3 * u));

  // QR do Pix colado com fita
  const qx = 12 * u, qy = 52 * u, qs = 40 * u;
  girado(ctx, qx + qs / 2, qy + qs / 2, -0.03, () => {
    sombra(ctx, u, 1.1); ctx.fillStyle = '#fff'; ctx.fillRect(-qs / 2 - 2 * u, -qs / 2 - 2 * u, qs + 4 * u, qs + 8 * u); semSombra(ctx);
    if (rec.pix) ctx.drawImage(rec.pix, -qs / 2, -qs / 2, qs, qs);
    fonte(ctx, 500, 1.6 * u, MONO, 0.3 * u); ctx.fillStyle = TINTA; ctx.textAlign = 'center';
    ctx.fillText('PIX · QUALQUER VALOR', 0, qs / 2 + 4 * u); ctx.textAlign = 'left';
  });
  fita(ctx, qx + qs / 2, qy - 2 * u, 18 * u, 5 * u, -0.06, 'rgba(255,214,90,0.6)', rnd);

  alvos.push({ ...carimbo(ctx, 74 * u, 64 * u, 13 * u, 'COPIAR CHAVE PIX · COPIAR · ', 'PIX', '#d62e1f', -0.15, u, rnd), acao: 'copiar', rotulo: 'Copiar chave Pix' });
  aMao(ctx, 'toque no carimbo\npara copiar a chave', 60 * u, 84 * u, -0.05, u, 3.2);

  recibo(ctx, 52 * u, 98 * u, 38 * u, [
    'PIX', '-',
    ['CHAVE', CONTATO.pixExibicao], ['NOME', CONTATO.nome.toUpperCase()], ['CIDADE', 'MANAUS'], ['VALOR', 'LIVRE'],
  ], -0.025, u, rnd, 'OBRIGADO ✶');
  rodapePagina(ctx, L, A, u, n);
  return alvos;
}

// Página de encaixe: só aparece quando a contagem de projetos pede uma página a mais.
function paginaNota(ctx, L, A, u, pag, n, rec, rnd) {
  papel(ctx, L, A, u, 'quadriculado', rnd);
  cabecalho(ctx, L, u, 'LUCAS ANTONIO — ARQUIVO 2026', 'RESERVADO');
  aMao(ctx, 'página reservada\npara o próximo projeto.', 12 * u, A * 0.42, -0.04, u, 5, TINTA);
  const alvos = [{ ...carimbo(ctx, L * 0.66, A * 0.62, 10 * u, 'VAMOS CONVERSAR · CONTATO · ', '↗', '#1f9d55', -0.1, u, rnd), acao: 'ir', abertura: ABAS[4].abertura, rotulo: 'Ir para contato' }];
  rodapePagina(ctx, L, A, u, n);
  return alvos;
}

function paginaContracapa(ctx, L, A, u, pag, n, rec, rnd) {
  papel(ctx, L, A, u, 'forro', rnd);
  rotulo(ctx, 'ARQUIVO 2026 · Nº 001', 10 * u, 22 * u, '#111', 0.012, u);
  adesivo(ctx, 'JOGOS', 26 * u, 40 * u, ABAS[1].cor, -0.2, u, 3);
  adesivo(ctx, 'SITES', 62 * u, 52 * u, ABAS[2].cor, 0.15, u, 3);
  adesivo(ctx, 'APPS', 34 * u, 66 * u, ABAS[3].cor, 0.08, u, 3);
  adesivo(ctx, '✶ OBRIGADO', 68 * u, 80 * u, '#c8ff3e', -0.1, u, 2.6);
  aMao(ctx, 'obrigado pela visita —\nvolte quando quiser.', 14 * u, A - 30 * u, -0.04, u, 3.8, 'rgba(255,255,255,0.8)');
  return [];
}

const PINTORES = {
  projeto: paginaProjeto, secao: paginaSecao, indice: paginaIndice, sobre: paginaSobre,
  bastidores: paginaBastidores, contato: paginaContato, apoiar: paginaApoiar, nota: paginaNota, contracapa: paginaContracapa,
};

// Pinta a página n (índice em PAGINAS) num canvas de largura L. Devolve { canvas, alvos } (alvos em 0..1).
export function pintarPagina(n, L, rec) {
  const pag = PAGINAS[n];
  const A = Math.round(L * PROPORCAO), u = L / 100;
  const canvas = document.createElement('canvas');
  canvas.width = L; canvas.height = A;
  const ctx = canvas.getContext('2d');
  const rnd = sorteio(`${pag.tipo}-${pag.projeto?.id || pag.secao || ''}-${n}`);
  const lado = n % 2 === 0 ? 'L' : 'R';
  const alvos = PINTORES[pag.tipo](ctx, L, A, u, pag, n, rec, rnd);
  semSombra(ctx);
  if (n > 0 && n < PAGINAS.length - 1) furos(ctx, L, A, u, lado);
  return { canvas, alvos: alvos.map(a => ({ ...a, x: a.x / L, y: a.y / A, w: a.w / L, h: a.h / A })) };
}

// Textura de uma aba: retângulo colorido, arredondado do lado de fora, com número e nome em pé.
export function pintarAba(aba, escala = 1) {
  const W = Math.round(192 * escala), H = Math.round(256 * escala);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const k = c.getContext('2d');
  k.fillStyle = aba.cor; k.beginPath(); k.roundRect(0, 0, W, H, [0, W * 0.16, W * 0.16, 0]); k.fill();
  const g = k.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.18)'); g.addColorStop(0.25, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,255,255,0.12)');
  k.fillStyle = g; k.fillRect(0, 0, W, H);
  k.save(); k.translate(W * 0.6, H / 2); k.rotate(Math.PI / 2);
  k.fillStyle = '#141414'; k.textAlign = 'center'; k.textBaseline = 'middle';
  fonte(k, 500, W * 0.14, MONO, W * 0.012);
  k.fillText(aba.numero, 0, -W * 0.13);
  fonte(k, 700, W * 0.12, GROT, 0);
  k.fillText(aba.titulo.toUpperCase(), 0, W * 0.07);
  k.restore();
  return c;
}

// Carrega imagens dos projetos e o QR do Pix. Imagem que falhar fica de fora (a página usa a cor da seção).
export async function carregarRecursos() {
  const carrega = src => new Promise(ok => {
    const img = new Image();
    img.onload = () => ok(img); img.onerror = () => ok(null);
    img.src = src;
  });
  const pares = await Promise.all(PROJETOS.map(async p => [p.id, await carrega(p.img)]));
  return { imgs: Object.fromEntries(pares), pix: await carrega('pix.svg'), foto: await carrega('sobre/lucas.webp') };
}

// Espera as fontes da página (com limite): sem elas, o canvas desenharia com a fonte reserva.
export async function esperarFontes(limite = 3500) {
  if (!document.fonts) return;
  const pedidos = [`800 40px ${GROT}`, `700 40px ${GROT}`, `400 20px ${MONO}`, `500 20px ${MONO}`, `600 30px ${MAO}`, `400 40px ${SERIF}`, `italic 400 40px ${SERIF}`]
    .map(f => document.fonts.load(f, 'AaÇãé0123→'));
  await Promise.race([Promise.allSettled(pedidos), new Promise(r => setTimeout(r, limite))]);
}
