# DECISIONS — Закон и Порядок РК

## Проект
- Название: **Закон и Порядок РК**
- npm-пакет: `zakon-poryadok-rk` (из-за ограничений npm на пробелы в имени папки)

## i18n
- Локаль в URL: `/ru/...`, `/kk/...` через сегмент `[locale]` (стандарт next-intl App Router).
- Редирект с `/` на `/ru` по умолчанию; предпочтение языка из cookie `NEXT_LOCALE`.

## Шрифт
- **Manrope** через `next/font/google` — поддержка кириллицы и казахских букв (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І).

## Дизайн
- Светлая тема по умолчанию (тёплый белый `#FAFAF7`, текст `#14213D`, синий `#1D4ED8`, золото `#F5B301` / `#B8860B`).
- Тёмная тема отложена; при наличии времени добавим позже.

## Аутентификация
- NextAuth (Auth.js) v5 beta с Credentials; SMS/email — через `NotificationService` (в dev — консоль).

## Хранилище
- `StorageService`: локально `/uploads` вне `public`; позже S3-совместимое хранилище.

## Платежи
- `PaymentService` с mock в dev; конфиг тарифов — `pricing.config.ts`.

## ИИ
- Anthropic Claude API только с сервера; structured JSON + zod; SSE-стриминг.
- Без ключа API бот возвращает демо-ответ по шаблону (для локальной разработки).

## База данных
- **Локально:** SQLite (`file:./dev.db`) — Docker/PostgreSQL на машине недоступны.
- **Прод:** переключить `provider` на `postgresql` и указать `DATABASE_URL`.
- `LawyerProfile.specialization` хранится как JSON-массив строк (совместимо с SQLite).

## Возраст
- Возраст считается на сервере по `birthDate`; клиентский параметр возраста игнорируется для RBAC.
