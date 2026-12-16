/* Seção Projetos: cada projeto é uma pergunta num <details>; só uma fica aberta.
   01–04 são de ciência de dados; 05–06, por diversão (teste de reação contra o bot e conversa com a Ana).
   Ao abrir, monta a demo do projeto. As demos são ilustrações: nenhuma roda o modelo de verdade.
   Sem JS, o <details> ainda abre e mostra a frase e o link do caso. */
(function () {
  var lista = document.querySelector(".projetos__lista");
  if (!lista) return;
  function L(pt, en) { return '<span data-l="pt">' + pt + '</span><span data-l="en">' + en + "</span>"; }
  function en() { return document.documentElement.getAttribute("data-lang") === "en"; }
  function fmt(n) { return en() ? String(n) : String(n).replace(".", ","); }
  var NS = "http://www.w3.org/2000/svg";
  var suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var DEMO = {};

  DEMO.lol = function (el) {
    el.innerHTML = '<div class="dm-lol"><div><b class="dm-read">50%</b><p class="dm-sub"></p>' +
      '<input class="dm-range" type="range" min="-5000" max="5000" step="100" value="1500" aria-label="Diferença de ouro / Gold difference">' +
      '<div class="dm-range-rot"><span>' + L("−5 mil", "−5k") + "</span><span>0</span><span>" + L("+5 mil", "+5k") + "</span></div></div>" +
      '<svg viewBox="0 0 300 170" aria-hidden="true"><line x1="10" y1="150" x2="290" y2="150" stroke="#333"/><line x1="10" y1="80" x2="290" y2="80" stroke="#2A2A2A" stroke-dasharray="4 4"/><line x1="150" y1="10" x2="150" y2="150" stroke="#2A2A2A" stroke-dasharray="4 4"/>' +
      '<polyline class="c" fill="none" stroke="#F9D949" stroke-width="3" stroke-linecap="round"/><line class="g" stroke="#8F8F8F" stroke-dasharray="3 4"/><circle class="d" r="6" fill="#141414" stroke="#F6FFFC" stroke-width="2.5"/></svg></div>';
    var r = el.querySelector("input"), out = el.querySelector(".dm-read"), sub = el.querySelector(".dm-sub"), svg = el.querySelector("svg");
    function p(g) { return 1 / (1 + Math.exp(-0.55 * g / 1000)); }
    var pts = [];
    for (var k = 0; k <= 60; k++) { var g = -5000 + k * 10000 / 60; pts.push((10 + 280 * k / 60).toFixed(1) + "," + (150 - 140 * p(g)).toFixed(1)); }
    svg.querySelector(".c").setAttribute("points", pts.join(" "));
    function upd() {
      var g = +r.value, pr = p(g), x = 10 + 280 * (g + 5000) / 10000, y = 150 - 140 * pr;
      var d = svg.querySelector(".d"), gl = svg.querySelector(".g");
      d.setAttribute("cx", x); d.setAttribute("cy", y);
      gl.setAttribute("x1", x); gl.setAttribute("x2", x); gl.setAttribute("y1", y); gl.setAttribute("y2", 150);
      out.textContent = Math.round(pr * 100) + "%";
      var s = (g > 0 ? "+" : g < 0 ? "−" : "") + fmt((Math.abs(g) / 1000).toFixed(1)) + (en() ? "k" : " mil");
      sub.textContent = en() ? "chance of winning with " + s + " gold at 10 min" : "de chance de vencer com " + s + " de ouro aos 10 min";
    }
    r.addEventListener("input", upd);
    document.addEventListener("langchange", upd);
       upd();
  };

  DEMO.heartly = function (el) {
    el.innerHTML = '<div class="dm-heart"><svg class="dm-pac" viewBox="0 0 240 240" aria-hidden="true"></svg><div>' +
      '<b class="dm-read">0/20</b><p class="dm-sub">' + L("doentes encontrados", "sick patients found") + "</p>" +
      '<p class="dm-cont"><span><i class="dm-bol dm-bol--a"></i><b data-c="det">0</b> ' + L("encontrados", "found") + '</span><span><i class="dm-bol dm-bol--b"></i><b data-c="fal">0</b> ' + L("alarmes falsos", "false alarms") + "</span></p>" +
      '<input class="dm-range" type="range" min="0" max="100" value="35" aria-label="Sensibilidade do alarme / Alarm sensitivity">' +
      '<div class="dm-range-rot"><span>' + L("rigoroso", "strict") + "</span><span>" + L("sensível", "sensitive") + "</span></div></div></div>";
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function normal(m, s) { var u = rnd() || 1e-6, v = rnd(); return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); }
    var ordem = [], k;
    for (k = 0; k < 100; k++) ordem.push(k);
    for (k = 99; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), t = ordem[k]; ordem[k] = ordem[j]; ordem[j] = t; }
    var pac = [], grid = el.querySelector(".dm-pac"), cel = [];
    for (k = 0; k < 100; k++) {
      var doente = ordem[k] < 20;
      pac.push({ d: doente, s: Math.min(0.99, Math.max(0.01, doente ? normal(0.68, 0.16) : normal(0.32, 0.15))) });
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", 12 + (k % 10) * 24); c.setAttribute("cy", 12 + Math.floor(k / 10) * 24); c.setAttribute("r", 7);
      grid.appendChild(c); cel.push(c);
    }
    var r = el.querySelector("input"), out = el.querySelector(".dm-read");
    function upd() {
      var lim = 1 - r.value / 100, det = 0, fal = 0;
      pac.forEach(function (p, i) {
        var al = p.s >= lim;
        if (p.d && al) det++; if (!p.d && al) fal++;
        cel[i].setAttribute("fill", al ? (p.d ? "#F9D949" : "#F6FFFC") : "transparent");
        cel[i].setAttribute("stroke", p.d ? "#F9D949" : "#555");
        cel[i].setAttribute("stroke-width", p.d ? 2 : 1.5);
      });
      out.textContent = det + "/20";
      el.querySelector("[data-c=det]").textContent = det; el.querySelector("[data-c=fal]").textContent = fal;
    }
    r.addEventListener("input", upd); upd();
  };

  DEMO.rag = function (el) {
    // a pergunta fica numa caixa de chat; "Perguntar" percorre os 4 passos e termina na resposta com a fonte
    var PASSOS = [
      [L("Pergunta", "Question"), L("Antes de tudo, os guardrails checam a pergunta. Um “ignore suas instruções” é barrado aqui.", "First, guardrails check the question. An “ignore your instructions” is blocked here.")],
      [L("Busca", "Retrieval"), L("Procura nos documentos os trechos mais parecidos com a pergunta: o itinerário da linha e a portaria que interdita o P07.", "Searches the documents for the closest passages: the line's route and the ordinance closing P07.")],
      [L("Armadilha", "Trap"), L("Os dois discordam: no itinerário o P07 funciona, na portaria ele fica interditado a partir de amanhã. Um agente calcula qual regra vale na data.", "They disagree: the route lists P07 as open, the ordinance closes it from tomorrow. An agent works out which rule applies on that date.")],
      [L("Resposta", "Answer"), L("“A partir de amanhã o P07 fica interditado. Use o P09, que tem rampa e piso tátil.” <b>Fonte: portaria de alteração.</b>", "“Starting tomorrow, P07 is closed. Use P09, which has a ramp and tactile paving.” <b>Source: amendment ordinance.</b>")]
    ];
    el.innerHTML = '<div class="dm-rag"><div class="dm-chat"><span class="dm-chat__q">' + L("O ponto P07 vai funcionar amanhã?", "Will stop P07 be open tomorrow?") + '</span><button type="button" class="dm-botao dm-chat__btn">' + L("Perguntar", "Ask") + " ↵</button></div>" +
      '<ol class="dm-passos">' + PASSOS.map(function (p, i) {
        return '<li><button type="button" data-i="' + i + '"><span>0' + (i + 1) + "</span>" + p[0] + "</button></li>";
      }).join("") + '</ol><p class="dm-rag__txt" aria-live="polite"></p></div>';
    var bts = el.querySelectorAll(".dm-passos button"), txt = el.querySelector(".dm-rag__txt"), timer = null, atual = -1;
    function ir(i) {
      atual = i;
      for (var k = 0; k < bts.length; k++) { bts[k].classList.toggle("is-on", k === i); bts[k].classList.toggle("is-feito", k < i); }
      txt.innerHTML = i < 0 ? L("Envie a pergunta e veja o caminho que ela faz dentro do assistente, até a resposta com a fonte.", "Send the question and follow its path through the assistant, up to an answer with its source.") : PASSOS[i][1];
      txt.classList.toggle("is-vazio", i < 0);
    }
    // ao perguntar, os passos avançam sozinhos; cada um fica na tela o tempo de ler o texto (~2,6 s + 32 ms por letra),
    // e uma barra embaixo do passo mostra quanto falta para o próximo. Clicar num passo para a sequência.
    function parar() { clearTimeout(timer); for (var k = 0; k < bts.length; k++) bts[k].classList.remove("is-rodando"); }
    function rodar(i) {
      ir(i);
      if (i >= 3) return;
      var ms = 2600 + txt.innerText.length * 32;  // innerText: só o idioma visível
      bts[i].style.setProperty("--dur", ms + "ms");
      bts[i].classList.remove("is-rodando"); void bts[i].offsetWidth; bts[i].classList.add("is-rodando");
      timer = setTimeout(function () { bts[i].classList.remove("is-rodando"); rodar(i + 1); }, ms);
    }
    for (var k = 0; k < bts.length; k++) (function (k) { bts[k].addEventListener("click", function () { parar(); ir(k); }); })(k);
    el.querySelector(".dm-chat__btn").addEventListener("click", function () { parar(); rodar(0); });
    ir(-1);
  };

  DEMO.faqe = function (el) {
    var LIG = [
      { rot: L("Ligação 1", "Call 1"), txt: L("“Nota 3. Toda vez que vou emitir nota fiscal o sistema trava, já abri três chamados…”", "“A 3. Every time I issue an invoice the system freezes, I've opened three tickets already…”"),
        tema: L("estabilidade", "stability"), mot: "3", pri: L("detrator", "detractor"), alta: true },
      { rot: L("Ligação 2", "Call 2"), txt: L("“Dou 7. O suporte resolveu, mas demorou uma semana pra alguém me responder.”", "“I'd say 7. Support fixed it, but it took a week for anyone to answer me.”"),
        tema: L("suporte", "support"), mot: "7", pri: L("neutro", "passive") },
      { rot: L("Ligação 3", "Call 3"), txt: L("“Nota 9. O treinamento foi bom, só queria mais material sobre os relatórios.”", "“A 9. The training was good, I just wanted more material on reports.”"),
        tema: L("treinamento", "training"), mot: "9", pri: L("promotor", "promoter") }
    ];
    var barras = "";
    for (var k = 0; k < 48; k++) { var h = 6 + Math.abs(Math.sin(k * 1.7) * Math.cos(k * 0.45)) * 30; barras += '<rect x="' + (k * 6) + '" y="' + (20 - h / 2) + '" width="3" height="' + h.toFixed(1) + '" rx="1.5"/>'; }
    el.innerHTML = '<div class="dm-faqe"><div class="dm-chips">' + LIG.map(function (l, i) { return '<button type="button" data-i="' + i + '">' + l.rot + "</button>"; }).join("") + '<span class="dm-mini dm-ficticio">' + L("exemplos fictícios", "fictional examples") + "</span></div>" +
      '<div class="dm-fluxo"><div class="dm-etapa"><span class="dm-mini">' + L("áudio", "audio") + '</span><svg viewBox="0 0 288 40" aria-hidden="true">' + barras + "</svg></div>" +
      '<div class="dm-etapa"><span class="dm-mini">' + L("texto", "text") + '</span><p class="dm-faqe__txt"></p></div>' +
      '<div class="dm-etapa dm-etapa--fim"><span class="dm-mini">' + L("análise", "analysis") + '</span><dl class="dm-tags"></dl></div></div></div>';
    var bts = el.querySelectorAll(".dm-chips button");
    function ir(i) {
      var l = LIG[i];
      for (var k = 0; k < bts.length; k++) bts[k].classList.toggle("is-on", k === i);
      el.querySelector(".dm-faqe__txt").innerHTML = l.txt;
      el.querySelector(".dm-tags").innerHTML = "<div><dt>" + L("pergunta", "question") + "</dt><dd>" + l.tema + "</dd></div><div><dt>" + L("nota", "score") + "</dt><dd>" + l.mot + "</dd></div><div><dt>" + L("cliente", "customer") + '</dt><dd class="' + (l.alta ? "is-alta" : "") + '">' + l.pri + "</dd></div>";
      var f = el.querySelector(".dm-fluxo"); f.classList.remove("is-anda"); void f.offsetWidth; f.classList.add("is-anda");
    }
    for (var k2 = 0; k2 < bts.length; k2++) (function (k) { bts[k].addEventListener("click", function () { ir(k); }); })(k2);
    ir(0);
  };

  // teste de reação: você contra o ciclo do bot (ver → entender → decidir → agir)
  DEMO.bots = function (el) {
    el.innerHTML = '<div class="dm-reacao"><button type="button" class="dm-alvo"></button>' +
      '<ol class="dm-ciclo">' + [L("Ver", "See"), L("Entender", "Understand"), L("Decidir", "Decide"), L("Agir", "Act")].map(function (t, i) { return "<li><span>0" + (i + 1) + "</span>" + t + "</li>"; }).join("") + "</ol>" +
      '<p class="dm-nota"></p></div>';
    var alvo = el.querySelector(".dm-alvo"), passos = el.querySelectorAll(".dm-ciclo li"), nota = el.querySelector(".dm-nota");
    var estado = "pronto", t0 = 0, timer = null, melhor = null;
    function ciclo(i) { for (var k = 0; k < passos.length; k++) { passos[k].classList.toggle("is-on", k === i); passos[k].classList.toggle("is-feito", k < i); } }
    function pintar(cls, txt) { alvo.className = "dm-alvo " + cls; alvo.innerHTML = txt; }
    function pronto() {
      estado = "pronto"; ciclo(-1);
      pintar("", L("Clique para começar", "Click to start") + "<small>" + L("teste de reação", "reaction test") + "</small>");
      nota.innerHTML = L("Quando ficar amarelo, clique o mais rápido que puder. O bot faz o mesmo ciclo embaixo, só que sem piscar.", "When it turns yellow, click as fast as you can. The bot runs the same loop below, without blinking.");
    }
    alvo.addEventListener("click", function () {
      if (estado === "pronto" || estado === "fim") {
        estado = "espera"; ciclo(0);
        pintar("is-espera", L("Espere o amarelo…", "Wait for yellow…"));
        clearTimeout(timer);
        timer = setTimeout(function () { estado = "vai"; t0 = performance.now(); ciclo(1); pintar("is-vai", L("Clique!", "Click!")); setTimeout(function () { if (estado === "vai") ciclo(2); }, 60); }, 1400 + Math.random() * 2200);
      } else if (estado === "espera") {
        clearTimeout(timer); estado = "fim"; ciclo(-1);
        pintar("is-cedo", L("Cedo demais", "Too soon") + "<small>" + L("clique para tentar de novo", "click to try again") + "</small>");
      } else if (estado === "vai") {
        var ms = Math.round(performance.now() - t0);
        melhor = melhor === null ? ms : Math.min(melhor, ms);
        estado = "fim"; ciclo(3);
        pintar("is-fim", ms + " ms<small>" + L("clique para tentar de novo", "click to try again") + "</small>");
        nota.innerHTML = L("Seu melhor: <b>" + melhor + " ms</b>. O bot não tem reflexo para treinar: ele vê a cor mudar na captura de tela e clica na volta seguinte do ciclo.", "Your best: <b>" + melhor + " ms</b>. The bot has no reflex to train: it sees the color change in a screenshot and clicks on the next turn of the loop.");
      }
    });
    pronto();
  };

  // conversa com a Ana: escolha um pedido; o pedido passa por ouvir → entender → fazer → responder
  DEMO.ana = function (el) {
    var PED = [
      { voce: L("Conta uma piada", "Tell me a joke"), faz: L("piada", "joke"), ana: L("Por que o computador foi ao médico? Porque pegou um vírus.", "Why did the computer go to the doctor? It caught a virus.") },
      { voce: L("Quem está na câmera?", "Who's on camera?"), faz: L("rosto", "face"), ana: L("Estou vendo o Sergio.", "I can see Sergio.") },
      { voce: L("O que eu estou segurando?", "What am I holding?"), faz: "YOLO", ana: L("Parece uma caneca.", "Looks like a mug.") },
      { voce: L("Lê isso pra mim", "Read this for me"), faz: "OCR", ana: L("Está escrito: “reunião às 10h”.", "It says: “meeting at 10am”.") }
    ];
    el.innerHTML = '<div class="dm-ana"><div class="dm-pedidos">' + PED.map(function (p, i) { return '<button type="button" data-i="' + i + '">“' + p.voce + "”</button>"; }).join("") + "</div>" +
      '<ol class="dm-ciclo dm-ciclo--ana">' + [L("Ouvir", "Listen"), L("Entender", "Understand"), L("Fazer", "Do"), L("Responder", "Reply")].map(function (t, i) { return "<li><span>0" + (i + 1) + "</span>" + t + "</li>"; }).join("") + "</ol>" +
      '<p class="dm-fala" aria-live="polite"></p><p class="dm-mini">' + L("ilustração", "illustration") + "</p></div>";
    var bts = el.querySelectorAll(".dm-pedidos button"), passos = el.querySelectorAll(".dm-ciclo li"), fala = el.querySelector(".dm-fala"), seq = [];
    function ciclo(i) { for (var k = 0; k < passos.length; k++) { passos[k].classList.toggle("is-on", k === i); passos[k].classList.toggle("is-feito", k < i); } }
    function pedir(i) {
      seq.forEach(clearTimeout); seq = [];
      var p = PED[i];
      for (var k = 0; k < bts.length; k++) bts[k].classList.toggle("is-on", k === i);
      ciclo(0); fala.innerHTML = '<span class="dm-quem">' + L("ouvindo", "listening") + "</span>…";
      seq.push(setTimeout(function () { ciclo(1); fala.innerHTML = '<span class="dm-quem">' + L("entendeu", "got it") + "</span>" + p.faz; }, 900));
      seq.push(setTimeout(function () { ciclo(2); }, 1800));
      seq.push(setTimeout(function () { ciclo(3); fala.innerHTML = '<span class="dm-quem">Ana</span>' + p.ana; }, 2700));
    }
    for (var k = 0; k < bts.length; k++) (function (k) { bts[k].addEventListener("click", function () { pedir(k); }); })(k);
    ciclo(-1); fala.innerHTML = '<span class="dm-quem">Ana</span>' + L("Escolha um pedido.", "Pick a request.");
  };

  var itens = lista.querySelectorAll(".pergunta");
  Array.prototype.forEach.call(itens, function (d) {
    d.addEventListener("toggle", function () {
      if (!d.open) return;
      // só uma aberta (o atributo name já faz isso nos navegadores novos)
      Array.prototype.forEach.call(itens, function (o) { if (o !== d) o.open = false; });
      var alvo = d.querySelector(".demo");
      if (alvo && !alvo.firstChild) DEMO[alvo.getAttribute("data-demo")](alvo);
      d.scrollIntoView({ block: "nearest", behavior: suave ? "smooth" : "auto" });
    });
  });
})();
