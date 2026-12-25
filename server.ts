import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine } from '@angular/ssr';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import AppServerModule from './src/main.server';
import { GENERATED_POSTS } from './src/app/content/posts.generated';

/** Slugs publicados, para responder 404 de verdade em slug inexistente. */
const POST_SLUGS = new Set(GENERATED_POSTS.map((post) => post.slug));

/** Verdadeiro só para a home e páginas de posts publicados. */
function isKnownRoute(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (path === '/') {
    return true;
  }
  const postMatch = /^\/posts\/([^/]+)$/.exec(path);
  if (postMatch) {
    try {
      return POST_SLUGS.has(decodeURIComponent(postMatch[1]));
    } catch {
      return false;
    }
  }
  return false;
}

// The Express app is exported so that it can be used by serverless Functions.
export function app(): express.Express {
  const server = express();
  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  const indexHtml = join(serverDistFolder, 'index.server.html');

  const commonEngine = new CommonEngine();

  server.disable('x-powered-by');
  server.set('view engine', 'html');
  server.set('views', browserDistFolder);

  // Headers de segurança básicos em todas as respostas.
  server.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });

  // Serve static files from /browser
  server.get(
    '*.*',
    express.static(browserDistFolder, {
      setHeaders: (res, filePath) => {
        if (/\.[a-f0-9]{8,}\.[^.]+$/i.test(filePath)) {
          // Arquivos com hash no nome nunca mudam de conteúdo.
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (/\.(?:xml|txt)$/i.test(filePath)) {
          // sitemap.xml e robots.txt acompanham os posts publicados.
          res.setHeader('Cache-Control', 'public, max-age=3600');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=86400');
        }
      },
    }),
  );

  // All regular routes use the Angular engine
  server.get('*', (req, res, next) => {
    const { protocol, originalUrl, baseUrl, headers } = req;

    commonEngine
      .render({
        bootstrap: AppServerModule,
        documentFilePath: indexHtml,
        url: `${protocol}://${headers.host}${originalUrl}`,
        publicPath: browserDistFolder,
        providers: [{ provide: APP_BASE_HREF, useValue: baseUrl }],
      })
      .then((html) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.status(isKnownRoute(req.path) ? 200 : 404).send(html);
      })
      .catch((err) => next(err));
  });

  return server;
}

function run(): void {
  const port = process.env['PORT'] || 4000;

  // Start up the Node server
  const server = app();
  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

run();
