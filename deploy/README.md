# Выкладка и настройка сервера

## 1. Что загрузить на хостинг

В корень сайта (`/var/www/ezdovoy27` или папка сайта в панели REG.RU):

```
index.html
404.html
privacy.html
manifest.json
robots.txt
sitemap.xml
favicon.ico
favicon-32.png
favicon-192.png
apple-touch-icon.png
icon-512.png
css/
js/
images/            # оригиналы можно не выкладывать, они не используются страницей
images/web/
logo/
```

`deploy/`, `screenshots/`, `README.md`, `.gitignore` и `.claude/` на прод не нужны: они не связаны со страницей.

## 2. HTTPS

1. Выпустить сертификат Let's Encrypt на **оба** имени: `xn--27-dlchemq2bbbknkr.xn--p1ai` и `www.xn--27-dlchemq2bbbknkr.xn--p1ai`.
   - В панели REG.RU: раздел SSL → «Выпустить Let's Encrypt» (если доступно), либо `certbot --nginx -d xn--27-dlchemq2bbbknkr.xn--p1ai -d www.xn--27-dlchemq2bbbknkr.xn--p1ai`.
2. Проверить, что сертификат не самоподписанный: `curl -I https://xn--27-dlchemq2bbbknkr.xn--p1ai/` без `-k` должен вернуть 200.
3. Только после этого включить HSTS (он уже в `nginx.conf`).

## 3. Конфиг nginx

Файл `deploy/nginx.conf` — образец. На REG.RU:

- если есть доступ к nginx — подключить конфиг и выполнить `nginx -t && systemctl reload nginx`;
- если только панель — включить «редирект на HTTPS», «склейку www», 404-страницу и заголовки через настройки хостинга;
- если панель не даёт HSTS/заголовки — написать в поддержку REG.RU с текстом из конфига.

Проверка после применения:

```bash
curl -I http://xn--27-dlchemq2bbbknkr.xn--p1ai/          # 301 → https
curl -I https://www.xn--27-dlchemq2bbbknkr.xn--p1ai/     # 301 → apex
curl -I https://xn--27-dlchemq2bbbknkr.xn--p1ai/index.html # 301 → /
curl -I https://xn--27-dlchemq2bbbknkr.xn--p1ai/no-such-page-98765 # 404 + свой 404.html
curl -I https://xn--27-dlchemq2bbbknkr.xn--p1ai/robots.txt # 200
curl -I https://xn--27-dlchemq2bbbknkr.xn--p1ai/sitemap.xml # 200
```

## 4. Аналитика (после получения номера счётчика)

1. Создать счётчик Яндекс.Метрики для `ездовойспорт27.рф`.
2. Вставить код счётчика перед `</head>` в `index.html`, `404.html`, `privacy.html`.
3. Настроить цели:
   - отправка формы (`form-status.ok` / событие `lead_submit`);
   - клик по телефону (`tel:`);
   - клик по соцсетям (VK, Telegram, MAX).
4. Добавить сайт в Яндекс.Вебмастер и Google Search Console, отправить `sitemap.xml`.
5. После подключения аналитики обновить раздел 8 в `privacy.html` (cookie).

## 5. Что проверить после выкладки

- [ ] HTTPS без предупреждений на apex и www
- [ ] `http` и `www` отдают 301 на `https://apex/`
- [ ] `/index.html` → 301 на `/`
- [ ] `/robots.txt` и `/sitemap.xml` — 200
- [ ] `/privacy.html` — 200, ссылка из формы работает
- [ ] несуществующий адрес отдаёт свой `404.html`
- [ ] `favicon.ico`, `apple-touch-icon.png`, `manifest.json` — 200
- [ ] в ответе есть `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`
- [ ] картинки отдаются как `image/avif` / `image/webp` (MIME в конфиге)
