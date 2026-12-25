import {
  findPostBySlug,
  MarkdownPostRepository,
  selectAllPosts,
  selectFeaturedPost,
  selectRelatedPosts,
} from './markdown-post-repository';
import type { Post } from './post.model';

function makePost(overrides: Partial<Post>): Post {
  return {
    slug: 'post',
    title: 'Post',
    description: 'Descrição do post.',
    cover: 'assets/covers/capa.webp',
    coverAlt: 'Capa do post',
    author: 'evandro-santos',
    publishedAt: '2026-12-20',
    category: 'Angular',
    tags: ['angular'],
    featured: false,
    readingMinutes: 1,
    html: '<p>Corpo.</p>',
    ...overrides,
  };
}

describe('MarkdownPostRepository (funções de seleção)', () => {
  const posts: Post[] = [
    makePost({ slug: 'antigo', publishedAt: '2026-12-10' }),
    makePost({ slug: 'novo', publishedAt: '2026-12-22' }),
    makePost({ slug: 'meio', publishedAt: '2026-12-15' }),
  ];

  it('ordena os posts do mais recente para o mais antigo', () => {
    expect(selectAllPosts(posts).map((post) => post.slug)).toEqual([
      'novo',
      'meio',
      'antigo',
    ]);
  });

  it('retorna o post marcado como destaque', () => {
    const comDestaque = [
      makePost({ slug: 'novo', publishedAt: '2026-12-22' }),
      makePost({ slug: 'destaque', publishedAt: '2026-12-01', featured: true }),
    ];
    expect(selectFeaturedPost(comDestaque)?.slug).toBe('destaque');
  });

  it('sem destaque marcado, usa o post mais recente', () => {
    expect(selectFeaturedPost(posts)?.slug).toBe('novo');
    expect(selectFeaturedPost([])).toBeUndefined();
  });

  it('busca por slug e retorna undefined para slug inexistente', () => {
    expect(findPostBySlug(posts, 'meio')?.slug).toBe('meio');
    expect(findPostBySlug(posts, 'nao-existe')).toBeUndefined();
  });

  it('relacionados excluem o atual, priorizam pontos em comum e respeitam o limite', () => {
    const base: Post[] = [
      makePost({
        slug: 'atual',
        category: 'Angular',
        tags: ['angular', 'ssr'],
      }),
      makePost({
        slug: 'muito-relacionado',
        category: 'Angular',
        tags: ['angular', 'ssr'],
      }),
      makePost({
        slug: 'pouco-relacionado',
        category: 'Angular',
        tags: ['testes'],
      }),
      makePost({
        slug: 'sem-relacao',
        category: 'Cinema',
        tags: ['filmes'],
      }),
      makePost({
        slug: 'tambem-relacionado',
        category: 'Angular',
        tags: ['angular'],
      }),
    ];

    expect(selectRelatedPosts(base, 'atual').map((post) => post.slug)).toEqual([
      'muito-relacionado',
      'tambem-relacionado',
      'pouco-relacionado',
    ]);
    expect(selectRelatedPosts(base, 'atual', 1).map((post) => post.slug)).toEqual([
      'muito-relacionado',
    ]);
    expect(selectRelatedPosts(base, 'nao-existe')).toEqual([]);
  });

  it('repositório lê os posts gerados do Markdown', () => {
    const repository = new MarkdownPostRepository();
    const all = repository.getAll();
    expect(all.length).toBeGreaterThan(0);
    expect(repository.getBySlug(all[0].slug)?.slug).toBe(all[0].slug);
    expect(repository.getFeatured()).toBeDefined();
  });
});
