/**
 * Um post do blog, já validado e convertido a partir do Markdown
 * em `content/posts/*.md` pelo pipeline `scripts/build-content.mjs`.
 */
export interface Post {
  slug: string;
  title: string;
  description: string;
  cover: string;
  coverAlt: string;
  author: string;
  publishedAt: string;
  updatedAt?: string;
  category: string;
  tags: string[];
  featured: boolean;
  readingMinutes: number;
  /** HTML sanitizado gerado do corpo Markdown no build. */
  html: string;
  /** Verdadeiro apenas no post temporário de exemplo. */
  example?: boolean;
}
