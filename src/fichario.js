// O fichário em 3D: capa de metal escovado, lombada com argolas, 10 folhas que viram e 5 abas.
// Unidade da cena: 1 = largura de uma folha.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PAGINAS, FOLHAS, ABAS, folhaDaFrente, folhaDoVerso, ladoEsquerdo, ladoDireito } from './roteiro.js';
import { pintarPagina, pintarAba, PROPORCAO, FUROS } from './paginas.js';

const W = 1, H = W * PROPORCAO;        // folha
const X0 = 0.02;                       // a folha começa 2 cm depois do eixo das argolas
const S = 0.12;                        // largura da lombada
const LB = 1.06, HB = LB * PROPORCAO;  // placa de trás (mesma proporção do forro)
const TB = 0.022;                      // espessura das placas
const LC = LB + S;                     // capa: cobre lombada + placa quando fechada
const DZ = 0.0026;                     // espessura de uma folha na pilha
const Z_FECHADA = 0.1;                 // altura da capa fechada (acima das argolas)
const ARG_R = 0.05, ARG_Z = 0.035;
const ABA_L = 0.25, ABA_A = 0.2;       // aba: largura (quanto sai da folha) e altura
const PI = Math.PI;

const lerp = (a, b, k) => a + (b - a) * k;
const lim = (v, a, b) => Math.min(Math.max(v, a), b);
const suaviza = (dt, rapidez) => 1 - Math.exp(-dt * rapidez);

// ---------- texturas de metal ----------
function metalEscovado(L, A, base, rnd = Math.random) {
  const c = document.createElement('canvas'); c.width = L; c.height = A;
  const k = c.getContext('2d');
  k.fillStyle = base; k.fillRect(0, 0, L, A);
  for (let i = 0; i < A * 3; i++) {
    const y = rnd() * A, claro = rnd() < 0.5;
    k.fillStyle = claro ? `rgba(255,255,255,${0.02 + rnd() * 0.07})` : `rgba(0,0,0,${0.03 + rnd() * 0.08})`;
    k.fillRect(rnd() * L * 0.3 - L * 0.1, y, L * (0.4 + rnd() * 0.9), 0.6 + rnd() * 1.2);
  }
  const g = k.createLinearGradient(0, 0, L, A);
  g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
  k.fillStyle = g; k.fillRect(0, 0, L, A);
  return { canvas: c, k };
}

function texturaCapa() {
  const L = 1024, A = Math.round(L * HB / LC);
  const { canvas, k } = metalEscovado(L, A, '#56595e');
  const sx = S / LC * L;
  // vinco da dobradiça e moldura rebaixada
  k.fillStyle = 'rgba(0,0,0,0.35)'; k.fillRect(sx - 2, 0, 3, A);
  k.fillStyle = 'rgba(255,255,255,0.18)'; k.fillRect(sx + 1, 0, 1.5, A);
  k.strokeStyle = 'rgba(0,0,0,0.22)'; k.lineWidth = 2;
  k.strokeRect(sx + 24, 24, L - sx - 48, A - 48);
  k.strokeStyle = 'rgba(255,255,255,0.12)'; k.strokeRect(sx + 26, 26, L - sx - 48, A - 48);
  // gravação pequena embaixo
  k.font = `500 ${L * 0.016}px "DM Mono", Menlo, monospace`;
  if ('letterSpacing' in k) k.letterSpacing = `${L * 0.004}px`;
  k.textAlign = 'right';
  k.fillStyle = 'rgba(255,255,255,0.22)'; k.fillText('ARQUIVO 2026 · Nº 001 · MANAUS', L - 52, A - 52);
  k.fillStyle = 'rgba(0,0,0,0.45)'; k.fillText('ARQUIVO 2026 · Nº 001 · MANAUS', L - 53, A - 53.5);
  return canvas;
}

