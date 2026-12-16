# Portfólio — Sergio Augusto

Site estático (HTML, CSS e JS puros, sem build). As decisões de design estão em [`DECISOES.md`](DECISOES.md).

## Rodar localmente

Na pasta `site/`:

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Abra http://localhost:8080. (Abrir o `index.html` direto pelo explorador também funciona, mas o servidor imita melhor o GitHub Pages.)

## Estrutura

```
site/
├── index.html                 home (Hero → Trabalho → Sobre → Projetos → Estudando agora); as perguntas de Projetos e de Estudando ficam aqui
├── projetos/*.html            uma página estática por projeto
├── assets/css/style.css       todo o visual
├── assets/js/lang.js          idioma PT/EN (carrega no <head>)
├── assets/js/projetos.js      seção Projetos: perguntas que abrem com uma demo simplificada (01–04 ciência de dados, 05–06 por diversão)
├── assets/js/maos.js          as duas mãos do Hero: Adão (da obra) e a mão robótica (gerado por ../imagens/maos.py)
├── assets/js/hero.js          transforma as mãos em ASCII: contorno, claro-escuro da pintura, LEDs do robô; reage ao mouse e ao toque
├── assets/js/pontos.js        artes em ASCII das perguntas de Estudando agora (abrem junto com a pergunta)
├── assets/js/sobre.js         seção Sobre: o boneco sentado na linha e as poses de "Fora do trabalho"
├── assets/js/trabalho.js      seção Trabalho: lista + painel e as 6 artes
├── assets/fonts/              Inter (licença OFL junto)
├── assets/js/casos.js         blocos interativos “Entenda em 30 segundos” (LoL, Heartly, RAG)
├── assets/js/site.js          barra de navegação e entrada suave dos blocos
├── assets/img/projetos/*.png  imagens 1280×640 (geradas por ../imagens/gerar.py): prévia do link de cada caso
├── assets/img/og.jpg          prévia da home ao compartilhar o link (foto do Hero: ../imagens/og.py)
├── .nojekyll                  diz ao GitHub Pages para servir os arquivos como estão
└── .gitignore                 deixa o DECISOES.md fora do repositório público
```

## Cache do navegador

Os links para CSS e JS levam um número de versão (`style.css?v=7`). **Ao mudar qualquer arquivo de `assets/css` ou `assets/js`, suba esse número em todas as páginas**; senão o navegador (e o GitHub Pages) continua servindo a cópia antiga e a página sai misturada, com HTML novo e CSS velho. No PowerShell, de dentro de `site/` (troque 7 → 8):

```powershell
Get-ChildItem index.html, projetos\*.html | ForEach-Object { (Get-Content $_ -Raw -Encoding utf8) -replace '\?v=7"', '?v=8"' | Set-Content $_ -Encoding utf8 -NoNewline }
```

## Idiomas

Todo texto existe duas vezes: `<span data-l="pt">…</span><span data-l="en">…</span>` (ou `<p data-l="pt">`). O CSS mostra só o idioma ativo. Ao editar um texto, edite as duas versões.

## Adicionar um projeto (ex.: teste A/B em 2027)

1. Gere a imagem de prévia: acrescente o projeto em `../imagens/gerar.py`, rode e copie o `<nome>.png` para `assets/img/projetos/`.
2. Crie a página: copie `projetos/league-of-legends.html` para `projetos/<nome>.html` e troque os textos (título, meta tags `og:`, seções, bloco “Entenda em 30 segundos”). Atualize os links “Anterior/Próximo” das páginas vizinhas.
3. No `index.html`, tire a pergunta dele da seção Estudando agora (e a arte em `assets/js/pontos.js`, se nenhuma outra usar).
4. No `index.html`, seção Projetos, copie um `<li>` da lista de perguntas (antes do rótulo “Por diversão” se for de ciência de dados, depois se for por diversão) e renumere: troque a pergunta, o número e o rótulo, a frase, o link do caso e o `data-demo`.
5. Escreva a demo em `assets/js/projetos.js` (`DEMO.<nome> = function (el) {…}`), no mesmo estilo das outras: pequena, com um controle só, e marcada como ilustração quando os dados forem inventados.

## Publicar no GitHub Pages (de uma rede que acesse o GitHub)

1. Crie no GitHub um repositório público chamado **`avgussto.github.io`**.
2. Envie o **conteúdo** da pasta `site/` para a raiz do repositório (o `index.html` precisa ficar na raiz):

   ```powershell
   cd C:\Users\SERGIO\Desktop\portfolio\site
   git init
   git add .
   git commit -m "Primeira versão do portfólio"
   git branch -M main
   git remote add origin https://github.com/avgussto/avgussto.github.io.git
   git push -u origin main
   ```

3. No repositório: **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)`**.
4. Em 1–2 minutos o site sai em https://avgussto.github.io.

Se preferir publicar como subpasta (`avgussto.github.io/portfolio`), tudo funciona igual porque os caminhos são relativos; só troque as URLs absolutas das tags `og:url` e `og:image` em cada HTML.

Depois de publicar, vale testar a prévia do link no [Post Inspector do LinkedIn](https://www.linkedin.com/post-inspector/).
