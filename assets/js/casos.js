/* Blocos "Entenda em 30 segundos" das páginas de projeto.
   São ilustrações: nenhum deles roda o modelo de verdade. */
(function () {
  function en() { return document.documentElement.getAttribute("data-lang") === "en"; }
  function fmt(n) { return en() ? String(n) : String(n).replace(".", ","); }

  /* ---------- LoL: diferença de ouro -> chance de vitória ---------- */
  var lol = document.querySelector('[data-widget="lol"]');
  if (lol) (function () {
    var r = lol.querySelector("input"), out = lol.querySelector(".play__readout"), sub = lol.querySelector(".play__sub");
    var svg = lol.querySelector("svg"), dot = svg.querySelector(".ponto"), guia = svg.querySelector(".guia");
    var X0 = 40, X1 = 460, Y0 = 20, Y1 = 220;
    function p(g) { return 1 / (1 + Math.exp(-0.55 * g / 1000)); }
    var pts = [];
    for (var k = 0; k <= 100; k++) {
      var g = -5000 + k * 100;
      pts.push((X0 + (X1 - X0) * k / 100).toFixed(1) + "," + (Y1 - (Y1 - Y0) * p(g)).toFixed(1));
    }
    svg.querySelector(".curva").setAttribute("points", pts.join(" "));
    function upd() {
      var g = +r.value, pr = p(g), x = X0 + (X1 - X0) * (g + 5000) / 10000, y = Y1 - (Y1 - Y0) * pr;
      dot.setAttribute("cx", x); dot.setAttribute("cy", y);
      guia.setAttribute("x1", x); guia.setAttribute("x2", x); guia.setAttribute("y1", y);
      out.textContent = Math.round(pr * 100) + "%";
      var mil = Math.abs(g) / 1000, s = (g > 0 ? "+" : g < 0 ? "−" : "") + fmt(mil.toFixed(1)) + (en() ? "k" : " mil");
      sub.textContent = en()
        ? "chance of winning with " + s + " gold at 10 minutes"
        : "de chance de vitória com " + s + " de ouro aos 10 minutos";
    }
    r.addEventListener("input", upd);
    document.addEventListener("langchange", upd);
    upd();
  })();

  /* ---------- Heartly: rigor do alarme -> detectados x alarmes falsos ---------- */
  var hw = document.querySelector('[data-widget="heartly"]');
  if (hw) (function () {
    // 100 pacientes fictícios: 20 com doença; escores gerados com semente fixa
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function normal(m, s) { var u = rnd() || 1e-6, v = rnd(); return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); }
    var ordem = [];
    for (var k = 0; k < 100; k++) ordem.push(k);
    for (k = 99; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), tmp = ordem[k]; ordem[k] = ordem[j]; ordem[j] = tmp; }
    var pac = [];
    for (k = 0; k < 100; k++) {
      var doente = ordem[k] < 20; // 20 doentes espalhados
      pac.push({ d: doente, s: Math.min(0.99, Math.max(0.01, doente ? normal(0.68, 0.16) : normal(0.32, 0.15))) });
    }
    var grid = hw.querySelector(".pacientes"), r = hw.querySelector("input");
    var cDet = hw.querySelector("[data-c=det]"), cFal = hw.querySelector("[data-c=fal]"), out = hw.querySelector(".play__readout");
    var NS = "http://www.w3.org/2000/svg", cel = [];
    pac.forEach(function (p, i) {
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", 12 + (i % 10) * 24); c.setAttribute("cy", 12 + Math.floor(i / 10) * 24); c.setAttribute("r", 7);
      grid.appendChild(c); cel.push(c);
    });
    function upd() {
      // controle à direita = alarme mais sensível (limiar mais baixo)
      var lim = 1 - r.value / 100, det = 0, fal = 0;
      pac.forEach(function (p, i) {
        var alarme = p.s >= lim, c = cel[i];
        if (p.d && alarme) det++;
        if (!p.d && alarme) fal++;
        c.setAttribute("fill", alarme ? (p.d ? "#F9D949" : "#F6FFFC") : "transparent");
        c.setAttribute("stroke", p.d ? "#F9D949" : "#555555");
        c.setAttribute("stroke-width", p.d ? 2 : 1.5);
        c.setAttribute("opacity", alarme || p.d ? 1 : 0.8);
      });
      out.textContent = det + "/20";
      cDet.textContent = det; cFal.textContent = fal;
    }
    r.addEventListener("input", upd);
    upd();
  })();

  /* ---------- RAG: passo a passo ---------- */
  var rw = document.querySelector('[data-widget="rag"]');
  if (rw) (function () {
    var tabs = rw.querySelectorAll("[role=tab]"), panes = rw.querySelectorAll("[role=tabpanel]"), atual = 0;
    function ir(i) {
      atual = Math.max(0, Math.min(tabs.length - 1, i));
      for (var k = 0; k < tabs.length; k++) {
        tabs[k].setAttribute("aria-selected", k === atual ? "true" : "false");
        tabs[k].tabIndex = k === atual ? 0 : -1;
        panes[k].hidden = k !== atual;
      }
    }
    for (var k = 0; k < tabs.length; k++) (function (k) {
      tabs[k].addEventListener("click", function () { ir(k); });
      tabs[k].addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); ir(atual + 1); tabs[atual].focus(); }
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); ir(atual - 1); tabs[atual].focus(); }
      });
    })(k);
    rw.querySelector("[data-ir=ant]").addEventListener("click", function () { ir(atual - 1); });
    rw.querySelector("[data-ir=prox]").addEventListener("click", function () { ir(atual + 1); });
    ir(0);
  })();
})();
