/* Comportamentos gerais: barra de navegação ao rolar e ano do rodapé.
   Sem animação de entrada nos blocos: o único momento animado da página é o Hero. */
(function () {
  var nav = document.querySelector(".nav");
  function onScroll() { if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 24); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var ano = document.getElementById("ano");
  if (ano) ano.textContent = new Date().getFullYear();

})();
