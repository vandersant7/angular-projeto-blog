import { Component, OnInit } from '@angular/core';

import { SeoService } from '../../seo.service';

/** Página 404: slug inválido, rota antiga ou rota desconhecida. */
@Component({
  selector: 'app-not-found',
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.css',
})
export class NotFoundComponent implements OnInit {
  constructor(private seo: SeoService) {}

  ngOnInit(): void {
    this.seo.setNotFound();
  }
}
