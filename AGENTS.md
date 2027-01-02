# AGENTS.md

Инструкции для AI-агентов, работающих с проектом **local-atp**. Прочти этот файл полностью перед первой задачей — здесь всё, что нужно для работы без изучения кодовой базы с нуля. Подробное описание продуктовое — в `README.md`.

> Учебник по архитектуре и SQL для человека (не для агента) — в `TUTORIAL.md`: там же код проекта разобран по строкам с навигационными ссылками.

## Что это за проект

Веб-приложение для учёта результатов локальных теннисных турниров среди друзей по мотивам рейтинга ATP. Не публичный сервис, а личный инструмент: сезоны → игровые дни (туры) → игроки → матчи → турнирные таблицы с очками. Победа в матче = **3 очка** (константа `winnerPoints` в `app/add_games/helpers.ts`).

## Стек и версии (фиксируй в решениях)

| Технология | Версия | Комментарий |
| --- | --- | --- |
| Next.js | 16.0.10 | App Router, Server Components по умолчанию |
| React | 19.2 | |
| TypeScript | 5.x | `strict: true`, компиляция чистая (`tsc --noEmit` = 0 ошибок) |
| PostgreSQL | — | драйвер только `postgres` (postgres.js), тегированные шаблоны |
| Tailwind CSS | 4 | через `@tailwindcss/postcss`, конфиг `tailwind.config.js` (только плагин `tailwindcss-radix`) |
| Radix UI Themes | 3.x | все базовые компоненты (Table, Dialog, Select, Button, TextField, Skeleton) + `@radix-ui/react-icons` |
| Formik | 2.4 | все формы (без Yup — валидация руками) |
| motion (Framer Motion) | 12 | анимация карточек матчей в `add_games` |
| bcrypt, uuid | — | сидинг пользователей / генерация id при вставках |
| `@vercel/speed-insights` | — | замер производительности в `layout.tsx` |

**Мёртвые зависимости (объявлены, но не используются):** `mongodb`, `@neondatabase/serverless`, `pg`. Не добавляй новые драйверы БД, не импортируй эти пакеты — весь доступ к БД идёт через `postgres`.

## Команды

```bash
npm install        # или pnpm install (есть pnpm-lock.yaml и package-lock.json — оба валидны)
npm run dev        # http://localhost:3000
npm run build      # продакшн-сборка
npm run lint       # ESLint (eslint-config-next)
npx tsc --noEmit   # проверка типов — ДОЛЖНА быть чистой (сейчас 0 ошибок)

# Инициализация БД (только после настройки .env!):
# открыть в браузере http://localhost:3000/seed
```

**Текущее состояние линта:** 6 предсуществующих ошибок (все — `@ts-ignore` в `app/add_games/page.tsx`, правило `ban-ts-comment`) + 13 предупреждений про неиспользуемые переменные. Это известное состояние — не «чините» их мимоходом в рамках других задач, но и не добавляйте новых.

## Окружение

- Файл `.env` в корне (в `.gitignore`, в репозитории отсутствует). Обязателен один ключ:
  `POSTGRES_URL_LAYERO=postgres://user:password@host:5432/database` (локально; на проде — эта же переменная в дашборде хостинга, Layero)
- Подключение — только через `createSql()` из `app/lib/db.ts`: инстанс `postgres.js` со `ssl: "require"` и гвардом (переменной нет → понятная ошибка при импорте модуля, а не ECONNREFUSED на localhost:5432). **Не убирайте `ssl: "require"`** — без него коннект к облачным БД не поднимется.
- Node.js 20+.
- Никогда не коммить `.env` и не печатай его значения в логи/ответы.

## Архитектура

Это App Router Next.js: страницы = серверные компоненты по умолчанию, интерактивные островки — `"use client"`. Директории `app/**` являются маршрутами; совпадение имён файла и сегмента URL — не случайность.

