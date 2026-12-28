#!/usr/bin/env node
// Статическая проверка сайта Центра ездового спорта Хабаровского края.
// Без зависимостей (Node 18+), без сетевых запросов. Запуск из корня репозитория:
//   node .claude/skills/ezdovoysport27-site/scripts/check.mjs
// Код возврата: 0 — ошибок нет, 1 — найдены ошибки.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../..');
const DOMAIN = 'https://xn--27-dlchemq2bbbknkr.xn--p1ai';
const PAGES = ['index.html', '404.html', 'privacy.html'];
const SKILL_PREFIX = '.claude/skills/ezdovoysport27-site/';

let okCount = 0;
let errorCount = 0;
let warnCount = 0;

function report(status, title, details = []) {
  const label = status === 'ok' ? 'OK  ' : status === 'fail' ? 'FAIL' : 'WARN';
  console.log(`[${label}] ${title}`);
  const shown = details.slice(0, 30);
  for (const detail of shown) console.log(`  - ${detail}`);
  if (details.length > shown.length) console.log(`  ... и ещё ${details.length - shown.length}`);
  if (status === 'ok') okCount += 1;
  else if (status === 'fail') errorCount += 1;
  else warnCount += 1;
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/^\uFEFF/, '');
}

function tryRead(rel) {
  try {
    return read(rel);
  } catch {
    return null;
  }
}

function isFile(rel) {
  try {
    return fs.statSync(path.join(ROOT, rel)).isFile();
  } catch {
    return false;
  }
}

function isPath(rel) {
  try {
    fs.statSync(path.join(ROOT, rel));
    return true;
  } catch {
    return false;
  }
}

function shorten(value, max = 90) {
  const text = String(value).replace(/\s+/g, ' ');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  laquo: '«', raquo: '»', mdash: '—', ndash: '–', times: '×', hellip: '…',
};

function decodeEntities(text) {
  return text.replace(/&(?:#(\d+)|#x([0-9a-fA-F]+)|([a-zA-Z][a-zA-Z0-9]+));/g, (match, dec, hex, name) => {
    if (dec) {
      try { return String.fromCodePoint(Number(dec)); } catch { return match; }
    }
    if (hex) {
      try { return String.fromCodePoint(parseInt(hex, 16)); } catch { return match; }
    }
    return NAMED_ENTITIES[name.toLowerCase()] ?? match;
  });
}

function cleanText(html) {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(?:p|div|li|summary|details)>/gi, ' ')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeDecode(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

function parseAttributes(tag) {
  const attrs = {};
  const re = /\b([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for (const match of tag.matchAll(re)) {
    const name = match[1].toLowerCase();
    if (!(name in attrs)) attrs[name] = decodeEntities(match[2] ?? match[3] ?? '');
  }
  return attrs;
}

function resolveLocalRef(fromFile, rawRef, { dirToIndex = false } = {}) {
  const ref = String(rawRef).trim();
  if (!ref || ref.startsWith('#')) return null;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)) return null;
  const clean = ref.split(/[?#]/)[0];
  if (!clean) return null;
  const decoded = safeDecode(clean);
  let rel;
  if (decoded.startsWith('/')) rel = decoded.replace(/^\/+/, '');
  else rel = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), decoded));
  if (rel === '.' || rel === '') rel = '';
  if (rel.endsWith('/')) {
    if (dirToIndex) rel += 'index.html';
  } else if (dirToIndex && (rel === '' || rel === '.')) {
    rel = 'index.html';
  }
  if (rel === '' && dirToIndex) rel = 'index.html';
  return rel;
}

function checkReferencedFile(rel, origin, errors, { allowDir = false } = {}) {
  if (rel === '' || rel === '..' || rel.startsWith('../')) {
    errors.push(`${origin}: некорректный путь "${shorten(rel)}"`);
    return;
  }
  const full = path.join(ROOT, rel);
  let stat;
  try {
    stat = fs.statSync(full);
  } catch {
    errors.push(`${origin}: файл не найден — ${rel}`);
    return;
  }
  if (!allowDir && !stat.isFile()) {
    errors.push(`${origin}: это не файл — ${rel}`);
    return;
  }
  if (trackedSet && stat.isFile() && !trackedSet.has(rel)) {
    errors.push(`${origin}: файл есть локально, но не отслеживается git — ${rel}`);
  }
}

