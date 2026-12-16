/* Hero: duas mãos feitas de caracteres ASCII quase se tocando, como na "Criação de Adão"
   (Michelangelo, domínio público): à esquerda a mão de Adão, tirada da obra; à direita, no lugar
   da de Deus, uma mão robótica. maos.js traz a imagem recortada: silhueta, luz e detalhes amarelos.
   Cada célula vira um caractere: contorno com traços que seguem a direção da borda (_ - / \ |),
   miolo com o claro-escuro da imagem: pele em . , : ; + * #, metal em . - = [ ] # %. As juntas do robô
   são LEDs amarelos com brilho que acendem em onda até a ponta do dedo; as divisões entre os dedos dele
   são contorno forte. Longe das mãos, o braço se desfaz em 0 e 1.
   O vão entre os dedos fica vazio, sem luz. Entrada: os caracteres surgem no lugar, em onda até as pontas dos dedos.
   Reage ao mouse e ao toque: os caracteres embaralham e se afastam.
   Pausa fora da tela; com "reduzir movimento" vira quadro parado.
   No celular (v18), no lugar das mãos: a Terra em ASCII girando atrás do texto (ver "a Terra", mais abaixo, e terra.js).
   No desktop (v19), cada visita sorteia mãos ou Terra (meio a meio); ?hero=maos ou ?hero=planeta força uma delas. */
