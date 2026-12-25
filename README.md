# Entre Código e IA

Linguagens, frameworks e novidades de IA, sem hype.

Blog pessoal de tecnologia de [Evandro Santos](https://github.com/vandersant7)
sobre linguagens de programação, frameworks, inteligência artificial e
novidades de IA, feito em Angular 17 com renderização no servidor (SSR) e
prerender das rotas.

O conteúdo não fica em banco de dados nem em código: cada post é um arquivo
Markdown em `content/posts/`, que é a fonte da verdade do blog. No build, um
pipeline valida os posts, converte o Markdown para HTML sanitizado e gera os
dados que as páginas consomem — sem backend nesta etapa.

Repositório: https://github.com/vandersant7/angular-projeto-blog

> O único post publicado hoje é um exemplo temporário
> (`content/posts/post-exemplo.md`, marcado com `example: true`), que explica
> a própria estrutura do blog. Ele sai do ar quando o primeiro post real for
> publicado.

## Prévia

Home em desktop:

![Home do Entre Código e IA em desktop](docs/images/home-desktop.png)

Home em mobile:

<img src="docs/images/home-mobile.png" alt="Home do Entre Código e IA em mobile" width="390" />

## Stack

- Angular 17 (SSR com Express e prerender da home, de cada post e da 404)
- TypeScript
- Markdown com frontmatter, convertido no build com `unified`/`remark`/`rehype`
  e sanitizado antes de ir para a página
- Testes do pipeline com o test runner nativo do Node e testes unitários com
  Jasmine/Karma
- CI no GitHub Actions

## Como rodar

Pré-requisito: Node 20.

```bash
npm ci
npm start
```

O `npm start` gera o conteúdo a partir do Markdown e sobe o servidor de
desenvolvimento em http://localhost:4200/.

Build de produção (gera o conteúdo, pré-renderiza as rotas e compila o SSR):

```bash
npm run build
npm run serve:ssr:projeto-blog
```

Testes:

```bash
npm run test:content   # validações e geração do pipeline de conteúdo
npm run test:unit      # testes unitários (Jasmine/Karma, Chrome headless)
npm test               # os dois
```

## Como publicar um post novo

1. Crie a capa do post em `src/assets/covers/` (imagem local, de preferência
   `.webp`; nada de imagem hospedada em site de terceiro).
2. Crie o arquivo `content/posts/<slug>.md` com o frontmatter completo:

   ```markdown
   ---
   title: "Título do post"
   slug: "titulo-do-post"
   description: "Resumo real do post, usado no card e nos metadados."
   cover: "assets/covers/titulo-do-post.webp"
   coverAlt: "Texto alternativo descrevendo a capa"
   author: "evandro-santos"
   publishedAt: "2026-12-25"
   category: "Angular"
   tags: ["angular", "ssr"]
   featured: false
   draft: false
   ---

   Corpo do post em Markdown.
   ```

3. Rode `npm run content:build` (ou `npm run build`) e confira o resultado.

Regras que o pipeline valida — qualquer violação interrompe o build com
mensagem clara:

- Todos os campos acima são obrigatórios (`updatedAt` e `example` são os
  únicos opcionais); campo desconhecido também falha.
- `slug` é único, em kebab-case e permanente: ele vira a URL
  `/posts/<slug>`, então não mude depois de publicar.
- `cover` precisa ser caminho local `assets/covers/...` existente em `src/`.
- `description` e corpo não podem estar vazios nem ser texto de preenchimento.
- No máximo um post publicado com `featured: true` (é o destaque da home;
  sem nenhum marcado, o destaque é o post mais recente).
- `draft: true` mantém o post fora do site, do prerender e do sitemap —
  útil para escrever com calma e publicar depois trocando para `false`.
- `example: true` é reservado ao post temporário de exemplo.

## Estrutura

```text
content/posts/            posts em Markdown (fonte da verdade)
scripts/build-content.mjs pipeline: valida e gera o conteúdo no build
src/app/content/          modelo Post, PostRepository e implementação Markdown
src/app/pages/            home, página do post e página 404
src/app/components/       cards e título do blog
src/assets/covers/        capas locais dos posts
tests/                    testes do pipeline de conteúdo
server.ts                 servidor Express do SSR
```

Arquivos gerados pelo pipeline (fora do Git): `posts.generated.ts`,
`routes.txt` (rotas do prerender), `src/sitemap.xml` e `src/robots.txt`.
Não edite esses arquivos à mão; altere o Markdown e rode o build.

## Variável SITE_URL

O sitemap e o robots usam a variável de ambiente `SITE_URL` como base das
URLs (padrão `http://localhost:4000`, para desenvolvimento). Em produção,
defina o domínio público antes do build:

```bash
SITE_URL=https://seu-dominio.com npm run build
```

## Rotas

- `/` — home com o post em destaque e os demais posts
- `/posts/<slug>` — página individual do post
- Qualquer outra rota — página 404 (com status HTTP 404 no servidor)