function texturaPlaca(texto) {
  const L = 1024, A = 256;
  const { canvas, k } = metalEscovado(L, A, '#34363a');
  const g = k.createLinearGradient(0, 0, 0, A);
  g.addColorStop(0, 'rgba(255,255,255,0.25)'); g.addColorStop(0.08, 'rgba(255,255,255,0)'); g.addColorStop(0.92, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
  k.fillStyle = g; k.fillRect(0, 0, L, A);
  k.font = `800 ${A * 0.46}px "Bricolage Grotesque", Arial, sans-serif`;
  if ('letterSpacing' in k) k.letterSpacing = `${A * 0.02}px`;
  k.textAlign = 'center'; k.textBaseline = 'middle';
  // letra rebaixada: luz embaixo, sombra em cima, fundo escuro
  k.fillStyle = 'rgba(255,255,255,0.28)'; k.fillText(texto, L / 2 + 2, A / 2 + 4);
  k.fillStyle = 'rgba(0,0,0,0.85)'; k.fillText(texto, L / 2 - 1, A / 2 - 2);
  k.fillStyle = '#1d1e21'; k.fillText(texto, L / 2, A / 2);
  for (const [x, y] of [[40, 40], [L - 40, 40], [40, A - 40], [L - 40, A - 40]]) {
    const p = k.createRadialGradient(x - 4, y - 4, 2, x, y, 16);
    p.addColorStop(0, '#f2f2f2'); p.addColorStop(1, '#55575b');
    k.fillStyle = p; k.beginPath(); k.arc(x, y, 14, 0, PI * 2); k.fill();
    k.strokeStyle = 'rgba(0,0,0,0.55)'; k.lineWidth = 3;
    k.beginPath(); k.moveTo(x - 8, y + 8); k.lineTo(x + 8, y - 8); k.stroke();
  }
  return canvas;
}

function texturaRotulo(texto) {
  const L = 1024, A = 96;
  const c = document.createElement('canvas'); c.width = L; c.height = A;
  const k = c.getContext('2d');
  k.fillStyle = '#c8ff3e'; k.fillRect(0, 0, L, A);
  k.fillStyle = 'rgba(0,0,0,0.08)'; k.fillRect(0, A * 0.82, L, A * 0.18);
  let tam = A * 0.5;
  do {
    k.font = `500 ${tam}px "DM Mono", Menlo, monospace`;
    if ('letterSpacing' in k) k.letterSpacing = `${tam * 0.3}px`;
    tam -= 1;
  } while (k.measureText(texto).width > L * 0.9);
  k.textAlign = 'center'; k.textBaseline = 'middle';
  k.fillStyle = 'rgba(0,0,0,0.25)'; k.fillText(texto, L / 2 + 2, A / 2 + 3);
  k.fillStyle = '#16190f'; k.fillText(texto, L / 2, A / 2);
  return c;
}

const paraTextura = (canvas, renderer) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
};