```
app/
├── layout.tsx            # Корневой layout: шрифты Geist, Radix <Theme>, AtpLogo, Navigation, SpeedInsights
├── page.tsx              # "/" — инструкция + TournirTable (сезонная таблица)
├── globals.css           # Tailwind v4 (@import "tailwindcss") + @theme inline
├── api/actions.ts        # ВСЕ Server Actions (запись в БД): createTour, removeTour, createSeason,
│                         # createPlayer, addGames, updateSeasonTable, updateTourTable, postFormGames
├── (home)/               # api.ts (getSeasonsTable), types.ts — данные главной
├── seasons/              # СRUD-страницы по шаблону: page.tsx + api.ts + dialog.tsx + helpers.tsx + types.ts + loading.tsx
├── tours/                # + api/route.ts (GET /tours/api)
├── players/              # аватар по умолчанию public/players/no-avatar.png
├── add_games/            # самая сложная страница: Formik + FieldArray (до 10 матчей),
│   ├── page.tsx          #   client-компонент, грузит справочники через fetch
│   ├── helpers.ts        #   onValidateForm / onSubmit / onValidateScore / comparePoints
│   ├── types.ts          #   IGamePostData, IGameFormValues, IResponseData, TourKey/SeasonKey
│   └── api/              #   get_data/ (сезоны+игроки+туры по сезонам), get_tours/ — GET-роуты
├── seed/route.ts         # GET /seed — CREATE TABLE IF NOT EXISTS + наполнение из lib/placeholder-data.ts
├── components/           # TournirTable, Select/ (обёртка над Radix Select), Loader/, datepicker.tsx, ErrorBoundary.tsx (ошибки РЕНДЕРА; async-ошибки fetch ему недоступны — их ловит .catch у getData)
├── ui/                   # AtpLogo, fonts.ts, navigation/ (TabNav, "use client")
├── lib/                  # db.ts (createSql — единая точка подключения к БД с гвардом env), definitions.ts (типы БД), placeholder-data.ts (тестовые данные сида)
├── consts/common.ts      # URLS — все маршруты приложения
└── utils/common.ts       # debounce (типизированный дженерик) + getData<T> (fetch-обёртка для клиентских страниц)
```

**Статика:** серверные страницы `app/page.tsx`, `app/seasons/page.tsx`, `app/players/page.tsx` помечены `export const dynamic = "force-dynamic"` — рендерятся на каждый запрос. **Не убирайте**: без этого Next запекает их в статику на `next build`, и страницы «замораживаются» состоянием БД на момент билда (а при недоступной БД на билде — запекаются пустыми до следующего деплоя). Клиентские страницы (`tours`, `add_games`) не трогаем — их данные грузятся в браузере.

### Соглашения по данным — выдерживай их в новом коде

1. **Каждый модуль с запросами создаёт свой инстанс `sql`** через `createSql()` из `app/lib/db.ts` (8 мест: `api/actions.ts`, `seasons/api.ts`, `players/api.ts`, `(home)/api.ts`, роуты `tours`, `add_games/api/*`, `seed/route.ts`). Это осознанный паттерн проекта, не дублирование — так сделано везде. Новые модули БД — так же.
2. **Чтение:** `await sql\`SELECT ...\`` внутри `get*` функций, обёрнутых в try/catch с `console.error`. Списочные функции возвращают объект `{ seasons }`, `{ players }` и т.п.
3. **Запись:** только Server Actions из `app/api/actions.ts`. После записи — `revalidatePath(URLS.<раздел>)`. Клиентские страницы (`tours`, `add_games`) данные получают через **GET Route Handlers** — общий хелпер `getData<T>(url, setData, setError)` из `app/utils/common.ts` в `useEffect`: `getData<ITourWithSeason>(`${URLS.tours}${URLS.api}`, setData, setError)`. Ошибки хелпер отдаёт коллбэку `setError` → `<Callout color='ruby'>` (ErrorBoundary их НЕ ловит: он перехватывает лишь ошибки рендера). Клиентские страницы обёрнуты в `<ErrorBoundary>` из `app/components/ErrorBoundary.tsx` с опциональным пропом `fallback`.
4. **Типы сущностей:** интерфейсы с префиксом `I` в `types.ts` рядом с фичей (`ISeason`, `ITour`, `IPlayer`, `IGamePostData`...). Доменные типы БД — в `app/lib/definitions.ts` (обрати внимание: там устаревшая форма `Game/Tour` с `month/day/year` — реальная схема в `seed/route.ts` использует `date VARCHAR` и `player1/player2`, доверяй схеме сида).
5. **Очки — UPSERT с суммированием:** `INSERT ... ON CONFLICT DO UPDATE SET score = excluded.score + seasons_table.score` (в `updateSeasonTable` / `updateTourTable`). Дублей матчей в природе нет: повторная отправка формы **удвоит очки**, удаления матчей не предусмотрено. Это задокументированное поведение, а не баг — не «исправляй» молча.
6. **Таблицы очков** (`tours_table`, `seasons_table`) сидятся без `ON CONFLICT` — повторный `/seed` на живой БД вставит дубли очков. `createUniqueSeason` / `createUniqueTour` (уникальные индексы) существуют, но вызов в `postFormGames` закомментирован.

