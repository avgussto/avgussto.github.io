/* Seção Sobre: um boneco em caracteres sentado na linha que separa a frase das colunas.
   Padrão: sentado, notebook no colo, digitando, pernas balançando e um "?" de vez em quando.
   Passar o mouse em "Fora do trabalho" troca a pose: vôlei (de pé, fazendo toques), games (desktop e headset), ler (deitado com um livro).
   Desenhado em "espaço do boneco" (origem no ponto da linha onde ele está, +x = para a frente, y negativo = para cima),
   espelhado para olhar para o texto e reduzido para uma grade de caracteres, como as outras artes do site.
   Pausa fora da tela; com "reduzir movimento", fica parado. */
(function () {
  var cv = document.querySelector(".sobre__boneco");
  if (!cv) return;
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function bonecoLinha(cv) {
    var ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var off = document.createElement("canvas"), g = off.getContext("2d", { willReadFrequently: true });
    var RAMPA = ".:-=+*xX#", FONTE = 'ui-monospace, "SF Mono", "Cascadia Mono", Consolas, monospace';
    var PAL = [[246, 255, 252, "#F6FFFC"], [249, 217, 73, "#F9D949"], [150, 150, 150, "#9A9A9A"], [70, 70, 70, "#4A4A4A"]];
    var TINTA = ["rgb(246,255,252)", "rgb(249,217,73)", "rgb(150,150,150)", "rgb(70,70,70)"];
    var ACIMA = 74, ABAIXO = 14;   // espaço (em unidades do boneco) acima e abaixo da linha
    var FS = 7, fs = FS, cw = fs * 0.62, chh = fs * 1.08, W, H, C, R, vivo = true, visivel = false, t0 = performance.now(), ultimo = 0, modo = "";

    function medir() {
      W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
      fs = FS * (parseFloat(getComputedStyle(cv).getPropertyValue("--k")) || 1); cw = fs * 0.62; chh = fs * 1.08;   // escala do site (style.css)
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      C = Math.floor(W / cw); R = Math.floor(H / chh); off.width = C; off.height = R;
    }
    function cor(k) { g.strokeStyle = TINTA[k]; g.fillStyle = TINTA[k]; }
    function seg(a, b, w) { g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    function bola(c, r) { g.beginPath(); g.arc(c[0], c[1], r, 0, Math.PI * 2); g.fill(); }
    function sinal(txt, p, u) { cor(1); g.save(); g.translate(p[0], p[1]); g.scale(-1, 1); g.font = (9 * u) + "px Inter, Arial, sans-serif"; g.textAlign = "center"; g.fillText(txt, 0, 0); g.restore(); }

    /* padrão: sentado na linha, notebook no colo, pernas balançando */
    function sentado(t, u) {
      var bal = reduz ? 0.2 : Math.sin(t * 2.2) * 0.35;
      var q = [0, -1.6 * u], om = [-2.5 * u, q[1] - 15 * u];
      cor(0); seg(q, om, 3.4 * u);
      var cab = [om[0] + 1.2 * u, om[1] - 7.2 * u]; bola(cab, 3.9 * u);
      var jo = [q[0] + 11 * u, q[1] + 0.5 * u]; seg(q, jo, 3.2 * u);
      var a1 = 0.15 + bal, a2 = 0.15 - bal;
      seg(jo, [jo[0] + Math.sin(a1) * 11 * u, jo[1] + Math.cos(a1) * 11 * u], 2.8 * u);
      seg([jo[0] - u, jo[1]], [jo[0] - u + Math.sin(a2) * 11 * u, jo[1] + Math.cos(a2) * 11 * u], 2.8 * u);
      // notebook em "L": teclado deitado sobre as coxas + tela em pé na dobradiça, com o brilho do lado de quem usa
      var b0 = [q[0] + 2 * u, q[1] - 2.6 * u], b1 = [q[0] + 12 * u, q[1] - 2.6 * u];
      cor(2); seg(b0, b1, 2.4 * u);
      var ang = 0.18, tela = [b1[0] + Math.sin(ang) * 10.5 * u, b1[1] - Math.cos(ang) * 10.5 * u];
      seg(b1, tela, 2.2 * u);
      cor(1); seg([b1[0] - 1.3 * u, b1[1] - 2 * u], [tela[0] - 1.5 * u, tela[1] + 1.2 * u], 1.1 * u);
      var dig = reduz ? 0 : (Math.sin(t * 14) > 0.3 ? -0.8 * u : 0);
      cor(0); var cot = [om[0] + 5 * u, om[1] + 8 * u];
      seg([om[0], om[1] + 1.5 * u], cot, 2 * u); seg(cot, [b0[0] + 5 * u, b0[1] - 1.4 * u + dig], 1.8 * u);
      var fase = (t % 9) / 9;
      if (!reduz && fase > 0.55 && fase < 0.85) sinal("?", [cab[0] + 7 * u, cab[1] - 5 * u], u);
    }

    /* vôlei: de pé na linha, fazendo toques; os joelhos dobram quando a bola chega */
    function volei(t, u) {
      var f = reduz ? 0.5 : (t % 1.3) / 1.3, alto = Math.sin(Math.PI * f);
      var dobra = reduz ? 0 : Math.max(0, 1 - alto * 3) * 2.2 * u;
      var q = [0, -21 * u + dobra];
      var jo1 = [-0.5 * u + dobra * 0.7, -10.5 * u + dobra * 0.4], jo2 = [2.5 * u + dobra * 0.7, -10.5 * u + dobra * 0.4];
      cor(0);
      seg([-2 * u, -0.6 * u], jo1, 2.8 * u); seg(jo1, q, 3.2 * u);
      seg([3 * u, -0.6 * u], jo2, 2.8 * u); seg(jo2, q, 3.2 * u);
      var om = [0.5 * u, q[1] - 15 * u]; seg(q, om, 3.4 * u);
      var cab = [om[0] + 0.8 * u, om[1] - 7 * u]; bola(cab, 3.9 * u);
      // braços para a frente e para cima (cotovelos à frente do rosto), mãos juntas acima da testa
      var mao = [cab[0] + 5.5 * u, cab[1] - 6.5 * u + dobra * 0.5], cot = [om[0] + 7 * u, om[1] - 4.5 * u];
      seg([om[0], om[1] + u], cot, 2 * u); seg(cot, mao, 1.8 * u);
      seg([om[0] - u, om[1] + u], [cot[0] - 1.2 * u, cot[1]], 2 * u); seg([cot[0] - 1.2 * u, cot[1]], [mao[0] - u, mao[1] + 0.3 * u], 1.8 * u);
      cor(1); bola([mao[0] + 0.5 * u, mao[1] - 3.2 * u - alto * 16 * u], 2.4 * u);
    }

    /* games: cadeira, mesa com monitor e teclado, headset amarelo */
    function games(t, u) {
      var assento = -12 * u, tampo = -22 * u;
      cor(3);
      seg([-4 * u, assento], [3 * u, assento], 1.6 * u);
      seg([-4 * u, assento], [-5.5 * u, assento - 13 * u], 1.6 * u);
      seg([-0.5 * u, assento], [-0.5 * u, -0.8 * u], 1.4 * u);
      seg([-4 * u, -0.8 * u], [3 * u, -0.8 * u], 1.2 * u);
      seg([13 * u, tampo], [31 * u, tampo], 1.6 * u);
      seg([29.5 * u, tampo], [29.5 * u, 0], 1.4 * u); seg([17 * u, tampo], [17 * u, 0], 1.2 * u);
      cor(2);
      seg([26 * u, tampo], [26 * u, tampo - 3 * u], 1.2 * u);
      var m0 = [24.5 * u, tampo - 3 * u], m1 = [25.8 * u, tampo - 16 * u]; seg(m0, m1, 2.6 * u);
      seg([15 * u, tampo - 0.9 * u], [20.5 * u, tampo - 0.9 * u], 1.2 * u);
      if (reduz || Math.sin(t * 11) > -0.4) { cor(1); seg([m0[0] - 1.4 * u, m0[1] - 1 * u], [m1[0] - 1.4 * u, m1[1] + 1 * u], 1 * u); }
      var q = [0, assento - 1.6 * u], om = [1.2 * u, q[1] - 15 * u];
      cor(0); seg(q, om, 3.4 * u);
      var cab = [om[0] + 1.8 * u, om[1] - 7 * u]; bola(cab, 3.9 * u);
      var jo = [10 * u, q[1] + 0.5 * u]; seg(q, jo, 3.2 * u);
      var pe = [11 * u + (reduz ? 0 : Math.sin(t * 6) * 0.8 * u), -1 * u]; seg(jo, pe, 2.8 * u);
      var dig = reduz ? 0 : (Math.sin(t * 22) > 0 ? -0.7 * u : 0), cot = [om[0] + 6 * u, om[1] + 9 * u];
      seg([om[0], om[1] + 1.5 * u], cot, 2 * u); seg(cot, [16.5 * u, tampo - 1.8 * u + dig], 1.8 * u);
      // headset de lado: arco só por cima da cabeça (fora do contorno), concha na orelha e microfone até a boca
      cor(1); g.lineWidth = 1.1 * u; g.beginPath(); g.arc(cab[0], cab[1], 4.7 * u, Math.PI * 1.27, Math.PI * 1.73); g.stroke();
      var orelha = [cab[0] - 0.8 * u, cab[1] + 0.4 * u]; bola(orelha, 1.7 * u);
      seg([orelha[0] + u, orelha[1] + u], [cab[0] + 4.4 * u, cab[1] + 3.1 * u], 0.9 * u);
    }

    /* ler: deitado de costas na linha, joelho para cima, livro aberto acima do rosto; a página vira de vez em quando */
    function ler(t, u) {
      var q = [4 * u, -2.2 * u], om = [-11 * u, -2.7 * u];
      cor(0); seg(q, om, 3.4 * u);
      var cab = [-17.5 * u, -4.2 * u]; bola(cab, 3.9 * u);
      var jo = [11 * u, -10 * u]; seg(q, jo, 3.2 * u); seg(jo, [17 * u, -1.4 * u], 2.8 * u);
      var bal = reduz ? 0 : Math.sin(t * 2) * 0.3;
      seg(q, [10 * u, -11.5 * u], 3 * u);
      seg([10 * u, -11.5 * u], [10 * u + Math.cos(-0.45 + bal) * 10 * u, -11.5 * u + Math.sin(-0.45 + bal) * 10 * u], 2.6 * u);
      var lomb = [-16 * u, -19.5 * u];
      seg(om, [-9 * u, -9 * u], 2 * u); seg([-9 * u, -9 * u], [-11.5 * u, -16 * u], 1.8 * u);
      seg([om[0] - u, om[1]], [-15 * u, -8.5 * u], 2 * u); seg([-15 * u, -8.5 * u], [-20 * u, -16 * u], 1.8 * u);
      cor(1); seg(lomb, [-21.8 * u, -16.6 * u], 1.3 * u); seg(lomb, [-10.2 * u, -16.6 * u], 1.3 * u);
      cor(0); seg([lomb[0], lomb[1] + 1.2 * u], [-21 * u, -15.6 * u], 1 * u); seg([lomb[0], lomb[1] + 1.2 * u], [-11 * u, -15.6 * u], 1 * u);
      var fp = reduz ? 0 : (t % 4) / 4;
      // a folha vira por dentro do livro (entre as páginas, do lado do rosto): da página da direita, passando por baixo da lombada, para a da esquerda
      if (fp > 0.78) { var a = (fp - 0.78) / 0.22 * Math.PI; seg([lomb[0], lomb[1] + 1.2 * u], [lomb[0] + Math.cos(a) * 5 * u, lomb[1] + 1.2 * u + 2.7 * u + Math.sin(a) * 3.3 * u], 1 * u); }
    }

    function desenhar(t) {
      if (!C) return;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, C, R);
      var u = H / (ACIMA + ABAIXO);
      g.setTransform(C / W, 0, 0, R / H, 0, 0);
      g.translate(W * 0.56, u * ACIMA); g.scale(-1, 1);   // espelhado: olha para a esquerda (para o texto)
      g.lineCap = "round"; g.lineJoin = "round";
      (modo === "volei" ? volei : modo === "games" ? games : modo === "ler" ? ler : sentado)(t, u);
      var d = g.getImageData(0, 0, C, R).data, N = RAMPA.length - 1, sx = W / C, sy = H / R;
      ctx.clearRect(0, 0, W, H);
      ctx.font = fs + "px " + FONTE; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (var j = 0; j < R; j++) for (var i = 0; i < C; i++) {
        var p = (j * C + i) * 4, a = d[p + 3] / 255;
        if (a < 0.08) continue;
        var r = d[p], gg = d[p + 1], b = d[p + 2], melhor = 0, dist = 1e9;   // getImageData já vem sem pré-multiplicar: dividir por a clareava as bordas até o branco
        for (var k = 0; k < PAL.length; k++) {
          var dd = Math.pow(r - PAL[k][0], 2) + Math.pow(gg - PAL[k][1], 2) + Math.pow(b - PAL[k][2], 2);
          if (dd < dist) { dist = dd; melhor = k; }
        }
        ctx.fillStyle = PAL[melhor][3];
        ctx.fillText(RAMPA[Math.max(1, Math.min(N, Math.round(Math.pow(a, 0.8) * N)))], (i + 0.5) * sx, (j + 0.5) * sy);
      }
    }
    function loop(now) {
      if (!vivo || !visivel) return;
      requestAnimationFrame(loop);
      if (now - ultimo < 33) return; ultimo = now;
      desenhar((now - t0) / 1000);
    }
    function aoMudar() { medir(); desenhar(reduz ? 2.2 : (performance.now() - t0) / 1000); }
    medir(); desenhar(reduz ? 2.2 : 0);
    window.addEventListener("resize", aoMudar);
    var io = null;
    if (!reduz) {
      io = new IntersectionObserver(function (es) { var antes = visivel; visivel = es[0].isIntersecting; if (visivel && !antes) requestAnimationFrame(loop); }, { rootMargin: "80px" });
      io.observe(cv);
    }
    function parar() { vivo = false; window.removeEventListener("resize", aoMudar); if (io) io.disconnect(); }
    parar.modo = function (m) { modo = m || ""; desenhar(reduz ? 2.2 : (performance.now() - t0) / 1000); };
    return parar;
  }

  var boneco = bonecoLinha(cv);
  // No celular o boneco fica só sentado: as outras poses sobem por cima da frase (v21)
  var celular = window.matchMedia("(max-width: 760px)");
  celular.addEventListener("change", function () { boneco.modo(""); });
  Array.prototype.forEach.call(document.querySelectorAll(".sobre__fora li[data-pose]"), function (li) {
    li.addEventListener("mouseenter", function () { if (!celular.matches) boneco.modo(li.getAttribute("data-pose")); });
    li.addEventListener("mouseleave", function () { boneco.modo(""); });
  });
})();