// ---------- Git: список отслеживаемых файлов ----------
let trackedSet = null;
try {
  const out = execFileSync('git', ['ls-files', '-z'], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 20 * 1024 * 1024,
  });
  trackedSet = new Set(out.split('\0').filter(Boolean));
} catch {
  trackedSet = null;
}

console.log('Проверка проекта ezdovoysport27\n');

// ---------- 1. Обязательные файлы ----------
const REQUIRED_FILES = [
  'index.html', '404.html', 'privacy.html',
  'robots.txt', 'sitemap.xml', 'manifest.json',
  'css/styles.css', 'css/fonts.css',
  'css/fonts/golostext-cyrillic.woff2', 'css/fonts/golostext-latin.woff2',
  'css/fonts/oswald-cyrillic.woff2', 'css/fonts/oswald-latin.woff2',
  'js/main.js',
  'favicon.ico', 'favicon-32.png', 'favicon-192.png', 'apple-touch-icon.png', 'icon-512.png',
  'logo/ceskh-logo-96.png', 'logo/ceskh-logo-192.png', 'logo/ceskh-logo-256.png', 'logo/ceskh-logo-512.png',
  'images/web/og-cover.jpg', 'images/web/hero-1280.avif',
  `${SKILL_PREFIX}SKILL.md`,
  `${SKILL_PREFIX}references/project-map.md`,
  `${SKILL_PREFIX}references/checks.md`,
  `${SKILL_PREFIX}references/publish.md`,
  `${SKILL_PREFIX}scripts/serve.mjs`,
  `${SKILL_PREFIX}scripts/check.mjs`,
];
{
  const missing = REQUIRED_FILES.filter((rel) => !isFile(rel));
  if (missing.length) report('fail', 'Обязательные файлы', missing.map((rel) => `нет файла: ${rel}`));
  else report('ok', `Обязательные файлы: все ${REQUIRED_FILES.length} на месте`);
}

// ---------- 2. HTML: базовая разметка, id, ссылки, якоря ----------
const htmlByFile = {};
const idsByFile = {};
const baseIssues = [];
const refIssues = [];

