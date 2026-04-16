# ЮрCRM — Юридическая CRM

Система управления юридическими заявками для приёмной и юридического отдела.

## Как запустить локально (Docker)

### Требования
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows / macOS) или Docker + Docker Compose (Linux)

### Запуск

```bash
# 1. Клонируйте репозиторий (или скачайте архив из Replit)
git clone <url-репозитория>
cd <папка-проекта>

# 2. Соберите и запустите одной командой
docker compose up --build
```

При первом запуске Docker:
1. Скачает образ PostgreSQL 16
2. Соберёт приложение из исходного кода (~3–5 минут)
3. Автоматически создаст таблицы в базе данных
4. Добавит 4 стандартных пользователя

После запуска откройте в браузере: **http://localhost:3000**

### Пользователи по умолчанию

| ФИО | Email | Роль |
|-----|-------|------|
| Светлана Соколова | svetlana@legal.ru | Секретарь |
| Иван Петров | ivan@legal.ru | Юрист |
| Мария Сидорова | maria@legal.ru | Юрист |
| Дмитрий Козлов | dmitry@legal.ru | Юрист |

### Остановка

```bash
docker compose down          # остановить (данные сохраняются)
docker compose down -v       # остановить и удалить базу данных
```

### Обновление приложения

```bash
git pull
docker compose up --build
```

## Переменные окружения (для собственного PostgreSQL)

Если вы хотите использовать свою базу данных, создайте файл `.env` в корне проекта:

```env
DATABASE_URL=postgres://пользователь:пароль@хост:5432/база_данных
```

Затем измените `docker-compose.yml` или запустите только сервер приложения:

```bash
DATABASE_URL=postgres://... docker compose up app
```

## Структура проекта

```
artifacts/
  api-server/   Express API-сервер (Node.js)
  legal-crm/    React-фронтенд (Vite)
lib/
  db/           Drizzle ORM схема и миграции
  api-spec/     OpenAPI спецификация
  api-client-react/  Сгенерированный React Query клиент
scripts/
  setup-db.mjs  Инициализация БД при первом запуске
Dockerfile
docker-compose.yml
```
