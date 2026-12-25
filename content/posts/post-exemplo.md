---
title: "Post de exemplo: como este blog funciona"
slug: "post-exemplo-como-este-blog-funciona"
description: "Post temporário de exemplo para demonstrar a estrutura do blog: conteúdo em Markdown, capa gerada e página individual renderizada com SSR."
cover: "assets/covers/capa-post-exemplo.webp"
coverAlt: "Ilustração escura de janelas de editor de código e documento Markdown flutuando sobre fundo preto"
author: "evandro-santos"
publishedAt: "2026-12-25"
category: "Exemplo"
tags: ["exemplo", "markdown", "angular"]
featured: true
draft: false
example: true
---

Este é um **post de exemplo**, criado apenas para demonstrar a estrutura nova do blog enquanto os posts reais ainda não foram adicionados. Ele será removido ou substituído quando o primeiro conteúdo de verdade entrar.

## De onde vem este texto

Todo o conteúdo desta página — título, descrição, capa, data e o corpo que você está lendo — vem de um único arquivo Markdown versionado no repositório. Não há dados mockados em código, nem títulos escritos à mão na página inicial: o card que trouxe você até aqui e esta página leem exatamente a mesma fonte.

## O que este exemplo demonstra

- Um post nasce de um arquivo `.md` com frontmatter validado no build.
- A página inicial e a página individual mostram o mesmo título, a mesma descrição e a mesma capa.
- Esta página é pré-renderizada no build (SSR), então o HTML já chega com o conteúdo.
- A capa é uma imagem gerada temporária, no padrão visual escuro do blog, até existirem capas reais.

## Como um post real entra

Para publicar de verdade, basta adicionar um novo arquivo em `content/posts/`, preencher o frontmatter e escrever o corpo em Markdown:

```yaml
---
title: "Título do post real"
slug: "titulo-do-post-real"
description: "Resumo que aparece no card e nos mecanismos de busca."
cover: "assets/covers/titulo-do-post-real.webp"
coverAlt: "Descrição da imagem de capa"
author: "evandro-santos"
publishedAt: "2026-12-25"
category: "Tecnologia"
tags: ["angular"]
featured: false
draft: false
---
```

Se algum campo obrigatório faltar, se o slug se repetir ou se a capa não existir, o build falha com uma mensagem clara em vez de publicar um post quebrado.

> Quando o primeiro post real for adicionado, este exemplo sai do ar: é só apagar o arquivo Markdown e a capa temporária.
