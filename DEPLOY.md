# Deployment (Docker Compose + CloudPub)

## Требования к серверу

- Linux, Docker Engine 24+ с плагином `docker compose` (v2).
- 1 GB RAM достаточно (mongo + backend + nginx + cloudpub).
- Исходящий доступ в интернет (для pull образов, Telegram polling и туннеля).
- Входящие порты **не нужны**: единственная точка входа — CloudPub (агент
  открывает исходящее соединение). Cloudflared остался как опциональный
  fallback-профиль.

## Первый запуск

1. Скопировать конфиг и заполнить значения:

   ```sh
   cp .env.example .env
   # отредактировать .env: MONGO_PASSWORD, CLOUDPUB_TOKEN, TELEGRAM_TOKEN,
   # TELEGRAM_ADMIN_ID, WEB_APP_URL, IMAGE_OWNER (владелец пакетов в GHCR)
   ```

   Пароль Mongo должен состоять из URL-safe символов: он подставляется в `DATABASE_URL`.

2. Скачать образы и поднять стек:

   ```sh
   docker compose pull
   docker compose up -d
   docker compose ps
   ```

   Все сервисы должны стать `healthy`. Backend при недоступной Mongo делает
   10 попыток подключения по 3 секунды (30 секунд), затем падает с кодом 1 —
   это видно в `docker compose ps` и `docker compose logs`.

3. Настроить CloudPub (разово):

   - зарегистрироваться на [cloudpub.ru](https://cloudpub.ru), открыть личный
     кабинет и забрать API-токен с главной страницы → `CLOUDPUB_TOKEN` в `.env`;
   - первый запуск создаст агента и опубликует `http://frontend:80`;
     публичный адрес вида `https://<name>.cloudpub.ru` виден в кабинете
     и в логах:
     ```sh
     docker compose logs cloudpub | grep -i cloudpub
     ```
   - вписать этот адрес в `WEB_APP_URL` в `.env` и перезапустить backend:
     ```sh
     docker compose up -d backend
     ```

   Адрес остаётся неизменным, пока не меняются том `cloudpub_data` и
   `hostname: cloudpub` в `docker-compose.yml`. Если агент пересоздать с нуля,
   CloudPub выдаст новый URL — тогда нужно снова обновить `WEB_APP_URL`,
   BotFather и проверочный тег.

4. Указать в BotFather Web App URL: тот же адрес, что в `WEB_APP_URL`
   (`https://<name>.cloudpub.ru` или ваш домен).

5. Проверить версию:

   ```sh
   docker compose exec frontend wget -qO- http://localhost/health
   # {"health":true,"version":"latest","db":true}
   ```

## Часовой пояс backend

Требование к окружению backend: **`TZ=UTC`**. Оно задано в
`TelegramBotBackend/Dockerfile` (`ENV TZ=UTC`) и продублировано в
`docker-compose.yml` (`TZ: UTC`) — это страховка.

## Свой домен в CloudPub

По умолчанию используется бесплатный поддомен `*.cloudpub.ru`. Чтобы
подключить собственный домен:

1. В кабинете CloudPub → «Домены» → «Добавить»: указать домен и выбрать
   публикацию frontend.
2. Создать DNS-записи по инструкции кабинета: `CNAME` для поддомена или `A`
   для apex-домена плюс `TXT` для подтверждения владения.
3. Сертификат выпускается автоматически после верификации (обычно до 15 минут).
4. Заменить `WEB_APP_URL` на новый домен, выполнить `docker compose up -d backend`
   и обновить Web App URL в BotFather.

## Возврат на Cloudflare Tunnel (опционально)

Сервис `cloudflared` вынесен в профиль `cloudflare` и по умолчанию не
запускается. Публичный адрес CloudPub при этом можно выключить:

```sh
# в .env: TUNNEL_TOKEN=...
docker compose --profile cloudflare up -d
docker compose stop cloudpub
```

Обратно:

```sh
docker compose stop cloudflared
docker compose up -d cloudpub
```

## Переход с уже работающего Cloudflare Tunnel

1. Добавить `CLOUDPUB_TOKEN` в `.env` (токен CloudFlare можно оставить —
   он больше не обязателен).
2. Поднять агент: `docker compose up -d cloudpub`.
3. Узнать публичный URL (кабинет CloudPub или `docker compose logs cloudpub`),
   вписать в `WEB_APP_URL`, выполнить `docker compose up -d backend`.
4. Обновить Web App URL в BotFather.
5. После проверки выключить старый туннель: `docker compose stop cloudflared`.

## Обновление

1. Поставить тег и запушить: workflow соберёт и опубликует образы.

   ```sh
   git tag v1.1.0
   git push origin v1.1.0
   ```

2. На сервере:

   ```sh
   ./update.sh v1.1.0
   ```

   Или изменить `IMAGE_TAG` в `.env` и выполнить `./update.sh`.

3. Откат — тем же способом на предыдущий тег:

   ```sh
   ./update.sh v1.0.0
   ```

   Образы неизменяемы, данные в томе `mongo_data` не затрагиваются.
   Миграции БД не нужны: схемы mongoose без миграций, обновление — только смена образа.

## Доступ к образам в GHCR

Образы публикуются в `ghcr.io/<IMAGE_OWNER>/when-to-drink/backend` и
`ghcr.io/<IMAGE_OWNER>/when-to-drink/frontend`. Значение `IMAGE_OWNER` должно
совпадать с владельцем репозитория в нижнем регистре (`vslitvinenko`).

После первой публикации пакеты `backend` и `frontend` видны в GitHub → Packages.
Варианты:

- **Public**: Settings пакета → Change visibility → Public. Тогда на сервере не нужен логин.
- **Private**: на сервере выполнить логин по PAT с правом `read:packages`:

  ```sh
  echo <PAT> | docker login ghcr.io -u <github-user> --password-stdin
  ```

## Бэкап и восстановление MongoDB

Бэкап:

```sh
docker compose exec -T mongo mongodump --archive --gzip \
  --uri="mongodb://$MONGO_USER:$MONGO_PASSWORD@localhost:27017/wtd?authSource=admin" > wtd-$(date +%F).gz
```

(переменные берутся из `.env`, поэтому выполнять из каталога с `.env` или
подставить значения вручную).

Восстановление:

```sh
docker compose exec -T mongo mongorestore --archive --gzip --drop \
  --uri="mongodb://$MONGO_USER:$MONGO_PASSWORD@localhost:27017/wtd?authSource=admin" < wtd-2026-12-12.gz
```

## Диагностика

```sh
docker compose ps
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f cloudpub
docker compose logs -f mongo
docker compose exec backend node -e "fetch('http://127.0.0.1:8080/health').then(r=>r.text()).then(console.log)"
```

## Локальная проверка образов

```sh
docker compose build
```

Локальный запуск требует заполненного `.env` (compose подставляет обязательные
переменные для всех сервисов, даже если поднимать не весь стек). Для проверки
без туннеля поднимите только внутренние сервисы:

```sh
docker compose up -d mongo backend frontend
curl http://localhost/health   # порт не опубликован, см. ниже
```

Порты наружу не публикуются, поэтому локально проверять проще через
`docker compose exec frontend wget -qO- http://localhost/health`.
