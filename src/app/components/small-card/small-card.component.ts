import { Component, Input } from '@angular/core';

import type { Post } from '../../content/post.model';

@Component({
  selector: 'app-small-card',
  templateUrl: './small-card.component.html',
  styleUrl: './small-card.component.css',
})
export class SmallCardComponent {
  @Input({ required: true }) post!: Post;
}
