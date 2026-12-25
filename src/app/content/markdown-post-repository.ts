import { Injectable } from '@angular/core';

import type { Post } from './post.model';
import { PostRepository } from './post-repository';
import { GENERATED_POSTS } from './posts.generated';

/** Posts publicados, mais recentes primeiro. */
export function selectAllPosts(posts: readonly Post[]): Post[] {
  return [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** Post em destaque, ou o mais recente quando nenhum está marcado. */
export function selectFeaturedPost(posts: readonly Post[]): Post | undefined {
  const ordered = selectAllPosts(posts);
  return ordered.find((post) => post.featured) ?? ordered[0];
}

export function findPostBySlug(
  posts: readonly Post[],
  slug: string,
): Post | undefined {
  return posts.find((post) => post.slug === slug);
}

/**
 * Posts relacionados: mesma categoria ou tags em comum, sem o post atual,
 * ordenados pela quantidade de pontos em comum e limitados a `limit`.
 */
export function selectRelatedPosts(
  posts: readonly Post[],
  slug: string,
  limit = 3,
): Post[] {
  const current = findPostBySlug(posts, slug);
  if (!current) {
    return [];
  }
  return posts
    .filter((post) => post.slug !== slug)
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

/**
 * Implementação do {@link PostRepository} sobre os posts gerados
 * de `content/posts/*.md` por `scripts/build-content.mjs`.
 */
@Injectable()
export class MarkdownPostRepository extends PostRepository {
  override getAll(): Post[] {
    return selectAllPosts(GENERATED_POSTS);
  }

  override getFeatured(): Post | undefined {
    return selectFeaturedPost(GENERATED_POSTS);
  }

  override getBySlug(slug: string): Post | undefined {
    return findPostBySlug(GENERATED_POSTS, slug);
  }

  override getRelated(slug: string, limit = 3): Post[] {
    return selectRelatedPosts(GENERATED_POSTS, slug, limit);
  }
}
