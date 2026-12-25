import { Component, OnInit } from '@angular/core';

import type { Post } from '../../content/post.model';
import { PostRepository } from '../../content/post-repository';
import { SeoService } from '../../seo.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent implements OnInit {
  /** Post em destaque (big-card), ou o mais recente. */
  readonly featured: Post | undefined;

  /** Demais posts publicados (small-cards), sem o destaque. */
  readonly others: Post[];

  constructor(posts: PostRepository, private seo: SeoService) {
    this.featured = posts.getFeatured();
    this.others = posts
      .getAll()
      .filter((post) => post.slug !== this.featured?.slug);
  }

  ngOnInit(): void {
    this.seo.setHome();
  }
}
