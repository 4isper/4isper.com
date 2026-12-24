# 4isper.com

Статический двуязычный сайт-витрина: приложения, web-проекты и поддержка.
Без сборки, без JS, без зависимостей — чистые HTML и CSS.

- Английская версия — `/` (`index.html`)
- Русская версия — `/ru/` (`ru/index.html`)

## Структура

```
index.html            EN-версия (корень)
ru/index.html         RU-версия
404.html              страница ошибки (Cloudflare Pages отдаёт её сама)
assets/css/style.css  все стили: токены, тёмная/светлая тема, сетки
assets/icons/*.webp   иконки приложений, 192×192
assets/og.png         превью для соцсетей, 1200×630
assets/favicon.png    фавикон, 64×64
assets/apple-touch-icon.png
robots.txt            sitemap.xml
tests/site.test.mjs   структурные проверки (node --test)
```

## Деплой на Cloudflare Pages

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Репозиторий `4isper/4isper.com`, production branch `main`.
3. Настройки сборки: framework preset **None**, build command **пустой**, output directory **`/`**.
4. Custom domains: `4isper.com` и `www.4isper.com` (www редиректит на апекс).
5. Всё. Каждый push в `main` — прод, каждая ветка/PR — отдельный preview-URL.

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

## Заметки

- Темы: тёмная по умолчанию, светлая — через `prefers-color-scheme: light`, токены в `:root`.
- JS нет вообще: переключатель языка — обычные ссылки `/` ↔ `/ru/`.
- Шрифты системные, внешних запросов нет.
- `4isper.zil` — редирект на `4isper.com` (настраивается в Unstoppable Domains), в футере просто упомянут.
