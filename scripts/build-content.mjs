#!/usr/bin/env node
/**
 * Pipeline de conteúdo do blog.
 *
 * Fonte da verdade: arquivos Markdown em content/posts/*.md, com frontmatter.
 * Este script valida cada post, converte o corpo Markdown (GFM) para HTML
 * sanitizado e gera, fora do Git:
 *   - src/app/content/posts.generated.ts  (posts publicados, tipados)
 *   - routes.txt                          (rotas para prerender)
 *   - src/sitemap.xml e src/robots.txt
 *
 * A base das URLs do sitemap/robots vem da variável SITE_URL
 * (padrão: http://localhost:4000, para desenvolvimento local).
 * Em produção, defina SITE_URL com o domínio público do blog.
 *
 * Para os testes (tests/build-content.test.mjs), os diretórios podem ser
 * sobrescritos sem tocar no conteúdo real:
 *   CONTENT_POSTS_DIR   pasta dos arquivos .md (padrão: content/posts)
 *   CONTENT_OUTPUT_DIR  pasta das saídas geradas (padrão: caminhos do projeto)
 *   CONTENT_ASSETS_DIR  raiz onde a capa é procurada (padrão: src)
 *
 * Qualquer post inválido faz o script sair com erro e mensagem clara,
 * para o build falhar em vez de publicar conteúdo quebrado.
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import matter from 'gray-matter';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const postsDir = process.env.CONTENT_POSTS_DIR
  ? resolve(process.env.CONTENT_POSTS_DIR)
  : join(rootDir, 'content', 'posts');
const assetsDir = process.env.CONTENT_ASSETS_DIR
  ? resolve(process.env.CONTENT_ASSETS_DIR)
  : join(rootDir, 'src');
const outputDir = process.env.CONTENT_OUTPUT_DIR
  ? resolve(process.env.CONTENT_OUTPUT_DIR)
  : null;
const generatedTsPath = outputDir
  ? join(outputDir, 'posts.generated.ts')
  : join(rootDir, 'src', 'app', 'content', 'posts.generated.ts');
const routesPath = outputDir ? join(outputDir, 'routes.txt') : join(rootDir, 'routes.txt');
const sitemapPath = outputDir ? join(outputDir, 'sitemap.xml') : join(rootDir, 'src', 'sitemap.xml');
const robotsPath = outputDir ? join(outputDir, 'robots.txt') : join(rootDir, 'src', 'robots.txt');

const siteUrl = (process.env.SITE_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

const REQUIRED_FIELDS = [
  'title',
  'slug',
  'description',
  'cover',
  'coverAlt',
  'author',
  'publishedAt',
  'category',
  'tags',
  'featured',
  'draft',
];
const OPTIONAL_FIELDS = ['updatedAt', 'example'];
const ALLOWED_FIELDS = new Set([...REQUIRED_FIELDS, ...OPTIONAL_FIELDS]);
const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COVER_PATH = /^assets\/covers\/[A-Za-z0-9._/-]+\.(?:webp|png|jpe?g|avif)$/;

/** Adiciona rel="noopener noreferrer" a links externos no HTML gerado. */
function rehypeExternalLinks() {
  return (tree) => {
    const walk = (node) => {
      if (node.type === 'element' && node.tagName === 'a') {
        const href = node.properties?.href;
        if (typeof href === 'string' && /^https?:\/\//i.test(href)) {
          node.properties.rel = ['noopener', 'noreferrer'];
        }
      }
      for (const child of node.children ?? []) {
        walk(child);
      }
    };
    walk(tree);
  };
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize)
  .use(rehypeExternalLinks)
  .use(rehypeStringify);

function normalizeDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    const [year, month, day] = value.trim().split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    ) {
      return value.trim();
    }
  }
  return null;
}

function validatePost(fileName, data, body, errors) {
  const fail = (message) => errors.push(`${fileName}: ${message}`);

  for (const field of Object.keys(data)) {
    if (!ALLOWED_FIELDS.has(field)) {
      fail(`campo desconhecido no frontmatter: "${field}"`);
    }
  }
  for (const field of REQUIRED_FIELDS) {
    if (data[field] === undefined || data[field] === null) {
      fail(`campo obrigatório ausente: "${field}"`);
    }
  }

  const stringFields = ['title', 'slug', 'description', 'cover', 'coverAlt', 'author', 'category'];
  for (const field of stringFields) {
    if (data[field] !== undefined && (typeof data[field] !== 'string' || data[field].trim() === '')) {
      fail(`"${field}" deve ser um texto não vazio`);
    }
  }

  if (typeof data.slug === 'string' && !KEBAB_CASE.test(data.slug)) {
    fail(`"slug" fora do padrão kebab-case: "${data.slug}"`);
  }
  if (typeof data.author === 'string' && !KEBAB_CASE.test(data.author)) {
    fail(`"author" deve ser um identificador kebab-case: "${data.author}"`);
  }
  if (typeof data.description === 'string' && /lorem\s+ipsum/i.test(data.description)) {
    fail('"description" não pode ser Lorem ipsum');
  }

  if (typeof data.cover === 'string' && data.cover.trim() !== '') {
    if (!COVER_PATH.test(data.cover) || data.cover.includes('..')) {
      fail(`"cover" deve ser caminho local assets/covers/... (sem hotlink): "${data.cover}"`);
    } else if (!existsSync(join(assetsDir, data.cover))) {
      fail(`capa não encontrada: ${data.cover}`);
    }
  }

  if (data.tags !== undefined) {
    if (
      !Array.isArray(data.tags) ||
      data.tags.length === 0 ||
      data.tags.some((tag) => typeof tag !== 'string' || tag.trim() === '')
    ) {
      fail('"tags" deve ser uma lista não vazia de textos');
    }
  }

  for (const field of ['featured', 'draft', 'example']) {
    if (data[field] !== undefined && typeof data[field] !== 'boolean') {
      fail(`"${field}" deve ser true ou false`);
    }
  }

  const publishedAt = data.publishedAt === undefined ? null : normalizeDate(data.publishedAt);
  if (data.publishedAt !== undefined && publishedAt === null) {
    fail(`"publishedAt" deve ser uma data válida yyyy-mm-dd: "${data.publishedAt}"`);
  }
  let updatedAt = null;
  if (data.updatedAt !== undefined) {
    updatedAt = normalizeDate(data.updatedAt);
    if (updatedAt === null) {
      fail(`"updatedAt" deve ser uma data válida yyyy-mm-dd: "${data.updatedAt}"`);
    } else if (publishedAt !== null && updatedAt < publishedAt) {
      fail('"updatedAt" não pode ser anterior a "publishedAt"');
    }
  }

  if (body.trim() === '') {
    fail('corpo do post vazio');
  } else if (/lorem\s+ipsum/i.test(body)) {
    fail('corpo do post não pode ser Lorem ipsum');
  }

  return { publishedAt, updatedAt };
}

