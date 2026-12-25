import { Component, Input } from '@angular/core';

import type { Post } from '../../content/post.model';

@Component({
  selector: 'app-big-card',
  templateUrl: './big-card.component.html',
  styleUrl: './big-card.component.css',
})
export class BigCardComponent {
  @Input({ required: true }) post!: Post;
}
