# Local ATP

Веб-приложение для учёта результатов локальных теннисных турниров среди друзей по мотивам рейтинга ATP: сезоны, игровые дни, игроки, матчи и итоговые турнирные таблицы с очками.

## Возможности

- **Сезоны** (`/seasons`) — создание сезона по году (имя генерируется как `Season <год>`), список сезонов.
- **Игровые дни / туры** (`/tours`) — создание тура внутри сезона с указанием даты, список туров с привязкой к сезону.
- **Игроки** (`/players`) — добавление игроков (имя, email), аватар по умолчанию `public/players/no-avatar.png`.
- **Добавление матчей** (`/add_games`) — форма с динамическим списком матчей (до 10 за раз): сезон → тур → игроки → счёт. Валидация: обязательные поля, счёт только числами, ничьих быть не может (одинаковый счёт запрещён). Поле счёта подсвечивается зелёным у лидера.
- **Главная** (`/`) — инструкция по работе с приложением и сводная таблица сезона (`TournirTable`) с очками игроков.

## Технологический стек

- **Next.js 16** (App Router) + **React 19** + **TypeScript 5**
- **Tailwind CSS 4** + **Radix UI Themes** (`@radix-ui/themes`, `@radix-ui/react-icons`, `tailwindcss-radix`)
- **PostgreSQL** через драйвер [`postgres.js`](https://github.com/porsager/postgres) (подключение с `ssl: "require"`)
- **Formik** — форма добавления матчей
- **motion** (Framer Motion) — анимация карточек матчей
- **bcrypt** — хеширование паролей пользователей при сидировании
- **uuid** — генерация id при вставках
- **@vercel/speed-insights** — замеры производительности

## Как пользоваться (рабочий процесс)

Порядок, зашитый на главную страницу:

1. Добавьте новый сезон/год, если стартовал новый сезон (`/seasons`).
2. Добавьте игровой день (`/tours`).
3. Добавьте новых игроков, если такие были (`/players`).
4. Добавьте матчи: не забудьте указать игроков, сезон, тур и счёт (`/add_games`).
5. Enjoy — очки автоматически попадут в турнирную и сезонную таблицы.

## Система начисления очков

- За каждый выигранный матч победитель получает **3 очка** (константа `winnerPoints` в `app/add_games/helpers.ts:55`).
- Очки агрегируются в две таблицы:
  - `tours_table` — очки игрока в рамках конкретного тура;
  - `seasons_table` — сумма очков игрока за сезон (выводится на главной).
- Запись идёт через `INSERT ... ON CONFLICT DO UPDATE` с суммированием (`score = excluded.score + seasons_table.score`, `app/api/actions.ts`), то есть повторная отправка тех же матчей удвоит очки — дублей в форме нет, поэтому удаление матча не предусмотрено.

## Структура проекта

```
app/
├── page.tsx                  # Главная: инструкция + таблица сезона
├── layout.tsx                # Корневой layout: шрифты Geist, Radix Theme, навигация, логотип
├── (home)/                   # Данные для главной (api.ts, types.ts)
├── seasons/                  # Страница сезонов: page, dialog, helpers, api, types
├── tours/                    # Страница туров + GET /tours/api
├── players/                  # Страница игроков
├── add_games/                # Форма добавления матчей
│   └── api/
│       ├── get_data/         # GET: сезоны + игроки + туры, сгруппированные по сезонам
│       └── get_tours/        # GET: все туры
├── api/actions.ts            # Server Actions: CRUD туров/сезонов/игроков, запись матчей и очков
├── seed/route.ts             # GET /seed — создание таблиц и наполнение тестовыми данными
├── components/               # Переиспользуемые: TournirTable, Select, Loader, DatePicker
├── consts/common.ts          # URLS — маршруты приложения
├── lib/                      # Описание типов данных БД и тестовые данные для сида
├── ui/                       # AtpLogo, шрифты, Navigation (TabNav из Radix)
└── utils/common.ts
```

## База данных

Схема создаётся роутом `GET /seed` (`app/seed/route.ts`), тестовые данные берутся из `app/lib/placeholder-data.ts`:

| Таблица | Назначение | Ключевые поля |
| --- | --- | --- |
| `users` | Пользователи (заложено на будущее, в UI не используется) | `id`, `name`, `email` unique, `password` (bcrypt) |
| `players` | Игроки | `id`, `name`, `email`, `image_url` |
| `seasons` | Сезоны | `id`, `year SMALLINT`, `name` |
| `tours` | Игровые дни | `id`, `season_id`, `name`, `date` |
| `games` | Матчи | `id`, `season_id`, `tour_id`, `time`, `date`, `player1`/`player2`, `player1_score`/`player2_score`, `winner`, `winner_points` |
| `tours_table` | Очки игроков по турам | `tour_id`, `season_id`, `player_id`, `score` |
| `seasons_table` | Очки игроков по сезонам | `season_id`, `player_id`, `score` |

Расширение `uuid-ossp` используется как источник UUID по умолчанию.

## Запуск

Требования: Node.js 20+, доступ к PostgreSQL.

```bash
# 1. Установить зависимости
npm install        # или pnpm install

# 2. Создать .env в корне проекта (файл в .gitignore)
#    POSTGRES_URL=postgres://user:password@host:5432/database

# 3. Запустить dev-сервер
npm run dev

# 4. Открыть http://localhost:3000/seed — создать таблицы и наполнить БД тестовыми данными
```

Переменные окружения:

| Переменная | Назначение |
| --- | --- |
| `POSTGRES_URL` | Строка подключения к PostgreSQL (используется со `ssl: "require"` — подходит для Vercel Postgres / Neon без доработок) |

## Скрипты

| Команда | Действие |
| --- | --- |
| `npm run dev` | Dev-сервер на http://localhost:3000 |
| `npm run build` | Продакшн-сборка |
| `npm run start` | Запуск собранного приложения |
| `npm run lint` | ESLint (eslint-config-next) |

## API

| Метод и путь | Описание |
| --- | --- |
| `GET /seed` | Создаёт таблицы и сидирует тестовые данные |
| `GET /tours/api` | Туры с подставленными именами сезонов |
| `GET /add_games/api/get_data` | Сезоны, игроки и туры, сгруппированные по сезонам (данные для формы матчей) |
| `GET /add_games/api/get_tours` | Все туры |

Записывающая логика вынесена в Server Actions (`app/api/actions.ts`): `createTour`, `removeTour`, `createSeason`, `createPlayer`, `addGames`, `updateSeasonTable`, `updateTourTable`, `postFormGames`. После изменений вызывается `revalidatePath` для соответствующего раздела.

## Известные особенности

- Зависимости `mongodb`, `@neondatabase/serverless` и `pg` объявлены в `package.json`, но в коде не используются — все обращения к БД идут через `postgres.js` и `POSTGRES_URL`.
- Функции `createUniqueSeason` / `createUniqueTour` (уникальные индексы для таблиц очков) существуют, но вызов в `postFormGames` закомментирован — перед включением убедитесь, что в таблицах нет дублей `(season_id, player_id)` / `(tour_id, season_id, player_id)`.
- `metadata` в `app/layout.tsx` пока содержит заглушки create-next-app («Create Next App») — стоит обновить под проект.
- Интерфейс навигации на английском, часть подсказок и комментариев — на русском.