// Material de folha que curva enquanto vira (a ponta atrasa em relação à lombada).
function materialFolha(map, uniforms) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, alphaTest: 0.5 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uCurva = uniforms.uCurva;
    sh.vertexShader = 'uniform float uCurva;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float t = clamp((position.x + ${(W / 2).toFixed(3)}) / ${W.toFixed(3)}, 0.0, 1.0);
       transformed.z += uCurva * t * t;`,
    );
  };
  return m;
}

export async function iniciarFichario({ canvas, recursos, aoMudar, aoAgir }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const cena = new THREE.Scene();
  cena.background = new THREE.Color('#0b0b0c');
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  const luz = new THREE.DirectionalLight('#fff4e6', 2.1);
  luz.position.set(-1.6, 2.4, 4);
  luz.castShadow = true;
  luz.shadow.mapSize.set(2048, 2048);
  luz.shadow.camera.left = -2.2; luz.shadow.camera.right = 2.2;
  luz.shadow.camera.top = 1.6; luz.shadow.camera.bottom = -1.6;
  luz.shadow.camera.near = 1; luz.shadow.camera.far = 9;
  luz.shadow.bias = -0.0004; luz.shadow.normalBias = 0.01;
  luz.shadow.radius = 5;
  cena.add(luz, new THREE.HemisphereLight('#f4efe6', '#18181b', 0.35));

  // fundo que só recebe a sombra do fichário
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.ShadowMaterial({ opacity: 0.45 }));
  fundo.position.z = -0.09; fundo.receiveShadow = true;
  cena.add(fundo);

  const fichario = new THREE.Group();
  cena.add(fichario);

  const metal = new THREE.MeshStandardMaterial({ map: paraTextura(metalEscovado(512, 512, '#55585d').canvas, renderer), metalness: 0.85, roughness: 0.38 });
  const cromo = new THREE.MeshStandardMaterial({ color: '#d9dadd', metalness: 1, roughness: 0.16 });
  const forroLiso = new THREE.MeshStandardMaterial({ color: '#1b1b1d', roughness: 0.95 });

  // ---------- páginas (texturas criadas sob demanda) ----------
  const largura = innerWidth < 820 ? 640 : 800;
  const papelBranco = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 11; const k = c.getContext('2d'); k.fillStyle = '#efece4'; k.fillRect(0, 0, 8, 11); return paraTextura(c, renderer); })();
  const paginas = PAGINAS.map(() => ({ textura: null, alvos: [], materiais: [] }));
  function garantirPagina(n) {
    const p = paginas[n];
    if (!p || p.textura) return;
    const { canvas: c, alvos } = pintarPagina(n, largura, recursos);
    p.textura = paraTextura(c, renderer);
    p.alvos = alvos;
    for (const m of p.materiais) { m.map = p.textura; m.needsUpdate = true; }
    pedir();
  }
  const materialDaPagina = (n, uniforms) => {
    const m = uniforms ? materialFolha(paginas[n].textura || papelBranco, uniforms)
      : new THREE.MeshStandardMaterial({ map: paginas[n].textura || papelBranco, roughness: 0.95 });
    paginas[n].materiais.push(m);
    return m;
  };

  // ---------- placa de trás, lombada e argolas ----------
  const placa = new THREE.Mesh(new THREE.BoxGeometry(LB, HB, TB), [metal, metal, metal, metal, metal, metal]);
  placa.position.set(S / 2 + LB / 2, 0, -TB / 2);
  placa.receiveShadow = true; placa.castShadow = true;
  const forroTras = new THREE.Mesh(new THREE.PlaneGeometry(LB, HB), materialDaPagina(PAGINAS.length - 1));
  forroTras.position.set(S / 2 + LB / 2, 0, 0.0006);
  forroTras.receiveShadow = true;
  forroTras.userData = { pagina: PAGINAS.length - 1, item: null };
  const lombada = new THREE.Mesh(new THREE.BoxGeometry(S, HB, TB), metal);
  lombada.position.set(0, 0, -TB / 2); lombada.receiveShadow = true;
  const trilho = new THREE.Mesh(new THREE.BoxGeometry(0.05, H * 0.9, 0.016), cromo);
  trilho.position.set(0, 0, 0.008); trilho.castShadow = true; trilho.receiveShadow = true;
  fichario.add(placa, forroTras, lombada, trilho);
  const anel = new THREE.TorusGeometry(ARG_R, 0.0055, 12, 56);
  for (const f of FUROS) {
    const a = new THREE.Mesh(anel, cromo);
    a.rotation.x = PI / 2; a.position.set(0, H / 2 - f * H, ARG_Z);
    a.castShadow = true;
    fichario.add(a);
  }

  // ---------- itens que viram: j = 0 é a capa, j = 1..10 são as folhas ----------
  const itens = [];
  const alvosRaio = [];

  // capa
  {
    const grupo = new THREE.Group();
    const frente = new THREE.MeshStandardMaterial({ map: paraTextura(texturaCapa(), renderer), metalness: 0.85, roughness: 0.36 });
    const caixa = new THREE.Mesh(new THREE.BoxGeometry(LC, HB, TB), [metal, metal, metal, metal, frente, forroLiso]);
    caixa.position.x = LC / 2; caixa.castShadow = true; caixa.receiveShadow = true;
    const forro = new THREE.Mesh(new THREE.PlaneGeometry(LB, HB).rotateY(PI), materialDaPagina(0));
    forro.position.set(S + LB / 2, 0, -TB / 2 - 0.0006); forro.receiveShadow = true;
    const placaNome = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.008), [metal, metal, metal, metal,
      new THREE.MeshStandardMaterial({ map: paraTextura(texturaPlaca('LUCAS ANTONIO'), renderer), metalness: 0.8, roughness: 0.42 }), metal]);
    placaNome.position.set(S + LB / 2, HB / 2 - 0.34, TB / 2 + 0.004); placaNome.castShadow = true;
    const rotulo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.047), new THREE.MeshStandardMaterial({ map: paraTextura(texturaRotulo('JOGOS · SITES · APPS · DESIGN'), renderer), roughness: 0.55 }));
    rotulo.position.set(S + LB / 2 - 0.06, HB / 2 - 0.49, TB / 2 + 0.0012); rotulo.rotation.z = -0.02;
    grupo.add(caixa, forro, placaNome, rotulo);
    // rebites nos cantos e dobradiças junto da lombada
    const rebite = new THREE.SphereGeometry(0.014, 16, 10);
    for (const [x, y] of [[S + 0.05, HB / 2 - 0.05], [LC - 0.05, HB / 2 - 0.05], [S + 0.05, -HB / 2 + 0.05], [LC - 0.05, -HB / 2 + 0.05]]) {
      const r = new THREE.Mesh(rebite, cromo); r.scale.z = 0.4; r.position.set(x, y, TB / 2); grupo.add(r);
    }
    for (const y of [HB * 0.3, -HB * 0.3]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.008), cromo);
      d.position.set(S * 0.62, y, TB / 2 + 0.004); d.castShadow = true; grupo.add(d);
      const eixo = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.13, 16), cromo);
      eixo.position.set(S * 0.62 - 0.04, y, TB / 2 + 0.008); grupo.add(eixo);
    }
    fichario.add(grupo);
    const item = { j: 0, grupo, ang: 0, alvo: 0, espera: 0, vel: 0, pivo: -S / 2, zR: Z_FECHADA + TB / 2, zL: -TB / 2, ergue: 0.08 };
    caixa.userData = { item, pagina: null, capa: true };
    forro.userData = { item, pagina: 0 };
    placaNome.userData = rotulo.userData = { item, pagina: null, capa: true };
    alvosRaio.push(caixa, forro, placaNome, rotulo);
    itens.push(item);
  }

  // folhas
  const geoFrente = new THREE.PlaneGeometry(W, H, 24, 1);
  const geoVerso = new THREE.PlaneGeometry(W, H, 24, 1).rotateY(PI);
  for (let k = 0; k < FOLHAS; k++) {
    const j = k + 1;
    const grupo = new THREE.Group();
    const uniforms = { uCurva: { value: 0 } };
    const nf = folhaDaFrente(k), nv = folhaDoVerso(k);
    const frente = new THREE.Mesh(geoFrente, materialDaPagina(nf, uniforms));
    const verso = new THREE.Mesh(geoVerso, materialDaPagina(nv, uniforms));
    for (const m of [frente, verso]) { m.position.x = X0 + W / 2; m.castShadow = true; m.receiveShadow = true; }
    grupo.add(frente, verso);
    const item = { j, grupo, ang: 0, alvo: 0, espera: 0, vel: 0, pivo: 0, zR: 0.004 + (FOLHAS - j) * DZ, zL: 0.004 + (j - 1) * DZ, ergue: 0.035, uniforms };
    frente.userData = { item, pagina: nf };
    verso.userData = { item, pagina: nv };
    alvosRaio.push(frente, verso);
    // aba presa nesta folha?
    const aba = ABAS.find(a => a.abertura === k);
    if (aba) {
      const i = ABAS.indexOf(aba);
      const t = paraTextura(pintarAba(aba), renderer);
      const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, transparent: true, alphaTest: 0.5 });
      const af = new THREE.Mesh(new THREE.PlaneGeometry(ABA_L, ABA_A), mat);
      const av = new THREE.Mesh(new THREE.PlaneGeometry(ABA_L, ABA_A).rotateY(PI), mat);
      const y = H / 2 - 0.16 - i * 0.235;
      for (const m of [af, av]) {
        m.position.set(X0 + W + ABA_L / 2 - 0.012, y, -0.0004);
        m.castShadow = true;
        m.userData = { item, aba };
        alvosRaio.push(m);
      }
      grupo.add(af, av);
    }
    fichario.add(grupo);
    itens.push(item);
  }

  function posicionar(item) {
    const k = item.ang / PI;
    item.grupo.position.set(item.pivo, 0, lerp(item.zR, item.zL, k) + Math.sin(item.ang) * item.ergue);
    item.grupo.rotation.y = -item.ang;
    if (item.uniforms) item.uniforms.uCurva.value = lim(-item.vel * 0.035, -0.2, 0.2) * Math.sin(item.ang);
  }
  itens.forEach(posicionar);

  // ---------- estado ----------
  let abertura = -1;      // -1 fechado; k = capa aberta + k folhas viradas
  let foco = -1;          // celular: página em foco (0..21)
  let modo = '';          // 'mesa' (página dupla) ou 'celular' (uma página por vez)
  let arrastando = null;
  let precisa = true;
  const pedir = () => { precisa = true; };

  const visiveis = () => abertura < 0 ? [] : modo === 'celular' ? [foco] : [ladoEsquerdo(abertura), ladoDireito(abertura)];
  function preparar() {
    const a = Math.max(abertura, 0);
    for (let n = ladoEsquerdo(a) - 2; n <= ladoDireito(a) + 3; n++) garantirPagina(n);
  }
  const avisar = () => aoMudar?.({ abertura, foco, modo, visiveis: visiveis(), alvosPorPagina: visiveis().map(n => paginas[n]?.alvos || []) });

  function irPara(nova, lado = 'L') {
    nova = lim(Math.round(nova), -1, FOLHAS);
    const antiga = abertura;
    abertura = nova;
    preparar();
    let atraso = 0;
    const ordem = nova > antiga ? itens : [...itens].reverse();
    for (const it of ordem) {
      const alvo = it.j <= nova ? PI : 0;
      if (alvo !== it.alvo || (arrastando && arrastando.item === it)) {
        it.alvo = alvo;
        it.espera = atraso;
        atraso += Math.abs(nova - antiga) > 3 ? 0.05 : 0.11;
      }
    }
    if (nova < 0) foco = -1;
    else foco = lado === 'R' ? ladoDireito(nova) : ladoEsquerdo(nova);
    pedir(); avisar();
  }

  function avancar() {
    if (modo === 'celular') {
      if (abertura < 0) return irPara(0, 'L');
      if (foco % 2 === 0) { foco += 1; pedir(); return avisar(); }
      if (abertura < FOLHAS) return irPara(abertura + 1, 'L');
      return;
    }
    if (abertura < FOLHAS) irPara(abertura + 1);
  }
  function voltar() {
    if (modo === 'celular') {
      if (abertura < 0) return;
      if (foco % 2 === 1) { foco -= 1; pedir(); return avisar(); }
      if (abertura === 0) return irPara(-1);
      return irPara(abertura - 1, 'R');
    }
    if (abertura >= 0) irPara(abertura - 1);
  }
  const irParaAba = aba => irPara(aba.abertura, aba.secao === 'indice' ? 'R' : 'L');

  function agir(alvo) {
    if (alvo.acao === 'ir') return alvo.abertura < 0 ? irPara(-1) : irPara(alvo.abertura, 'L');
    aoAgir?.(alvo);
  }

  // ---------- câmera ----------
  const cam = { alvo: new THREE.Vector3(0.53, 0, 0), dist: 6, yaw: -0.32, pitch: 0.14 };
  const desejo = { alvo: new THREE.Vector3(), dist: 6, yaw: 0, pitch: 0 };
  const orbita = { yaw: 0, pitch: 0 };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let L = 1, A = 1;

  function enquadrar(cx, cy, larg, alt, folga) {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    desejo.alvo.set(cx, cy, 0.02);
    desejo.dist = Math.max(alt / 2 / t, larg / 2 / (t * camera.aspect)) * folga;
  }
  function planejarCamera() {
    const baixo = modo === 'celular' ? (abertura < 0 ? 0.08 : 0.2) : 0.05; // sobra embaixo para os botões (e a legenda no celular)
    if (abertura < 0) {
      enquadrar(LB / 2 + 0.03, -baixo, LC + 0.18, HB, modo === 'celular' ? 1.12 : 1.28);
      desejo.yaw = -0.34; desejo.pitch = 0.12;
    } else if (modo === 'celular') {
      const esquerda = foco % 2 === 0;
      const cx = esquerda ? -(X0 + W / 2) : X0 + W / 2 + 0.03;
      enquadrar(cx, -baixo, W + 0.14, H + 0.08, 1.04);
      desejo.yaw = 0; desejo.pitch = 0;
    } else {
      enquadrar(0, -baixo, 2.62, HB + 0.1, 1.2);
      desejo.yaw = 0; desejo.pitch = 0;
    }
  }

  function ajustar() {
    L = canvas.clientWidth; A = canvas.clientHeight;
    if (!L || !A) return;
    renderer.setSize(L, A, false);
    camera.aspect = L / A;
    camera.updateProjectionMatrix();
    const novo = L / A < 0.85 ? 'celular' : 'mesa';
    if (novo !== modo) {
      modo = novo;
      if (abertura >= 0 && modo === 'celular') foco = ladoDireito(abertura);
      avisar();
    }
    planejarCamera();
    pedir();
  }
  addEventListener('resize', ajustar);
  ajustar();
  cam.alvo.copy(desejo.alvo); cam.dist = desejo.dist * 1.35;

  // ---------- ponteiro ----------
  const raio = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function tocar(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(ndc, camera);
    return raio.intersectObjects(alvosRaio, false)[0] || null;
  }
  function alvoNoToque(toque) {
    const n = toque?.object.userData.pagina;
    if (n == null || !toque.uv) return null;
    const u = toque.uv.x, v = 1 - toque.uv.y;
    return (paginas[n].alvos || []).find(a => u >= a.x && u <= a.x + a.w && v >= a.y && v <= a.y + a.h) || null;
  }
  // largura de uma folha na tela, em pixels
  const pxFolha = () => W / (2 * cam.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) * L;

  canvas.addEventListener('pointerdown', e => {
    if (arrastando) return;
    const toque = tocar(e);
    arrastando = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, t: performance.now(), toque, item: null, ang0: 0, modo: null, vx: 0 };
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      mouse.x = e.clientX / L * 2 - 1; mouse.y = e.clientY / A * 2 - 1; pedir();
    }
    const a = arrastando;
    if (!a) {
      const toque = tocar(e);
      canvas.style.cursor = !toque ? 'default' : (alvoNoToque(toque) || toque.object.userData.aba || toque.object.userData.capa) ? 'pointer' : 'grab';
      return;
    }
    if (e.pointerId !== a.id) return;
    const dx = e.clientX - a.x0, dy = e.clientY - a.y0;
    const agora = performance.now();
    a.vx = (e.clientX - a.x) / Math.max(agora - a.t, 1); a.x = e.clientX; a.t = agora;
    if (!a.modo) {
      if (Math.hypot(dx, dy) < 7) return;
      const it = a.toque?.object.userData.item;
      const podeVirar = it && !a.toque.object.userData.aba && (it.j === abertura + 1 || it.j === abertura) && modo === 'mesa';
      a.modo = podeVirar ? 'virar' : modo === 'celular' && a.toque ? 'deslizar' : 'orbitar';
      if (a.modo === 'virar') { a.item = it; a.ang0 = it.ang; }
      canvas.style.cursor = 'grabbing';
    }
    if (a.modo === 'virar') {
      a.item.ang = lim(a.ang0 - dx / pxFolha() * PI * 0.85, 0, PI);
      a.item.vel = -a.vx * 3;
      posicionar(a.item);
    } else if (a.modo === 'orbitar') {
      orbita.yaw = lim(-dx / L * 1.6, -0.7, 0.7);
      orbita.pitch = lim(dy / A * 1.2, -0.45, 0.45);
    }
    pedir();
  });

  function soltar(e, cancelou) {
    const a = arrastando;
    if (!a || e.pointerId !== a.id) return;
    arrastando = null;
    canvas.style.cursor = '';
    const dx = e.clientX - a.x0;
    if (a.modo === 'virar') {
      const it = a.item;
      const rapido = Math.abs(a.vx) > 0.5;
      if (it.j === abertura + 1) {
        if ((it.ang > PI * 0.4 || (rapido && a.vx < 0)) && !cancelou) irPara(abertura + 1);
        else { it.alvo = 0; it.espera = 0; }
      } else {
        if ((it.ang < PI * 0.6 || (rapido && a.vx > 0)) && !cancelou) irPara(abertura - 1);
        else { it.alvo = PI; it.espera = 0; }
      }
    } else if (a.modo === 'deslizar') {
      if (dx < -40) avancar(); else if (dx > 40) voltar();
    } else if (a.modo === 'orbitar') {
      // a órbita volta sozinha para a posição de leitura
    } else if (!cancelou && a.toque) {
      // clique / toque sem arrastar
      const ud = a.toque.object.userData;
      const alvo = alvoNoToque(a.toque);
      if (alvo) agir(alvo);
      else if (ud.aba) irParaAba(ud.aba);
      else if (abertura < 0) irPara(0, 'L');
      else if (modo === 'mesa' && ud.item && ud.item.j === abertura + 1) avancar();
      else if (modo === 'mesa' && ud.item && ud.item.j === abertura) voltar();
    }
    pedir();
  }
  canvas.addEventListener('pointerup', e => soltar(e, false));
  canvas.addEventListener('pointercancel', e => soltar(e, true));
  canvas.addEventListener('pointerleave', () => { mouse.x = 0; mouse.y = 0; pedir(); });

  // ---------- quadro ----------
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let antes = performance.now();
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.05);
    antes = agora;
    let mexendo = false;

    for (const it of itens) {
      if (arrastando && arrastando.item === it) { mexendo = true; continue; }
      if (it.espera > 0) { it.espera -= dt; mexendo = true; continue; }
      const dif = it.alvo - it.ang;
      if (Math.abs(dif) > 0.0005) {
        const passo = parado ? dif : dif * suaviza(dt, 7) + Math.sign(dif) * Math.min(Math.abs(dif), dt * 0.6);
        it.vel = passo / Math.max(dt, 1e-3);
        it.ang += passo;
        mexendo = true;
      } else { it.ang = it.alvo; it.vel = 0; }
      posicionar(it);
    }

    planejarCamera();
    if (!arrastando || arrastando.modo !== 'orbitar') {
      orbita.yaw *= 1 - suaviza(dt, 3); orbita.pitch *= 1 - suaviza(dt, 3);
    }
    mouse.sx += (mouse.x - mouse.sx) * suaviza(dt, 3);
    mouse.sy += (mouse.y - mouse.sy) * suaviza(dt, 3);
    const k = parado ? 1 : suaviza(dt, 3.2);
    cam.alvo.lerp(desejo.alvo, k);
    cam.dist = lerp(cam.dist, desejo.dist, k);
    cam.yaw = lerp(cam.yaw, desejo.yaw, k);
    cam.pitch = lerp(cam.pitch, desejo.pitch, k);
    const yaw = cam.yaw + orbita.yaw + mouse.sx * 0.05;
    const pitch = cam.pitch + orbita.pitch + mouse.sy * 0.035;
    camera.position.set(
      cam.alvo.x + Math.sin(yaw) * Math.cos(pitch) * cam.dist,
      cam.alvo.y + Math.sin(pitch) * cam.dist,
      cam.alvo.z + Math.cos(yaw) * Math.cos(pitch) * cam.dist,
    );
    camera.lookAt(cam.alvo);
    const cameraMexendo = cam.alvo.distanceTo(desejo.alvo) > 1e-4 || Math.abs(cam.dist - desejo.dist) > 1e-4
      || Math.abs(orbita.yaw) + Math.abs(orbita.pitch) > 1e-4 || Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 1e-3
      || Math.abs(cam.yaw - desejo.yaw) + Math.abs(cam.pitch - desejo.pitch) > 1e-4;

    if (mexendo || cameraMexendo || precisa) {
      renderer.render(cena, camera);
      precisa = false;
    }
  }
  requestAnimationFrame(quadro);

  // as outras páginas vão sendo pintadas aos poucos, quando o navegador está à toa
  const ocioso = window.requestIdleCallback || (f => setTimeout(f, 120));
  let proxima = 0;
  (function pintarAosPoucos() {
    while (proxima < paginas.length && paginas[proxima].textura) proxima++;
    if (proxima >= paginas.length) return;
    ocioso(() => { garantirPagina(proxima); pintarAosPoucos(); });
  })();

  preparar();
  avisar();
  window.__fichario = { irPara, get abertura() { return abertura; }, get foco() { return foco; }, get modo() { return modo; }, itens, camera, renderer };
  return { irPara, irParaAba, avancar, voltar, agir, estado: () => ({ abertura, foco, modo }) };
}