function readingMinutes(body) {
  const words = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`[\]()!-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

async function main() {
  try {
    new URL(siteUrl);
  } catch {
    console.error(`[content] SITE_URL inválida: "${siteUrl}"`);
    process.exit(1);
  }

  await mkdir(postsDir, { recursive: true });
  const fileNames = (await readdir(postsDir)).filter((name) => name.endsWith('.md')).sort();

  const errors = [];
  const posts = [];
  const slugOwners = new Map();

  for (const fileName of fileNames) {
    const raw = await readFile(join(postsDir, fileName), 'utf8');
    let parsed;
    try {
      parsed = matter(raw);
    } catch (error) {
      errors.push(`${fileName}: frontmatter inválido (${error.message})`);
      continue;
    }

    const { data, content: body } = parsed;
    const { publishedAt, updatedAt } = validatePost(fileName, data, body, errors);

    if (typeof data.slug === 'string') {
      const owner = slugOwners.get(data.slug);
      if (owner) {
        errors.push(`${fileName}: slug duplicado "${data.slug}" (já usado em ${owner})`);
      } else {
        slugOwners.set(data.slug, fileName);
      }
    }

    posts.push({ fileName, data, body, publishedAt, updatedAt });
  }

  const published = posts.filter((post) => post.data.draft === false);
  const featured = published.filter((post) => post.data.featured === true);
  if (featured.length > 1) {
    errors.push(
      `mais de um post publicado com featured: true (${featured.map((p) => p.fileName).join(', ')})`,
    );
  }

  if (errors.length > 0) {
    console.error('[content] Posts inválidos, build interrompido:');
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  const generatedPosts = [];
  for (const post of published) {
    const html = String(await processor.process(post.body)).trim();
    const generated = {
      slug: post.data.slug,
      title: post.data.title.trim(),
      description: post.data.description.trim(),
      cover: post.data.cover,
      coverAlt: post.data.coverAlt.trim(),
      author: post.data.author,
      publishedAt: post.publishedAt,
      ...(post.updatedAt ? { updatedAt: post.updatedAt } : {}),
      category: post.data.category.trim(),
      tags: post.data.tags.map((tag) => tag.trim()),
      featured: post.data.featured,
      readingMinutes: readingMinutes(post.body),
      html,
      ...(post.data.example === true ? { example: true } : {}),
    };
    generatedPosts.push(generated);
  }
  generatedPosts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const generatedTs = `// Arquivo gerado por scripts/build-content.mjs a partir de content/posts/*.md.
// Não edite manualmente: altere o Markdown e rode \`npm run content:build\`.
import type { Post } from './post.model';

export const GENERATED_POSTS: Post[] = ${JSON.stringify(generatedPosts, null, 2)};
`;

  const routes = ['/', ...generatedPosts.map((post) => `/posts/${post.slug}`), '/404'];

  const sitemapEntries = [
    { loc: `${siteUrl}/`, lastmod: generatedPosts[0]?.publishedAt },
    ...generatedPosts.map((post) => ({
      loc: `${siteUrl}/posts/${post.slug}`,
      lastmod: post.updatedAt ?? post.publishedAt,
    })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (entry) =>
      `  <url><loc>${escapeXml(entry.loc)}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''}</url>`,
  )
  .join('\n')}
</urlset>
`;

  const robots = `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;

  await mkdir(dirname(generatedTsPath), { recursive: true });
  await mkdir(dirname(routesPath), { recursive: true });
  await mkdir(dirname(sitemapPath), { recursive: true });
  await writeFile(generatedTsPath, generatedTs, 'utf8');
  await writeFile(routesPath, `${routes.join('\n')}\n`, 'utf8');
  await writeFile(sitemapPath, sitemap, 'utf8');
  await writeFile(robotsPath, robots, 'utf8');

  console.log(
    `[content] ${generatedPosts.length} post(s) publicado(s) gerado(s) de ${fileNames.length} arquivo(s) Markdown.`,
  );
}

main().catch((error) => {
  console.error(`[content] Falha inesperada: ${error.stack ?? error.message}`);
  process.exit(1);
});
