# Карта проекта

Справочник для точных правок: что где лежит, как связано и что нельзя ломать. Актуальные тексты и контакты всегда смотреть в самих файлах, а не в этом справочнике.

## 1. Общие факты

- Статический одностраничный сайт на русском языке: `index.html` + `css/` + `js/` + локальные ассеты. Сборки нет.
- Домен: `https://xn--27-dlchemq2bbbknkr.xn--p1ai/` (ездовойспорт27.рф). В канонических адресах используется только punycode, без `www`, со схемой `https`.
- Публичный репозиторий: `https://github.com/buksol/ezdovoysport27`, ветка `main`.
- Форма заявки работает без бэкенда: JS формирует `mailto:` на почту центра. Сайт не хранит персональные данные, не ставит cookie и не подключает аналитику.
- Контакты, телефоны, имена и ссылки на соцсети — только те, что уже есть в `index.html` / `404.html` / `privacy.html`; новые не придумывать.

## 2. Файлы и их роль

| Файл / папка | Роль |
|---|---|
| `index.html` | Вся главная: `<head>` с метаданными и JSON-LD, шапка, 8 секций, подвал, лайтбокс, подключение `js/main.js` с `defer` |
| `privacy.html` | Политика ПДн; использует `error-body`, `legal-page`, абсолютные пути `/css/...`, `/logo/...`, `/` |
| `404.html` | Страница 404 (`noindex, follow`), те же служебные классы и абсолютные пути |
| `css/styles.css` | Стили всего сайта, палитра в `:root`, адаптив, `prefers-reduced-motion`, стили 404/политики, печать |
| `css/fonts.css` | `@font-face` для 4 локальных woff2-файлов (Oswald и Golos Text, кириллица + латиница) |
| `css/fonts/OFL-*.txt` | Тексты лицензий SIL OFL 1.1; не удалять |
| `js/main.js` | Один IIFE в `'use strict'`: шапка, меню, появление блоков, FAQ, лайтбокс, маска телефона, форма |
| `images/web/` | 43 веб-ассета (см. раздел 5) |
| `logo/` | `ceskh-logo-96.png`, `-192.png`, `-256.png`, `-512.png` |
| `robots.txt` | `User-agent: *`, `Allow: /`, `Sitemap: https://…/sitemap.xml` |
| `sitemap.xml` | Главная и `privacy.html`, `lastmod` |
| `manifest.json` | Имя, цвета, `start_url: "/"`, иконки `/favicon-192.png`, `/icon-512.png` |
| `favicon*`, `apple-touch-icon.png`, `icon-512.png` | Иконки сайта |
| `deploy/nginx.conf` | Образец конфигурации для REG.RU (SSL, редиректы, HSTS, заголовки, MIME, кэш, 404). На сервере не применён |
| `deploy/README.md` | Инструкция по выкладке, HTTPS, nginx, аналитике и проверке после выкладки |
| `screenshots/` | 7 скриншотов для README; на хостинг не нужны |
| `README.md` | Публичное описание, структура, ограничения, контакты |
| `.gitignore` | Исключает внутренние материалы, оригиналы, zip, локальные файлы |
| `.claude/skills/ezdovoysport27-site/` | Этот скилл; единственная отслеживаемая часть `.claude/` |

Локально и не в git: `docs/`, `SPEC.md`, оригиналы `images/*.jpg`, `*.zip`, исходные PNG логотипа, `.claude/settings.local.json`, `.playwright-mcp/`, логи, системный мусор. Некоторые старые объекты могут оставаться в истории GitHub — не полагаться на force-push как на гарантированное удаление.

## 3. `index.html`: секции и опорные элементы

