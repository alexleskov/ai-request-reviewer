# AI Request Reviewer

Статический сайт на React + Vite: отправляет текст клиентского запроса в Kimi (модель `kimi-k3.2-flash`, `reasoning_effort: "low"`) и возвращает структурированный разбор (ситуация и проблема, оценка, вопросы для уточнения).

## Как это работает

- Бэкенда и базы данных нет — сайт полностью статический и размещён на GitHub Pages.
- Пользователь вводит **«Пароль»** (API-ключ Kimi Platform с `platform.kimi.ai`) и текст запроса, затем нажимает кнопку.
- Пароль не хранится в репозитории и не вшивается в код страницы. После первого успешного запроса он сохраняется только в `localStorage` браузера этого пользователя и передаётся напрямую в `https://api.moonshot.ai/v1/chat/completions`.
- Системный промпт находится в `src/lib/prompt.ts`.
- API Moonshot не блокирует IP России и поддерживает CORS, поэтому запросы работают напрямую из браузера без VPN и серверного прокси.
- Важно: ключ подписки Kimi Code / Kimi Membership не подходит — нужен ключ с открытой API-платформы `platform.kimi.ai` и баланс (пополнение от $1, списание pay-as-you-go).

## Локальная разработка

Требуется [Bun](https://bun.sh) (или Node.js 20+ с `npm install`).

```bash
bun install
bun run dev
```

Сборка: `bun run build`.

## Деплой

Сайт публикуется по адресу `https://alexleskov.github.io/ai-request-reviewer/`.

При каждом пуше в ветку `main` workflow `.github/workflows/deploy-pages.yml` собирает проект через Bun и публикует каталог `dist` в GitHub Pages.
