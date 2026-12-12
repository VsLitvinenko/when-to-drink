# Deployment (Docker Compose + Cloudflare Tunnel)

## Требования к серверу

- Linux, Docker Engine 24+ с плагином `docker compose` (v2).
- 1 GB RAM достаточно (mongo + backend + nginx + cloudflared).
- Исходящий доступ в интернет (для pull образов, Telegram polling и туннеля).
- Входящие порты **не нужны**: единственная точка входа — Cloudflare Tunnel.

## Первый запуск

1. Скопировать конфиг и заполнить значения:

   ```sh
   cp .env.example .env
   # отредактировать .env: MONGO_PASSWORD, TUNNEL_TOKEN, TELEGRAM_TOKEN,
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

3. Настроить Cloudflare (разово, в дашборде):

   - Zero Trust → Networks → Tunnels → Create tunnel;
   - скопировать токен в `TUNNEL_TOKEN` в `.env`;
   - Public Hostname: ваш домен → `http://frontend:80`.

4. Указать в BotFather Web App URL: `https://<ваш-домен>` (то же значение — в `WEB_APP_URL` в `.env`).

5. Проверить версию:

   ```sh
   docker compose exec frontend wget -qO- http://localhost/health
   # {"health":true,"version":"latest","db":true}
   ```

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
docker compose logs -f mongo
docker compose exec backend node -e "fetch('http://127.0.0.1:8080/health').then(r=>r.text()).then(console.log)"
```

## Локальная проверка образов

```sh
docker compose build
```

Локальный запуск требует заполненного `.env` (в том числе `TUNNEL_TOKEN`).
Для проверки без туннеля можно поднять только внутренние сервисы:

```sh
docker compose up -d mongo backend frontend
curl http://localhost/health   # порт не опубликован, см. ниже
```

Порты наружу не публикуются, поэтому локально проверять проще через
`docker compose exec frontend wget -qO- http://localhost/health`.