for (const page of PAGES) {
  const html = tryRead(page);
  if (html === null) continue;
  htmlByFile[page] = html;

  if (!/<html\b[^>]*\blang\s*=\s*["']ru["']/i.test(html)) baseIssues.push(`${page}: у <html> нет lang="ru"`);
  if (!/<meta\b[^>]*\bcharset\s*=\s*["']?utf-8["']?/i.test(html)) baseIssues.push(`${page}: нет <meta charset="utf-8">`);
  if (!/<meta\b[^>]*\bname\s*=\s*["']viewport["']/i.test(html)) baseIssues.push(`${page}: нет meta viewport`);
  const h1Count = (html.match(/<h1(?:\s|>)/gi) || []).length;
  if (h1Count !== 1) baseIssues.push(`${page}: тегов <h1> — ${h1Count}, ожидается ровно 1`);

  const idCounts = new Map();
  for (const match of html.matchAll(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const id = decodeEntities(match[1] ?? match[2] ?? '');
    if (!id) continue;
    idCounts.set(id, (idCounts.get(id) || 0) + 1);
  }
  idsByFile[page] = new Set(idCounts.keys());
  for (const [id, count] of idCounts) {
    if (count > 1) refIssues.push(`${page}: дублируется id="${id}" (${count} раза)`);
  }

  for (const tagMatch of html.matchAll(/<[a-zA-Z][^>]*>/g)) {
    const attrs = parseAttributes(tagMatch[0]);
    for (const name of ['src', 'href', 'srcset', 'data-full', 'poster']) {
      if (!(name in attrs)) continue;
      const value = attrs[name].trim();
      if (!value) continue;

      if (name === 'href' && value.startsWith('#')) {
        const id = safeDecode(value.slice(1));
        if (id && !idsByFile[page].has(id)) {
          refIssues.push(`${page}: ссылка href="${shorten(value, 50)}" — нет элемента с id="${id}"`);
        }
        continue;
      }

      const refs = name === 'srcset'
        ? value.split(',').map((part) => part.trim().split(/\s+/)[0]).filter(Boolean)
        : [value];
      for (const ref of refs) {
        if (ref.startsWith('#')) continue;
        const rel = resolveLocalRef(page, ref, { dirToIndex: true });
        if (rel === null) continue;
        checkReferencedFile(rel, `${page}: ${name}="${shorten(ref, 70)}"`, refIssues);
      }
    }
  }
}

if (baseIssues.length) report('fail', 'HTML: lang, charset, viewport, один <h1>', baseIssues);
else report('ok', 'HTML: lang="ru", charset, viewport и один <h1> на всех страницах');

// ---------- 3. CSS: локальные url() ----------
const cssIssues = [];
let cssRefCount = 0;
for (const cssFile of ['css/fonts.css', 'css/styles.css']) {
  const css = tryRead(cssFile);
  if (css === null) continue;
  const re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]+))\s*\)/g;
  for (const match of css.matchAll(re)) {
    const ref = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    if (!ref) continue;
    const rel = resolveLocalRef(cssFile, ref, { dirToIndex: false });
    if (rel === null || rel === '') continue;
    cssRefCount += 1;
    checkReferencedFile(rel, `${cssFile}: url(${shorten(ref, 60)})`, cssIssues);
  }
}
if (cssIssues.length) report('fail', 'CSS: локальные url()', cssIssues);
else report('ok', `CSS: локальные url() проверены (${cssRefCount})`);

if (refIssues.length) report('fail', 'HTML: id, якоря и локальные ссылки/ассеты', refIssues);
else report('ok', 'HTML: id, якоря и локальные ссылки/ассеты корректны');

// ---------- 4. JS → HTML ----------
{
  const js = tryRead('js/main.js');
  const jqueryIds = js
    ? [...new Set([...js.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]))]
    : [];
  const indexIds = idsByFile['index.html'] || new Set();
  const missing = jqueryIds.filter((id) => !indexIds.has(id));
  if (!js) report('fail', 'JS → HTML: не удалось прочитать js/main.js', ['js/main.js отсутствует']);
  else if (missing.length) report('fail', 'JS → HTML: не все id из js/main.js есть в index.html', missing.map((id) => `нет id="${id}"`));
  else report('ok', `JS → HTML: все ${jqueryIds.length} id из js/main.js найдены в index.html`);
}

// ---------- 5. JSON-LD и FAQ ----------
{
  const html = htmlByFile['index.html'] || '';
  const issues = [];
  const blocks = [...html.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const entities = [];
  if (!blocks.length) issues.push('в index.html не найден JSON-LD');
  for (const block of blocks) {
    try {
      const parsed = JSON.parse(block[1].trim());
      if (Array.isArray(parsed['@graph'])) entities.push(...parsed['@graph']);
      else entities.push(parsed);
    } catch (error) {
      issues.push(`JSON-LD не парсится: ${error.message}`);
    }
  }

  const isType = (entity, type) => Array.isArray(entity['@type'])
    ? entity['@type'].includes(type)
    : entity['@type'] === type;
  const faqEntity = entities.find((entity) => isType(entity, 'FAQPage'));

  const accordion = html.match(/<div\b[^>]*class\s*=\s*["'][^"']*\baccordion\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  const visible = [];
  if (!accordion) {
    issues.push('не найден блок .accordion');
  } else {
    for (const match of accordion[1].matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)) {
      const body = match[1];
      const summary = body.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i);
      visible.push({
        q: summary ? cleanText(summary[1]) : '',
        a: cleanText(summary ? body.replace(summary[0], '') : body),
      });
    }
  }

  if (!faqEntity) issues.push('в JSON-LD нет сущности FAQPage');
  else {
    const schema = (faqEntity.mainEntity || []).map((item) => ({
      q: cleanText(item.name || ''),
      a: cleanText(item.acceptedAnswer?.text || ''),
    }));
    if (schema.length !== visible.length) {
      issues.push(`FAQ: видимых вопросов ${visible.length}, в JSON-LD — ${schema.length}`);
    }
    const total = Math.max(schema.length, visible.length);
    for (let i = 0; i < total; i += 1) {
      const v = visible[i];
      const s = schema[i];
      if (!v || !s) continue;
      if (v.q !== s.q) {
        issues.push(`FAQ вопрос ${i + 1}: видимый «${shorten(v.q, 60)}» ≠ JSON-LD «${shorten(s.q, 60)}»`);
      } else if (v.a !== s.a) {
        issues.push(`FAQ ответ ${i + 1}: видимый «${shorten(v.a, 60)}» ≠ JSON-LD «${shorten(s.a, 60)}»`);
      }
    }
  }

  if (issues.length) report('fail', 'JSON-LD и FAQ', issues);
  else report('ok', `JSON-LD и FAQ: ${entities.length} сущности, ${visible.length} вопросов совпадают дословно`);
}

// ---------- 6. manifest.json ----------
{
  const issues = [];
  const manifestRaw = tryRead('manifest.json');
  let iconCount = 0;
  if (manifestRaw === null) issues.push('manifest.json отсутствует');
  else {
    try {
      const manifest = JSON.parse(manifestRaw);
      for (const icon of manifest.icons || []) {
        if (!icon || !icon.src) continue;
        iconCount += 1;
        const rel = resolveLocalRef('manifest.json', icon.src, { dirToIndex: true });
        if (rel === null) issues.push(`иконка ${shorten(icon.src, 50)}: ожидается локальный путь`);
        else checkReferencedFile(rel, `manifest.json: icons.src="${shorten(icon.src, 50)}"`, issues);
      }
      if (!iconCount) issues.push('в manifest.json нет icons');
    } catch (error) {
      issues.push(`manifest.json не парсится: ${error.message}`);
    }
  }
  if (issues.length) report('fail', 'manifest.json', issues);
  else report('ok', `manifest.json: валидный JSON, иконок — ${iconCount}`);
}

// ---------- 7. sitemap.xml и robots.txt ----------
{
  const issues = [];
  const sitemap = tryRead('sitemap.xml');
  let urlCount = 0;
  if (sitemap === null) issues.push('sitemap.xml отсутствует');
  else {
    for (const match of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
      const block = match[1];
      const loc = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/)?.[1];
      if (!loc) {
        issues.push('блок <url> без <loc>');
        continue;
      }
      urlCount += 1;
      let url;
      try {
        url = new URL(loc);
      } catch {
        issues.push(`некорректный URL: ${shorten(loc, 70)}`);
        continue;
      }
      if (url.origin !== DOMAIN) issues.push(`${shorten(loc, 70)}: домен не совпадает с ${DOMAIN}`);
      const clean = url.pathname.replace(/^\/+/, '') || 'index.html';
      if (!isFile(clean)) issues.push(`${shorten(loc, 70)}: файл ${clean} не найден`);
      else if (trackedSet && !trackedSet.has(clean)) issues.push(`${shorten(loc, 70)}: файл ${clean} не отслеживается git`);
      const lastmod = block.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/)?.[1];
      if (!lastmod) issues.push(`${shorten(loc, 70)}: нет <lastmod>`);
      else if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod) || Number.isNaN(Date.parse(`${lastmod}T00:00:00Z`))) {
        issues.push(`${shorten(loc, 70)}: некорректный lastmod "${lastmod}"`);
      }
    }
    if (!urlCount) issues.push('в sitemap.xml нет ни одного <url>');
  }

  const robots = tryRead('robots.txt');
  const expectedSitemap = `${DOMAIN}/sitemap.xml`;
  if (robots === null) issues.push('robots.txt отсутствует');
  else {
    if (!/^User-agent:\s*\*/mi.test(robots)) issues.push('robots.txt: нет User-agent: *');
    if (!/^Allow:\s*\/\s*$/mi.test(robots)) issues.push('robots.txt: нет Allow: /');
    const sm = robots.match(/^Sitemap:\s*(\S+)\s*$/mi)?.[1];
    if (!sm) issues.push(`robots.txt: нет строки Sitemap: ${expectedSitemap}`);
    else if (sm !== expectedSitemap) issues.push(`robots.txt: Sitemap ${sm} ≠ ${expectedSitemap}`);
  }

  if (issues.length) report('fail', 'sitemap.xml и robots.txt', issues);
  else report('ok', `sitemap.xml и robots.txt: URL — ${urlCount}, домен и Sitemap совпадают`);
}

