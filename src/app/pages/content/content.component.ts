import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PostRepository } from '../../content/post-repository';

@Component({
  selector: 'app-content',
  templateUrl: './content.component.html',
  styleUrl: './content.component.css',
})
export class ContentComponent implements OnInit {
  photoCover: string = '';
  contentTitle: string = '';
  contentDescription: string = '';

  constructor(
    private route: ActivatedRoute,
    private posts: PostRepository,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((value) =>
      this.setValuesToComponent(value.get('id')),
    );
  }

  setValuesToComponent(id: string | null) {
    // Slug inexistente (inclusive os ids numéricos antigos) não quebra a
    // página: os campos ficam vazios. A página 404 é a Etapa 3.
    const post = id ? this.posts.getBySlug(id) : undefined;

    this.contentTitle = post?.title ?? '';
    this.contentDescription = post?.description ?? '';
    this.photoCover = post?.cover ?? '';
  }
}
