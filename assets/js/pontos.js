/* Artes em caracteres ASCII, com pequenas animações em loop (Estudando agora, dentro de cada pergunta).
   As da seção Trabalho ficam em trabalho.js, com outro motor (lista + painel, troca embaralhando).
   Não reagem ao mouse (só o hero reage). Pausam fora da tela e respeitam "reduzir movimento".
   Uso: <canvas data-arte="nome"></canvas>. Cada arte é uma função (i, j, t, cols, rows) -> [valor 0..1, cor]. */
(function () {
  var CORES = ["#F6FFFC", "#F9D949", "#AEAEAE", "#3A3A3A"]; // 0 branco, 1 amarelo (acento), 2 cinza claro, 3 cinza escuro
  var RAMPA = ".:-=+*xX#";
  var FONTE = 'ui-monospace, "SF Mono", "Cascadia Mono", Consolas, "Roboto Mono", monospace';
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hash(a, b) {
    var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return h - Math.floor(h);
  }

  var ARTES = {
    /* Estudando agora: duas distribuições (A/B) */
    ab: function (i, j, t, C, R) {
      var x = i / C, y = (R - 1 - j) / (R - 1);
      var ga = Math.exp(-Math.pow((x - 0.42) / 0.12, 2));
      var mb = 0.56 + 0.03 * Math.sin(t * 0.8);
      var gb = Math.exp(-Math.pow((x - mb) / 0.12, 2));
      if (y < gb * 0.95) return [0.6, 1];
      if (y < ga * 0.95) return [0.5, 0];
      return [0.06, 3];
    },
    /* Estudando agora: curva de chance de vitória */
    lol: function (i, j, t, C, R) {
      var x = i / (C - 1), p = 1 / (1 + Math.exp(-(x - 0.5) * 10));
      var yc = (1 - p) * (R - 1);
      var d = Math.abs(j - yc);
      if (d < 0.9) {
        var lit = Math.abs(x - ((t * 0.25) % 1)) < 0.06;
        return [lit ? 1 : 0.6, lit ? 1 : 0];
      }
      return [0.06, 3];
    },
    /* Estudando agora: dois times numa quadra, bola indo e vindo */
    volei: function (i, j, t, C, R) {
      var mid = Math.floor(C / 2), chao = R - 1;
      if (i === mid && j >= Math.floor(R * 0.35)) return [0.55, 2];          // rede
      if (j === chao) return [0.12, 3];                                       // quadra
      // bola em arco, de um lado para o outro
      var p = (t * 0.35) % 2, q = p < 1 ? p : 2 - p;
      var bx = C * (0.2 + 0.6 * q), by = (R - 2) * (1 - Math.sin(Math.PI * q)) * 0.9;
      if (Math.abs(i - bx) < 0.7 && Math.abs(j - by) < 0.6) return [1, 1];
      // dois times de 3 jogadores, com um pequeno balanço
      var lado = i < mid ? 0 : 1, pos = [0.18, 0.3, 0.42];
      for (var k = 0; k < 3; k++) {
        var px = Math.round(C * (lado ? 1 - pos[k] : pos[k]));
        var py = chao - 1 - (Math.sin(t * 2 + k + lado * 2) > 0.8 ? 1 : 0);
        if (i === px && (j === py || j === py - 1)) return [j === py - 1 ? 0.75 : 0.5, lado ? 0 : 2];
      }
      return [0.06, 3];
    }
  };

  function iniciar(cv) {
    var nome = cv.getAttribute("data-arte"), fn = ARTES[nome];
    if (!fn) return;
    var ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var FS = parseFloat(cv.getAttribute("data-fonte")) || 10;
    var fs = FS, cw = fs * 0.62, ch = fs * 1.08;
    var C, R, W, H, visivel = false, t0 = performance.now(), ultimo = 0;

    function medir() {
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return;
      fs = FS * (parseFloat(getComputedStyle(cv).getPropertyValue("--k")) || 1); cw = fs * 0.62; ch = fs * 1.08;   // escala do site (style.css)
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      C = Math.max(8, Math.floor(W / cw)); R = Math.max(4, Math.floor(H / ch));
    }

    function desenhar(t) {
      if (!C) medir();   // dentro de um <details> fechado o canvas nasce com 0px: mede quando aparecer
      if (!C) return;
      ctx.clearRect(0, 0, W, H);
      var sx = W / C, sy = H / R, N = RAMPA.length - 1;
      ctx.font = fs + "px " + FONTE; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (var cor = 0; cor < 4; cor++) {
        ctx.fillStyle = CORES[cor];
        for (var j = 0; j < R; j++) for (var i = 0; i < C; i++) {
          var v = fn(i, j, t, C, R);
          if (v[1] !== cor || v[0] <= 0.02) continue;
          var ch1 = v[1] === 3 ? "." : RAMPA[Math.max(0, Math.min(N, Math.round(Math.pow(v[0], 1.5) * N)))];
          ctx.fillText(ch1, (i + 0.5) * sx, (j + 0.5) * sy);
        }
      }
    }

    function loop(now) {
      if (!visivel) return;
      requestAnimationFrame(loop);
      if (now - ultimo < 33) return; // ~30 fps bastam
      ultimo = now;
      desenhar((now - t0) / 1000);
    }

    medir();
    desenhar(reduz ? 2.2 : 0);
    window.addEventListener("resize", function () { medir(); desenhar(reduz ? 2.2 : (performance.now() - t0) / 1000); });
    document.addEventListener("langchange", function () { desenhar(reduz ? 2.2 : (performance.now() - t0) / 1000); });
    var det = cv.closest("details");   // Estudando agora: a arte fica dentro da pergunta
    if (det) det.addEventListener("toggle", function () { if (det.open) { medir(); desenhar(reduz ? 2.2 : (performance.now() - t0) / 1000); } });

    if (reduz) return;
    new IntersectionObserver(function (es) {
      var antes = visivel;
      visivel = es[0].isIntersecting;
      if (visivel && !antes) requestAnimationFrame(loop);
    }, { rootMargin: "80px" }).observe(cv);
  }

  window.iniciarPontos = function (raiz) {
    var cvs = (raiz || document).querySelectorAll("canvas[data-arte]");
    for (var k = 0; k < cvs.length; k++) {
      if (!cvs[k].__pontos) { cvs[k].__pontos = true; iniciar(cvs[k]); }
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { window.iniciarPontos(); });
  else window.iniciarPontos();
})();
