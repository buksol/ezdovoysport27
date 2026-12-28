#!/usr/bin/env node
// Локальный статический сервер для сайта Центра ездового спорта Хабаровского края.
// Без зависимостей, Node 18+. Запуск из корня репозитория:
//   node .claude/skills/ezdovoysport27-site/scripts/serve.mjs [--port 8000]

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../..');
const HOST = '127.0.0.1';
const DEFAULT_PORT = 8000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function printHelp() {
  console.log(`Локальный сервер сайта (Node 18+, без зависимостей).

Использование:
  node .claude/skills/ezdovoysport27-site/scripts/serve.mjs [--port 8000]

Опции:
  -p, --port <число>   порт (по умолчанию 8000 или переменная окружения PORT)
  -h, --help           показать эту справку

Сервер слушает только 127.0.0.1 и отдаёт корень репозитория.
Несуществующие адреса возвращают 404.html со статусом 404.
Dot-файлы и папки (.git, .claude и т. п.) не отдаются.`);
}

function parseArgs(argv) {
  let port = process.env.PORT ? Number(process.env.PORT) : DEFAULT_PORT;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      printHelp();
      process.exit(0);
    } else if (arg === '-p' || arg === '--port') {
      const value = argv[i + 1];
      if (value === undefined) {
        console.error(`Не указано значение для ${arg}.`);
        process.exit(1);
      }
      port = Number(value);
      i += 1;
    } else if (arg.startsWith('--port=')) {
      port = Number(arg.slice('--port='.length));
    } else {
      console.error(`Неизвестный аргумент: ${arg}. Используйте --help.`);
      process.exit(1);
    }
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('Порт должен быть целым числом от 1 до 65535.');
    process.exit(1);
  }
  return { port };
}

function sendText(res, status, text) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

async function serveNotFound(res, method) {
  try {
    const body = await fsp.readFile(path.join(ROOT, '404.html'));
    res.writeHead(404, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': body.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(method === 'HEAD' ? undefined : body);
  } catch {
    sendText(res, 404, '404 — страница не найдена');
  }
}

function resolveRequestPath(rawUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(rawUrl, 'http://localhost').pathname);
  } catch {
    return null;
  }
  if (pathname.includes('\0')) return null;

  const segments = pathname.split('/').filter(Boolean);
  if (segments.some((segment) => segment.startsWith('.'))) return null;

  let relative = pathname;
  if (relative.endsWith('/')) relative += 'index.html';

  const normalized = path.posix.normalize(`/${relative.replace(/\\/g, '/')}`).replace(/^\/+/, '');
  if (normalized === '..' || normalized.startsWith('../')) return null;

  const filePath = path.resolve(ROOT, normalized);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) return null;
  return filePath;
}

const { port } = parseArgs(process.argv.slice(2));

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      sendText(res, 405, 'Метод не поддерживается');
      return;
    }

    const filePath = resolveRequestPath(req.url || '/');
    if (!filePath) {
      await serveNotFound(res, req.method);
      return;
    }

    let stat;
    try {
      stat = await fsp.stat(filePath);
    } catch {
      await serveNotFound(res, req.method);
      return;
    }

    if (stat.isDirectory()) {
      const indexPath = path.join(filePath, 'index.html');
      try {
        stat = await fsp.stat(indexPath);
        if (stat.isFile()) {
          return sendFile(res, req.method, indexPath, stat);
        }
      } catch {
        // ниже отдадим 404
      }
      await serveNotFound(res, req.method);
      return;
    }

    if (!stat.isFile()) {
      await serveNotFound(res, req.method);
      return;
    }

    sendFile(res, req.method, filePath, stat);
  } catch (error) {
    console.error('Ошибка обработки запроса:', error.message);
    if (!res.headersSent) sendText(res, 500, 'Внутренняя ошибка сервера');
    else res.end();
  }
});

function sendFile(res, method, filePath, stat) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  const stream = fs.createReadStream(filePath);
  stream.on('error', (error) => {
    console.error('Ошибка чтения файла:', error.message);
    res.destroy(error);
  });
  stream.pipe(res);
}

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Порт ${port} уже занят. Запустите с другим портом: --port ${port + 1}`);
  } else {
    console.error('Не удалось запустить сервер:', error.message);
  }
  process.exit(1);
});

server.listen(port, HOST, () => {
  console.log(`Локальный сервер сайта: http://localhost:${port}/`);
  console.log(`Корень: ${ROOT}`);
  console.log(`Служебные страницы: http://localhost:${port}/privacy.html, http://localhost:${port}/404.html`);
  console.log('Остановить: Ctrl+C');
});
