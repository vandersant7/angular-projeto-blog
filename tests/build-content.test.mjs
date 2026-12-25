// Testes do pipeline de conteúdo (scripts/build-content.mjs).
//
// Cada caso roda o script como processo filho, com fixtures temporárias
// apontadas pelas variáveis CONTENT_POSTS_DIR, CONTENT_OUTPUT_DIR e
// CONTENT_ASSETS_DIR — o conteúdo real do blog nunca é tocado.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const scriptPath = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'scripts',
  'build-content.mjs',
);

function postMarkdown(overrides = {}, body = 'Corpo do post de teste.') {
  const fields = {
    title: 'Post de teste',
    slug: 'post-de-teste',
    description: 'Descrição real do post de teste.',
    cover: 'assets/covers/capa.webp',
    coverAlt: 'Capa do post de teste',
    author: 'evandro-santos',
    publishedAt: '2026-12-20',
    category: 'Testes',
    tags: ['angular', 'markdown'],
    featured: false,
    draft: false,
    ...overrides,
  };
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return `---\n${lines.join('\n')}\n---\n\n${body}\n`;
}

async function runPipeline(t, files) {
  const base = await mkdtemp(join(tmpdir(), 'blog-content-test-'));
  t.after(() => rm(base, { recursive: true, force: true }));

  const postsDir = join(base, 'posts');
  const outputDir = join(base, 'out');
  const assetsDir = join(base, 'src');
  await mkdir(postsDir, { recursive: true });
  await mkdir(join(assetsDir, 'assets', 'covers'), { recursive: true });
  await writeFile(join(assetsDir, 'assets', 'covers', 'capa.webp'), 'fake');

  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(postsDir, name), content, 'utf8');
  }

  const result = spawnSync(process.execPath, [scriptPath], {
    encoding: 'utf8',
    env: {
      ...process.env,
      CONTENT_POSTS_DIR: postsDir,
      CONTENT_OUTPUT_DIR: outputDir,
      CONTENT_ASSETS_DIR: assetsDir,
      SITE_URL: 'https://blog.exemplo.com',
    },
  });

  const readOutput = async (name) => readFile(join(outputDir, name), 'utf8');
  return { result, readOutput };
}

test('post válido gera saída ordenada, sem rascunho e com HTML sanitizado', async (t) => {
  const { result, readOutput } = await runPipeline(t, {
    'antigo.md': postMarkdown({
      slug: 'post-antigo',
      title: 'Post antigo',
      publishedAt: '2026-12-10',
    }),
    'novo.md': postMarkdown(
      {
        slug: 'post-novo',
        title: 'Post novo',
        publishedAt: '2026-12-22',
        featured: true,
      },
      'Texto com <script>alert(1)</script> e ' +
        '<img src="x" onerror="alert(2)"> e ' +
        '[link externo](https://example.com) e [interno](/posts/post-antigo).',
    ),
    'rascunho.md': postMarkdown({
      slug: 'post-rascunho',
      title: 'Rascunho',
      publishedAt: '2026-12-23',
      featured: true,
      draft: true,
    }),
  });

  assert.equal(result.status, 0, result.stderr);

  const generated = await readOutput('posts.generated.ts');
  const novoIndex = generated.indexOf('"slug": "post-novo"');
  const antigoIndex = generated.indexOf('"slug": "post-antigo"');
  assert.ok(novoIndex >= 0 && antigoIndex > novoIndex, 'mais recente primeiro');
  assert.ok(!generated.includes('post-rascunho'), 'rascunho fora da saída');
  assert.ok(!generated.includes('<script'), 'script removido');
  assert.ok(!generated.includes('onerror'), 'atributo de evento removido');
  assert.ok(
    generated.includes('rel=\\"noopener noreferrer\\"') ||
      generated.includes('rel="noopener noreferrer"'),
    'link externo com rel de proteção',
  );

  const routes = await readOutput('routes.txt');
  assert.equal(routes, '/\n/posts/post-novo\n/posts/post-antigo\n/404\n');

  const sitemap = await readOutput('sitemap.xml');
  assert.ok(sitemap.includes('https://blog.exemplo.com/posts/post-novo'));
  assert.ok(!sitemap.includes('post-rascunho'));
});

test('slug duplicado falha com mensagem clara', async (t) => {
  const { result } = await runPipeline(t, {
    'um.md': postMarkdown({ slug: 'mesmo-slug' }),
    'dois.md': postMarkdown({ slug: 'mesmo-slug', title: 'Outro post' }),
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /slug duplicado "mesmo-slug"/);
});

test('campo obrigatório ausente falha com mensagem clara', async (t) => {
  const { result } = await runPipeline(t, {
    'sem-descricao.md': postMarkdown({ description: undefined }),
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /campo obrigatório ausente: "description"/);
});

test('dois posts publicados em destaque falham', async (t) => {
  const { result } = await runPipeline(t, {
    'um.md': postMarkdown({ slug: 'destaque-um', featured: true }),
    'dois.md': postMarkdown({
      slug: 'destaque-dois',
      title: 'Outro destaque',
      featured: true,
    }),
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /mais de um post publicado com featured: true/);
});

test('capa inexistente falha com mensagem clara', async (t) => {
  const { result } = await runPipeline(t, {
    'sem-capa.md': postMarkdown({ cover: 'assets/covers/nao-existe.webp' }),
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /capa não encontrada: assets\/covers\/nao-existe\.webp/);
});
