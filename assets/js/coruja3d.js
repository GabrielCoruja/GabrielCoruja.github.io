/*
  A coruja em 3D que acompanha a página inteira.

  Nada aqui é modelo pronto: casca, visor, olhos, engrenagens e canos são calculados neste arquivo
  e desenhados com o three.js. Este arquivo só sabe desenhar. Quem decide o que acontece com cada
  pedido é o maquina.js.

  Medidas: a coruja tem 2 unidades de largura e a barriga encosta em y = 0.
  x cresce para a direita, y para cima e z na direção de quem olha.
*/
(function () {
  'use strict';

  const T = window.THREE;
  if (!T || !window.Coruja) return;

  const TAU = Math.PI * 2;
  const { sin, cos, abs, sign, min, max, sqrt, hypot, PI } = Math;
  const limitar = (v, a, b) => min(b, max(a, v));
  const misturar = (a, b, t) => a + (b - a) * t;
  const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const CORES = { ambar: '#ffa51f', azul: '#4f95ff', vermelho: '#ff4326', gelo: '#cfe0ff' };
  const PULSOS = 8; // luzes ao mesmo tempo em cada cano
  const RAIO_CANO = 0.125;
  const POLEIRO = -0.36;
  const PISO = -0.8;
  const BASE = -0.58; // ponta das garras
  const ORELHA = 3.19;
  const ARCO = 3.5; // altura em que o cano do pedido passa por cima da cabeça

  // ---------- Casca ----------
  // O corte horizontal é uma elipse meio quadrada; o vertical, uma largura para cada altura.
  const FUNDO = 0.84;
  const QUADRADO = 2.45;
  const PESCOCO = 1.6;
  const TOPO = 2.79;

  // Curva suave (Catmull-Rom) por pares [altura, largura]
  function tabela(pontos) {
    return (y) => {
      let i = 0;
      while (i < pontos.length - 2 && y > pontos[i + 1][0]) i += 1;
      const [y1, v1] = pontos[i];
      const [y2, v2] = pontos[i + 1];
      const v0 = (pontos[i - 1] || pontos[i])[1];
      const v3 = (pontos[i + 2] || pontos[i + 1])[1];
      const t = limitar((y - y1) / (y2 - y1), 0, 1);
      return 0.5 * (2 * v1 + (v2 - v0) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t * t + (3 * v1 - v0 - 3 * v2 + v3) * t * t * t);
    };
  }
  const larguraCorpo = tabela([[0, 0.6], [0.1, 0.735], [0.3, 0.895], [0.62, 1.0], [0.95, 1.035], [1.3, 1.005], [PESCOCO, 0.94]]);
  const larguraCabeca = tabela([[PESCOCO, 0.945], [1.82, 1.0], [2.15, 1.035], [2.55, 1.03], [2.9, 0.99], [3.3, 0.92]]);
  const largura = (y) => (y < PESCOCO ? larguraCorpo(y) : larguraCabeca(y));

  const corte = (t) => [
    sign(cos(t)) * abs(cos(t)) ** (2 / QUADRADO),
    sign(sin(t)) * abs(sin(t)) ** (2 / QUADRADO),
  ];
  // Onde fica a frente da casca em (x, y)
  function frente(x, y) {
    const s = largura(y);
    return FUNDO * s * (1 - min(1, abs(x) / s) ** QUADRADO) ** (1 / QUADRADO);
  }

  function pontoCabeca(v, t) {
    const [cx, cz] = corte(t);
    const borda = TOPO + 0.4 * abs(cos(t)) ** 5 - 0.07 * sin(t) ** 2; // as orelhas nascem dos lados
    const r = 0.115 + 0.1 * sin(t) ** 2;
    let s;
    let y;
    if (v < 0.04) {
      const a = (v / 0.04) * (PI / 2);
      y = PESCOCO + 0.05 - 0.035 * cos(a);
      s = larguraCabeca(PESCOCO) * (0.93 + 0.07 * sin(a));
    } else if (v < 0.56) {
      y = misturar(PESCOCO + 0.05, borda - r, (v - 0.04) / 0.52);
      s = larguraCabeca(y);
    } else if (v < 0.72) {
      const a = ((v - 0.56) / 0.16) * (PI / 2);
      y = borda - r + r * sin(a);
      s = larguraCabeca(borda - r) - r * (1 - cos(a));
    } else {
      const p = 1 - (v - 0.72) / 0.28;
      s = (larguraCabeca(borda - r) - r) * p;
      y = TOPO + (borda - TOPO) * p ** 2.3;
    }
    return [cx * s, y, cz * s * FUNDO];
  }

  function pontoCorpo(v, t) {
    const [cx, cz] = corte(t);
    let s;
    let y;
    if (v < 0.12) {
      const p = v / 0.12;
      s = 0.6 * p;
      y = -0.05 + 0.05 * p ** 3;
    } else if (v < 0.94) {
      y = ((v - 0.12) / 0.82) * (PESCOCO - 0.035);
      s = larguraCorpo(y);
    } else {
      const a = ((v - 0.94) / 0.06) * (PI / 2);
      y = PESCOCO - 0.035 + 0.035 * sin(a);
      s = larguraCorpo(PESCOCO) * (0.93 + 0.07 * cos(a));
    }
    return [cx * s, y, cz * s * FUNDO];
  }

  function geometria(posicoes, indices) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(posicoes), 3));
    if (indices) g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  // Grade enrolada: as colunas dão a volta e a emenda é compartilhada, para a luz não marcar.
  function enrolar(linhas, colunas, ponto, avesso = false) {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= linhas; i += 1) for (let j = 0; j < colunas; j += 1) pos.push(...ponto(i / linhas, (j / colunas) * TAU));
    for (let i = 0; i < linhas; i += 1) {
      for (let j = 0; j < colunas; j += 1) {
        const a = i * colunas + j;
        const b = i * colunas + ((j + 1) % colunas);
        if (avesso) idx.push(a, b, a + colunas, b, b + colunas, a + colunas);
        else idx.push(a, a + colunas, b, b, a + colunas, b + colunas);
      }
    }
    return geometria(pos, idx);
  }

  // ---------- Visor ----------
  // Dois círculos e um queixo, unidos sem quina: o disco facial de uma coruja.
  const OLHO = { x: 0.43, y: 2.19, r: 0.355 };
  const unir = (a, b, k) => { const h = limitar(0.5 + (0.5 * (b - a)) / k, 0, 1); return misturar(b, a, h) - k * h * (1 - h); };
  const distanciaVisor = (x, y) => unir(hypot(abs(x) - OLHO.x, y - OLHO.y) - 0.462, hypot(x, y - 1.93) - 0.2, 0.22);
  const GLSL_VISOR = `
    float dVisor(vec2 p) {
      float a = length(vec2(abs(p.x) - ${OLHO.x}, p.y - ${OLHO.y})) - .462;
      float b = length(p - vec2(0., 1.93)) - .2;
      float h = clamp(.5 + .5 * (b - a) / .22, 0., 1.);
      return mix(b, a, h) - .22 * h * (1. - h);
    }`;

  function geometriaVisor() {
    const [cx, cy] = [0, 2.13];
    const raios = new Map();
    const raio = (t) => {
      if (!raios.has(t)) {
        let [a, b] = [0, 2];
        for (let i = 0; i < 24; i += 1) { const m = (a + b) / 2; if (distanciaVisor(cx + m * cos(t), cy + m * sin(t)) < 0) a = m; else b = m; }
        raios.set(t, a);
      }
      return raios.get(t);
    };
    const [altura, borda] = [0.03, 0.045];
    return enrolar(26, 200, (v, t) => {
      const r = raio(t);
      const a = max(0, (v - 0.62) / 0.38) * (PI / 2);
      const rr = v < 0.62 ? (r - borda) * (v / 0.62) : r - borda + borda * sin(a);
      const x = cx + rr * cos(t);
      const y = cy + rr * sin(t);
      return [x, y, frente(x, y) + altura * cos(a) - (v > 0.62 ? 0.02 * (a / (PI / 2)) : 0)];
    });
  }

  // ---------- Janela do peito ----------
  const JANELA = { x: 0.66, y: 0.54, cy: 0.84 };
  function bordaJanela(t, escala = 1) {
    const raiz = (v) => sign(v) * sqrt(abs(v));
    return [JANELA.x * escala * raiz(cos(t)), JANELA.cy + JANELA.y * escala * raiz(sin(t))];
  }
  function curvaJanela(escala, fora) {
    const pontos = [];
    for (let i = 0; i < 160; i += 1) {
      const [x, y] = bordaJanela((i / 160) * TAU, escala);
      pontos.push(new T.Vector3(x, y, frente(x, y) + fora));
    }
    return new T.CatmullRomCurve3(pontos, true);
  }

  // ---------- Peças ----------
  function geometriaEngrenagem(dentes, raio, espessura) {
    const forma = new T.Shape();
    const passo = TAU / dentes;
    for (let i = 0; i < dentes; i += 1) {
      [[raio - 0.032, -0.29], [raio + 0.032, -0.155], [raio + 0.032, 0.155], [raio - 0.032, 0.29]].forEach(([r, k], n) => {
        const a = (i + k) * passo;
        if (!i && !n) forma.moveTo(r * cos(a), r * sin(a)); else forma.lineTo(r * cos(a), r * sin(a));
      });
    }
    forma.closePath();
    const furo = (x, y, r) => { const h = new T.Path(); h.absarc(x, y, r, 0, TAU, true); forma.holes.push(h); };
    for (let i = 0; i < 6; i += 1) furo(raio * 0.6 * cos((i / 6) * TAU), raio * 0.6 * sin((i / 6) * TAU), raio * 0.15);
    const g = new T.ExtrudeGeometry(forma, { depth: espessura, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.009, bevelSegments: 2, curveSegments: 14 });
    return g.translate(0, 0, -espessura / 2);
  }

  function geometriaCaixa(w, h, d, r) {
    const f = new T.Shape();
    const [a, b] = [w / 2 - r, h / 2 - r];
    f.absarc(a, -b, r, -PI / 2, 0); f.absarc(a, b, r, 0, PI / 2); f.absarc(-a, b, r, PI / 2, PI); f.absarc(-a, -b, r, PI, PI * 1.5);
    const g = new T.ExtrudeGeometry(f, { depth: d, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 2, curveSegments: 5 });
    return g.translate(0, 0, -d);
  }

  function geometriaAsa(lado) {
    const ponto = (u, y, h) => {
      const [cx, cz] = corte(lado > 0 ? u : PI - u);
      const s = largura(y) + h;
      return [cx * s, y, cz * s * FUNDO];
    };
    return enrolar(22, 96, (v, t) => {
      const [c, s] = [cos(t), sin(t)];
      const baixo = max(0, -s);
      const a = max(0, (v - 0.7) / 0.3) * (PI / 2);
      const k = v < 0.7 ? (v / 0.7) * 0.93 : 0.93 + 0.07 * sin(a);
      const h = v < 0.7 ? 0.075 : 0.075 * cos(a) - 0.012;
      return ponto(0.06 + 0.5 * (1 - 0.34 * baixo ** 1.5) * k * c - 0.16 * baixo * k, 0.9 + (s > 0 ? 0.52 : 0.66) * k * s, h);
    }, lado > 0);
  }

  // Meia lua do bico: as duas metades se afastam para deixar o pedido passar.
  function geometriaBico(lado) {
    const p = { cima: [0, 0.17, 0.02], asa: [lado * 0.125, 0.045, 0], ponta: [0, -0.2, 0.05], nariz: [0, 0.03, 0.19], dentro: [0, 0, -0.02] };
    const faces = [[p.cima, p.asa, p.nariz], [p.asa, p.ponta, p.nariz], [p.cima, p.nariz, p.dentro], [p.nariz, p.ponta, p.dentro]];
    return geometria(faces.flatMap((f) => (lado > 0 ? f : [f[0], f[2], f[1]])).flat());
  }

  // ---------- Estúdio ----------
  // A cerâmica e o vidro precisam de algo para refletir. Estas luzes não aparecem na cena, só no reflexo.
  function luzDeEstudio(az, el, w, h, cor, forca, borda = 0.08, escurece = false) {
    // az = 0 fica na frente da coruja e 90 à direita dela.
    const a = (az * PI) / 180;
    const e = (el * PI) / 180;
    const d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)];
    const u = [cos(a), 0, -sin(a)];
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const c = new T.Color(cor);
    return { d, u, v, w, h, borda, escurece, cor: [c.r * forca, c.g * forca, c.b * forca] };
  }
  function pintarEstudio(luzes, ceu, horizonte, chao) {
    const [W, H] = [256, 128];
    const dados = new Uint16Array(W * H * 4);
    const escalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (let j = 0; j < H; j += 1) {
      const el = ((j + 0.5) / H - 0.5) * PI;
      for (let i = 0; i < W; i += 1) {
        const az = ((i + 0.5) / W - 0.5) * TAU;
        const d = [cos(az) * cos(el), sin(el), sin(az) * cos(el)];
        const cor = [0, 1, 2].map((c) => (el > 0
          ? misturar(horizonte[c], ceu[c], suave(0, 0.9, el))
          : misturar(horizonte[c], chao[c], suave(0, 0.35, -el))));
        luzes.forEach((l) => {
          const f = escalar(d, l.d);
          if (f <= 0.05) return;
          const [x, y] = [abs(escalar(d, l.u) / f), abs(escalar(d, l.v) / f)];
          const m = suave(l.w + l.borda, l.w - l.borda, x) * suave(l.h + l.borda, l.h - l.borda, y);
          for (let c = 0; c < 3; c += 1) cor[c] = l.escurece ? misturar(cor[c], l.cor[c], m) : cor[c] + l.cor[c] * m;
        });
        const o = (j * W + i) * 4;
        for (let c = 0; c < 3; c += 1) dados[o + c] = T.DataUtils.toHalfFloat(cor[c]);
        dados[o + 3] = T.DataUtils.toHalfFloat(1);
      }
    }
    const t = new T.DataTexture(dados, W, H, T.RGBAFormat, T.HalfFloatType);
    t.mapping = T.EquirectangularReflectionMapping;
    t.minFilter = T.LinearFilter;
    t.magFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  }
  const ESTUDIOS = {
    noite: () => pintarEstudio([
      luzDeEstudio(-46, 40, 0.42, 0.24, '#e6ecff', 6.4),
      luzDeEstudio(-16, 62, 0.8, 0.08, '#cfdcff', 5, 0.03),
      luzDeEstudio(76, 10, 0.12, 1.5, '#3f74ff', 10, 0.05),
      luzDeEstudio(-98, 0, 0.09, 1.3, '#ff8f24', 9, 0.05),
      luzDeEstudio(150, 24, 0.5, 0.5, '#5c86ff', 4),
    ], [0.02, 0.032, 0.13], [0.04, 0.07, 0.24], [0.01, 0.015, 0.07]),
    dia: () => pintarEstudio([
      luzDeEstudio(-44, 44, 0.5, 0.34, '#ffffff', 4.2),
      luzDeEstudio(24, 66, 0.9, 0.14, '#ffffff', 3.2, 0.05),
      luzDeEstudio(98, 6, 0.3, 1.6, '#1d2542', 0.1, 0.12, true),
      luzDeEstudio(-104, 0, 0.26, 1.6, '#2a3358', 0.12, 0.12, true),
      luzDeEstudio(66, 14, 0.07, 1.3, '#ffffff', 5, 0.04),
    ], [0.42, 0.45, 0.52], [0.36, 0.39, 0.47], [0.16, 0.175, 0.23]),
  };

  // ---------- Materiais ----------
  // Vidro: só o reflexo, somado ao que está atrás. Dispensa a refração, que custaria outra passada.
  const vidros = [];
  const criarVidro = () => {
    const m = new T.MeshPhysicalMaterial({
      color: 0x000000, roughness: 0.03, metalness: 0, specularIntensity: 1,
      transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    });
    vidros.push(m);
    return m;
  };

  // Riscos finos de emenda na cerâmica, como em uma peça montada.
  function comEmendas(material, glsl, recorte = '') {
    const m = material.clone();
    m.customProgramCacheKey = () => glsl + recorte; // sem isto o three.js reaproveita o desenho de outra peça
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLugar;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLugar = position;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vLugar;\n${GLSL_VISOR}\nfloat risco(float d, float w) { float a = fwidth(d) * .8; return 1. - smoothstep(w - a, w + a, abs(d)); }`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${recorte}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nfloat emenda = 0.;\n${glsl}\ndiffuseColor.rgb *= 1. - .82 * clamp(emenda, 0., 1.);`);
    };
    return m;
  }

  // Luz que escorre por dentro dos canos, com rastro. Serve também para o aro do peito.
  function criarBrilho(comprimento, { tinta = 0.5, base = 0 } = {}) {
    return new T.ShaderMaterial({
      uniforms: {
        uL: { value: comprimento },
        uP: { value: Array.from({ length: PULSOS }, () => new T.Vector4(0, 0, 0, -99)) }, // cor + posição
        uTinta: { value: new T.Color('#0a1238') },
        uForcaTinta: { value: tinta },
        uBase: { value: new T.Color(CORES.azul) },
        uForcaBase: { value: base },
        uLuz: { value: 1 },
      },
      vertexShader: `
        #include <clipping_planes_pars_vertex>
        varying float vS; varying vec3 vN; varying vec3 vV; uniform float uL;
        void main() {
          vS = uv.x * uL;
          vN = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
          vV = normalize(-mvPosition.xyz);
          gl_Position = projectionMatrix * mvPosition;
          #include <clipping_planes_vertex>
        }`,
      fragmentShader: `
        #include <clipping_planes_pars_fragment>
        varying float vS; varying vec3 vN; varying vec3 vV;
        uniform vec4 uP[${PULSOS}]; uniform vec3 uTinta, uBase; uniform float uForcaTinta, uForcaBase, uLuz;
        void main() {
          #include <clipping_planes_fragment>
          float f = 1. - abs(dot(normalize(vN), normalize(vV)));
          float a = clamp(.12 + .88 * pow(f, 1.8), 0., 1.) * uForcaTinta;
          vec3 luz = uBase * uForcaBase;
          for (int i = 0; i < ${PULSOS}; i++) {
            float d = vS - uP[i].w;
            float nucleo = exp(-d * d * 26.);
            float g = nucleo + (d < 0. ? exp(d * 2.1) * .5 * (1. - nucleo) : 0.);
            luz += uP[i].rgb * g * (.3 + .7 * f);
          }
          float cobre = clamp(max(luz.r, max(luz.g, luz.b)), 0., 1.);
          // De noite a luz soma; de dia ela pinta, senão some no claro.
          gl_FragColor = vec4(uTinta * a + luz, max(a, cobre * (1. - uLuz)));
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, clipping: true,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    });
  }

  function criarHalo(cor, furo = 0) {
    return new T.ShaderMaterial({
      uniforms: { uCor: { value: new T.Color(cor) }, uForca: { value: 0 }, uFuro: { value: furo } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        varying vec2 vUv; uniform vec3 uCor; uniform float uForca, uFuro;
        void main() {
          float r = length(vUv);
          float a = max(0., exp(-r * r * 9.) - .0001) * smoothstep(1., .7, r);
          if (uFuro > 0.) a *= mix(.1, 1., smoothstep(uFuro * .86, uFuro * 1.04, r));
          gl_FragColor = vec4(uCor * a * uForca, min(1., a * uForca * .8)); // cobre um pouco o fundo, para o âmbar não virar rosa sobre o azul
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    });
  }

  // ---------- Olhos ----------
  // 460 LEDs por olho, na espiral do miolo do girassol: cada um a 137,5 graus do anterior.
  const LEDS = 460;
  const ANGULO_DE_OURO = PI * (3 - sqrt(5));

  function criarLeds(uniforms) {
    const disco = new T.CircleGeometry(1, 12);
    const g = new T.InstancedBufferGeometry();
    g.index = disco.index;
    g.setAttribute('position', disco.getAttribute('position'));
    const lugar = new Float32Array(LEDS * 2);
    for (let i = 0; i < LEDS; i += 1) {
      const r = sqrt((i + 0.5) / LEDS);
      lugar[i * 2] = r * cos(i * ANGULO_DE_OURO);
      lugar[i * 2 + 1] = r * sin(i * ANGULO_DE_OURO);
    }
    g.setAttribute('lugar', new T.InstancedBufferAttribute(lugar, 2));
    g.instanceCount = LEDS;
    const m = new T.ShaderMaterial({
      uniforms,
      vertexShader: `
        attribute vec2 lugar;
        uniform vec2 uOlhar;
        uniform float uPupila, uCima, uBaixo, uGiro, uForma, uMistura, uTempo, uLado, uRaio, uForca, uApagado;
        uniform vec3 uCor, uCorForma;
        varying vec3 vCor; varying vec2 vP;
        float olho(vec2 p) {
          float d = length(p - uOlhar * .27);
          float iris = smoothstep(uPupila - .02, uPupila + .06, d) * mix(1.15, .4, smoothstep(uPupila, 1.1, d));
          vec2 q = vec2(p.x * cos(uGiro) - p.y * sin(uGiro) * uLado, p.x * sin(uGiro) * uLado + p.y * cos(uGiro));
          float curva = .16 * (1. - q.x * q.x) - .16;
          return iris * smoothstep(-.03, .05, 1. - 2. * uCima + curva - q.y) * smoothstep(-.03, .05, q.y + 1. - 2. * uBaixo + curva);
        }
        float forma(vec2 p) {
          if (uForma < 1.5) { // deu certo: arco de quem sorri
            return (1. - smoothstep(.1, .19, abs(length(p - vec2(0., -.36)) - .62))) * step(-.2, p.y) * 1.25;
          }
          if (uForma < 2.5) { // barrado: traço firme, caído para o bico
            return (1. - smoothstep(.13, .22, abs(p.y - .06 - p.x * uLado * .34))) * step(length(p), .86) * 1.25;
          }
          float r = length(p); // esperando: volta sem fim
          return smoothstep(.42, .5, r) * (1. - smoothstep(.78, .86, r)) * pow(fract((atan(p.y, p.x) + uTempo * 5.) / 6.2831853), 1.6) * 1.5;
        }
        void main() {
          vP = position.xy;
          float b = mix(olho(lugar), forma(lugar), uMistura);
          float ponto = smoothstep(.17, .1, length(lugar - uOlhar * .27 - vec2(-.2, .22))) * (1. - uMistura) * step(uCima, .25);
          vCor = mix(mix(uCor, uCorForma, uMistura) * (uApagado + b), vec3(1.25, 1.2, 1.1), ponto) * uForca;
          float t = uRaio * (.027 + .0125 * clamp(b, 0., 1.));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(lugar * uRaio + position.xy * t, uRaio * .2 * (1. - dot(lugar, lugar)), 1.);
        }`,
      fragmentShader: `
        varying vec3 vCor; varying vec2 vP;
        void main() {
          gl_FragColor = vec4(vCor * (1.18 - .5 * dot(vP, vP)), 1.);
          #include <colorspace_fragment>
        }`,
    });
    return new T.Mesh(g, m);
  }

  // Fileira de LEDs acesa por um pulso que passa (testa) ou por um valor (módulos).
  function criarFita(pontos, raio) {
    const g = new T.CircleGeometry(raio, 14);
    const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ toneMapped: false }), pontos.length);
    const apoio = new T.Object3D();
    pontos.forEach(({ p, n }, i) => {
      apoio.position.set(...p);
      apoio.lookAt(p[0] + n[0], p[1] + n[1], p[2] + n[2]);
      apoio.updateMatrix();
      m.setMatrixAt(i, apoio.matrix);
      m.setColorAt(i, new T.Color('#1a2140'));
    });
    m.frustumCulled = false;
    return m;
  }

  // ---------- Montagem da coruja ----------
  // Feita em partes, com uma pausa entre elas, para a página não travar enquanto monta.
  // Cada peça fica em um grupo com nome, para a coruja poder se abrir.
  async function criarCoruja(descansar) {
    const grupo = new T.Group();
    const pivo = PESCOCO + 0.3;
    const cabeca = new T.Group();
    cabeca.position.y = pivo;
    const cranio = new T.Group();
    cranio.position.y = -pivo;
    cabeca.add(cranio);
    grupo.add(cabeca);

    const ceramica = new T.MeshPhysicalMaterial({ color: '#e6e9f2', roughness: 0.44, clearcoat: 1, clearcoatRoughness: 0.09 });
    const vidroPreto = new T.MeshPhysicalMaterial({ color: '#04050c', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 });
    const grafite = new T.MeshStandardMaterial({ color: '#66718c', roughness: 0.28, metalness: 1 });
    const laranja = new T.MeshPhysicalMaterial({ color: '#ff5203', roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 0.55, emissive: '#ff4a00', emissiveIntensity: 0.3 });
    const cobre = new T.MeshStandardMaterial({ color: '#ffa04a', roughness: 0.3, metalness: 0.7, envMapIntensity: 1.6, emissive: '#ff6a00', emissiveIntensity: 0.16 });
    const escuro = new T.MeshStandardMaterial({ color: '#0d1436', roughness: 0.55, side: T.DoubleSide });
    const peca = (g, m, pai = grupo) => { const no = new T.Mesh(g, m); pai.add(no); return no; };
    const pecas = {};
    const nova = (nome, pai = grupo) => { pecas[nome] = new T.Group(); pai.add(pecas[nome]); return pecas[nome]; };

    // Cascas: metade da frente e metade de trás, divididas na emenda
    const metade = (frente) => `if (vLugar.z ${frente ? '<' : '>'} 0.) discard;`;
    const janela = `vLugar.z > 0. && pow(abs(vLugar.x / ${JANELA.x}), 4.) + pow(abs((vLugar.y - ${JANELA.cy}) / ${JANELA.y.toFixed(2)}), 4.) < 1.`;
    const riscosCorpo = 'emenda = max(risco(vLugar.z, .004), risco(vLugar.y - .2, .004));';
    const riscosCabeca = 'emenda = risco(vLugar.z, .004); if (vLugar.z > 0.) emenda = max(emenda, risco(dVisor(vLugar.xy) - .058, .0045));';
    const [formaCorpo, formaCabeca] = [enrolar(64, 144, pontoCorpo), enrolar(72, 144, pontoCabeca)];
    [['peito', formaCorpo, riscosCorpo, true, grupo], ['costas', formaCorpo, riscosCorpo, false, grupo],
      ['rosto', formaCabeca, riscosCabeca, true, cranio], ['nuca', formaCabeca, riscosCabeca, false, cranio]].forEach(([nome, forma, riscos, frente, pai]) => {
      const m = comEmendas(ceramica, riscos, (nome === 'peito' ? `if (${janela}) discard;` : '') + metade(frente));
      m.side = T.DoubleSide;
      peca(forma, m, nova(nome, pai));
    });
    [1, -1].forEach((l) => peca(geometriaAsa(l), comEmendas(ceramica, 'emenda = step(vLugar.y, .86) * max(risco(vLugar.y - .74, .006), max(risco(vLugar.y - .62, .006), risco(vLugar.y - .5, .006))) * step(vLugar.z, .2);'), nova(l > 0 ? 'asaD' : 'asaE')));

    await descansar();

    // Pescoço, com um anel de luz
    const pescoco = peca(new T.CylinderGeometry(0.9, 0.9, 0.16, 96, 1, true), escuro, nova('gola'));
    pescoco.scale.z = FUNDO;
    pescoco.position.y = PESCOCO + 0.01;
    const anel = peca(new T.TorusGeometry(0.905, 0.012, 8, 128), new T.MeshBasicMaterial({ color: CORES.ambar, toneMapped: false }), pecas.gola);
    anel.rotation.x = PI / 2;
    anel.scale.y = FUNDO;
    anel.position.y = PESCOCO + 0.008;

    // Peito: aro, luz do desvio e o vão com a mecânica
    peca(new T.TubeGeometry(curvaJanela(1, 0.004), 220, 0.036, 14, true), grafite, pecas.peito);
    const curvaAro = curvaJanela(0.935, 0.018);
    const voltaAro = curvaAro.getLength();
    const aro = peca(new T.TubeGeometry(curvaAro, 220, 0.0105, 8, true), criarBrilho(voltaAro, { tinta: 0.9, base: 0.35 }), pecas.peito);
    const vao = [];
    const faces = [];
    for (let j = 0; j < 160; j += 1) {
      const [x, y] = bordaJanela((j / 160) * TAU);
      vao.push(x, y, frente(x, y), x, y, 0.08);
      const a = j * 2;
      const b = ((j + 1) % 160) * 2;
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const nicho = escuro.clone(); // o fundo do vão some quando ela se abre
    peca(geometria(vao, faces), nicho, nova('vao'));
    peca(new T.PlaneGeometry(1.4, 1.2), nicho, pecas.vao).position.set(0, JANELA.cy, 0.08);
    const luzInterna = new T.PointLight('#7aa7ff', 1.5, 2.4, 1.4);
    luzInterna.position.set(0, 1.0, 0.74);
    grupo.add(luzInterna);

    await descansar();

    // Regra: duas engrenagens que encaixam (14 e 12 dentes)
    const RAIOS = [0.246, 0.246 * (12 / 14)];
    const rodas = [14, 12].map((dentes, i) => {
      const x = i ? -0.225 + RAIOS[0] + RAIOS[1] : -0.225;
      const conjunto = nova(`roda${i}`);
      const g = peca(geometriaEngrenagem(dentes, RAIOS[i], 0.09), cobre, conjunto);
      g.position.set(x, 1.042, 0.47);
      const eixo = peca(new T.CylinderGeometry(RAIOS[i] * 0.3, RAIOS[i] * 0.3, 0.05, 32), grafite, conjunto);
      eixo.rotation.x = PI / 2;
      eixo.position.set(x, 1.042, 0.52);
      const miolo = peca(new T.CircleGeometry(RAIOS[i] * 0.13, 20), new T.MeshBasicMaterial({ color: '#28304f', toneMapped: false }), conjunto);
      miolo.position.set(x, 1.042, 0.5475);
      g.userData.miolo = miolo;
      return g;
    });

    // Banco: oito módulos de memória com fileiras de LED
    const modulos = [];
    for (let i = 0; i < 8; i += 1) {
      const g = new T.Group();
      g.position.set(-0.429 + (i % 4) * 0.286, 0.668 - Math.floor(i / 4) * 0.186, 0.5);
      peca(geometriaCaixa(0.252, 0.15, 0.34, 0.016), vidroPreto, g);
      const leds = [];
      for (let j = 0; j < 12; j += 1) leds.push({ p: [-0.09 + (j % 6) * 0.036, 0.02 - Math.floor(j / 6) * 0.04, 0.0095], n: [0, 0, 1] });
      g.userData = { leds: criarFita(leds, 0.0105), lugar: g.position.clone(), fora: new T.Vector3() };
      g.add(g.userData.leds);
      grupo.add(g);
      modulos.push(g);
    }

    // Visor e fita de LEDs da testa: é por ela que o pedido desce da coroa até o bico.
    peca(geometriaVisor(), vidroPreto, pecas.rosto);
    const trilha = [];
    for (let i = 0; i <= 30; i += 1) {
      const v = misturar(0.93, 0.34, i / 30);
      const a = pontoCabeca(v, PI / 2);
      const b = pontoCabeca(v - 0.01, PI / 2);
      const [ty, tz] = [b[1] - a[1], b[2] - a[2]];
      const c = hypot(ty, tz) || 1;
      trilha.push({ p: a, n: [0, tz / c, -ty / c].map((k) => k * (tz / c >= 0 || ty < 0 ? 1 : -1)) });
    }
    const faixaPos = [];
    const faixaIdx = [];
    trilha.forEach(({ p, n }, i) => {
      [-0.034, 0.034].forEach((x) => faixaPos.push(x, p[1] + n[1] * 0.006, p[2] + n[2] * 0.006));
      if (i) faixaIdx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    });
    const faixa = vidroPreto.clone();
    faixa.side = T.DoubleSide;
    peca(geometria(faixaPos, faixaIdx), faixa, pecas.rosto);
    const fita = criarFita(trilha.filter((_, i) => i % 2 === 0 && i > 0).map(({ p, n }) => ({ p: [0, p[1] + n[1] * 0.016, p[2] + n[2] * 0.016], n })), 0.0135);
    pecas.rosto.add(fita);
    const colar = peca(new T.CylinderGeometry(0.175, 0.2, 0.12, 48, 1, true), grafite, nova('coroa', cranio));
    colar.position.y = TOPO + 0.045;
    const bocal = peca(new T.TorusGeometry(0.175, 0.022, 12, 48), grafite, pecas.coroa);
    bocal.rotation.x = PI / 2;
    bocal.position.y = TOPO + 0.105;

    await descansar();

    // Olhos
    const olhos = [-1, 1].map((lado) => {
      const g = new T.Group();
      g.position.set(lado * OLHO.x, OLHO.y, frente(OLHO.x, OLHO.y) + 0.035);
      g.rotation.y = lado * 0.15;
      const aroOlho = peca(new T.TorusGeometry(OLHO.r + 0.022, 0.029, 20, 96), grafite, g);
      aroOlho.scale.z = 1.5;
      peca(new T.CircleGeometry(OLHO.r + 0.02, 64), new T.MeshBasicMaterial({ color: '#020309' }), g).position.z = -0.012;
      const u = {
        uOlhar: { value: new T.Vector2() }, uPupila: { value: 0.34 }, uCima: { value: 0 }, uBaixo: { value: 0 }, uGiro: { value: 0 },
        uForma: { value: 1 }, uMistura: { value: 0 }, uTempo: { value: 0 }, uLado: { value: lado }, uRaio: { value: OLHO.r },
        uCor: { value: new T.Color(CORES.ambar) }, uCorForma: { value: new T.Color(CORES.azul) }, uForca: { value: 1 }, uApagado: { value: 0.05 },
      };
      g.add(criarLeds(u));
      const R = OLHO.r * 1.35;
      const abertura = Math.asin(1 / 1.35);
      const domo = peca(new T.SphereGeometry(R, 48, 20, 0, TAU, 0, abertura), criarVidro(), g);
      domo.rotation.x = PI / 2;
      domo.position.z = 0.004 - R * cos(abertura);
      const halo = peca(new T.PlaneGeometry(2.4, 2.4), criarHalo(CORES.ambar, OLHO.r / 1.2), g);
      halo.position.z = 0.12;
      nova(lado < 0 ? 'olhoE' : 'olhoD', cranio).add(g);
      return { u, halo: halo.material.uniforms };
    });

    // Bico
    nova('bico', cranio);
    const bico = [-1, 1].map((l) => {
      const m = laranja.clone();
      m.side = T.DoubleSide;
      m.flatShading = true;
      m.envMapIntensity = 0.2; // pouco reflexo: o azul do estúdio deixaria o bico roxo
      m.clearcoat = 0.25;
      m.emissiveIntensity = 0.5;
      const no = peca(geometriaBico(l), m, pecas.bico);
      no.position.set(0, 1.925, frente(0, 1.925) + 0.03);
      return no;
    });

    // Pés: três dedos de cada lado dobram por cima do poleiro, com a unha de grafite na ponta
    const R = RAIO_CANO + 0.046;
    const dedo = new T.TorusGeometry(R, 0.05, 16, 26, 2.5).rotateZ(-0.62).rotateY(-PI / 2);
    const unha = new T.ConeGeometry(0.05, 0.13, 18).rotateX(PI).translate(0, -0.05, 0);
    [-0.36, 0.36].forEach((x) => {
      const perna = peca(new T.CylinderGeometry(0.078, 0.1, 0.22, 24), grafite);
      perna.position.set(x, -0.12, 0);
      [-0.128, 0, 0.128].forEach((dx) => {
        peca(dedo, laranja).position.set(x + dx, POLEIRO, 0);
        const ponta = peca(unha, grafite);
        ponta.position.set(x + dx, POLEIRO + R * sin(-0.62), R * cos(-0.62));
        ponta.rotation.x = 0.62;
      });
    });

    return { grupo, cabeca, olhos, bico, rodas, modulos, fita, aro, voltaAro, anel, luzInterna, pecas, nicho };
  }

  // ---------- A coruja aberta ----------
  // Para onde cada peça vai: [x, y, z, começo]. O começo faz uma peça sair depois da outra.
  // limites: o desenho aberto em volta do centro da cena, em unidades [esquerda, direita, baixo, cima].
  const ABERTA = {
    deitada: {
      giro: -0.86, inclinacao: 14, engrenagem: 1.75, limites: [-4.02, 2.44, -2.35, 2.67],
      pecas: {
        bico: [0, 0.62, 3.05, 0], olhoE: [-0.05, 0.62, 2.55, 0.04], olhoD: [0.05, 0.62, 2.55, 0.04], rosto: [0, 0.62, 1.3, 0.1], coroa: [0, 1.05, -0.15, 0.2], nuca: [0, 0.62, -1.5, 0.12],
        gola: [0, 0.34, -0.5, 0.2], peito: [0, 0, 3.1, 0.06], costas: [0, 0, -1.5, 0.14], asaE: [-0.75, 0.05, -1.2, 0.14], asaD: [0.75, 0.05, -1.2, 0.14],
        roda0: [-0.25, 0.3, 1.55, 0.26], roda1: [0, 0.22, 0.75, 0.3], modulos: [0.1, -0.16, -0.35, 0.34],
      },
    },
    emPe: {
      giro: -0.7, inclinacao: 18, engrenagem: 1.5, limites: [-2.3, 1.85, -2.35, 3.1],
      pecas: {
        bico: [0, 1.0, 1.5, 0], olhoE: [-0.05, 1.0, 1.2, 0.04], olhoD: [0.05, 1.0, 1.2, 0.04], rosto: [0, 1.0, 0.5, 0.1], coroa: [0, 1.4, -0.2, 0.2], nuca: [0, 1.0, -0.9, 0.12],
        gola: [0, 0.62, -0.2, 0.2], peito: [0, -0.3, 1.5, 0.06], costas: [0, 0, -0.9, 0.14], asaE: [-0.3, 0.05, -0.8, 0.14], asaD: [0.3, 0.05, -0.8, 0.14],
        roda0: [-0.1, 0.62, 0.6, 0.26], roda1: [0.1, 0.57, 0.3, 0.3], modulos: [0.05, 0.16, -0.62, 0.34],
      },
    },
  };
  const GALHO = 1.16; // metade do poleiro quando os canos se recolhem

  // ---------- Canos ----------

  // Caminho com cotovelos arredondados. Devolve a curva e onde entram as braçadeiras.
  function criarCaminho(pontos, raio) {
    const curva = new T.CurvePath();
    const emendas = [];
    let anterior = pontos[0].clone();
    for (let i = 1; i < pontos.length - 1; i += 1) {
      const u = pontos[i].clone().sub(pontos[i - 1]);
      const v = pontos[i + 1].clone().sub(pontos[i]);
      const r = min(raio, u.length() / 2, v.length() / 2);
      u.normalize(); v.normalize();
      const entra = pontos[i].clone().addScaledVector(u, -r);
      const sai = pontos[i].clone().addScaledVector(v, r);
      if (entra.distanceTo(anterior) > 1e-4) curva.add(new T.LineCurve3(anterior, entra));
      curva.add(new T.QuadraticBezierCurve3(entra, pontos[i].clone(), sai));
      emendas.push([entra, u], [sai, v]);
      anterior = sai;
    }
    curva.add(new T.LineCurve3(anterior, pontos[pontos.length - 1].clone()));
    curva.arcLengthDivisions = 60;
    return { curva, emendas, comprimento: curva.getLength() };
  }

  function criarCano(caminho, ceramica) {
    const g = new T.Group();
    const forma = new T.TubeGeometry(caminho.curva, Math.round(max(40, caminho.comprimento * 26)), RAIO_CANO, 22);
    const brilho = criarBrilho(caminho.comprimento);
    const dentro = new T.Mesh(forma, brilho);
    const fora = new T.Mesh(forma, criarVidro());
    fora.renderOrder = 3;
    dentro.renderOrder = 2;
    g.add(dentro, fora);
    caminho.emendas.forEach(([p, d]) => {
      const b = new T.Mesh(new T.CylinderGeometry(RAIO_CANO + 0.024, RAIO_CANO + 0.024, 0.055, 36), ceramica);
      b.position.copy(p);
      b.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d);
      g.add(b);
    });
    g.userData = { brilho, caminho, materiais: [brilho, fora.material] };
    return g;
  }

  // ---------- Piso ----------
  // O mesmo desenho dos olhos em tamanho de chão. Cada pedido espalha uma onda.
  const ONDAS = 4;
  function criarPiso() {
    const N = 5200;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i += 1) {
      const r = 0.172 * sqrt(i + 30);
      pos[i * 3] = r * cos(i * ANGULO_DE_OURO);
      pos[i * 3 + 2] = r * sin(i * ANGULO_DE_OURO);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.ShaderMaterial({
      uniforms: {
        uEscala: { value: 100 }, uCor: { value: new T.Color('#5f7dd8') }, uForca: { value: 1 }, uAlcance: { value: 12.4 }, uLuz: { value: 0 },
        uOnda: { value: Array.from({ length: ONDAS }, () => new T.Vector4(0, 0, 0, -9)) },
        uPonteiro: { value: new T.Vector3(0, 0, -99) },
      },
      vertexShader: `
        uniform float uEscala, uAlcance; uniform vec4 uOnda[${ONDAS}]; uniform vec3 uPonteiro; uniform vec3 uCor; uniform float uForca;
        varying vec3 vCor; varying float vA;
        void main() {
          vec3 p = position;
          float r = length(p.xz);
          vec3 cor = uCor;
          float a = .5 * smoothstep(uAlcance, uAlcance * .24, r) * smoothstep(.75, 1.5, r) + .02 * smoothstep(5., 12.4, uAlcance);
          float alto = 0.;
          for (int i = 0; i < ${ONDAS}; i++) {
            float d = r - uOnda[i].w;
            float o = exp(-d * d * 3.4) * exp(-uOnda[i].w * .24) * step(0., uOnda[i].w);
            alto += o * .2; a += o * .9; cor = mix(cor, uOnda[i].rgb, clamp(o * 1.6, 0., 1.));
          }
          float dp = distance(p.xz, uPonteiro.xz);
          float q = exp(-dp * dp * 1.5) * uPonteiro.y;
          alto += q * .24; a += q * .7;
          p.y += alto;
          vCor = cor; vA = clamp(a, 0., 1.) * uForca;
          vec4 v = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * v;
          gl_PointSize = max(1.2, (.034 + alto * .09) * uEscala / -v.z);
        }`,
      fragmentShader: `
        varying vec3 vCor; varying float vA; uniform float uLuz;
        void main() {
          float r = length(gl_PointCoord * 2. - 1.);
          float a = (1. - smoothstep(.62, 1., r)) * vA;
          gl_FragColor = vec4(vCor * a, a * uLuz);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    });
    const piso = new T.Points(g, m);
    piso.position.y = PISO;
    piso.frustumCulled = false;
    return piso;
  }

  // Fundo: um degradê com ruído fino, para não aparecer faixa.
  function criarFundo() {
    const m = new T.ShaderMaterial({
      uniforms: { uMeio: { value: new T.Color() }, uBorda: { value: new T.Color() }, uCentro: { value: new T.Vector2(0.7, 0.5) }, uProporcao: { value: 1.6 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `
        varying vec2 vUv; uniform vec3 uMeio, uBorda; uniform vec2 uCentro; uniform float uProporcao;
        void main() {
          vec2 d = (vUv - uCentro) * vec2(uProporcao, 1.);
          vec3 c = mix(uMeio, uBorda, smoothstep(0., 1.05, length(d)));
          float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          gl_FragColor.rgb += n / 255.;
        }`,
      depthTest: false, depthWrite: false,
    });
    const no = new T.Mesh(new T.PlaneGeometry(2, 2), m);
    no.frustumCulled = false;
    no.renderOrder = -10;
    return no;
  }

  const TEMAS = {
    noite: { meio: '#1d37bd', borda: '#081046', ambiente: 0.62, chave: 0.55, piso: '#86a0ff', forcaPiso: 1, luz: 0, halo: 0.2, tinta: '#071049', forcaTinta: 0.6, sombra: 0.5, reflexo: 1 },
    dia: { meio: '#f4f6fa', borda: '#cfd5e1', ambiente: 1, chave: 1.1, piso: '#4a5c96', forcaPiso: 0.75, luz: 1, halo: 0, tinta: '#42527f', forcaTinta: 0.7, sombra: 0.34, reflexo: 0.42 },
  };

  // ---------- Cena ----------
  // fundo: false desenha só a coruja, em fundo transparente (é assim que saem as fotos em assets/img).
  window.Coruja.criarCena3d = async function criarCena3d(tela, { fundo = true, descansar = async () => {} } = {}) {
    const desenhista = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: !fundo, powerPreference: 'high-performance' });
    desenhista.toneMapping = T.NeutralToneMapping;
    desenhista.localClippingEnabled = true; // o poleiro encolhe cortado por dois planos
    if (!fundo) desenhista.setClearColor(0, 0);

    const cena = new T.Scene();
    const camera = new T.PerspectiveCamera(20, 1, 0.5, 60);
    const coruja = await criarCoruja(descansar);
    cena.add(coruja.grupo);
    await descansar();

    const pintor = new T.PMREMGenerator(desenhista);
    const estudios = {};
    const estudio = (nome) => {
      if (!estudios[nome]) {
        const t = ESTUDIOS[nome]();
        estudios[nome] = pintor.fromEquirectangular(t).texture;
        t.dispose();
      }
      return estudios[nome];
    };

    const chave = new T.DirectionalLight('#ffffff', 1);
    chave.position.set(-4, 6, 7);
    const seguidora = new T.PointLight(CORES.ambar, 0, 3.2, 1.6); // acompanha a luz do pedido
    cena.add(chave, seguidora);

    const cenario = fundo ? criarFundo() : null;
    const piso = fundo ? criarPiso() : null;
    if (cenario) cena.add(cenario, piso);
    const sombra = new T.Mesh(new T.PlaneGeometry(4.6, 2.6), new T.ShaderMaterial({
      uniforms: { uForca: { value: 0.4 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vUv; uniform float uForca; void main() { float a = pow(max(0., 1. - length(vUv)), 1.5) * uForca; gl_FragColor = vec4(vec3(.01, .015, .05) * a, a); }',
      transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    }));
    sombra.rotation.x = -PI / 2;
    sombra.position.set(0, PISO + 0.01, 0.1);
    if (fundo) cena.add(sombra);

    const ceramicaCano = new T.MeshPhysicalMaterial({ color: '#e6e9f2', roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1 });
    const canos = new T.Group();
    cena.add(canos);
    let entrada = null;
    let saida = null;
    const cortes = [new T.Plane(new T.Vector3(1, 0, 0), 99), new T.Plane(new T.Vector3(-1, 0, 0), 99)];
    const ceramicaPoleiro = ceramicaCano.clone();
    ceramicaPoleiro.clippingPlanes = cortes;
    const ponteiras = [-1, 1].map(() => {
      const no = new T.Mesh(new T.CylinderGeometry(RAIO_CANO + 0.024, RAIO_CANO + 0.024, 0.055, 36), ceramicaCano);
      no.rotation.z = PI / 2;
      no.visible = false;
      canos.add(no);
      return no;
    });
    let extremos = [-9, 9]; // de onde a onde o poleiro vai na abertura
    let tomada = new T.Vector3(); // onde o cano de entrada sai do botão

    // As luzes que correm: uma cápsula e um halo para cada pedido
    const capsulas = Array.from({ length: PULSOS * 2 }, () => {
      const g = new T.Group();
      const corpo = new T.Mesh(new T.CapsuleGeometry(0.052, 0.13, 6, 16), new T.MeshBasicMaterial({ toneMapped: false }));
      const halo = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), criarHalo(CORES.ambar));
      corpo.renderOrder = 1;
      halo.renderOrder = 4;
      g.add(corpo, halo);
      g.visible = false;
      g.userData = { corpo, halo };
      canos.add(g);
      return g;
    });

    let tema = TEMAS.noite;
    let medidas = null;
    const raio = new T.Raycaster();
    const plano = new T.Plane(new T.Vector3(0, 0, 1), 0);
    const NDC = new T.Vector2();

    function noPlano(x, y, z = 0) {
      NDC.set((x / medidas.largura) * 2 - 1, 1 - (y / medidas.altura) * 2);
      raio.setFromCamera(NDC, camera);
      plano.constant = -z;
      return raio.ray.intersectPlane(plano, new T.Vector3());
    }
    function naTela(v) {
      const p = v.clone().project(camera);
      return [((p.x + 1) / 2) * medidas.largura, ((1 - p.y) / 2) * medidas.altura];
    }
    const guia = new T.Vector3();
    function pontoDaRota(rota, s) {
      const caminho = (rota === 'entrada' ? entrada : saida).userData.caminho;
      return caminho.curva.getPointAt(limitar(s / caminho.comprimento, 0, 1), guia);
    }

    const OLHAR_Y = 1.36;
    const DISTANCIA = 13;
    // Aponta a câmera: k é o tamanho de uma unidade em pixels, e (cx, cy) o lugar da tela onde fica o centro da coruja.
    function mirar({ k, cx, cy, inclinacao = 7 }) {
      const { largura: L, altura: A, densidade } = medidas;
      const i = (inclinacao * PI) / 180;
      camera.aspect = L / A;
      camera.fov = (2 * Math.atan(A / (2 * k * DISTANCIA)) * 180) / PI;
      camera.position.set(0, OLHAR_Y + DISTANCIA * sin(i), DISTANCIA * cos(i));
      camera.lookAt(0, OLHAR_Y, 0);
      camera.setViewOffset(L, A, L / 2 - cx, A / 2 - cy, L, A);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (piso) {
        piso.material.uniforms.uEscala.value = k * DISTANCIA * densidade;
        cenario.material.uniforms.uCentro.value.set(cx / L, 1 - (cy - 0.6 * k) / A);
        cenario.material.uniforms.uProporcao.value = L / A;
      }
    }
    // Quanto a coruja cresce, e onde ela fica, para caber em uma caixa da página. aberta: 'deitada' ou 'emPe'.
    function encaixar(caixa, { aberta = null, comCanos = false } = {}) {
      if (aberta) {
        const [esquerda, direita, baixo, cima] = ABERTA[aberta].limites;
        const k = min(caixa.w / (direita - esquerda), caixa.h / (cima - baixo));
        return { k, inclinacao: ABERTA[aberta].inclinacao, cx: caixa.x + caixa.w / 2 - (k * (esquerda + direita)) / 2, cy: caixa.y + caixa.h / 2 + (k * (baixo + cima)) / 2 };
      }
      const k = min(caixa.h / ((comCanos ? ARCO + RAIO_CANO + 0.03 : ORELHA) - BASE), caixa.w / 2.3);
      return { k, inclinacao: 7, cx: caixa.x + caixa.w / 2, cy: caixa.y + caixa.h - (OLHAR_Y - BASE) * k };
    }

    /*
      Prepara a tela e monta os canos da abertura.
      caixa: onde a coruja deve caber (em pixels da tela). botao e visor: de onde sai o pedido e aonde chega a resposta.
      limite: até onde vai o texto, para o cano que sobe não encostar nele.
    */
    function enquadrar({ largura: L, altura: A, caixa, botao, visor, limite = 0, empilhado = false, densidade = 1 }) {
      medidas = { largura: L, altura: A, densidade };
      desenhista.setPixelRatio(densidade);
      desenhista.setSize(L, A, false);
      const mira = encaixar(caixa, { comCanos: Boolean(botao) });
      const { k } = mira;
      mirar(mira);

      [entrada, saida].forEach((c) => c && (canos.remove(c), c.traverse((n) => n.geometry?.dispose())));
      entrada = null;
      saida = null;
      if (!botao) {
        // Nas fotos a coruja leva um pedaço de poleiro, para não ficar no ar.
        if (!fundo && !saida) {
          saida = criarCano({ ...criarCaminho([-GALHO, 0, GALHO].map((x) => new T.Vector3(x, POLEIRO, 0)), 0.01), emendas: [-GALHO, GALHO].map((x) => [new T.Vector3(x, POLEIRO, 0), new T.Vector3(1, 0, 0)]) }, ceramicaCano);
          canos.add(saida);
          pintarCanos();
        }
        return { mira };
      }

      const V = (x, y, z = 0) => new T.Vector3(x, y, z);
      const inicio = noPlano(botao.x, botao.y);
      tomada = inicio.clone();
      const xSubida = empilhado ? noPlano(L - 14, botao.y).x - RAIO_CANO - 0.05 : min(-1.36, max(noPlano(max(botao.x + 60, limite), botao.y).x + RAIO_CANO + 0.1, -1.62));
      entrada = criarCano(criarCaminho([inicio, V(xSubida, inicio.y), V(xSubida, ARCO), V(0, ARCO), V(0, TOPO + 0.02)], 0.34), ceramicaCano);

      const chegada = noPlano(visor.x, visor.y);
      const T0 = V(0, -0.04);
      const xDescida = empilhado ? min(-1.34, chegada.x) : 0;
      const pontos = empilhado
        ? [T0, V(0, POLEIRO), V(xDescida, POLEIRO), V(xDescida, chegada.y)]
        : [T0, V(0, POLEIRO), V(chegada.x, POLEIRO)];
      saida = criarCano(criarCaminho(pontos, 0.2), ceramicaPoleiro);
      // O poleiro segue para o outro lado, até sair da tela.
      const resto = criarCaminho([V(0.02, POLEIRO), V(1.4, POLEIRO), V(noPlano(L + 60, caixa.y + caixa.h).x, POLEIRO)], 0.01);
      const ponta = criarCano({ ...resto, emendas: [] }, ceramicaPoleiro);
      saida.add(ponta);
      saida.userData.ponta = ponta;
      const luva = new T.Mesh(new T.CylinderGeometry(RAIO_CANO + 0.03, RAIO_CANO + 0.03, 0.42, 40), ceramicaCano);
      luva.rotation.z = PI / 2;
      luva.position.set(0, POLEIRO, 0);
      saida.add(luva);
      canos.add(entrada, saida);
      [saida, ponta].forEach((c) => c.userData.materiais.forEach((m) => { m.clippingPlanes = cortes; }));
      extremos = [(empilhado ? xDescida : chegada.x) - RAIO_CANO - 0.1, noPlano(L + 60, caixa.y + caixa.h).x];
      recolher(0);
      pintarCanos();

      return {
        mira,
        rotas: { entrada: entrada.userData.caminho.comprimento, saida: saida.userData.caminho.comprimento, desvio: coruja.voltaAro },
        placaPedido: naTela(V(xSubida, (inicio.y + ARCO) / 2)),
        placaResposta: naTela(V((chegada.x - 0.55) / 2, POLEIRO)),
        vaoPedido: (ARCO - inicio.y - 0.7) * k,
        vaoResposta: (-0.55 - chegada.x) * k,
      };
    }

    /*
      Os canos são da abertura. Quando a página rola, o de entrada continua preso ao botão (que sobe, em botaoX e botaoY)
      e sai da cabeça. O poleiro encolhe pelas duas pontas até virar um galho. puxado vai de 0 a 1.
    */
    function recolher(puxado, botaoX, botaoY, some = false) {
      if (!entrada) return;
      entrada.visible = !some;
      entrada.position.set(0, 0, 0);
      if (puxado > 0 && !some) entrada.position.subVectors(noPlano(botaoX, botaoY), tomada).setZ(0);
      const [e, d] = [misturar(extremos[0], -GALHO, puxado), misturar(extremos[1], GALHO, puxado)];
      cortes[0].constant = -e;
      cortes[1].constant = d;
      ponteiras.forEach((no, i) => { no.visible = puxado > 0; no.position.set(i ? d : e, POLEIRO, 0); });
    }

    function pintarCanos() {
      [entrada, saida, saida?.userData.ponta].forEach((c) => {
        if (!c) return;
        const u = c.userData.brilho.uniforms;
        u.uTinta.value.set(tema.tinta);
        u.uForcaTinta.value = tema.forcaTinta;
        u.uLuz.value = 1 - tema.luz;
      });
    }

    // Trocar de tema é acender ou apagar a luz do estúdio: escurece e volta com a iluminação nova.
    const alvoMeio = new T.Color();
    const alvoBorda = new T.Color();
    let luz = 1;
    function aplicarTema(nome, aosPoucos = false) {
      tema = TEMAS[nome];
      cena.environment = estudio(nome);
      sombra.material.uniforms.uForca.value = tema.sombra;
      alvoMeio.set(tema.meio);
      alvoBorda.set(tema.borda);
      if (piso) {
        piso.material.uniforms.uCor.value.set(tema.piso);
        piso.material.uniforms.uForca.value = tema.forcaPiso;
        piso.material.uniforms.uLuz.value = tema.luz;
        if (!aosPoucos) { cenario.material.uniforms.uMeio.value.copy(alvoMeio); cenario.material.uniforms.uBorda.value.copy(alvoBorda); }
      }
      luz = aosPoucos ? 0.08 : 1;
      if (!aosPoucos) iluminar(1);
      coruja.aro.material.uniforms.uLuz.value = 1 - tema.luz;
      vidros.forEach((v) => { v.envMapIntensity = tema.reflexo; });
      pintarCanos();
    }
    function iluminar(passo) {
      luz += (1 - luz) * passo;
      cena.environmentIntensity = tema.ambiente * luz;
      chave.intensity = tema.chave * luz;
      if (cenario) {
        cenario.material.uniforms.uMeio.value.lerp(alvoMeio, passo);
        cenario.material.uniforms.uBorda.value.lerp(alvoBorda, passo);
      }
    }

    // ---------- Comandos ----------
    const corDe = new T.Color();
    const p3 = new T.Vector3();
    const t3 = new T.Vector3();
    const CIMA = new T.Vector3(0, 1, 0);

    /* Desenha as luzes: lista de { rota: 'entrada' | 'saida' | 'desvio' | 'testa', s: posição, cor } */
    function pulsos(lista) {
      const usos = { entrada: 0, saida: 0, desvio: 0 };
      const alvos = { entrada: entrada?.userData.brilho, saida: saida?.userData.brilho, desvio: coruja.aro.material };
      capsulas.forEach((c) => { c.visible = false; });
      seguidora.intensity = 0;
      let testa = null;
      let n = 0;
      lista.forEach((p) => {
        corDe.set(CORES[p.cor] || p.cor);
        if (p.rota === 'testa') { testa = { s: p.s, cor: corDe.clone() }; return; }
        const m = alvos[p.rota];
        if (!m || usos[p.rota] >= PULSOS) return;
        m.uniforms.uP.value[usos[p.rota]].set(corDe.r, corDe.g, corDe.b, p.s);
        usos[p.rota] += 1;
        const caminho = p.rota === 'desvio' ? null : (p.rota === 'entrada' ? entrada : saida).userData.caminho;
        if (!caminho || n >= capsulas.length) return;
        const u = limitar(p.s / caminho.comprimento, 0, 1);
        caminho.curva.getPointAt(u, p3);
        caminho.curva.getTangentAt(u, t3);
        const c = capsulas[n];
        n += 1;
        c.visible = true;
        c.position.copy(p3);
        if (p.rota === 'entrada') { c.position.add(entrada.position); c.visible = entrada.visible; }
        else c.visible = p3.x > -cortes[0].constant && p3.x < cortes[1].constant; // o poleiro encolheu e já não passa por aqui
        c.userData.corpo.quaternion.setFromUnitVectors(CIMA, t3);
        c.userData.corpo.material.color.copy(corDe).lerp(new T.Color('#ffffff'), tema.luz ? 0 : 0.55);
        c.userData.halo.material.uniforms.uCor.value.copy(corDe);
        c.userData.halo.material.uniforms.uForca.value = tema.luz ? 0 : 0.55;
        c.userData.halo.quaternion.copy(camera.quaternion);
        const perto = 1 - suave(0.6, 2.4, abs(p3.x) + max(0, 1 - p3.y) * 0.2);
        if (perto > 0.02 && seguidora.intensity < perto * 6) {
          seguidora.position.copy(p3).setZ(0.9);
          seguidora.color.copy(corDe);
          seguidora.intensity = perto * 6 * (tema.luz ? 0.4 : 1);
        }
      });
      Object.entries(usos).forEach(([rota, u]) => {
        const m = alvos[rota];
        if (m) for (let i = u; i < PULSOS; i += 1) m.uniforms.uP.value[i].set(0, 0, 0, -99);
      });
      acenderFita(testa);
    }

    const apagado = new T.Color('#141b3c');
    const mistura = new T.Color();
    function acenderFita(testa) {
      const N = coruja.fita.count;
      for (let i = 0; i < N; i += 1) {
        const d = testa ? i / (N - 1) - testa.s : 9;
        const f = testa ? limitar(Math.exp(-d * d * 90) + (d < 0 ? Math.exp(d * 6) * 0.6 : 0), 0, 1) : 0;
        mistura.copy(apagado).lerp(testa ? testa.cor : apagado, f);
        coruja.fita.setColorAt(i, mistura);
      }
      coruja.fita.instanceColor.needsUpdate = true;
    }

    // Gira a primeira engrenagem; a segunda acompanha no encaixe.
    function girar(angulo) {
      coruja.rodas[0].rotation.z = angulo;
      coruja.rodas[1].rotation.z = -angulo * (14 / 12) + PI / 12 + PI;
    }

    function modulo(i, aberto, cor) {
      const m = coruja.modulos[i];
      m.position.copy(m.userData.lugar).add(m.userData.fora);
      m.position.z += aberto * 0.12;
      const acesa = corDe.set(CORES[cor] || cor || CORES.azul);
      for (let j = 0; j < 12; j += 1) {
        const parado = (i * 5 + j * 7) % 11 < 3 ? 0.34 : 0.1;
        m.userData.leds.setColorAt(j, mistura.set('#101738').lerp(acesa, max(parado, aberto)));
      }
      m.userData.leds.instanceColor.needsUpdate = true;
    }

    /*
      Abre a coruja: t vai de 0 (inteira) a 1 (todas as peças separadas).
      destaque: peças que se aproximam de quem olha, com a força de cada uma (0 a 1).
    */
    const CENTROS = { roda0: coruja.rodas[0].position.clone(), roda1: coruja.rodas[1].position.clone(), coroa: new T.Vector3(0, TOPO + 0.07, 0) };
    [['olhoE', -1], ['olhoD', 1]].forEach(([nome, lado]) => { CENTROS[nome] = new T.Vector3(lado * OLHO.x, OLHO.y, FUNDO); });
    const GRUPO_DE = { olhoE: 'olhos', olhoD: 'olhos', roda0: 'engrenagens', roda1: 'engrenagens', coroa: 'canos' };
    function abrir(t, modo = 'deitada', destaque = {}) {
      const { pecas, engrenagem } = ABERTA[modo];
      const quando = (comeco) => suave(comeco, comeco + 0.66, t);
      Object.entries(pecas).forEach(([nome, [x, y, z, comeco]]) => {
        const q = quando(comeco);
        if (nome === 'modulos') {
          coruja.modulos.forEach((m, i) => {
            const linha = Math.floor(i / 4);
            m.userData.fora.set(x * ((i % 4) - 1.5) * q, (y - linha * 0.08) * q, z * q);
          });
          return;
        }
        const no = coruja.pecas[nome];
        const centro = CENTROS[nome];
        const cresce = 1 + ((nome.startsWith('roda') ? engrenagem - 1 : 0) + 0.16 * (destaque[GRUPO_DE[nome]] || 0)) * q;
        no.scale.setScalar(cresce);
        no.position.set(x * q, y * q, z * q);
        if (centro) no.position.addScaledVector(centro, 1 - cresce);
      });
      const nicho = 1 - suave(0.02, 0.22, t);
      coruja.pecas.vao.visible = nicho > 0;
      coruja.nicho.transparent = nicho < 1;
      coruja.nicho.opacity = nicho;
      sombra.material.uniforms.uForca.value = tema.sombra * (1 - 0.7 * t);
    }
    // Até onde os pontos do piso acendem em volta dela. Onde há texto ao lado, só um círculo perto do poleiro.
    const chao = (alcance) => { if (piso) piso.material.uniforms.uAlcance.value = alcance; };

    // Onde prender a legenda de cada peça, em pixels da tela.
    const ANCORAS = { olhos: ['olhoE', [-0.43, 2.4, 0.9]], engrenagens: ['roda0', [-0.45, 1.12, 0.47]], canos: ['coroa', [0.17, TOPO + 0.06, 0]], memoria: ['modulo', [0.1, 0.05, 0.02]] };
    function ancora(nome) {
      const [peca, lugar] = ANCORAS[nome];
      const no = peca === 'modulo' ? coruja.modulos[3] : coruja.pecas[peca];
      return naTela(no.localToWorld(p3.set(...lugar)));
    }

    // De onde ela olha: entre os dois olhos, estejam eles no rosto ou fora dele. Em pixels da tela.
    function olhos() {
      const [e, d] = ['olhoE', 'olhoD'].map((nome) => naTela(coruja.pecas[nome].localToWorld(p3.copy(CENTROS[nome]))));
      return [(e[0] + d[0]) / 2, (e[1] + d[1]) / 2];
    }

    function abrirBico(a) {
      coruja.bico[0].position.x = -0.075 * a;
      coruja.bico[1].position.x = 0.075 * a;
    }

    function rosto({ olhar = [0, 0], pupila = 0.34, cima = 0, baixo = 0, giro = 0, forma = 0, mistura: quanto = 0, tempo = 0, cor }) {
      coruja.olhos.forEach(({ u, halo }) => {
        u.uOlhar.value.set(olhar[0], olhar[1]);
        u.uPupila.value = pupila;
        u.uCima.value = cima;
        u.uBaixo.value = baixo;
        u.uGiro.value = giro;
        if (forma) u.uForma.value = forma;
        u.uMistura.value = quanto;
        u.uTempo.value = tempo;
        if (cor) u.uCorForma.value.set(CORES[cor] || cor);
        halo.uCor.value.copy(u.uCor.value).lerp(u.uCorForma.value, quanto);
        halo.uForca.value = fundo ? tema.halo * (1 - 0.8 * max(cima, baixo)) : 0; // na foto, o brilho sairia cortado na borda
      });
      coruja.anel.material.color.copy(coruja.olhos[0].halo.uCor.value);
    }

    function pose({ corpo = 0, cabeca = 0, tomba = 0, subida = 0, altura = 0 }) {
      coruja.grupo.rotation.y = corpo;
      coruja.grupo.position.y = altura;
      coruja.cabeca.rotation.set(tomba, cabeca, 0);
      coruja.cabeca.position.y = PESCOCO + 0.3 + subida;
    }

    function interior(forca, cor) {
      coruja.luzInterna.intensity = 1.3 + forca * 3.2;
      coruja.luzInterna.color.set(cor ? CORES[cor] || cor : '#7aa7ff');
      coruja.rodas.forEach((r) => r.userData.miolo.material.color.set('#28304f').lerp(corDe.set(CORES.ambar), forca));
    }

    function ondas(lista) {
      if (!piso) return;
      piso.material.uniforms.uOnda.value.forEach((o, i) => {
        const l = lista[i];
        if (l) { corDe.set(CORES[l.cor] || l.cor); o.set(corDe.r, corDe.g, corDe.b, l.raio); } else o.set(0, 0, 0, -9);
      });
    }

    const chaoPlano = new T.Plane(new T.Vector3(0, 1, 0), -PISO);
    function ponteiro(x, y, forca) {
      if (!piso || !medidas) return;
      const u = piso.material.uniforms.uPonteiro.value;
      NDC.set((x / medidas.largura) * 2 - 1, 1 - (y / medidas.altura) * 2);
      raio.setFromCamera(NDC, camera);
      const p = raio.ray.intersectPlane(chaoPlano, new T.Vector3());
      if (p && p.length() < 14) u.set(p.x, forca, p.z); else u.y = 0;
    }

    girar(0.1);
    for (let i = 0; i < 8; i += 1) modulo(i, 0);
    acenderFita(null);
    aplicarTema('noite');
    await descansar();
    await desenhista.compileAsync?.(cena, camera);

    let ultimo = 0;
    function desenhar() {
      const agora = performance.now();
      if (luz < 0.999) iluminar(1 - Math.exp(-min(60, agora - ultimo) / 170));
      ultimo = agora;
      desenhista.render(cena, camera);
    }
    return { enquadrar, encaixar, mirar, recolher, abrir, chao, ancora, olhos, ABERTA, tema: aplicarTema, pulsos, girar, modulo, abrirBico, rosto, pose, interior, ondas, ponteiro, naTela, pontoDaRota, desenhar, desenhista };
  };
})();