(function () {
  var cv = document.getElementById("hero-canvas");
  if (!cv || !window.MAOS) return;
  var ctx = cv.getContext("2d");
  var obra = new Image();               // as mãos recortadas da pintura (L = luz, A = silhueta)
  var hero = cv.parentElement;
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var SNOW = "#F6FFFC", MIST = "#AEAEAE", AMARELO = "#F9D949";
  var MIOLO = " .,:;+*#";               // sombreado, do mais escuro ao mais claro (sem - e =, que são do contorno)
  var BORDA = "_-/\\|";                 // contorno: horizontal de cima, de baixo, diagonais, vertical
  var DADOS = "01";                     // o braço se desfazendo em dados
  var RUIDO = "<>{}[]#%&$?!+=*";        // caracteres usados ao embaralhar
  var MIOLO_ROBO = " .-=[]#%";          // sombreado do robô: placas e chapas em vez de pele (mesmo número de tons)
  var LED = "@";
  var FRESTA = [1, 0.05, 0.35];         // brilho do metal em volta das divisões entre os dedos: longe, colado, vizinho                        // juntas do robô
  var CHARS = MIOLO + MIOLO_ROBO + BORDA + DADOS + RUIDO + LED;
  var I_ROBO = MIOLO.length, I_BORDA = I_ROBO + MIOLO_ROBO.length, I_DADOS = I_BORDA + BORDA.length,
      I_RUIDO = I_DADOS + DADOS.length, I_LED = I_RUIDO + RUIDO.length;
  var FONTE = 'ui-monospace, "SF Mono", "Cascadia Mono", Consolas, "Roboto Mono", monospace';

  var W = 0, H = 0, dpr = 1, movel = false, esc = 1;
  var cw = 8, ch = 12, fs = 12;        // célula e tamanho da fonte
  var cels = [];                       // células com caractere das mãos
  var fundo = [];                      // caracteres soltos do fundo
  var leds = [];                       // juntas do robô na tela (brilho por baixo dos caracteres)
  var vao = { x: 0, y: 0 };
  var atlas = null;                    // caracteres pré-desenhados (mais rápido que fillText)
  var ponteiro = { x: -9999, y: -9999, forca: 0, ativo: false };
  var rodando = false, visivel = true, t0 = performance.now();
  var pedido = (/[?&]hero=(maos|planeta)\b/.exec(location.search) || [])[1];
  var MODO = pedido || (Math.random() < 0.5 ? "maos" : "planeta");   // só vale no desktop; no celular é sempre a Terra
  if (MODO === "maos") document.documentElement.classList.add("hero-maos");   // troca o título para "Entendo as pessoas" (style.css)

  function hash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function suave(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  // rasteriza o desenho com S x S amostras por célula; devolve a máscara e duas versões desfocadas
  function amostrar(desenho, W2, H2, r1, r2) {
    function canvas() { var c = document.createElement("canvas"); c.width = W2; c.height = H2; return c; }
    var c = canvas(), g = c.getContext("2d"); g.fillStyle = "#fff";
    desenho(g);
    function borrar(r) { var b = canvas(), gb = b.getContext("2d"); gb.filter = "blur(" + r + "px)"; gb.drawImage(c, 0, 0); return gb.getImageData(0, 0, W2, H2).data; }
    return { a: g.getImageData(0, 0, W2, H2).data, b1: borrar(r1), b2: borrar(r2) };
  }

  /* ---------- atlas de caracteres ---------- */
  function criarAtlas() {
    var cores = [SNOW, MIST, AMARELO];
    var a = document.createElement("canvas");
    a.width = Math.ceil(CHARS.length * cw * dpr); a.height = Math.ceil(cores.length * ch * dpr);
    var g = a.getContext("2d");
    g.scale(dpr, dpr);
    g.font = fs + "px " + FONTE; g.textBaseline = "middle"; g.textAlign = "center";
    for (var c = 0; c < cores.length; c++) {
      g.fillStyle = cores[c];
      for (var k = 0; k < CHARS.length; k++) g.fillText(CHARS[k], k * cw + cw / 2, c * ch + ch / 2 + 0.5);
    }
    atlas = a;
  }
  function letra(k, cor, x, y) { // k = índice em CHARS
    ctx.drawImage(atlas, k * cw * dpr, cor * ch * dpr, cw * dpr, ch * dpr, x, y, cw, ch);
  }

  /* ---------- entrada ----------
     Cada caractere surge no próprio lugar com um fade curto, em onda: das bordas da tela (os braços em 0 e 1)
     até as pontas dos dedos, terminando no quase-toque. Um pouco de acaso por célula tira a cara de linha reta. */
  var ENTRADA_INICIO = 0.2, ENTRADA_ONDA = 1.3, ENTRADA_ACASO = 0.3, ENTRADA_FADE = 0.4;
  var ENTRADA_FIM = ENTRADA_INICIO + ENTRADA_ONDA + ENTRADA_ACASO + ENTRADA_FADE;
  function entrada(x, i, j, ponta, dmax) {   // ponta: x da ponta do dedo deste lado; dmax: distância até a borda deste lado
    var longe = Math.abs(x - ponta) / Math.max(dmax, 1);                 // 0 na ponta do dedo, 1 na borda da tela
    return ENTRADA_INICIO + (1 - clamp(longe, 0, 1)) * ENTRADA_ONDA + hash(i * 5, j * 3) * ENTRADA_ACASO;
  }

  /* ---------- montagem ---------- */
  function montar() {
    fs = movel ? 8 : (W > 1600 ? 10 : 9);
    cw = Math.round(fs * 0.6 * 10) / 10; ch = Math.round(fs * 1.1);
    criarAtlas();

    /* enquadramento: as mãos são o fundo do Hero e o texto fica no vão entre elas.
       Cada mão é gerada à parte, deslocada para o seu lado: no desktop elas se afastam na horizontal
       (Adão à esquerda, robô à direita, pontas dos dedos nas bordas do texto); no celular, na vertical
       (Adão em cima do texto, robô embaixo), com as pontas ainda apontando uma para a outra. */
    var V = MAOS.vao, alto = MAOS.base - MAOS.topo;
    var r0 = cv.getBoundingClientRect();
    var centro = hero.querySelector(".hero__centro"), rc = centro ? centro.getBoundingClientRect() : null;
    var cTopo = rc ? rc.top - r0.top : H * 0.38, cBase = rc ? rc.bottom - r0.top : H * 0.62;
    var cLarg = rc ? rc.width : Math.min(560, W * 0.5);
    var topo = movel ? 64 : 72, limite = H;
    var lados;
    vao.x = W / 2;

    // clareira: onde a mão passa por trás de uma linha de texto ou do botão, os caracteres quase somem
    var textos = [];
    if (centro) {
      centro.querySelectorAll(".hero__nome, .hero__title, .hero__sub").forEach(function (el) {
        var rg = document.createRange(); rg.selectNodeContents(el);
        Array.prototype.forEach.call(rg.getClientRects(), function (r) { if (r.width) textos.push(r); });
      });
      var bt = centro.querySelector(".hero__cta");
      if (bt) textos.push(bt.getBoundingClientRect());
    }
    textos = textos.map(function (r) { return [r.left - r0.left, r.top - r0.top, r.right - r0.left, r.bottom - r0.top]; });
    function clareira(x, y) {
      var d = 1e9;
      for (var k = 0; k < textos.length; k++) {
        var t = textos[k];
        var ddx = Math.max(t[0] - x, 0, x - t[2]), ddy = Math.max(t[1] - y, 0, y - t[3]);
        d = Math.min(d, Math.sqrt(ddx * ddx + ddy * ddy));
      }
      return 0.06 + 0.94 * suave((d - 8) / 40);
    }

    cels = []; leds = []; planeta = null;
    if ((movel || MODO === "planeta") && window.TERRA) {
      montarPlaneta((cTopo + cBase) / 2, clareira);   // a Terra: sempre no celular (v18), sorteada no desktop (v19)
    } else {
    if (!movel) {
      // as pontas dos dedos na altura do botão, onde o texto é estreito, e perto do centro (como no Axial);
      // o resto da mão passa ao lado (e, se cruzar uma linha de texto, por trás dela, na clareira)
      var bt2 = centro && centro.querySelector(".hero__cta"), rb = bt2 ? bt2.getBoundingClientRect() : null;
      vao.y = rb ? (rb.top + rb.bottom) / 2 - r0.top : (cTopo + cBase) / 2;
      var vaoTela = Math.max((rb ? rb.width : 160) + 2 * clamp(W * 0.05, 48, 96), cLarg * 0.6);
      // escala: a menor entre o teto, a altura e o espaço até a borda para a mão do robô com antebraço (~200 unidades)
      esc = Math.min(W / 600, (H - topo - 40) / alto, ((W - vaoTela) / 2 - W * 0.03) / 200);
      lados = [[-vaoTela / 2, 0], [vaoTela / 2, 0]];
    } else {
      // celular: Adão acima do texto, robô abaixo; as pontas se cruzam um pouco no meio para as duas mãos caberem inteiras
      esc = W / 280;
      vao.y = (cTopo + cBase) / 2;
      lados = [[W * 0.08, cTopo - 14 - vao.y], [-W * 0.12, cBase + 18 - vao.y]];
    }
    cels = []; leds = [];
    gerar(0, lados[0][0], lados[0][1]);
    if (movel) lados[0][1] += encostar(0, cTopo - 14, true);
    gerar(1, lados[1][0], lados[1][1]);
    if (movel) lados[1][1] += encostar(1, cBase + 18, false);
    if (!movel) equilibrar();

    // fresta: o miolo colado numa divisão entre dedos apaga (fresta 1) e o seguinte esmaece (fresta 2):
    // o traço fica sobre um vão escuro, mais largo na horizontal porque a célula é estreita
    var divisoes = {};
    for (var n3 = 0; n3 < cels.length; n3++) if (cels[n3].dedo) divisoes[cels[n3].gi + "," + cels[n3].gj] = 1;
    for (n3 = 0; n3 < cels.length; n3++) {
      var c3 = cels[n3];
      if (!c3.robo || c3.dedo || c3.tipo === 2 || (c3.tipo === 0 && c3.v === 1)) continue;   // miolo e vincos, não a silhueta
      for (var dj = -1; dj <= 1; dj++) for (var di = -2; di <= 2; di++) {
        if (!divisoes[(c3.gi + di) + "," + (c3.gj + dj)]) continue;
        var nivel = Math.abs(di) <= 1 ? 1 : 2;
        if (!c3.fresta || nivel < c3.fresta) c3.fresta = nivel;
      }
    }

    // LEDs: cada junta do robô acende as células em volta; a do centro vira "@"
    var J = MAOS.juntas || [], rLed = Math.max(cw, ch) * 1.6;
    var oxR = vao.x + lados[1][0] - V.x * esc, oyR = vao.y + lados[1][1] - V.y * esc;
    for (var n2 = 0; n2 < J.length; n2++) {
      var jx = oxR + J[n2][0] * esc, jy = oyR + J[n2][1] * esc, maisPerto = null, dMin = 1e9;
      leds.push({ x: jx, y: jy, n: n2, clar: clareira(jx, jy) });
      for (var k2 = 0; k2 < cels.length; k2++) {
        var c2 = cels[k2];
        if (c2.tipo === 2 || !c2.robo) continue;
        var dl = Math.hypot(c2.hx + cw / 2 - jx, c2.hy + ch / 2 - jy);
        if (dl > rLed || dl / rLed >= c2.ledD) continue;
        c2.led = n2; c2.ledD = dl / rLed;
        if (dl < dMin) { dMin = dl; maisPerto = c2; }
      }
      if (maisPerto) maisPerto.ledD = 0;
    }
    }

    // caracteres soltos no fundo, bem apagados
    fundo = [];
    var nf = movel ? 40 : 100;
    for (var k = 0; k < nf; k++) fundo.push({ x: Math.random() * W, y: Math.random() * H * 0.9, f: Math.random() * 6.28, c: I_DADOS + (k % 2) });

    /* celular: a mão de Adão pende abaixo da ponta do dedo e a do robô sobe acima dela; mede a mão já gerada
       (só a parte em foco, sem os braços) e, se ela invadir o texto, gera de novo deslocada para encostar no limite */
    function encostar(lado, alvo, emCima) {
      var ext = emCima ? -1e9 : 1e9;
      for (var a = 0; a < cels.length; a++) {
        var c = cels[a];
        if ((c.robo ? 1 : 0) !== lado || c.tipo === 2 || c.foco < 0.5) continue;
        ext = emCima ? Math.max(ext, c.hy + ch) : Math.min(ext, c.hy);
      }
      var d = alvo - ext;
      if (emCima ? d >= 0 : d <= 0) return 0;
      cels = cels.filter(function (c) { return (c.robo ? 1 : 0) !== lado; });
      gerar(lado, lados[lado][0], lados[lado][1] + d);
      return d;
    }

    /* desktop: a ponta do dedo de Adão e a do robô ficam à mesma distância do centro (as mãos têm formatos diferentes,
       então mede a parte em foco de cada uma já gerada e gera de novo com o ajuste) */
    function equilibrar() {
      var adao = -1e9, robo = 1e9;
      for (var a = 0; a < cels.length; a++) {
        var c = cels[a];
        if (c.tipo === 2 || c.foco < 0.5) continue;
        if (c.robo) robo = Math.min(robo, c.hx); else adao = Math.max(adao, c.hx + cw);
      }
      if (adao < -1e8 || robo > 1e8) return;
      var meia = ((vao.x - adao) + (robo - vao.x)) / 2;
      var dA = (vao.x - meia) - adao, dR = (vao.x + meia) - robo;
      if (Math.abs(dA) < cw && Math.abs(dR) < cw) return;
      lados[0][0] += dA; lados[1][0] += dR;
      cels = []; leds = [];
      gerar(0, lados[0][0], lados[0][1]);
      gerar(1, lados[1][0], lados[1][1]);
    }

    /* gera as células de uma mão: lado 0 = Adão (obra à esquerda do vão), 1 = robô; (desX, desY) = deslocamento na tela */
    function gerar(lado, desX, desY) {
    var ponta = { x: vao.x + desX, y: vao.y + desY };                    // o "vão" deste lado, já deslocado
    var dmax = lado ? W - ponta.x : ponta.x;
    var ox = ponta.x - V.x * esc, oy = ponta.y - V.y * esc;
    // só a parte da cena que aparece na tela, dentro da faixa
    var i0 = Math.max(0, Math.floor(-ox / cw)), i1 = Math.ceil((W - ox) / cw);
    var j0 = Math.max(0, Math.ceil((topo - oy) / ch)), j1 = Math.ceil((limite - oy) / ch);
    var cols = i1 - i0, rows = j1 - j0, S = 4;
    if (cols <= 0 || rows <= 0) return;                               // canvas sem tamanho (escondido): nada a desenhar
    var MW = cols * S, MH = rows * S;
    var mk = amostrar(function (g) {
      g.setTransform(S * esc / cw, 0, 0, S * esc / ch, -i0 * S, -j0 * S);
      g.imageSmoothingQuality = "high";
      g.beginPath();                                                     // só a metade da obra deste lado do vão
      if (lado) g.rect(V.x, -1e4, 2e4, 3e4); else g.rect(-1e4, -1e4, 1e4 + V.x, 3e4);
      g.clip();
      g.drawImage(obra, 0, 0, MAOS.largura, MAOS.altura);
    }, MW, MH, S * 0.7, S * 2.2);
    function ler(d, x, y) { x = clamp(x, 0, MW - 1); y = clamp(y, 0, MH - 1); return d[(y * MW + x) * 4 + 3] / 255; }
    function lerLuz(d, x, y) { x = clamp(x, 0, MW - 1); y = clamp(y, 0, MH - 1); return d[(y * MW + x) * 4] / 255; }
    function lerAmarelo(d, x, y) { x = clamp(x, 0, MW - 1); y = clamp(y, 0, MH - 1); return d[(y * MW + x) * 4 + 1] / 255; }
    function lerB(d, x, y) { x = clamp(x, 0, MW - 1); y = clamp(y, 0, MH - 1); return d[(y * MW + x) * 4 + 2]; }   // 120 = vinco, 255 = entre dedos

    // 1ª passada: cobertura, foco, luz e amarelo de cada célula
    var cand = [], luzes = [[], []];
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var cob = 0, luzC = 0, amaC = 0, vinC = 0, dedC = 0;
      for (var sy = 0; sy < S; sy++) for (var sx = 0; sx < S; sx++) {
        var al = ler(mk.a, i * S + sx, j * S + sy);
        cob += al; luzC += al * lerLuz(mk.a, i * S + sx, j * S + sy); amaC += al * lerAmarelo(mk.a, i * S + sx, j * S + sy);
        var bC = lerB(mk.a, i * S + sx, j * S + sy);
        if (bC > 200) dedC += al; else if (bC > 60) vinC += al;
      }
      if (cob < 0.14 * S * S) continue;
      luzC /= cob; amaC /= cob; vinC /= cob; dedC /= cob; cob /= S * S;
      var x = ox + (i0 + i) * cw, y = oy + (j0 + j) * ch;
      var cx = i * S + S / 2, cy = j * S + S / 2;

      // foco: forte nas mãos, o braço vai se apagando e se desfazendo em dados antes de a obra acabar
      var dx = (x + cw / 2 - ponta.x) / esc, dy = (y + ch / 2 - ponta.y) / esc;
      var dist = Math.sqrt(dx * dx * 0.8 + dy * dy * 1.6);
      var foco = lado ? 1 - suave((dist - 300) / 90) : 1 - suave((dist - 265) / 110);   // antebraços longos antes de virar dados; o robô tem mão mais comprida
      var bordaTela = clamp(Math.min(x, W - x) / (W * (movel ? 0.04 : 0.05)), 0, 1);
      foco *= bordaTela;
      if (foco < 0.04) continue;
      var desfaz = 1 - foco;
      if (hash(i, j) < desfaz * desfaz * 0.85) continue;
      // Adão (esquerda): contraste local, dobras e sombras entre os dedos aparecem mesmo onde a pele é toda clara;
      // robô (direita): a luz da foto como está, o metal já tem contraste de sobra
      var luz = lado ? luzC : luzC + 0.6 * (luzC - lerLuz(mk.b2, cx, cy));
      cand.push([i, j, x, y, cx, cy, cob, foco, desfaz, luz, lado, amaC > 0.3, lado && vinC > 0.3, lado && dedC > 0.1]);
      if (cob >= 0.86 && foco > 0.7) luzes[lado].push(luz);   // cada mão normalizada pela própria luz, sem os braços
    }
    var faixaLuz = luzes.map(function (l) {
      l.sort(function (a, b) { return a - b; });
      return [l[Math.floor(l.length * 0.04)] || 0, l[Math.floor(l.length * 0.97)] || 1];
    });
    // robô: equalização (a posição da célula entre todas do robô), senão o metal escuro some no fundo
    function posicao(l, x) { var a = 0, b = l.length; while (a < b) { var m = (a + b) >> 1; if (l[m] < x) a = m + 1; else b = m; } return l.length ? a / l.length : 0.5; }
    function direcao(gx, gy) {   // índice em BORDA para um traço perpendicular ao gradiente (gx, gy)
      var ang = Math.atan2(gy, gx) * 57.2958 + 90;
      ang = ((ang % 180) + 180) % 180;
      if (ang < 22.5 || ang >= 157.5) return gy > 0 ? 0 : 1;  // "_" / "-"
      if (ang < 67.5) return 3;                                // "\"
      if (ang < 112.5) return 4;                               // "|"
      return 2;                                                // "/"
    }

    // 2ª passada: caractere de cada célula
    for (var n = 0; n < cand.length; n++) {
      var q = cand[n]; i = q[0]; j = q[1]; x = q[2]; y = q[3]; cx = q[4]; cy = q[5];
      cob = q[6]; foco = q[7]; desfaz = q[8];
      var tipo, idx, v;
      if (q[13]) {
        // divisão entre dedos do robô: contorno forte, cada dedo vira uma peça. A direção do traço vem do eixo
        // principal das amostras marcadas em volta (a linha é fina, o gradiente dela se anula no meio)
        var sxx = 0, syy = 0, sxy = 0, mx = 0, my = 0, nn = 0, pts = [];
        for (var oy2 = -S; oy2 < 2 * S; oy2++) for (var ox2 = -S; ox2 < 2 * S; ox2++) {
          if (lerB(mk.a, i * S + ox2, j * S + oy2) <= 200) continue;
          var px2 = ox2 * cw / S, py2 = oy2 * ch / S;
          pts.push(px2, py2); mx += px2; my += py2; nn++;
        }
        mx /= nn; my /= nn;
        for (var p2 = 0; p2 < pts.length; p2 += 2) {
          var ex = pts[p2] - mx, ey = pts[p2 + 1] - my;
          sxx += ex * ex; syy += ey * ey; sxy += ex * ey;
        }
        var th = 0.5 * Math.atan2(2 * sxy, sxx - syy), nx = -Math.sin(th), ny = Math.cos(th);   // normal ao traço
        if (ny > 0) { nx = -nx; ny = -ny; }                                                     // horizontal vira "-", não "_"
        idx = I_BORDA + direcao(nx, ny); tipo = 0; v = 1.2;
      } else if (cob < 0.86) {
        // contorno: a direção da borda vem do gradiente da máscara (corrigido pelo formato da célula)
        var gx = (ler(mk.b1, cx + 2, cy) - ler(mk.b1, cx - 2, cy)) / cw;
        var gy = (ler(mk.b1, cx, cy + 2) - ler(mk.b1, cx, cy - 2)) / ch;
        idx = I_BORDA + direcao(gx, gy); tipo = 0; v = 1;
      } else if (q[12] && !q[11]) {
        // vinco do robô (placa, junta, falange): traço na direção da borda de luz
        var lx = (lerLuz(mk.b1, cx + S, cy) - lerLuz(mk.b1, cx - S, cy)) / cw;
        var ly = (lerLuz(mk.b1, cx, cy + S) - lerLuz(mk.b1, cx, cy - S)) / ch;
        idx = I_BORDA + direcao(lx, ly); tipo = 0; v = 0.8;
      } else {
        // miolo: o claro-escuro da imagem (claro = caractere denso), com um leve tremor
        var fl = faixaLuz[q[10]];
        v = q[10] ? 0.12 + 0.88 * posicao(luzes[1], q[9]) : (q[9] - fl[0]) / (fl[1] - fl[0]) * 0.95 + 0.05;
        v = clamp(v + 0.06 * (hash(j, i) - 0.5), 0, 1);
        if (q[11]) v = Math.max(v, 0.7);                       // detalhe amarelo do robô: sempre visível
        tipo = 1; idx = 0;
      }
      if (desfaz > 0.45 && hash(j * 3, i) < desfaz) { tipo = 2; idx = I_DADOS + (hash(i * 7, j) < 0.5 ? 0 : 1); }
      cels.push({
        hx: x, hy: y, x: x, y: y, nasce: entrada(x + cw / 2, i, j, ponta.x, dmax), clar: clareira(x + cw / 2, y + ch / 2),
        vx: 0, vy: 0, tipo: tipo, idx: idx, v: v, foco: foco, fase: hash(j, i) * 6.28, ruido: 0, ama: q[11] && tipo === 1,
        robo: q[10] === 1, led: -1, ledD: 1, gi: i, gj: j, dedo: !!q[13] && tipo === 0, fresta: 0
      });
    }

    }
  }

  /* ---------- a Terra (só no celular, v18) ----------
     Uma esfera de caracteres atrás do texto, girando devagar de oeste para leste (abre no Brasil).
     Cada célula da tela é fixa: guarda o ponto da esfera que mostra (latitude e um ângulo-base) e a luz;
     a cada quadro só soma o giro à longitude e lê terra/mar no mapa de 360×180 feito com terra.js.
     Terra: claro-escuro do lado do dia, apagada do lado da noite; costa mais clara. Mar: só os paralelos e
     meridianos de 30° em pontos e um pontilhado raro. Cidades acendem em amarelo (mais fortes à noite).
     A borda da esfera se desfaz em 0 e 1. Reage ao toque como as mãos. */
  var planeta = null, mapa = null, RAD = Math.PI / 180, GIRO = 3;   // graus por segundo (uma volta em 2 min)
  function criarMapa() {
    var c = document.createElement("canvas"); c.width = 360; c.height = 180;
    var g = c.getContext("2d");
    function poli(p) {
      g.beginPath();
      for (var k = 0; k < p.length; k++) { var x = p[k][0] + 180, y = 90 - p[k][1]; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
      g.closePath(); g.fill();
    }
    g.fillStyle = "#fff"; TERRA.terras.forEach(poli);
    g.globalCompositeOperation = "destination-out"; TERRA.mares.forEach(poli);
    var d = g.getImageData(0, 0, 360, 180).data, terra = new Uint8Array(360 * 180), costa = new Uint8Array(360 * 180);
    for (var k = 0; k < terra.length; k++) terra[k] = d[k * 4 + 3] > 127 ? 1 : 0;
    for (var y = 0; y < 180; y++) for (var x = 0; x < 360; x++) {
      if (!terra[y * 360 + x]) continue;
      for (var dy = -2; dy <= 2 && !costa[y * 360 + x]; dy++) for (var dx = -2; dx <= 2; dx++) {
        var yy = clamp(y + dy, 0, 179), xx = (x + dx + 360) % 360;
        if (!terra[yy * 360 + xx]) { costa[y * 360 + x] = 1; break; }
      }
    }
    mapa = { terra: terra, costa: costa };
  }

  function montarPlaneta(cy, clareira) {
    if (!mapa) criarMapa();
    var cx = W / 2, R = Math.min(W * 0.64, H * 0.42);
    var ROLA = -0.38, INCL = -0.22;                    // eixo inclinado para o lado e o norte um pouco para a frente
    var L = [-0.4, 0.38, 0.84], nl = Math.hypot(L[0], L[1], L[2]);
    L = [L[0] / nl, L[1] / nl, L[2] / nl];             // luz quase de frente, um pouco do alto à esquerda: a noite fica só na borda direita
    var lista = [], FORA = 1.08;
    var j0 = Math.floor((cy - R * FORA) / ch), j1 = Math.ceil((cy + R * FORA) / ch);
    var i0 = Math.floor((cx - R * FORA) / cw), i1 = Math.ceil((cx + R * FORA) / cw);
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
      var x = i * cw, y = j * ch;
      if (x < 0 || x > W - cw || y < 64 || y > H - ch) continue;
      var u = (x + cw / 2 - cx) / R, v = (y + ch / 2 - cy) / R, r2 = u * u + v * v;
      if (r2 > FORA * FORA) continue;
      var r = Math.sqrt(r2), c = {
        hx: x, hy: y, x: x, y: y, vx: 0, vy: 0, ruido: 0, r: r,
        nasce: ENTRADA_INICIO + Math.min(r, 1) * 1.1 + hash(i * 5, j * 3) * ENTRADA_ACASO,
        clar: 0.18 + 0.82 * clareira(x + cw / 2, y + ch / 2)   // atrás do texto a Terra só esmaece, para a esfera continuar inteira
      };
      if (r >= 1) {                                    // poeira de 0 e 1 em volta da borda
        if (hash(i, j * 7) > 0.07 * (1 - (r - 1) / (FORA - 1))) continue;
        c.fora = true; lista.push(c); continue;
      }
      var X = u, Y = -v, Z = Math.sqrt(1 - r2);
      var X1 = X * Math.cos(ROLA) - Y * Math.sin(ROLA), Y1 = X * Math.sin(ROLA) + Y * Math.cos(ROLA);
      var Y2 = Y1 * Math.cos(INCL) - Z * Math.sin(INCL), Z2 = Y1 * Math.sin(INCL) + Z * Math.cos(INCL);
      c.bx = X1; c.by = Y2; c.bz = Z2;                 // o ponto na esfera, antes do giro
      c.lat = Math.asin(clamp(Y2, -1, 1)); c.a0 = Math.atan2(X1, Z2);
      c.luz = X * L[0] + Y * L[1] + Z * L[2];
      c.borda = r > 0.93 && hash(i * 3, j) < (r - 0.93) / 0.07 * 0.5;   // a borda se desfaz em dados
      c.tex = hash(j, i * 11) - 0.5;
      lista.push(c);
    }
    planeta = { cels: lista };
  }

  function desenharPlaneta(t, fisica) {
    var cs = planeta.cels, px = ponteiro.x, py = ponteiro.y, pf = ponteiro.forca;
    var R = movel ? 70 : 120, R2 = R * R, N = MIOLO.length - 1;
    var centro = (-28 - GIRO * t) * RAD;              // abre com o Brasil e a África de frente
    var cid = TERRA.cidades.map(function (q) {
      var la = q[0] * RAD, dl = q[1] * RAD - centro;
      return [Math.cos(la) * Math.sin(dl), Math.sin(la), Math.cos(la) * Math.cos(dl)];
    });
    var perto2 = Math.cos(1.3 * RAD), pulso = 0.5 + 0.5 * Math.sin(t * 2.2);
    for (var k = 0; k < cs.length; k++) {
      var c = cs[k];
      if (fisica) {
        c.vx += (c.hx - c.x) * 0.06; c.vy += (c.hy - c.y) * 0.06;
        if (pf > 0.01) {
          var dx = c.x - px, dy = c.y - py, dd = dx * dx + dy * dy;
          if (dd < R2) {
            var d = Math.sqrt(dd) || 1, perto = 1 - d / R, f = perto * perto * 3.2 * pf;
            c.vx += dx / d * f; c.vy += dy / d * f;
            if (Math.random() < perto * 0.5) c.ruido = 1;
          }
        }
        c.vx *= 0.82; c.vy *= 0.82; c.x += c.vx; c.y += c.vy; c.ruido *= 0.9;
      }
      var en = (fisica ? suave((t - c.nasce) / ENTRADA_FADE) : 1) * c.clar;
      if (en <= 0) continue;
      var idx, cor, a;
      if (c.ruido > 0.25) {
        idx = I_RUIDO + Math.floor(hash(k, Math.floor(t * 12)) * RUIDO.length); cor = c.ruido > 0.6 ? 2 : 0; a = 0.9;
      } else if (c.fora || c.borda) {
        idx = I_DADOS + (hash(k, Math.floor(t * 1.5)) < 0.5 ? 0 : 1); cor = 1; a = c.fora ? 0.22 : 0.32;
      } else {
        var lon = (c.a0 + centro) / RAD, mx = Math.floor(((lon + 180) % 360 + 360) % 360), my = clamp(Math.floor(90 - c.lat / RAD), 0, 179);
        var m = my * 360 + mx, dia = suave((c.luz + 0.12) / 0.5);
        if (mapa.terra[m]) {
          var melhor = 0;
          for (var n = 0; n < cid.length; n++) {
            var dot = c.bx * cid[n][0] + c.by * cid[n][1] + c.bz * cid[n][2];
            if (dot > melhor) melhor = dot;
          }
          if (melhor > perto2) {                        // cidade: amarela, mais forte do lado da noite
            idx = I_LED; cor = 2; a = (0.45 + 0.55 * (1 - dia)) * (0.65 + 0.35 * pulso);
          } else {
            var vv = 0.14 + 0.52 * dia * Math.pow(Math.max(c.luz, 0), 0.7) + 0.1 * c.tex;   // miolo mais leve que a costa
            if (mapa.costa[m]) vv = Math.max(vv, 0.28 + 0.66 * dia);   // a costa desenha o continente
            vv = clamp(vv, 0, 1); idx = Math.round(vv * N);
            if (idx < 1) continue;
            cor = vv > 0.72 ? 0 : 1; a = 0.25 + 0.65 * vv;
          }
        } else {
          var latG = c.lat / RAD, grade = Math.abs(latG - Math.round(latG / 30) * 30) < 0.7 || Math.abs(lon - Math.round(lon / 30) * 30) < 0.7;
          // mar: pontilhado fino em toda a esfera (é ele que dá a forma redonda), paralelos e meridianos um pouco mais fortes
          idx = 1; cor = 1;
          a = grade ? 0.14 + 0.22 * dia : 0.07 + 0.14 * dia;
        }
      }
      ctx.globalAlpha = a * en;
      letra(idx, cor, c.x, c.y);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- quadro ---------- */
  function desenharFundo(t) {
    for (var k = 0; k < fundo.length; k++) {
      var f = fundo[k], a = Math.sin(t * 0.6 + f.f);
      ctx.globalAlpha = 0.1 + 0.35 * Math.pow(Math.max(0, a), 8);
      letra(f.c, 1, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function desenharMaos(t, fisica) {
    var px = ponteiro.x, py = ponteiro.y, pf = ponteiro.forca;
    var R = movel ? 70 : 120, R2 = R * R, N = MIOLO.length - 1;
    for (var k = 0; k < cels.length; k++) {
      var c = cels[k];
      if (fisica) {
        c.vx += (c.hx - c.x) * 0.06; c.vy += (c.hy - c.y) * 0.06;
        if (pf > 0.01) {
          var dx = c.x - px, dy = c.y - py, dd = dx * dx + dy * dy;
          if (dd < R2) {
            var d = Math.sqrt(dd) || 1, perto = 1 - d / R;
            var f = perto * perto * 3.2 * pf;
            c.vx += dx / d * f; c.vy += dy / d * f;
            if (Math.random() < perto * 0.5) c.ruido = 1;
          }
        }
        c.vx *= 0.82; c.vy *= 0.82;
        c.x += c.vx; c.y += c.vy;
        c.ruido *= 0.9;
      }
      var en = (fisica ? suave((t - c.nasce) / ENTRADA_FADE) : 1) * c.clar;   // entrada: cada caractere surge no lugar; clareira atrás do texto
      if (en <= 0) continue;
      var idx = c.idx, cor, a;
      if (c.ruido > 0.25) {
        idx = I_RUIDO + Math.floor(hash(k, Math.floor(t * 12)) * RUIDO.length);
        cor = c.ruido > 0.6 ? 2 : 0; a = 0.9;
      } else if (c.led >= 0) {
        // LED: acende em onda do pulso até a ponta do indicador, na direção da outra mão
        var pulso = pulsoLed(t, c.led);
        if (c.ledD === 0) idx = I_LED;
        else if (c.tipo === 1) idx = I_ROBO + Math.max(4, Math.round(c.v * N));
        cor = 2; a = c.ledD === 0 ? 0.75 + 0.25 * pulso : (0.5 + 0.5 * pulso) * (1 - 0.45 * c.ledD);
      } else if (c.tipo === 0) {
        cor = 0; a = c.v > 1 ? 1 : (0.35 + 0.6 * c.foco) * (c.v < 1 ? 0.7 : 1) * FRESTA[c.fresta];
        if (c.v > 1) { ctx.globalAlpha = a * en; letra(idx, cor, c.x + 0.7, c.y); }   // entre dedos: traço em negrito (desenhado duas vezes)
      } else if (c.tipo === 1) {
        // "respiração": uma onda lenta de luz atravessa as mãos
        var v = clamp(c.v + 0.12 * Math.sin(t * 0.9 - c.hx * 0.01 + c.hy * 0.004 + c.fase * 0.15), 0, 1);
        idx = Math.round(v * N);
        if (idx < 1) continue;
        if (c.robo) idx += I_ROBO;
        cor = c.ama ? 2 : v > 0.72 ? 0 : 1; a = (0.3 + 0.6 * v) * c.foco * FRESTA[c.fresta];
      } else {
        if (hash(k, Math.floor(t * 1.5)) > 0.96) idx = I_DADOS + 1 - (idx - I_DADOS); // os dados piscam
        cor = 1; a = 0.25 + 0.5 * c.foco;
      }
      ctx.globalAlpha = a * en;
      letra(idx, cor, c.x, c.y);
    }
    ctx.globalAlpha = 1;
  }

  // LEDs: acendem em onda do pulso até a ponta do indicador (nunca apagam de todo) e brilham por baixo dos caracteres
  function pulsoLed(t, n) { var s = 0.5 + 0.5 * Math.sin(t * 1.6 - n * 0.7); return s * s; }
  function desenharLeds(t, en) {   // en: 0..1, os LEDs acendem depois que as mãos aparecem
    var r0 = Math.max(ch * 1.3, 4.5 * esc);
    for (var k = 0; k < leds.length; k++) {
      var l = leds[k], p = pulsoLed(t, l.n), r = r0 * (0.8 + 0.35 * p);
      var g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
      g.addColorStop(0, "rgba(249,217,73," + (0.3 + 0.4 * p) * en * l.clar + ")");
      g.addColorStop(1, "rgba(249,217,73,0)");
      ctx.fillStyle = g; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2);
    }
  }

  var ultimoQuadro = 0;
  function quadro(now) {
    if (!rodando) return;
    requestAnimationFrame(quadro);
    if (now - ultimoQuadro < 30) return; // ~30 fps
    ultimoQuadro = now;
    var t = (now - t0) / 1000;
    ponteiro.forca += ((ponteiro.ativo ? 1 : 0) - ponteiro.forca) * 0.12;
    ctx.clearRect(0, 0, W, H);
    desenharFundo(t);
    if (planeta) { desenharPlaneta(t, true); return; }
    desenharLeds(t, suave((t - ENTRADA_FIM) / 0.6));
    desenharMaos(t, true);
  }

  function estatico() {
    ctx.clearRect(0, 0, W, H);
    desenharFundo(1.3);
    if (planeta) { desenharPlaneta(2, false); return; }
    desenharLeds(2, 1);
    desenharMaos(2, false);
  }

  function medir() {
    var r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    movel = W < 760;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    montar();
  }

  function iniciar() {
    if (rodando || reduz || !visivel || document.hidden) return;
    rodando = true;
    requestAnimationFrame(quadro);
  }
  function parar() { rodando = false; }

  /* ---------- ponteiro (mouse e toque) ---------- */
  function mover(cx, cy) {
    var r = cv.getBoundingClientRect();
    ponteiro.x = cx - r.left; ponteiro.y = cy - r.top; ponteiro.ativo = true;
  }
  if (!reduz) {
    hero.addEventListener("pointermove", function (e) { mover(e.clientX, e.clientY); });
    hero.addEventListener("pointerdown", function (e) { mover(e.clientX, e.clientY); });
    hero.addEventListener("pointerleave", function () { ponteiro.ativo = false; });
    hero.addEventListener("touchstart", function (e) { var p = e.touches[0]; mover(p.clientX, p.clientY); }, { passive: true });
    hero.addEventListener("touchmove", function (e) { var p = e.touches[0]; mover(p.clientX, p.clientY); }, { passive: true });
    hero.addEventListener("touchend", function () { ponteiro.ativo = false; }, { passive: true });
  }

  var larguraAnterior = 0, timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      // no celular a barra de endereço muda a altura ao rolar: só refaz se a largura mudar
      var w = cv.getBoundingClientRect().width;
      if (movel && w === larguraAnterior) return;
      larguraAnterior = w;
      medir();
      if (reduz) estatico();
    }, 150);
  });

  function comecar() {
    t0 = performance.now();               // a entrada conta a partir daqui, não do carregamento do script
    medir();
    larguraAnterior = W;
    if (reduz) { estatico(); return; }
    new IntersectionObserver(function (es) {
      visivel = es[0].isIntersecting;
      if (visivel) iniciar(); else parar();
    }).observe(hero);
    document.addEventListener("visibilitychange", function () { if (document.hidden) parar(); else iniciar(); });
    iniciar();
  }
  // espera a obra carregar e as fontes, para o atlas não sair com a fonte errada
  var imagemPronta = new Promise(function (ok) { obra.onload = ok; obra.onerror = ok; obra.src = MAOS.src; });
  var fontesProntas = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.all([imagemPronta, fontesProntas]).then(function () { if (obra.naturalWidth) comecar(); });
})();
