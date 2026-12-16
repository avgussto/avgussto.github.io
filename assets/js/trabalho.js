/* Seção Trabalho: lista das 7 frentes + painel que mostra uma de cada vez (texto + arte ASCII).
   - Desktop: passar o mouse, clicar ou focar um item troca o painel.
   - Celular (≤760px): vira acordeão; o painel vai para dentro do item aberto.
   - Artes: sem grade de fundo, bordas que se desfazem em 0/1 (como os braços do Hero), cinza por padrão e
     amarelo só no resultado. Ao trocar de frente, os caracteres se embaralham e se reorganizam.
   - Pausa fora da tela; com "reduzir movimento", a arte fica parada e troca sem transição. */
(function () {
  var raiz = document.querySelector(".frentes");
  if (!raiz) return;

  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var celular = window.matchMedia("(max-width: 760px)");
  var podeHover = window.matchMedia("(hover: hover) and (min-width: 761px)");

  function hash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* ---------- artes ----------
     Cada arte: (i, j, t, C, R) -> [intensidade 0..1, cor].
     Cor: 0 branco, 1 amarelo (o resultado), 2 cinza, 3 vazio, 4 quase apagado. */
  var CORES = ["#F6FFFC", "#F9D949", "#9A9A9A", null, "#4A4A4A"];
  var RAMPA = ".:-=+*xX#";
  var FONTE = 'ui-monospace, "SF Mono", "Cascadia Mono", Consolas, "Roboto Mono", monospace';
  var ARTES = {
    /* 01 Propensão: clientes ordenados pela chance de contratar; os primeiros (amarelo) recebem a oferta. */
    propensao: function (i, j, t, C, R) {
      var x = i / (C - 1), y = (R - 1 - j) / (R - 1);
      var h = 0.9 * Math.pow(1 - x, 1.25) + 0.07 + 0.02 * Math.sin(t * 1.4 + i * 0.5);
      if (y > h) return [0, 3];
      var scan = ((t * 0.16) % 1.3) * C, perto = Math.max(0, 1 - Math.abs(i - scan) / 2.5);
      var top = x < 0.22;
      return [0.45 + 0.3 * (top ? 1 : 0) + 0.25 * perto, top ? 1 : perto > 0.5 ? 0 : 2];
    },
    /* 02 Experimentação: controle × campanha; quem compra acende. */
    experimento: function (i, j, t, C, R) {
      var gap = 4, half = Math.floor((C - gap) / 2);
      if (j < 3) return [0, 3];
      var lado = i < half ? 0 : i >= half + gap ? 1 : -1;
      if (lado < 0) return [0, 3];
      var h = hash(i, j);
      if (h < (lado === 0 ? 0.1 : 0.26) && t % 7 > hash(j, i) * 4.5) return [0.8 + 0.2 * Math.sin(t * 2 + h * 30), lado === 1 ? 1 : 0];
      return [0.3, 4];
    },
    /* 03 Clustering: três nuvens de clientes; a amarela é a do produto premium. */
    clusters: function (i, j, t, C, R) {
      var cs = [
        [0.27 + 0.05 * Math.sin(t * 0.5), 0.45 + 0.07 * Math.cos(t * 0.4), 1],
        [0.6 + 0.05 * Math.cos(t * 0.45), 0.3 + 0.06 * Math.sin(t * 0.55), 2],
        [0.72 + 0.04 * Math.sin(t * 0.35 + 1), 0.7 + 0.05 * Math.cos(t * 0.5), 0]
      ];
      var x = i / C, best = 0, cor = 3;
      for (var k = 0; k < 3; k++) {
        var dx = x - cs[k][0], dy = (j / R - cs[k][1]) * (R / C) * 1.6;
        var v = Math.exp(-(dx * dx + dy * dy) / 0.011);
        if (v > best) { best = v; cor = cs[k][2]; }
      }
      var s = 0.55 + 0.45 * hash(i, j);
      if (best * s < 0.14) return [0, 3];
      return [clamp(best * s * 1.15, 0, 1), cor];
    },
    /* Segmentação: faixas A a E com os clientes empilhados; de tempos em tempos um cliente (amarelo) salta
       de uma faixa para outra e o aviso em cima diz se ele subiu ou esfriou. Quadro em segQuadro. */
    segmentos: function (i, j, t, C, R) {
      var c = segQuadro(t, C, R)[j * C + i];
      return c ? [0.7, c[1], c[0]] : [0, 3];
    },
    /* 05 NLP: respostas chegam num celular; o modelo classifica cada uma e ela vai para as barras ao lado.
       Quadro montado inteiro em nlpQuadro (texto de verdade, não rampa); aqui só se lê a célula. */
    nlp: function (i, j, t, C, R) {
      var c = nlpQuadro(t, C, R)[j * C + i];
      return c ? [0.7, c[1], c[0]] : [0, 3];
    },
    /* Score de contato: limpar, achar o dono, dar nota. Quadro em scoreQuadro. */
    score: function (i, j, t, C, R) {
      var c = scoreQuadro(t, C, R)[j * C + i];
      return c ? [0.7, c[1], c[0]] : [0, 3];
    },
    /* 07 Esther: um pedido em português vira a consulta do público. Quadro em estherQuadro. */
    esther: function (i, j, t, C, R) {
      var c = estherQuadro(t, C, R)[j * C + i];
      return c ? [0.7, c[1], c[0]] : [0, 3];
    }
  };

  /* ---------- Segmentação: faixas A–E e um cliente mudando de faixa ----------
     Colunas de "o" (clientes) que crescem e encolhem devagar; letras embaixo. A cada 3,2s um cliente sai do topo
     de uma coluna, faz um arco até outra e fica amarelo um instante ao chegar. Em cima: "C → B · subiu". */
  var SEG_ALT = [4, 6, 8, 6, 7], SEG_P = 3.2, SEG_VOO = [0.25, 1.65], SEG_FICA = 2.7;
  var SEG_TXT = { pt: ["subiu", "esfriou"], en: ["moved up", "cooled down"] };
  var segCache = { k: "", g: null };
  function segQuadro(t, C, R) {
    var lg = document.documentElement.getAttribute("data-lang") === "en" ? "en" : "pt";
    var chave = t + "|" + C + "|" + R + "|" + lg;
    if (segCache.k === chave) return segCache.g;
    var g = new Array(C * R);
    function put(i, j, ch, cor) { if (i >= 0 && i < C && j >= 0 && j < R && ch !== " ") g[j * C + i] = [ch, cor]; }
    function txt(i, j, s, cor) { for (var n = 0; n < s.length; n++) put(i + n, j, s[n], cor); }

    var tt = t + 1.2, ev = Math.floor(tt / SEG_P), a = tt - ev * SEG_P;
    var w = 5, gap = C >= 44 ? 3 : 2, larg = 5 * w + 4 * gap, x0 = Math.floor((C - larg) / 2);
    var base = R - 3, hmax = Math.max(3, R - 8);
    var de = Math.floor(hash(ev, 1) * 5), passo = hash(ev, 3) < 0.25 ? 2 : 1;
    var para = de + (hash(ev, 2) < 0.5 ? -passo : passo);
    if (para < 0 || para > 4) para = de - (para - de);
    var alt = [];
    for (var k = 0; k < 5; k++) {
      alt[k] = clamp(Math.round(SEG_ALT[k] * hmax / 9 + Math.sin(tt * 0.35 + k * 1.7)), 2, hmax);
      if (k === de && a >= SEG_VOO[0]) alt[k]--;                       // o lugar que ele deixou
      if (k === para && a >= SEG_VOO[1]) alt[k]++;                     // e o que ele ocupou
    }
    function cx(k) { return x0 + k * (w + gap) + 2; }
    for (k = 0; k < 5; k++) {
      for (var h = 0; h < alt[k]; h++) {
        var jj = base - h, topo = h === alt[k] - 1;
        var chegou = topo && k === para && a >= SEG_VOO[1] && a < SEG_FICA;
        for (var q = 0; q < 3; q++) put(cx(k) - 2 + q * 2, jj, "o", chegou && q === 1 ? 1 : topo ? 0 : 2);
      }
      put(cx(k), base + 1, "ABCDE"[k], 0);
    }
    // o salto: arco do topo de uma coluna ao topo da outra, com rastro
    function ponto(p) {
      var sx = cx(de), sy = base - alt[de], ex = cx(para), ey = base - alt[para] + (a >= SEG_VOO[1] ? 1 : 0);
      var pico = 2 + Math.abs(para - de);
      return [Math.round(sx + (ex - sx) * p), Math.max(3, Math.round(sy + (ey - sy) * p - pico * Math.sin(Math.PI * p)))];
    }
    if (a >= SEG_VOO[0] && a < SEG_VOO[1]) {
      var p = (a - SEG_VOO[0]) / (SEG_VOO[1] - SEG_VOO[0]);
      for (var r = 2; r >= 1; r--) { if (p - r * 0.07 > 0) { var pr = ponto(p - r * 0.07); put(pr[0], pr[1], ".", 2); } }
      var pp = ponto(p); put(pp[0], pp[1], "o", 1);
    }
    if (a >= SEG_VOO[0] && a < SEG_FICA) {                              // o aviso: de onde, para onde, e o que isso quer dizer
      var aviso = "ABCDE"[de] + " → " + "ABCDE"[para] + " · " + SEG_TXT[lg][para < de ? 0 : 1];
      txt(x0, 2, aviso, 1);                                           // linha 2: fora da borda que se desfaz
    }
    segCache.k = chave; segCache.g = g;
    return g;
  }

  /* ---------- Score de contato: 1 limpar, 2 dono, 3 nota ----------
     Uma grade de contatos ("@"). Três varreduras da esquerda para a direita, uma por etapa:
     1) os inválidos viram "x" e somem; 2) os "?" (dono incerto) ganham dono e viram "@";
     3) cada contato vira uma letra de A a E: A em amarelo, E quase apagado. O cabeçalho acende a etapa da vez. */
  var SCORE_P = 11, SCORE_ETAPAS = [[0.4, 3.0], [3.4, 6.0], [6.4, 9.2]];
  var SCORE_ROT = { pt: ["1 limpar", "2 dono", "3 nota"], en: ["1 clean", "2 owner", "3 score"] };
  var scoreCache = { k: "", g: null };
  function scoreQuadro(t, C, R) {
    var lg = document.documentElement.getAttribute("data-lang") === "en" ? "en" : "pt";
    var chave = t + "|" + C + "|" + R + "|" + lg;
    if (scoreCache.k === chave) return scoreCache.g;
    var g = new Array(C * R);
    function put(i, j, ch, cor) { if (i >= 0 && i < C && j >= 0 && j < R && ch !== " ") g[j * C + i] = [ch, cor]; }
    function txt(i, j, s, cor) { for (var n = 0; n < s.length; n++) put(i + n, j, s[n], cor); }

    var tt = t + 9.6, a = tt % SCORE_P;                                 // começa com as notas já dadas
    var x0 = 4, x1 = C - 5, cols = Math.floor((x1 - x0) / 3) + 1, y0 = 5, y1 = R - 3;   // linhas 0–1: borda que se desfaz em 0/1
    var etapa = -1, frente = [-1, -1, -1];                              // até onde cada varredura já passou (coluna)
    for (var e = 0; e < 3; e++) {
      var p = (a - SCORE_ETAPAS[e][0]) / (SCORE_ETAPAS[e][1] - SCORE_ETAPAS[e][0]);
      frente[e] = p <= 0 ? -1 : p >= 1 ? cols : Math.floor(p * cols);
      if (p > 0 && p < 1) etapa = e;
      if (p >= 1 && a < SCORE_ETAPAS[e][1] + 0.4 && etapa < 0) etapa = e;
    }
    // cabeçalho
    var hx = x0;
    for (e = 0; e < 3; e++) {
      var feita = frente[e] >= cols;
      txt(hx, 2, SCORE_ROT[lg][e], e === etapa ? 1 : feita ? 2 : 4);
      hx += SCORE_ROT[lg][e].length + 3;
    }
    // a grade, em tijolo: cada linha deslocada meio passo em relação à de cima, para não formar colunas retas
    var PASSO = 4, nCols = Math.floor((x1 - x0 - PASSO / 2) / PASSO) + 1;
    var celulas = [], aAnt = [];
    for (var j = y0, r = 0; j <= y1; j += 2, r++) {
      var aLinha = [];
      for (var k = 0; k < nCols; k++) {
        var i = x0 + k * PASSO + (r % 2 ? PASSO / 2 : 0), h = hash(k * 7 + 1, j * 3 + 2);
        var invalido = h < 0.18, incerto = h >= 0.18 && h < 0.32;
        // nota de A a E; um "A" nunca encosta em outro (do lado, em cima ou na diagonal), para os amarelos não formarem linhas
        var n = hash(k * 5 + 3, j * 11 + 1), letra = n < 0.42 ? 0 : n < 0.58 ? 1 : n < 0.74 ? 2 : n < 0.88 ? 3 : 4;
        if (!invalido && letra === 0) {
          var perto = aLinha.length && aLinha[aLinha.length - 1] >= i - PASSO;
          for (var q = 0; q < aAnt.length && !perto; q++) perto = Math.abs(aAnt[q] - i) <= PASSO;
          if (perto) letra = 1 + Math.floor(hash(k, j) * 3);
          else aLinha.push(i);
        }
        celulas.push([i, j, Math.floor((i - x0) / 3), invalido, incerto, letra]);
      }
      aAnt = aLinha;
    }
    var colsVar = Math.floor((x1 - x0) / 3) + 1;                        // a varredura anda em passos de 3 colunas
    for (var c = 0; c < celulas.length; c++) {
      var ce = celulas[c], kk = Math.round(ce[2] * cols / colsVar);
      var passou = [kk < frente[0], kk < frente[1], kk < frente[2]], naVarredura = [kk === frente[0], kk === frente[1], kk === frente[2]];
      if (ce[3]) {
        if (!passou[0]) put(ce[0], ce[1], "@", naVarredura[0] ? 0 : 2);
        else if (frente[0] - kk <= 2 && frente[0] < cols) put(ce[0], ce[1], "x", 4);   // some logo atrás da varredura
        continue;
      }
      if (passou[2]) { put(ce[0], ce[1], "ABCDE"[ce[5]], ce[5] === 0 ? 1 : ce[5] === 4 ? 4 : 2); continue; }
      if (ce[4] && !passou[1]) { put(ce[0], ce[1], "?", naVarredura[1] ? 0 : 2); continue; }
      var recem = ce[4] && passou[1] && frente[1] - kk <= 2 && frente[1] < cols;
      put(ce[0], ce[1], "@", naVarredura[2] || recem ? 0 : 2);
    }
    scoreCache.k = chave; scoreCache.g = g;
    return g;
  }

  /* ---------- 07 Esther: pedido → consulta → público ----------
     O pedido é digitado (cinza), a consulta se escreve embaixo (apagada), as linhas de regra do time
     acendem em branco (opt-out, grupo de controle) e o público pronto aparece em amarelo. Três pedidos em ciclo.
     Nomes de tabela e números são fictícios. */
  var ESTHER = {
    pt: [
      { pedido: ["quem usou o cartão nos últimos", "3 meses, para whatsapp"],
        sql: ["select cliente", "from base_cartao", "where compras_3m > 0", "  and canal = 'whatsapp'", "  and not optout", "  and not grupo_controle"],
        fim: "≈ 48 mil clientes · 10% controle" },
      { pedido: ["clientes que pararam de comprar", "na loja, por e-mail"],
        sql: ["select cliente", "from base_varejo", "where meses_sem_compra >= 6", "  and email_valido", "  and not optout", "  and not grupo_controle"],
        fim: "≈ 210 mil clientes · 10% controle" },
      { pedido: ["cartão novo que ainda não fez", "a primeira compra, por sms"],
        sql: ["select cliente", "from base_cartao", "where dias_de_cartao <= 30", "  and compras = 0", "  and not optout", "  and not grupo_controle"],
        fim: "≈ 9 mil clientes · 10% controle" }
    ],
    en: [
      { pedido: ["card users in the last 3 months,", "for whatsapp"],
        sql: ["select customer", "from card_base", "where purchases_3m > 0", "  and channel = 'whatsapp'", "  and not optout", "  and not control_group"],
        fim: "≈ 48k customers · 10% control" },
      { pedido: ["customers who stopped buying", "in store, by email"],
        sql: ["select customer", "from retail_base", "where months_no_purchase >= 6", "  and valid_email", "  and not optout", "  and not control_group"],
        fim: "≈ 210k customers · 10% control" },
      { pedido: ["new cards with no first", "purchase yet, by sms"],
        sql: ["select customer", "from card_base", "where days_with_card <= 30", "  and purchases = 0", "  and not optout", "  and not control_group"],
        fim: "≈ 9k customers · 10% control" }
    ]
  };
  var ESTHER_P = 9.5;
  var estherCache = { k: "", g: null };
  function estherQuadro(t, C, R) {
    var lg = document.documentElement.getAttribute("data-lang") === "en" ? "en" : "pt";
    var chave = t + "|" + C + "|" + R + "|" + lg;
    if (estherCache.k === chave) return estherCache.g;
    var g = new Array(C * R);
    var tt = t + 6.4, ciclo = Math.floor(tt / ESTHER_P), a = tt - ciclo * ESTHER_P;   // começa com um público já pronto
    var cena = ESTHER[lg][ciclo % 3];
    var x0 = 3, larg = C - 6, y = Math.max(2, Math.floor((R - 11) / 2)), cursor = null;
    function put(i, j, ch, cor) { if (i >= 0 && i < C && j >= 0 && j < R && ch !== " ") g[j * C + i] = [ch, cor]; }
    // escreve s a partir de t0, um caractere a cada dt; devolve o fim
    function digita(s, x, j, t0, dt, cor) {
      s = s.slice(0, larg - (x - x0));
      var n = clamp(Math.floor((a - t0) / dt), 0, s.length);
      for (var k = 0; k < n; k++) put(x + k, j, s[k], cor);
      if (n > 0 && n < s.length) cursor = [x + n, j];
      return t0 + s.length * dt;
    }
    if (a < ESTHER_P - 0.5) {                                          // meio segundo vazio entre um pedido e outro
      put(x0, y, ">", 1);
      var tf = digita(cena.pedido[0], x0 + 2, y, 0.3, 0.045, 2);
      tf = digita(cena.pedido[1], x0 + 2, y + 1, tf, 0.045, 2);
      if (a >= tf && a < tf + 0.6) cursor = [x0 + 2 + cena.pedido[1].length, y + 1];
      tf += 0.6;
      for (var l = 0; l < cena.sql.length; l++) {
        var regra = l >= cena.sql.length - 2;
        tf = digita(cena.sql[l], x0 + 2, y + 3 + l, tf, 0.02, regra ? 0 : 4) + 0.12;
      }
      if (a >= tf + 0.3) { var s = cena.fim.slice(0, larg - 2); for (var k = 0; k < s.length; k++) put(x0 + 2 + k, y + 10, s[k], 1); }
      if (cursor && Math.floor(a * 3) % 2 === 0) put(cursor[0], cursor[1], "_", 0);
    }
    estherCache.k = chave; estherCache.g = g;
    return g;
  }

  /* ---------- 05 NLP: o quadro do celular ----------
     Mensagem da campanha (traços apagados, à direita) e respostas dos clientes (à esquerda, texto real).
     Cada resposta chega apagada, acende na cor da classe e um ponto voa até a barra dela.
     Barras: fatia de cada classe nas últimas 12 respostas. Branco = positivo, amarelo = reclamação, cinza = opt-out.
     Sem espaço ao lado (celular), fica só o aparelho, centrado. */
  var NLP_FALAS = {
    pt: [["amei!", "obrigado :)", "chegou certo", "gostei muito", "top, vou lá"],
         ["não chegou", "cobrou errado", "app não abre", "fila enorme", "loja fechada"],
         ["SAIR", "parar", "chega de sms"]],
    en: [["love it!", "thanks :)", "arrived fine", "so good", "on my way!"],
         ["never arrived", "wrong charge", "app crashes", "huge line", "store closed"],
         ["STOP", "unsubscribe", "no more texts"]]
  };
  var NLP_ROT = { pt: ["positivo", "reclamação", "opt-out"], en: ["positive", "complaint", "opt-out"] };
  var NLP_COR = [0, 1, 2], NLP_P = 1.5, NLP_ACENDE = 0.55, NLP_POUSA = 1.15;
  var nlpCache = { k: "", g: null };
  function nlpClasse(m) { var h = hash(m, 7); return h < 0.5 ? 0 : h < 0.8 ? 1 : 2; }
  function nlpFala(m, lg) {                                            // sem repetir a frase da resposta anterior
    var cl = nlpClasse(m), n = NLP_FALAS[lg][cl].length, q = Math.floor(hash(m, 13) * n);
    if ((m - 1) % 4 !== 0 && nlpClasse(m - 1) === cl && Math.floor(hash(m - 1, 13) * n) === q) q = (q + 1) % n;
    return NLP_FALAS[lg][cl][q];
  }
  function nlpQuadro(t, C, R) {
    var lg = document.documentElement.getAttribute("data-lang") === "en" ? "en" : "pt";
    var chave = t + "|" + C + "|" + R + "|" + lg;
    if (nlpCache.k === chave) return nlpCache.g;
    var g = new Array(C * R);
    function put(i, j, ch, cor) { if (i >= 0 && i < C && j >= 0 && j < R && ch !== " ") g[j * C + i] = [ch, cor]; }
    function txt(i, j, s, cor) { for (var n = 0; n < s.length; n++) put(i + n, j, s[n], cor); }

    var tt = t + 40, M = Math.floor(tt / NLP_P);                       // começa com a conversa andando
    var painel = C >= 40, PW = painel ? 17 : clamp(C - 4, 14, 17);
    var x0 = painel ? 3 : Math.floor((C - PW) / 2), x1 = x0 + PW - 1, y0 = 1, y1 = R - 2;

    // aparelho
    for (var i = x0; i <= x1; i++) { put(i, y0, i === x0 || i === x1 ? "." : "-", 2); put(i, y1, i === x0 || i === x1 ? "'" : "-", 2); }
    for (var j = y0 + 1; j < y1; j++) { put(x0, j, "|", 2); put(x1, j, "|", 2); }

    // conversa, de baixo para cima
    var xa = x0 + 2, xb = x1 - 2, ya = y0 + 1, yb = y1 - 1, base = yb, linhaDe = {};
    for (var m = M; base >= ya; m--) {
      var idade = tt - m * NLP_P;
      if (m % 4 === 0) {                                                // campanha: dois blocos de traços à direita
        for (var l = 0; l < 2; l++) {
          var jj = base - 1 + l, w = l ? 4 + Math.floor(hash(m, 4) * 6) : 9 + Math.floor(hash(m, 3) * 4);
          if (jj < ya) continue;
          for (var n = 0; n < w; n++) put(xb - w + 1 + n, jj, n > 0 && n < w - 1 && hash(m * 31 + n, l) < 0.2 ? " " : "-", 4);
        }
        base -= 3;
      } else {                                                          // resposta do cliente, digitada
        var cl = nlpClasse(m), fala = nlpFala(m, lg);
        fala = fala.slice(0, Math.min(fala.length, xb - xa + 1, Math.max(0, Math.floor(idade / 0.035))));
        txt(xa, base, fala, idade < NLP_ACENDE ? 4 : NLP_COR[cl]);
        linhaDe[m] = [base, fala.length];
        base -= 2;
      }
    }

    if (painel) {
      var xp = x1 + 4, larg = C - 4 - xp, barra = larg - 5, topo = Math.max(1, Math.floor((R - 10) / 2) + 1);
      var cont = [0, 0, 0], tot = 0;
      for (m = M; tot < 12 && m > M - 40; m--) {
        if (m % 4 === 0 || tt < m * NLP_P + NLP_POUSA) continue;
        cont[nlpClasse(m)]++; tot++;
      }
      var pcs = cont.map(function (v) { return tot ? Math.round(v / tot * 100) : 0; }), maior = pcs.indexOf(Math.max.apply(null, pcs));
      if (tot) pcs[maior] += 100 - pcs[0] - pcs[1] - pcs[2];              // somam 100
      for (var k = 0; k < 3; k++) {
        var gy = topo + k * 4, f = tot ? cont[k] / tot : 0, cheio = cont[k] ? Math.max(1, Math.round(f * barra)) : 0;
        txt(xp, gy, NLP_ROT[lg][k], 2);
        for (n = 0; n < barra; n++) put(xp + n, gy + 1, n < cheio ? "#" : ".", n < cheio ? NLP_COR[k] : 4);
        var pc = pcs[k] + "%";
        txt(xp + barra + 5 - pc.length, gy + 1, pc, 2);
      }
      // o ponto que leva a resposta mais nova até a barra dela
      var r = M % 4 === 0 ? M - 1 : M, a = tt - r * NLP_P;
      if (a >= NLP_ACENDE && a < NLP_POUSA && linhaDe[r] !== undefined) {
        var c = nlpClasse(r), p = (a - NLP_ACENDE) / (NLP_POUSA - NLP_ACENDE);
        p = p * p * (3 - 2 * p);
        var sx = xa + linhaDe[r][1] + 1, sy = linhaDe[r][0], ex = xp - 1, ey = topo + c * 4 + 1;
        put(Math.round(sx + (ex - sx) * p), Math.round(sy + (ey - sy) * p), "*", NLP_COR[c]);
      }
    }
    nlpCache.k = chave; nlpCache.g = g;
    return g;
  }

  /* ---------- motor: desenha uma arte num canvas e troca de arte embaralhando ---------- */
  function Motor(cv, fsBase) {
    var ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var fs = fsBase, k = 1, cw = fs * 0.62, chh = fs * 1.12, BORDA = 0.08;
    var C = 0, R = 0, W = 0, H = 0, nome = null, ant = null, tTroca = -1e9;
    var t0 = performance.now(), visivel = false, ult = 0;

    function agora() { return reduz ? 2.2 : (performance.now() - t0) / 1000; }
    function medir() {
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) { C = 0; return; }
      k = parseFloat(getComputedStyle(cv).getPropertyValue("--k")) || 1;   // escala do site (style.css)
      fs = fsBase * k; cw = fs * 0.62; chh = fs * 1.12;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      C = Math.max(8, Math.floor(W / cw)); R = Math.max(4, Math.floor(H / chh));
    }
    function cel(n, i, j, t) { return n ? ARTES[n](i, j, t, C, R) : [0, 3]; }
    function desenhar(t) {
      if (!C) return;
      ctx.clearRect(0, 0, W, H);
      ctx.font = fs + "px " + FONTE; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var sx = W / C, sy = H / R, N = RAMPA.length - 1, dt = (performance.now() - tTroca) / 1000;
      for (var j = 0; j < R; j++) for (var i = 0; i < C; i++) {
        var x = (i + 0.5) * sx, y = (j + 0.5) * sy;
        var d = hash(j + 7, i + 3) * 0.45 + (i / C) * 0.3, v;
        if (dt >= d && dt < d + 0.22) {                          // embaralhando
          var a = cel(ant, i, j, t), b = cel(nome, i, j, t);
          if (Math.max(a[1] === 3 ? 0 : a[0], b[1] === 3 ? 0 : b[0]) < 0.15) continue;
          ctx.fillStyle = "#7A7A7A";
          ctx.fillText(hash(i, j + Math.floor(t * 24)) < 0.5 ? "0" : "1", x, y);
          continue;
        }
        v = dt < d ? cel(ant, i, j, t) : cel(nome, i, j, t);
        if (v[1] === 3 || v[0] <= 0.08) {                         // vazio: só uns pontos soltos
          if (hash(i * 3 + 1, j * 5 + 2) > 0.975) { ctx.fillStyle = "#2E2E2E"; ctx.fillText(".", x, y); }
          continue;
        }
        var ex = Math.min(i + 0.5, C - i - 0.5) / C, ey = Math.min(j + 0.5, R - j - 0.5) / R;
        var e = Math.min(ex / BORDA, ey / (BORDA * 1.3), 1), h = hash(i + 11, j + 17);
        if (h > e) {                                               // borda: o dado se desfaz em 0/1
          if (h > e + 0.4) continue;
          ctx.fillStyle = "#555";
          ctx.fillText(hash(i, j + Math.floor(t * 1.5)) < 0.5 ? "0" : "1", x, y);
          continue;
        }
        ctx.fillStyle = CORES[v[1]];
        ctx.fillText(v[2] || RAMPA[Math.max(0, Math.min(N, Math.round(Math.pow(v[0], 1.5) * N)))], x, y);   // v[2]: caractere fixo (arte do NLP)
      }
      if (nome === "experimento" && dt > 0.6) {
        var en = document.documentElement.getAttribute("data-lang") === "en";
        var half = Math.floor((C - 4) / 2);
        ctx.font = (10.5 * k) + "px " + FONTE; ctx.textAlign = "left";
        ctx.fillStyle = "#AEAEAE"; ctx.fillText(en ? "CONTROL" : "CONTROLE", Math.ceil(C * 0.08) * sx, sy * 1.2);
        ctx.fillStyle = "#F9D949"; ctx.fillText(en ? "CAMPAIGN" : "CAMPANHA", (half + 4 + Math.ceil(C * 0.04)) * sx, sy * 1.2);
      }
    }
    function loop(now) {
      if (!visivel) return;
      requestAnimationFrame(loop);
      if (now - ult < 33) return;                                  // ~30 fps bastam
      ult = now; desenhar(agora());
    }

    new ResizeObserver(function () { medir(); desenhar(agora()); }).observe(cv);
    new IntersectionObserver(function (es) {
      var antes = visivel;
      visivel = es[0].isIntersecting;
      if (visivel && !antes) { if (reduz) desenhar(agora()); else requestAnimationFrame(loop); }
    }, { rootMargin: "80px" }).observe(cv);
    document.addEventListener("langchange", function () { desenhar(agora()); });
    medir();

    return {
      mostrar: function (n) {
        if (n === nome) return;
        ant = reduz ? null : nome; nome = n;
        tTroca = reduz || ant === null ? -1e9 : performance.now();
        desenhar(agora());
      }
    };
  }

  /* ---------- lista + painel ---------- */
  var itens = raiz.querySelectorAll(".frentes__item");
  var textos = raiz.querySelectorAll(".frente");
  var painel = raiz.querySelector(".frentes__painel");
  var slot = raiz.querySelector(".frentes__slot");
  var leg = raiz.querySelector(".frentes__leg");
  var prog = raiz.querySelector(".frentes__prog i");
  var cont = raiz.querySelector(".frentes__cont");
  var motor = Motor(raiz.querySelector(".frentes__arte canvas"), 12);
  var atual = -1;

  function num(k) { return (k < 9 ? "0" : "") + (k + 1); }
  function escolher(k, forcar) {
    if (k === atual && !forcar) return;
    var mudou = k !== atual;
    atual = k;
    for (var n = 0; n < itens.length; n++) {
      itens[n].classList.toggle("is-on", n === k);
      itens[n].setAttribute("aria-expanded", n === k ? "true" : "false");
      textos[n].classList.toggle("is-off", n !== k);
      textos[n].setAttribute("aria-hidden", n !== k ? "true" : "false");
    }
    if (mudou && !reduz) { textos[k].classList.remove("is-entra"); void textos[k].offsetWidth; textos[k].classList.add("is-entra"); }
    leg.innerHTML = textos[k].querySelector(".frente__leg").innerHTML;
    prog.style.width = ((k + 1) / itens.length * 100) + "%";
    cont.textContent = num(k) + "/" + num(itens.length - 1);
    if (celular.matches) itens[k].parentNode.appendChild(painel);
    else if (painel.parentNode !== slot) slot.appendChild(painel);
    motor.mostrar(textos[k].getAttribute("data-arte"));
  }

  Array.prototype.forEach.call(itens, function (b, n) {
    b.addEventListener("click", function () { escolher(n); });
    b.addEventListener("focus", function () { escolher(n); });
    b.addEventListener("mouseenter", function () { if (podeHover.matches) escolher(n); });
  });
  celular.addEventListener("change", function () { escolher(atual, true); });
  raiz.classList.add("is-pronto");
  escolher(0);
})();

