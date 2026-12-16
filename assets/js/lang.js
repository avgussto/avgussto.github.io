/* Idioma: carregado no <head>, antes de pintar a página, para não piscar o idioma errado.
   O conteúdo existe nas duas línguas (atributo data-l="pt" / data-l="en"); o CSS mostra só a ativa.
   Ordem: escolha salva > idioma do navegador > português. */
(function () {
  var KEY = "lang";
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var nav = (navigator.languages && navigator.languages[0]) || navigator.language || "pt";
  var lang = saved || (/^pt/i.test(nav) ? "pt" : "en");
  document.documentElement.classList.add("js");
  apply(lang);

  function apply(l) {
    var html = document.documentElement;
    html.setAttribute("data-lang", l);
    html.setAttribute("lang", l === "pt" ? "pt-BR" : "en");
    var t = html.getAttribute("data-title-" + l);
    if (t) document.title = t;
    var d = html.getAttribute("data-desc-" + l);
    var meta = document.querySelector('meta[name="description"]');
    if (d && meta) meta.setAttribute("content", d);
    var btns = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-set-lang") === l ? "true" : "false");
    }
    document.dispatchEvent(new CustomEvent("langchange", { detail: l }));
  }

  window.setLang = function (l) {
    try { localStorage.setItem(KEY, l); } catch (e) {}
    apply(l);
  };
  window.getLang = function () { return document.documentElement.getAttribute("data-lang"); };

  document.addEventListener("DOMContentLoaded", function () {
    apply(window.getLang());
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-set-lang]");
      if (b) window.setLang(b.getAttribute("data-set-lang"));
    });
  });
})();