// ---------- 8. README: ссылки, картинки, оглавление ----------
{
  const issues = [];
  const md = tryRead('README.md');
  if (md === null) {
    issues.push('README.md отсутствует');
  } else {
    // Убираем содержимое fenced-блоков, чтобы не считать примеры кода за разметку.
    const lines = md.split(/\r?\n/);
    let inFence = false;
    const visibleLines = lines.map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return '';
      }
      return inFence ? '' : line;
    });
    const text = visibleLines.join('\n');

    const slugifyHeading = (raw) => raw
      .replace(/<[^>]*>/g, '')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/[*_~]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .trim()
      .replace(/\s+/g, '-');

    const slugs = new Set();
    for (const match of text.matchAll(/^#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*$/gm)) {
      slugs.add(slugifyHeading(match[1]));
    }

    const checkReadmeRef = (rawRef, origin, { image = false } = {}) => {
      const ref = rawRef.trim();
      if (!ref) return;
      if (ref.startsWith('#')) {
        const anchor = safeDecode(ref.slice(1));
        if (!slugs.has(anchor)) issues.push(`${origin}: якорь ${ref} не найден среди заголовков README`);
        return;
      }
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)) return;
      const rel = resolveLocalRef('README.md', ref, { dirToIndex: false });
      if (rel === null) return;
      if (rel === '' || rel === '..' || rel.startsWith('../')) {
        issues.push(`${origin}: некорректный путь "${shorten(ref, 60)}"`);
        return;
      }
      const full = path.join(ROOT, rel);
      let stat;
      try {
        stat = fs.statSync(full);
      } catch {
        issues.push(`${origin}: ${image ? 'картинка' : 'ссылка'} не найдена — ${rel}`);
        return;
      }
      if (stat.isDirectory()) return;
      if (!stat.isFile()) {
        issues.push(`${origin}: не файл и не папка — ${rel}`);
        return;
      }
      if (trackedSet && !trackedSet.has(rel)) {
        issues.push(`${origin}: файл есть локально, но не отслеживается git — ${rel}`);
      }
    };

    let linkCount = 0;
    for (const match of text.matchAll(/!?\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const isImage = match[0].startsWith('!');
      linkCount += 1;
      checkReadmeRef(match[2], `README.md: ${isImage ? '![' : '['}${shorten(match[1], 30)}]`, { image: isImage });
    }
    for (const match of text.matchAll(/<img\b[^>]*\bsrc\s*=\s*"([^"]+)"/gi)) {
      linkCount += 1;
      checkReadmeRef(match[1], `README.md: <img src="${shorten(match[1], 50)}">`, { image: true });
    }
    if (!linkCount) issues.push('в README.md не найдено ссылок/картинок для проверки');
  }
  if (issues.length) report('fail', 'README: локальные ссылки, картинки и якоря', issues);
  else report('ok', 'README: локальные ссылки, картинки и якоря оглавления корректны');
}

