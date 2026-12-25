import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import type { Post } from './content/post.model';

/** Título e descrição padrão do blog. */
export const BLOG_TITLE = 'Entre Código e IA';
export const BLOG_DESCRIPTION =
  'Tecnologia, linguagens de programação, frameworks e novidades de IA, sem hype.';

const JSON_LD_ID = 'post-json-ld';

/**
 * Título, metadados sociais e JSON-LD por página.
 *
 * Cada página chama o método correspondente ao entrar; os metadados de
 * artigo são removidos nas demais páginas para não vazarem entre rotas.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  constructor(
    private title: Title,
    private meta: Meta,
    @Inject(DOCUMENT) private document: Document,
  ) {}

  setHome(): void {
    this.clearArticle();
    this.title.setTitle(BLOG_TITLE);
    this.setCommon(BLOG_TITLE, BLOG_DESCRIPTION, 'website');
  }

  setPost(post: Post, authorName: string): void {
    const pageTitle = `${post.title} | ${BLOG_TITLE}`;
    const image = `/${post.cover}`;

    this.title.setTitle(pageTitle);
    this.setCommon(pageTitle, post.description, 'article', image);
    this.meta.updateTag({
      property: 'article:published_time',
      content: post.publishedAt,
    });
    if (post.updatedAt) {
      this.meta.updateTag({
        property: 'article:modified_time',
        content: post.updatedAt,
      });
    } else {
      this.meta.removeTag("property='article:modified_time'");
    }
    this.setJsonLd(post, authorName, image);
  }

  setNotFound(): void {
    this.clearArticle();
    const pageTitle = `Página não encontrada | ${BLOG_TITLE}`;
    this.title.setTitle(pageTitle);
    this.meta.updateTag({ name: 'description', content: BLOG_DESCRIPTION });
    this.meta.updateTag({ name: 'robots', content: 'noindex, follow' });
    this.meta.updateTag({ property: 'og:site_name', content: BLOG_TITLE });
    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({
      property: 'og:description',
      content: BLOG_DESCRIPTION,
    });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
  }

  /** Remove metadados de artigo e o JSON-LD (saída da página do post). */
  clearArticle(): void {
    this.meta.removeTag("property='article:published_time'");
    this.meta.removeTag("property='article:modified_time'");
    this.document.getElementById(JSON_LD_ID)?.remove();
  }

  private setCommon(
    pageTitle: string,
    description: string,
    type: 'website' | 'article',
    image?: string,
  ): void {
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:site_name', content: BLOG_TITLE });
    this.meta.updateTag({ name: 'robots', content: 'index, follow' });
    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: type });
    this.meta.updateTag({
      name: 'twitter:card',
      content: image ? 'summary_large_image' : 'summary',
    });
    this.meta.updateTag({ name: 'twitter:title', content: pageTitle });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    if (image) {
      this.meta.updateTag({ property: 'og:image', content: image });
      this.meta.updateTag({ name: 'twitter:image', content: image });
    } else {
      this.meta.removeTag("property='og:image'");
      this.meta.removeTag("name='twitter:image'");
    }
  }

  private setJsonLd(post: Post, authorName: string, image: string): void {
    const data: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.description,
      image,
      author: { '@type': 'Person', name: authorName },
      datePublished: post.publishedAt,
      mainEntityOfPage: `/posts/${post.slug}`,
    };
    if (post.updatedAt) {
      data['dateModified'] = post.updatedAt;
    }

    let script = this.document.getElementById(JSON_LD_ID);
    if (!script) {
      script = this.document.createElement('script');
      script.id = JSON_LD_ID;
      script.setAttribute('type', 'application/ld+json');
      this.document.head.appendChild(script);
    }
    // Escapa "<" para o JSON nunca fechar a tag script.
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  }
}
