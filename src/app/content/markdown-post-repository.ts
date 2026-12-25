import { Injectable } from '@angular/core';

import type { Post } from './post.model';
import { PostRepository } from './post-repository';
import { GENERATED_POSTS } from './posts.generated';

/**
 * Implementação do {@link PostRepository} sobre os posts gerados
 * de `content/posts/*.md` por `scripts/build-content.mjs`.
 */
@Injectable()
export class MarkdownPostRepository extends PostRepository {
  override getAll(): Post[] {
    return [...GENERATED_POSTS];
  }

  override getFeatured(): Post | undefined {
    return GENERATED_POSTS.find((post) => post.featured) ?? GENERATED_POSTS[0];
  }

  override getBySlug(slug: string): Post | undefined {
    return GENERATED_POSTS.find((post) => post.slug === slug);
  }

  override getRelated(slug: string, limit = 3): Post[] {
    const current = this.getBySlug(slug);
    if (!current) {
      return [];
    }
    return GENERATED_POSTS.filter((post) => post.slug !== slug)
      .map((post) => ({
        post,
        score:
          (post.category === current.category ? 1 : 0) +
          post.tags.filter((tag) => current.tags.includes(tag)).length,
      }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ post }) => post);
  }
}
