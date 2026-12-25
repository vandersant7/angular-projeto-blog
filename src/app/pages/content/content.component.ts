import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import type { Post } from '../../content/post.model';
import { PostRepository } from '../../content/post-repository';
import { SeoService } from '../../seo.service';

/** Nomes de exibição dos autores conhecidos; usuários são etapa futura. */
const AUTHOR_NAMES: Record<string, string> = {
  'evandro-santos': 'Evandro Santos',
};

/**
 * Página individual do post (`/posts/:slug`).
 *
 * Slug inexistente renderiza a página 404 no lugar do post, sem exceção.
 * A troca de slug (ex.: navegar de um post relacionado para outro)
 * atualiza a página pelo `paramMap`, sem recarregar.
 */
@Component({
  selector: 'app-post',
  templateUrl: './content.component.html',
  styleUrl: './content.component.css',
})
export class PostComponent implements OnInit, OnDestroy {
  post: Post | undefined;
  related: Post[] = [];

  constructor(
    private route: ActivatedRoute,
    private posts: PostRepository,
    private seo: SeoService,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      this.post = slug ? this.posts.getBySlug(slug) : undefined;
      this.related = this.post ? this.posts.getRelated(this.post.slug) : [];
      if (this.post) {
        this.seo.setPost(this.post, this.authorName);
      } else {
        this.seo.setNotFound();
      }
    });
  }

  ngOnDestroy(): void {
    this.seo.clearArticle();
  }

  get authorName(): string {
    if (!this.post) {
      return '';
    }
    return AUTHOR_NAMES[this.post.author] ?? this.post.author;
  }

  get publishedLabel(): string {
    return this.post ? formatDatePtBr(this.post.publishedAt) : '';
  }

  get updatedLabel(): string {
    return this.post?.updatedAt ? formatDatePtBr(this.post.updatedAt) : '';
  }
}

/** Formata `yyyy-mm-dd` em pt-BR sem deslocamento de fuso horário. */
function formatDatePtBr(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
