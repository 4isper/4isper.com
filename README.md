# 4isper.com

Статический двуязычный сайт-витрина: приложения, web-проекты и поддержка.
Без сборки и зависимостей — HTML, CSS и ~20 строк JS (прогрессивное улучшение).

- Английская версия — `/` (`index.html`)
- Русская версия — `/ru/` (`ru/index.html`)

## Структура

```
index.html            EN-версия (корень)
ru/index.html         RU-версия
404.html              страница ошибки (отдаётся с кодом 404 через not_found_handling)
assets/css/style.css  все стили: токены, тёмная/светлая тема, сетки
assets/js/lang.js     переносит текущую секцию при смене языка (≈20 строк)
assets/icons/*.webp   иконки приложений, 192×192
assets/og.png         превью для соцсетей, 1200×630
assets/favicon.png    фавикон, 64×64
assets/apple-touch-icon.png
robots.txt            sitemap.xml
wrangler.jsonc        конфиг Cloudflare Worker: статика из корня + кастомная 404
.assetsignore         что не отдавать публично (тесты, README, конфиг)
tests/site.test.mjs   структурные проверки (node --test)
```

## Деплой (Cloudflare Workers, статические ассеты)

Сайт раздаётся воркером `4isper` как статика из корня репозитория — без сборки.
Живой адрес до подключения домена: `https://4isper.79314053593dima.workers.dev/`.

- `wrangler.jsonc`: `assets.directory: "."`, `not_found_handling: "404-page"` —
  неизвестные пути получают `404.html` с кодом 404, `/ru` редиректится на `/ru/`.
- `.assetsignore` прячет из раздачи `tests/`, `README.md`, `package.json`, конфиги —
  без него всё содержимое репо торчит в открытом доступе.
- Автодеплой: push в `main` (Workers Builds). Вручную: `npx wrangler deploy`.
- Домен: Workers → `4isper` → Settings → Domains & Routes → Add custom domain
  `4isper.com`; для `www` — Redirect Rule на апекс (Cloudflare → Rules → Redirect Rules).
- `4isper.zil` → редирект на `https://4isper.com` в панели Unstoppable Domains.

## Как добавить или поправить приложение

1. Иконку 192×192 положить в `assets/icons/<name>.webp`.
2. В `index.html` и `ru/index.html` добавить/поправить блок `<article class="app" data-app="...">`:
   - `data-app` — имя пакета без префикса `com.m4isper.`;
   - две ссылки: `https://apkpure.com/p/com.m4isper.<id>` и `https://www.rustore.ru/catalog/app/com.m4isper.<id>`;
   - **порядок магазинов зависит от языка:** в EN первым идёт APKPure (класс `store-primary`), в RU — RuStore.
3. Обновить счётчик в шапке секции (`8 apps · Android 8+ · free`) и, если нужно, `PACKAGES` в тесте.
4. `npm test` — должно быть зелёным.

## Тесты

```bash
npm test   # node --test tests/site.test.mjs, Node 22+
```

Проверяют то, что важно браузеру и поисковику: обе страницы на месте, теги сбалансированы,
у каждой из 8 карточек ровно две ссылки на свой пакет и правильный «главный» магазин,
все внешние ссылки с `target="_blank" rel="noopener"`, локальные пути существуют,
OG-картинка 1200×630, `robots.txt` и `sitemap.xml` перечисляют обе языковые версии.

## Лицензия

Код сайта — [MIT](LICENSE): бери, меняй, используй как основу.
Контент — тексты, иконки приложений, название 4isper и OG-картинка — © 4isper;
под своим именем переиспользовать не нужно.

## Заметки

- Темы: тёмная по умолчанию, светлая — через `prefers-color-scheme: light`, токены в `:root`.
- JS — один файл `assets/js/lang.js` (≈20 строк): при клике по `EN | RU` дописывает к ссылке
  текущую секцию (`#apps` / `#web` / `#support`), чтобы страница открылась на том же месте,
  а не в начале. Без скрипта переключатель работает как обычные ссылки `/` ↔ `/ru/`.
  У секций `scroll-margin-top`, чтобы якорь не уходил под липкую шапку.
- Шрифты системные, внешних запросов нет.
- `4isper.zil` — редирект на `4isper.com` (настраивается в Unstoppable Domains), в футере просто упомянут.