| Секция / элемент | ID / классы | Что важно |
|---|---|---|
| Шапка | `#site-header.site-header`, `#site-nav.site-nav`, `#burger.burger` | Пункты меню — якоря `#about`, `#disciplines`, `#start`, `#events`, `#gallery`, `#contacts`; кнопка «Записаться» ведёт на `#contacts` |
| Hero | `#home.hero`, `.hero-picture`, `.hero-event`, `.hero-scroll` | `<h1>` только один; `hero-121.jpg` — JPEG-версия 1920 px (имя от исходника), `preload` AVIF 1280 и шрифта; плашка события `21.02.2027` |
| О центре | `#about.about`, `.principles`, `.about-stats`, `.stat` | Текст о центре, 3 принципа, 4 факта (6 дисциплин, 2 главные гонки, ~300 км, 5 декабря) |
| Дисциплины | `#disciplines.disciplines`, `.cards`, `.card`, `.tag` | 6 карточек: упряжка, скиджоринг, каникросс, байкджоринг, скутер, карт; теги «Снежная»/«Бесснежная» |
| Как начать | `#start.start`, `.steps`, `.step`, `.cta-strip` | 4 шага; CTA ведёт на `#contacts` |
| События | `#events.events`, `.events-picture`, `.event-card`, `.series` | Карточка «Амурская Метель 2027» (21.02.2027, «Нагорный»), список постоянных серий; фон `events-bg.*` |
| Галерея | `#gallery.gallery`, `#gallery-grid`, `button.shot` | 10 кадров; у `.shot` есть `data-full` (JPEG для лайтбокса) и `data-caption`; `alt` у `<img>`; портреты 06/07/09 помечены `.is-portrait` |
| FAQ | `#faq.faq`, `.accordion`, `details` / `summary` | 6 вопросов; одновременно открыт только один; работает без JS; тексты должны дословно совпадать с `FAQPage` в JSON-LD |
| Контакты | `#contacts.contacts`, `.contact-list`, `#lead-form.lead-form` | Блок контактов и форма заявки в одной секции |
| Подвал | `.site-footer`, `.footer-contacts`, `.footer-nav`, `.footer-bottom` | Повторяет телефон, почту, соцсети и часть навигации; копирайт и кредит фотографа |
| Лайтбокс | `#lightbox`, `#lb-img`, `#lb-caption`, `#lb-counter`, `#lb-close`, `#lb-prev`, `#lb-next` | Скрыт атрибутом `hidden`; при закрытии у `#lb-img` удаляется `src`, фокус возвращается на открывший элемент |

### Форма `#lead-form`

- Поля: `name="name"` (`#f-name`), `name="phone"` (`#f-phone`), `name="discipline"` (`#f-discipline`, `<select>`), `name="comment"` (`#f-comment`), скрытое honeypot-поле `name="website"` (класс `hp`), чекбокс `name="consent"`.
- Ошибки выводятся в `[data-error-for="<id>"]`; чекбокс согласия ссылается на `privacy.html` в новой вкладке.
- Статус — `#form-status.form-status` (`role="status"`, `aria-live="polite"`), классы состояний `.ok` / `.err`.
- Почта задаётся константой `EMAIL = 'zayvka_sleddog27@mail.ru'` в `js/main.js`; тема письма — «Заявка с сайта — Центр ездового спорта Хабаровского края».
- Если меняются состав полей, цели обработки или почта — обновить `privacy.html` (раздел 2/3 и контакты) и README.

### `<head>` и SEO

- `<title>`, `meta description`, `canonical`, `theme-color`, favicon, manifest, preload hero и шрифта.
- Open Graph (`og:*`) и Twitter Card; `og:image` и `twitter:image` — абсолютный URL на `images/web/og-cover.jpg`.
- JSON-LD `@graph`: `SportsOrganization` (url, logo, image, email, telephone, address, sameAs), `SportsEvent` («Амурская Метель 2027», `startDate: 2027-02-21`, место, organizer, image), `FAQPage` (6 вопросов).
- При смене домена синхронизировать: `canonical` в `index.html` и `privacy.html`, `og:url`, `og:image`, `twitter:image`, URL в JSON-LD, `robots.txt`, `sitemap.xml`, абсолютные пути в `404.html`/`privacy.html`, README.
- При смене события/даты/места синхронизировать: `.hero-event` в hero, карточку в `#events`, ответ FAQ про «Амурскую Метель», `SportsEvent` в JSON-LD, при необходимости `lastmod` в `sitemap.xml`, README («Ближайший старт» и описание).
- При смене контактов/почты синхронизировать: `#contacts`, подвал, JSON-LD, `404.html`, `privacy.html`, `js/main.js` (`EMAIL`), README (контакты и упоминания почты). Строки README с `****` не восстанавливать.

## 4. `js/main.js`

Один IIFE, без модулей и внешних библиотек. Блоки по порядку:

