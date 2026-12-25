import type { Post } from './post.model';

/**
 * Acesso aos posts publicados.
 *
 * Nesta etapa a implementação lê os posts gerados do Markdown no build.
 * Quando existir backend, troca-se a implementação sem tocar nos componentes.
 */
export abstract class PostRepository {
  /** Posts publicados, mais recentes primeiro. */
  abstract getAll(): Post[];

  /** Post em destaque, ou o mais recente quando nenhum está marcado. */
  abstract getFeatured(): Post | undefined;

  abstract getBySlug(slug: string): Post | undefined;

  /** Posts da mesma categoria ou com tags em comum, sem o post atual. */
  abstract getRelated(slug: string, limit?: number): Post[];
}