// ---------- 9. Публичные тексты: [уточнить] ----------
{
  const PUBLIC_TEXT_FILES = [
    'index.html', '404.html', 'privacy.html', 'README.md',
    'deploy/README.md', 'deploy/nginx.conf', 'robots.txt', 'sitemap.xml', 'manifest.json',
    'js/main.js', 'css/styles.css', 'css/fonts.css',
  ];
  const issues = [];
  for (const rel of PUBLIC_TEXT_FILES) {
    const text = tryRead(rel);
    if (text === null) continue;
    text.split(/\r?\n/).forEach((line, index) => {
      if (/\[уточнить\]/i.test(line)) issues.push(`${rel}:${index + 1}: публичная пометка [уточнить]`);
    });
  }
  if (issues.length) report('fail', 'Публичные тексты: нет пометок [уточнить]', issues);
  else report('ok', 'Публичные тексты: пометок [уточнить] нет');
}

// ---------- 10. Аналитика и политика ----------
{
  const allPages = PAGES.map((page) => htmlByFile[page] || '').join('\n');
  const analyticsRe = /(?:mc\.yandex\.ru|yandex\.metrika|googletagmanager|google-analytics|gtag\s*\()/i;
  const privacy = htmlByFile['privacy.html'] || '';
  const hasAnalytics = analyticsRe.test(allPages);
  const saysNoAnalytics = /не использует системы веб-аналитики/i.test(privacy);
  if (hasAnalytics && saysNoAnalytics) {
    report('fail', 'Аналитика и политика', [
      'в HTML найдена аналитика, но privacy.html утверждает, что сайт не использует веб-аналитику',
    ]);
  } else if (hasAnalytics) {
    report('ok', 'Аналитика и политика: аналитика найдена, политика не утверждает обратное');
  } else {
    report('ok', 'Аналитика и политика: аналитика не подключена, политика соответствует');
  }
}

// ---------- 11–12. Git: запрещённые файлы и секреты ----------
if (!trackedSet) {
  report('warn', 'Git: проверки отслеживаемых файлов пропущены', [
    'git ls-files недоступен (git не установлен или это не git-репозиторий)',
  ]);
} else {
  const forbiddenRules = [
    { test: (f) => f.startsWith('docs/') || f === 'SPEC.md', reason: 'внутренний материал' },
    { test: (f) => f.startsWith('.playwright-mcp/'), reason: 'локальные артефакты Playwright' },
    {
      test: (f) => f.startsWith('.claude/') && !f.startsWith('.claude/skills/'),
      reason: 'локальные настройки .claude (публикуется только .claude/skills/)',
    },
    { test: (f) => /^images\/[^/]+\.(?:jpe?g|png)$/i.test(f), reason: 'оригинал изображения вне images/web/' },
    {
      test: (f) => /^logo\/.*\.png$/i.test(f) && !/^logo\/ceskh-logo-(?:96|192|256|512)\.png$/.test(f),
      reason: 'неоптимизированный PNG логотипа',
    },
    { test: (f) => /\.zip$/i.test(f), reason: 'архив' },
    { test: (f) => /\.log$/i.test(f), reason: 'лог' },
    {
      test: (f) => /(?:^|\/)\.env(?:\.|$)/.test(f)
        || /(?:^|\/)(?:\.npmrc|\.netrc|id_rsa|id_ed25519|credentials)(?:\.|$)/.test(f)
        || /\.(?:pem|key|p12|pfx)$/i.test(f),
      reason: 'потенциальный секрет/ключ',
    },
    { test: (f) => /(?:^|\/)(?:Thumbs\.db|\.DS_Store)$/i.test(f), reason: 'системный мусор' },
  ];
  const forbidden = [];
  for (const file of trackedSet) {
    for (const rule of forbiddenRules) {
      if (rule.test(file)) {
        forbidden.push(`${file} — ${rule.reason}`);
        break;
      }
    }
  }
  if (forbidden.length) report('fail', 'Git: запрещённые файлы в индексе', forbidden);
  else report('ok', `Git: запрещённых файлов в индексе нет (всего отслеживается ${trackedSet.size})`);

  const textExt = /\.(?:html?|css|js|mjs|cjs|json|md|txt|xml|ya?ml|conf|ini|env|sh|ps1|php|py|csv|toml)$/i;
  const selfScript = `${SKILL_PREFIX}scripts/check.mjs`;
  const textFiles = [...trackedSet].filter((file) => (
    file !== selfScript && (textExt.test(file) || path.posix.basename(file) === '.gitignore')
  ));
  const secretPatterns = [
    { name: 'приватный ключ', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
    {
      name: 'токен сервиса',
      re: /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g,
    },
    {
      name: 'пароль/секрет в присваивании',
      re: /(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)\s*[:=]\s*["'][^"'\s]{4,}["']/gi,
    },
    { name: 'Bearer-токен', re: /Bearer\s+[A-Za-z0-9._~+/-]{20,}=*/g },
  ];
  const secretHits = [];
  for (const file of textFiles) {
    const raw = tryRead(file);
    if (raw === null) continue;
    raw.split(/\r?\n/).forEach((line, index) => {
      for (const pattern of secretPatterns) {
        pattern.re.lastIndex = 0;
        if (pattern.re.test(line)) {
          secretHits.push(`${file}:${index + 1} — похоже на ${pattern.name}`);
          break;
        }
      }
    });
  }
  if (secretHits.length) report('fail', 'Git: секреты в отслеживаемых файлах', secretHits);
  else report('ok', `Git: секретов не найдено (проверено текстовых файлов — ${textFiles.length})`);
}

console.log('');
if (errorCount > 0) {
  console.log(`Итог: ошибок — ${errorCount}, предупреждений — ${warnCount}, пройдено — ${okCount}.`);
  console.log('Исправьте ошибки перед коммитом и публикацией.');
  process.exitCode = 1;
} else {
  console.log(`Итог: ошибок нет, предупреждений — ${warnCount}, пройдено — ${okCount}.`);
}
