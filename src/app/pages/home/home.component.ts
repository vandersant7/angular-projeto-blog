import { Component } from '@angular/core';

import type { Post } from '../../content/post.model';
import { PostRepository } from '../../content/post-repository';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  /** Post em destaque (big-card), ou o mais recente. */
  readonly featured: Post | undefined;

  /** Demais posts publicados (small-cards), sem o destaque. */
  readonly others: Post[];

  constructor(posts: PostRepository) {
    this.featured = posts.getFeatured();
    this.others = posts
      .getAll()
      .filter((post) => post.slug !== this.featured?.slug);
  }
}