/* Cardzinhos de resumo (cargo da Pernambucanas e estágio da Tecfit): cada botão .cargo__abrir abre o card de aria-controls.
   Fecha no ×, com Esc ou clicando fora; o foco vai para o × ao abrir e volta ao botão ao fechar.
   Se o card passar da borda da tela, a página rola até ele. */
(function () {
  var suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  Array.prototype.forEach.call(document.querySelectorAll(".cargo__abrir"), function (botao) {
    var card = document.getElementById(botao.getAttribute("aria-controls"));
    if (!card) return;
    var fechar = card.querySelector(".cargo__fechar");
    function abrir(v, devolverFoco) {
      card.hidden = !v;
      botao.setAttribute("aria-expanded", v ? "true" : "false");
      if (v) { fechar.focus({ preventScroll: true }); card.scrollIntoView({ block: "nearest", behavior: suave ? "smooth" : "auto" }); }
      else if (devolverFoco) botao.focus();
    }
    botao.addEventListener("click", function () { abrir(card.hidden); });
    fechar.addEventListener("click", function () { abrir(false, true); });
    document.addEventListener("click", function (ev) {
      if (!card.hidden && !card.contains(ev.target) && !botao.contains(ev.target)) abrir(false);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !card.hidden) abrir(false, true);
    });
  });
})();
