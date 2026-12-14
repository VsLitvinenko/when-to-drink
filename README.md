<a id="top"></a>

<div align="center">

# When To Drink 🍺

**Telegram-бот и мини-приложение, которые находят дату, когда удобно всем**

Не переписываться в чате часами, а просто отметить дни, когда вы свободны.

[Открыть бота](https://t.me/WhenToDrinkAppBot) · [Сценарии](#scenarios) · [Как это работает](#how) · [English](#english)

[![Telegram Bot](https://img.shields.io/badge/Telegram-WhenToDrinkAppBot-26A5E4?logo=telegram&logoColor=white)](https://t.me/WhenToDrinkAppBot)
![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Ionic](https://img.shields.io/badge/Ionic-9-3880FF?logo=ionic&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

</div>

---

**«Когда собираемся?»** — вопрос, который часто заканчивается десятком сообщений и ничем. **When To Drink** превращает его в короткий сценарий: организатор создаёт событие с диапазоном дат, друзья отмечают удобные дни, а приложение показывает пересечение интересов и помогает назначить итоговую дату.

| | |
|---|---|
| **Формат** | Telegram Mini App + Telegram-бот |
| **Статусы дней** | ✅ Готов · ❓ Возможно · 🕐 Время |
| **Результаты** | календарь и список + гибкие фильтры |
| **Языки** | русский и английский (по языку Telegram или браузера) |

---

<a id="scenarios"></a>

## Сценарии использования

Что можно сделать в приложении:

- **Создать событие** — указать название, диапазон дат, описание, обложку и разрешённые дни недели, затем поделиться ссылкой через бота.
- **Присоединиться по приглашению** — ссылка сразу открывает нужное событие; достаточно нажать «Я в деле», чтобы попасть в участники и начать голосовать.
- **Отметить даты** — статусы «Готов», «Возможно» или «Время»; повторное нажатие снимает отметку, а долгое нажатие или правый клик открывает точный выбор.
- **Указать время** — для статуса «Время» задаются начало и конец; если интервалы не пересекаются, приложение предупредит об этом.
- **Найти общий день** — результаты списком или календарём, с фильтрами по прошедшим датам, своим голосам, статусу «готовы» и минимальному числу участников.
- **Посмотреть, кто свободен** — карточка даты и список участников с их статусами и временем.
- **Назначить итоговую дату** — организатор выбирает дату из результатов, участники получают уведомление; выбор можно изменить или отменить.
- **Напомнить не голосовавшим** — бот пишет только тем, кто ещё не ответил, не чаще раза в час.
- **Проверить свои события** — `/created` покажет созданные события, `/joined` — предстоящие, в которых вы участвуете.
- **Сообщить о проблеме** — `/reportbug` принимает описание и скриншот.

---

<a id="how"></a>

## Как это работает

```text
Telegram
   │  initData + deep link ?startapp=event<id>
   ▼
Mini App — Angular + Ionic + nginx
   │  REST /api  (Authorization: initData)
   ▼
Backend — Express 5 + Telegram-бот
   ├── MongoDB: пользователи, события, голоса, обложки, отчёты
   └── Telegram Bot API: сообщения, напоминания, баг-репорты
```

- **Вход без пароля.** Мини-приложение передаёт Telegram `initData`, backend проверяет подпись токеном бота и срок жизни данных. При первом изменяющем запросе пользователь автоматически создаётся или обновляется в базе.
- **Два маршрута.** `/edit` — создание и редактирование события, `/vote/:eventId` — голосование и результаты. Параметр `startapp` из deep link приводит сразу на нужное событие.
- **Удаление с каскадом.** При удалении события удаляются связанные голоса и обложка.

### Аватарки пользователей

Telegram отдаёт фото профиля с `t.me`, который заблокирован в РФ, поэтому приложение не грузит аватарки напрямую. Backend проксирует их через Bot API (`getUserProfilePhotos` + `getFileLink`) и раздаёт со своего домена:

- `GET /api/avatars/tg/:userId` — проверяет id, находит пользователя и возвращает байты картинки.
- Если фото нет, backend сам генерирует SVG-заглушку — инициалы на детерминированном градиенте (цвет зависит от пользователя). Это `200`, а не `404`, поэтому браузер кеширует «отсутствие фото» и не запрашивает его повторно.
- Кеш в памяти процесса хранит контент по ключу `userId:file_unique_id` (версия меняется при смене фото), плюс негативный кеш для «нет фото» — так Bot API вызывается реже.
- Браузер кеширует ответ (`Cache-Control: max-age=3600`) с `ETag` и `304`; фронт получает относительный URL и никогда не обращается к `t.me`.

### Даты и время

В проекте три явные сущности дат (см. `TelegramBotBackend/src/utils/date.ts` и `MiniAppFrontend/src/app/shared/helpers/date-only.ts`):

| Тип | Формат на границе API | Где хранится в MongoDB | Пример |
|---|---|---|---|
| `DateOnly` | `'YYYY-MM-DD'` | `Date` в **UTC-полночь** (`00:00:00.000Z`) | `'2026-12-14'` |
| `Instant` | ISO 8601 с `Z` (UTC) | `Date` | `'2026-12-14T12:30:00.000Z'` |
| `WallTime` | `'HH:mm'` | `Date`, «привязанный» к UTC-дате дня голоса | `'18:30'` |

Подробнее:
- `starts`, `ends`, `resultDate`, `dates[].date` — это `DateOnly`. В БД они остаются `Date` в UTC-полночь. Сериализуются только через `toDateOnly()` (`toISOString().slice(0, 10)`).
- `notificationCooldown` — это `Instant`, всегда отдаётся как `toISOString()` (ISO с `Z`), чтобы клиент в любой зоне понял абсолютный момент времени.
- `dates[].start` / `dates[].end` — «настенное» время (`WallTime`, `'HH:mm'`). В БД оно лежит как `Date`, привязанный к UTC-дате дня (`YYYY-MM-DDT HH:mm:00.000Z`), и читается через `toWallTime()`, поэтому не зависит от зоны процесса.
- На фронтенде `DateOnly` парсится только через `parseDateOnly()` (локальная полночь, не `new Date('YYYY-MM-DD')`) и отображается пайпом `dateOnly`. Сравнения дат — лексикографические по строкам `YYYY-MM-DD`.
- «Сегодня» на фронтенде берётся из `TodayService` (сигнал, обновляется в полночь).

### Технологии

| Слой | Стек |
|---|---|
| Mini App | Angular 22, Ionic 9 |
| Backend | Node.js 24, Express 5, Mongoose 9, node-telegram-bot-api |
| Данные | MongoDB 8 |
| Инфраструктура | Docker Compose, CloudPub (или Cloudflare Tunnel), GHCR, GitHub Actions |

### Структура репозитория

```text
when-to-drink/
├── MiniAppFrontend/            # Angular + Ionic mini app
│   ├── src/app/pages/          # edit-event, vote-event, not-found, not-permitted
│   ├── src/app/features/       # календарь голосования, результаты, фильтры, формы
│   ├── src/app/core/           # Telegram, тема, toast, interceptors, runtime config
│   ├── src/app/shared/         # компоненты, локализация, пайпы, хелперы
│   ├── docker/                 # nginx + генерация config.js
│   └── Dockerfile
├── TelegramBotBackend/         # Express API + Telegram-бот
│   ├── src/handlers/           # events, votes, results, avatars, telegram
│   ├── src/database/           # mongoose-схемы и запросы
│   ├── src/middlewares/        # auth, пользователь из Telegram, ошибки
│   └── Dockerfile
├── docker-compose.yml          # mongo, backend, frontend, cloudpub
├── .env.example                # конфигурация стека
├── update.sh                   # обновление до тега
└── DEPLOY.md                   # деплой, туннель, бэкапы, диагностика
```

---

## Что стоит знать

- Уведомления (напоминания и итоговая дата) ограничены одним разом в час на событие.
- Обложки: JPEG/PNG/WebP до 2 МБ; клиент заранее сжимает их до 512 px.
- Интерфейс и бот локализованы на русский и английский; язык определяется по Telegram или браузеру.

---

## Контакты

- Telegram: [@tiltvinenko](https://t.me/tiltvinenko)
- Email: [alorsl@live.com](mailto:alorsl@live.com?subject=%5BGitHub%5D%20WhenToDrinkApp)
- Бот: [@WhenToDrinkAppBot](https://t.me/WhenToDrinkAppBot)

---

<a id="english"></a>

# English

**A Telegram bot and Mini App that find a date when everyone is available.**

No endless group chat: the organizer creates an event with a date range, friends mark the days that work for them, and the app shows the overlap and helps lock in the final date.

[Open the bot](https://t.me/WhenToDrinkAppBot)

## User scenarios

What you can do in the app:

- **Create an event** — set a name, date range, description, cover, and allowed days of the week, then share the link via the bot.
- **Join via an invite** — the link opens the event directly; tap “I am in” to become a member and start voting.
- **Mark dates** — use the Ready, Maybe, or Time status; tap again to clear the mark, or long-press/right-click for precise selection.
- **Add a time slot** — the Time status stores a start and end; the app warns when intervals do not overlap.
- **Find a common day** — results as a list or calendar, with filters for past dates, your votes, Ready-only dates, and a minimum member count.
- **See who is available** — a date card and a member list with statuses and times.
- **Set the final date** — the organizer selects a date from the results, members get notified, and the selection can be changed or cancelled.
- **Remind non-voters** — the bot messages only those who have not voted, at most once per hour.
- **Check your events** — `/created` lists events you created, `/joined` lists upcoming ones you take part in.
- **Report a bug** — `/reportbug` accepts a description and a screenshot.

## Architecture

```text
Telegram
   │  initData + deep link ?startapp=event<id>
   ▼
Mini App — Angular + Ionic + nginx
   │  REST /api  (Authorization: initData)
   ▼
Backend — Express 5 + Telegram bot
   ├── MongoDB: users, events, votes, covers, reports
   └── Telegram Bot API: messages, reminders, bug reports
```

- Passwordless auth: the Mini App sends Telegram `initData`, the backend validates its signature with the bot token and its lifetime. Mutating requests upsert the Telegram user in MongoDB.
- Routes: `/edit` for create/edit, `/vote/:eventId` for voting and results; the `startapp` parameter opens the target event.
- Deleting an event cascades to its votes and cover.

### User avatars

Telegram serves profile photos from `t.me`, which is blocked in Russia, so the app never loads them directly. The backend proxies them through the Bot API (`getUserProfilePhotos` + `getFileLink`) and serves them from its own domain:

- `GET /api/avatars/tg/:userId` — validates the id, resolves the user, and returns the image bytes.
- When there is no photo, the backend generates an SVG placeholder — initials on a deterministic gradient (the color depends on the user). It is a `200`, not a `404`, so the browser caches "no photo" and does not request it again.
- An in-memory cache stores content keyed by `userId:file_unique_id` (the version changes when the photo changes), plus a negative cache for "no photo", so the Bot API is hit rarely.
- The browser caches the response (`Cache-Control: max-age=3600`) with `ETag`/`304`; the frontend receives a relative URL and never touches `t.me`.

### Dates and time

The project uses three explicit date concepts (see `TelegramBotBackend/src/utils/date.ts` and `MiniAppFrontend/src/app/shared/helpers/date-only.ts`):

| Type | API boundary format | Stored in MongoDB | Example |
|---|---|---|---|
| `DateOnly` | `'YYYY-MM-DD'` | `Date` at **UTC midnight** (`00:00:00.000Z`) | `'2026-12-14'` |
| `Instant` | ISO 8601 with `Z` (UTC) | `Date` | `'2026-12-14T12:30:00.000Z'` |
| `WallTime` | `'HH:mm'` | `Date` bound to the UTC date of the vote day | `'18:30'` |

Details:

- `starts`, `ends`, `resultDate`, `dates[].date` are `DateOnly`. They stay `Date` at UTC midnight in the DB. They are serialized only via `toDateOnly()` (`toISOString().slice(0, 10)`).
- `notificationCooldown` is an `Instant`, always returned as `toISOString()` (ISO with `Z`), so the client in any timezone understands the absolute moment in time.
- `dates[].start` / `dates[].end` are wall-clock times (`WallTime`, `'HH:mm'`). In the DB they are stored as `Date` bound to the UTC date of the day (`YYYY-MM-DDT HH:mm:00.000Z`) and read via `toWallTime()`, so they do not depend on the process timezone.
- On the frontend, `DateOnly` is parsed only via `parseDateOnly()` (local midnight, not `new Date('YYYY-MM-DD')`) and rendered with the `dateOnly` pipe. Date comparisons are lexicographic over `YYYY-MM-DD` strings.
- "Today" on the frontend comes from `TodayService` (a signal updated at midnight).

### Technologies

| Layer | Stack |
|---|---|
| Mini App | Angular 22, Ionic 9 |
| Backend | Node.js 24, Express 5, Mongoose 9, node-telegram-bot-api |
| Data | MongoDB 8 |
| Infrastructure | Docker Compose, CloudPub (or Cloudflare Tunnel), GHCR, GitHub Actions |

## Notes

- Reminders and result notifications are limited to once per hour per event.
- Covers: JPEG/PNG/WebP up to 2 MB, compressed client-side to 512 px.
- UI and bot messages are localized in Russian and English, based on Telegram.

## Contacts

- Telegram: [@tiltvinenko](https://t.me/tiltvinenko)
- Email: [alorsl@live.com](mailto:alorsl@live.com?subject=%5BGitHub%5D%20WhenToDrinkApp)
- Bot: [@WhenToDrinkAppBot](https://t.me/WhenToDrinkAppBot)