1. **Шапка при скролле** — `#site-header`, класс `.scrolled` при `window.scrollY > 24`.
2. **Мобильное меню** — `#burger` переключает `.open` у `#site-nav`, меняет `aria-expanded`/`aria-label`; закрывается по клику на ссылку, Esc и клику вне меню.
3. **Появление блоков** — `IntersectionObserver` добавляет `.reveal` / `.in` селекторам `.section-head, .card, .step, .stat, .event-card, .series, .cta-strip, .gallery-grid li, .accordion details, .contacts-info, .lead-form`. При `prefers-reduced-motion` или отсутствии observer — сразу `.in`.
4. **FAQ** — по событию `toggle` у `.accordion details` закрывает остальные пункты.
5. **Лайтбокс** — `renderSlide`, `openLightbox`, `closeLightbox`, `step`; стрелки, Esc, свайп (порог 50 px), закрытие по фону; после закрытия удаляет `src` у `#lb-img` и возвращает фокус.
6. **Маска телефона** — `formatPhone` приводит ввод к `+7 (999) 999-99-99`, сохраняет позицию каретки, снимает `aria-invalid`.
7. **Форма** — `validName` (минимум 2 символа), `validPhone` (11 цифр), `validConsent`; при ошибке фокус на первое невалидное поле; при успехе формирует `mailto:` и показывает статус; снимает ошибку при вводе/изменении.

При правках JS сохранять стиль (ES5-подобный vanilla, `var`/`function`, IIFE) и не ломать идентификаторы, которые ищет скрипт. `check.mjs` проверяет, что все `getElementById(...)` из `js/main.js` есть в `index.html`.

## 5. Изображения, шрифты, иконки

- `images/web/` — 43 файла (~4,83 МБ): `hero-*`, `gallery-01…10` (по 3 формата), `events-bg.*` (3 формата), `og-cover.jpg`.
- Hero: AVIF/WebP/JPEG для 800, 1280 и 1920 px (`hero-121.jpg` — это 1920-й JPEG), `srcset` + `sizes="100vw"`, `fetchpriority="high"`.
- Галерея: 10 кадров × AVIF/WebP/JPEG. Портреты `06`, `07`, `09` — 1000 px по ширине; остальные — 1400 px. В разметке `<picture>`; `data-full` указывает на JPEG.
- Фон событий: `events-bg.avif/.webp/.jpg`, 1600×900. Обложка соцсетей: `og-cover.jpg`, 1200×630.
- Логотипы: 96×96 (шапка/подвал), 192, 256, 512 (JSON-LD); исходные PNG и копия с кириллическим именем игнорируются.
- Шрифты: `css/fonts/golostext-{cyrillic,latin}.woff2`, `oswald-{cyrillic,latin}.woff2`; внешние запросы к Google Fonts запрещены.
- Скриптов пересборки изображений в репозитории нет. При замене фото вручную подготовить три формата, обновить `src`, `srcset`, `width`/`height`, `data-full`, `alt`, `data-caption`, при необходимости — `og-cover.jpg` и JSON-LD `image`/`logo`.

## 6. Стили и служебные страницы

- Палитра в `:root`: `--navy #0B3E6B`, `--blue #0E93D8`, `--orange #FA9020`, `--snow #F2F7FA`, `--ink #12263A` и др. Текстовые акценты — `--blue-ink`, `--orange-ink`.
- Шрифты: `--font-head: "Oswald", ...`, `--font-body: "Golos Text", ...`; контейнер `--container: 1200px`.
- Брейкпоинты: `max-width: 1100px`, `920px`, `640px`, `400px`; есть `@media (prefers-reduced-motion: reduce)`. Кликабельные зоны — от 40 px (исключения: honeypot и сам чекбокс согласия).
- `privacy.html` и `404.html` используют `error-body`, `error-header`, `error-page`, `error-footer`; политика дополнительно `legal-page`, `legal-inner`. Они подключают `/css/fonts.css` и `/css/styles.css` от корня — при локальном просмотре нужен сервер, а не `file://`.
- В `privacy.html` раздел 8 прямо говорит, что cookie и аналитики нет. При подключении аналитики сначала обновить политику (и дату редакции), затем ставить счётчик.

## 7. Правила контента и текущие ограничения

- Только подтверждённые факты; неизвестные адрес базы, расписание, число собак/спортсменов, реквизиты не выдумывать. На сайте нет пометок `[уточнить]`.
- Права на фото (@ShukovskyLive) и политику ПДн нужно подтвердить у правообладателя/юриста; не добавлять `LICENSE` и не удалять кредит фотографа.
- Серверные настройки из `deploy/` не применены; HTTPS/HSTS/редиректы/заголовки/404 на REG.RU не проверены. Аналитика (Метрика, Вебмастер, Search Console) не подключена.
- Форма зависит от почтового клиента пользователя (`mailto:`); honeypot в текущем сценарии не проверяется.
- Проверки выполнялись в Chromium (Playwright) на десктопе 1440×900 и мобильном 390×844; другие браузеры и реальные устройства не тестировались. Автотестов в репозитории нет — `check.mjs` статический.
- P2-контент (отдельные страницы, 1000+ слов, хлебные крошки) не начат.