### Схема БД (источник истины — `app/seed/route.ts`)

`users(id, name, email UNIQUE, password[bcrypt])` · `players(id, name, email, image_url)` · `seasons(id, year SMALLINT CHECK 1..9999, name)` · `tours(id, season_id, name, date VARCHAR(20))` · `games(id, season_id, tour_id, time TIMESTAMP, date, player1, player2, player1_score, player2_score INT, winner, winner_points)` · `tours_table(tour_id, season_id, player_id, score)` · `seasons_table(season_id, player_id, score)`. Расширение `uuid-ossp` — источник UUID по умолчанию; в коде id генерируются через `uuid` пакет.

## Алиасы путей (tsconfig)

`@/*` → корень · `@/components/*` → `app/components/*` · `@/app/*` → `app/*` · `@/api/*` → `app/api/*` · `@/consts/*` → `app/consts/*` · `@/utils/*` → `app/utils/*`. В коде встречаются и прямые относительные импорты (`./helpers`) — оба стиля валидны, следуй окружению файла.

## Стиль кода

- Русские и английские комментарии вперемешку — норма проекта. UI-надписи на английском.
- Кавычки и форматирование НЕ унифицированы (где-то одинарные, где-то двойные). Не делай массовых правок форматирования — они засорят diff.
- `@ts-ignore` / `@ts-expect-error` уже используются (Formik + Radix Select плохо стыкуются типами). Не удаляй без проверки, но старайся не добавлять новые без необходимости.
- Компоненты-страницы серверные **по умолчанию** — директиву `"use server"` на них НЕ ставим: она превращает файл в модуль Server Actions, где разрешены только async-функции (любой `export const`, в т.ч. обязательный `export const dynamic = "force-dynamic"`, уронит билд). `"use server"` — только для файлов с Server Actions (`app/api/actions.ts`). Переносишь интерактив в компонент → `"use client"`.
- Классы: Tailwind утилитами, Radix-компоненты через пропсы (`variant='surface'`, `color='ruby'`). Таблицы всегда `Table.Root variant='surface'` + skeleton-паттерн из `helpers.tsx` (`tableHead`/`tableBody`/`skeletonBody`).

## Типовой workflow для агента

1. Прочти этот файл + релевантный раздел `README.md`. Задачи, меняющие данные, — сверяйся со схемой в `seed/route.ts`.
2. Внеси изменения минимальным diff'ом, в существующем стиле модуля.
3. Проверь: `npx tsc --noEmit` (обязан быть 0 ошибок) и `npm run lint` (не добавляй новых ошибок; 6 известных в `add_games/page.tsx` — игнорируй).
4. Если затронута запись данных — проследи `revalidatePath`. Если новый раздел — добавь маршрут в `app/consts/common.ts` и пункт навигации в `app/ui/navigation/Navigation.tsx`.
5. Проверить вручную можно при поднятом dev-сервере; БД нужна только для e2e-потока (`/seed` создаёт тестовые данные).

## Guardrails — чего делать НЕЛЬЗЯ

- ❌ Не коммить `.env`, секреты, и не выводить `POSTGRES_URL` в код/логи.
- ❌ Не запускать `GET /seed` против продакшн-БД (дубли в таблицах очков).
- ❌ Не подключать другие драйверы БД и не трогать мёртвые зависимости в рамках продуктовых задач.
- ❌ Не менять систему начисления очков (3 за победу, суммирование через ON CONFLICT) без явной просьбы — это продуктовая логика.
- ❌ Не удалять закомментированный код в `app/api/actions.ts` (сниппеты из next-learn) и вызовы `createUniqueSeason/Tour` — автор оставляет их осознанно.
- ❌ Не «чинить» предсуществующие lint-ошибки/форматирование в файлах, которые не трогаешь по задаче.
- ❌ `metadata` в `app/layout.tsx` — заглушки create-next-app; обновление приветствуется отдельной маленькой задачей, но не смешивай с фичами.
- ❌ Внешних сетевых вызовов из серверного кода (аналитика, сторонние API) — не добавлять.

## Известные точки роста (бэклог, не блокеры)

- `metadata` в layout — заглушки.
- `postFormGames` не `await`-ит результаты (fire-and-forget `Promise.all(...).then`) — при ошибках форма об этом не узнает.
- `getSeasonsTable` на главной показывает суммы по **всем** сезонам без фильтра (возможно, задумано).
- Нет ни одного автотеста — верификация ручная (`lint` + `tsc` + dev-сервер).
- `app/lib/definitions.ts` разошёлся с реальной схемой БД (см. выше).
