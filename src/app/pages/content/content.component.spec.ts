import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, RouterModule } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { SmallCardComponent } from '../../components/small-card/small-card.component';
import { PostRepository } from '../../content/post-repository';
import type { Post } from '../../content/post.model';
import { SeoService } from '../../seo.service';
import { NotFoundComponent } from '../not-found/not-found.component';
import { PostComponent } from './content.component';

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
    readingMinutes: 2,
    html: '<p>Corpo do post.</p>',
    ...overrides,
  };
}

describe('PostComponent', () => {
  const posts: Post[] = [
    makePost({ slug: 'primeiro', title: 'Primeiro post', html: '<p>Corpo um.</p>' }),
    makePost({ slug: 'segundo', title: 'Segundo post', html: '<p>Corpo dois.</p>' }),
  ];

  let fixture: ComponentFixture<PostComponent>;
  let paramMap: BehaviorSubject<ParamMap>;

  function setup(slug: string): void {
    paramMap = new BehaviorSubject(convertToParamMap({ slug }));

    TestBed.configureTestingModule({
      declarations: [PostComponent, SmallCardComponent, NotFoundComponent],
      imports: [RouterModule.forRoot([])],
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap } },
        {
          provide: PostRepository,
          useValue: {
            getAll: () => posts,
            getFeatured: () => posts[0],
            getBySlug: (value: string) => posts.find((post) => post.slug === value),
            getRelated: () => [],
          },
        },
        {
          provide: SeoService,
          useValue: jasmine.createSpyObj('SeoService', [
            'setPost',
            'setNotFound',
            'clearArticle',
          ]),
        },
      ],
    });

    fixture = TestBed.createComponent(PostComponent);
    fixture.detectChanges();
  }

  function text(): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  it('renderiza o post de um slug válido', () => {
    setup('primeiro');
    expect(text()).toContain('Primeiro post');
    expect(text()).toContain('Corpo um.');
    expect(text()).toContain('Evandro Santos');
  });

  it('mostra a página 404 para slug inválido, sem exceção', () => {
    setup('nao-existe');
    expect(text()).toContain('404');
    expect(text()).toContain('Página não encontrada');
  });

  it('atualiza a página ao trocar de slug sem recarregar', () => {
    setup('primeiro');
    expect(text()).toContain('Primeiro post');

    paramMap.next(convertToParamMap({ slug: 'segundo' }));
    fixture.detectChanges();

    expect(text()).toContain('Segundo post');
    expect(text()).toContain('Corpo dois.');
    expect(text()).not.toContain('Primeiro post');
  });
});
