# Учебник по проекту local-atp

Этот файл — персональный учебник. Он объясняет, как устроен проект, как фронтенд связан с бэкендом и как работает PostgreSQL — **на примере реального кода** из репозитория. Каждый раздел ссылается на конкретные файлы и строки: открой их рядом с текстом.

> **См. также:** `AGENTS.md` — инструкции для AI-агентов (конвенции, guardrails), `README.md` — продуктовое описание.

> **Как читать:** ссылки вида `app/api/actions.ts:14` означают «файл `app/api/actions.ts`, строка 14». Открывай файл и смотри код, пока читаешь теорию.

---

## Часть 1. Общая картина: что есть что

### 1.1. Одна фраза о проекте

Это Next.js-приложение: **браузер показывает страницы, сервер рядом же (в одном процессе Next) ходит в PostgreSQL.** Бэкенд-логика — это не отдельный сервер на Express, а функции внутри папки `app/`. Это современный подход Next.js App Router.

### 1.2. Структура проекта целиком

```
local-atp/
├── app/                        # ВСЁ приложение живёт тут (App Router)
│   ├── layout.tsx              # «Обёртка» всех страниц: шапка, навигация, тема
│   ├── page.tsx                # Страница "/" (главная)
│   ├── globals.css             # Стили Tailwind
│   │
│   ├── api/
│   │   └── actions.ts          # ЕДИНСТВЕННОЕ место записи в БД (Server Actions)
│   │
│   ├── seasons/                # Раздел «Сезоны»
│   │   ├── page.tsx            #   страница
│   │   ├── api.ts              #   чтение из БД
│   │   ├── dialog.tsx          #   модалка с формой добавления
│   │   ├── helpers.tsx         #   рендер таблицы (тело/шапка/скелетон)
│   │   ├── types.ts            #   TypeScript-интерфейсы
│   │   └── loading.tsx         #   что показывать во время загрузки
│   │
│   ├── tours/                  # Раздел «Игровые дни» (+ api/route.ts с GET)
│   ├── players/                # Раздел «Игроки»
│   ├── add_games/              # Раздел «Добавить матчи» (самый сложный)
│   │   └── api/
│   │       ├── get_data/       #   GET-роут: справочники для формы
│   │       └── get_tours/      #   GET-роут: все туры
│   │
│   ├── seed/route.ts           # GET /seed — создаёт таблицы и сидирует данные
│   ├── components/             # Переиспользуемые компоненты (TournirTable, Select, Loader)
│   ├── ui/                     # Лого, шрифты, навигация
│   ├── lib/                    # db.ts (подключение к БД), типы БД, данные для сида
│   ├── consts/common.ts        # URLS — константы маршрутов
│   └── utils/common.ts         # debounce
│
├── .env                        # Секреты (НЕ в git): POSTGRES_URL_LAYERO
├── next.config.ts              # Почти пустой
├── package.json                # Зависимости и скрипты
└── tsconfig.json               # Настройки TypeScript + алиасы путей
```

**Ключевая идея App Router:** имя файла = маршрут в URL. `app/seasons/page.tsx` — это страница `/seasons`. `app/seed/route.ts` — это endpoint `/seed`. Папка `app/` — это и есть карта сайта.

---

## Часть 2. Как работает Next.js в этом проекте

### 2.1. Две вселенные: Сервер и Клиент

Next.js выполняет код в двух средах. Это **главное**, что нужно понять:

| | Сервер (Server Component) | Клиент (Client Component) |
| :--- | :--- | :--- |
| Где выполняется | На машине, где запущен `npm run dev` | В браузере пользователя |
| Может читать БД? | ✅ Да | ❌ Нет |
| Может использовать хуки (`useState`, `useEffect`)? | ❌ Нет | ✅ Да |
| Может обрабатывать события (`onClick`)? | ❌ Нет | ✅ Да |
| Директива | `"use server"` на первой строке (или ничего — по умолчанию) | `"use client"` на первой строке |

**Как это выглядит в проекте:**

Серверный компонент (читает БД напрямую) — `app/seasons/page.tsx:1`:

```tsx
"use server";                        // ← этот файл выполняется на сервере

export default async function Page() {
  const { seasons } = await getSeasons();   // ← прямой вызов в БД, без fetch!
  // ...рендерим таблицу
}
```

Клиентский компонент (интерактив, хуки) — `app/tours/page.tsx:1`:

```tsx
"use client";                        // ← этот файл выполняется в браузере

export default function Page() {
  const [data, setData] = useState(initdata);
  // данные получаем через fetch к нашему же API-роуту (см. 3.3)
}
```

**Почему так?** Серверные компоненты быстрее и безопаснее: секрет `POSTGRES_URL_LAYERO` не попадает в браузер, запросы к БД идут «рядом» с ней. Но они «мертвые» — не реагируют на клики. Клиентские — живые, но не имеют доступа к БД. Поэтому в проекте смешанный подход: страница-сервер читает данные, а интерактивные куски (диалоги, формы) — клиент.

### 2.2. Как страница собирается: layout → page

`app/layout.tsx:36-44` — корневой layout, общий каркас для ВСЕХ страниц:

```tsx
<Theme>                              {/* тема Radix UI */}
  <div className='flex min-h-screen flex-col p-6'>
    <div className='flex h-20 ...'> <AtpLogo /> </div>   {/* шапка с лого */}
    <Navigation />                   {/* вкладки навигации */}
    {children}                       {/* ← сюда подставляется текущая страница */}
  </div>
</Theme>
```

`{children}` — это «гнездо», куда Next подставляет контент конкретной страницы. Открой `app/page.tsx` — это главная, она попадёт в `{children}`.

### 2.3. Навигация

`app/ui/navigation/Navigation.tsx:8-21` — вкладки. Обрати внимание: компонент помечен `"use client"` (строка 1), потому что использует `usePathname()` — хук, чтобы подсветить активную вкладку. URL-адреса берутся из констант `URLS` (`app/consts/common.ts`), а не пишутся строками — это защита от опечаток.

---

## Часть 3. Как фронтенд связан с бэкендом

В проекте **два канала** связи. Оба активно используются.

### 3.1. Канал №1: Server Actions (запись)

Для изменения данных (создать сезон, добавить матч) используются Server Actions — асинхронные функции, которые выполняются на сервере, но вызываются прямо из клиентского кода **как обычные функции**. Без ручного `fetch`, без API-эндпоинтов.

Вся запись — в одном файле `app/api/actions.ts`. Разберём создание сезона построчно, `app/api/actions.ts:36-48`:

```ts
"use server";                                  // строка 1 файла — файл целиком серверный

import { revalidatePath } from "next/cache";   // строка 6

export const createSeason = async (data: { year: string }) => {  // строка 36
  const { year } = data;
  const path = URLS.seasons;
  try {
    await sql`
      INSERT INTO seasons (id, year, name)     // строка 40-42: SQL-запрос
      VALUES (${uuidv4()}, ${Number(year)}, ${`Season ${year}`})
    `;                                         // переменные в ${} — защита от SQL-инъекций
  } catch (err) {
    console.error(err);
  }
  revalidatePath(path);                        // строка 47: обновить кеш страницы /seasons
};
```

**Разбор ключевых механик:**

1. **`sql\`...\``** — это не строка, а тегированный шаблон от библиотеки `postgres`. Переменные `${year}` подставляются **параметризованно** (как плейсхолдеры), а не склеиваются в строку. Это защищает от SQL-инъекций. Никогда не пиши `sql\`... ${year} ...\`` через обычную строку с `+`.

2. **`revalidatePath(URLS.seasons)`** — после записи в БД Next сбрасывает кеш страницы `/seasons`, и при следующем заходе она перерендерится с новыми данными. Без этого изменения появились бы только после перезапуска.

**Как клиент вызывает серверную функцию?** Вот это и есть магия Server Actions. Клиентский диалог `app/seasons/dialog.tsx:51` просто импортирует и вызывает:

```tsx
import { createSeason } from "@/app/api/actions";   // импорт серверной функции в клиент!
// ...
createSeason(values);   // вызов как обычной функции; Next сам сделает HTTP-запрос под капотом
```

Под капотом Next превращает вызов в POST-запрос к серверу, но для разработчика это выглядит как обычный вызов функции.

### 3.2. Что происходит при добавлении матча (полный цикл)

Самый показательный флоу — добавление матчей. Тут задействовано всё сразу. Идём по цепочке:

**Шаг 1 — клиент собирает данные.** `app/add_games/page.tsx` (клиент, `"use client"`). Пользователь заполняет форму Formik (до 10 матчей через `FieldArray`, строка 103). Кнопка Save → `onSubmit(values)` → `helpers.ts`.

**Шаг 2 — подготовка данных.** `app/add_games/helpers.ts:55-110`. Функция `onSubmit` для каждого матча вычисляет победителя и **агрегирует очки в памяти** через `Map`:

```ts
const winnerPoints = 3;                              // константа
const toursHashMap = new Map<TourKey, number>();     // ключ: "seasonId-tourId-playerId"
// ...
if (tourTableItemIndex) {                            // если игрок уже есть в списке
  (toursTableData[tourTableItemIndex][3] as number) += winnerPoints;  // суммируем
} else {
  toursTableData.push([item.season_id, item.tour_id, winner, winnerPoints]);
}
```

Почему так? В одной форме может быть несколько матчей с одним победителем — очки надо сложить до отправки в БД. Результат: три массива — `body` (сами матчи), `seasonsTableData` (очки по сезонам), `toursTableData` (очки по турам).

**Шаг 3 — Server Action.** Всё улетает в `postFormGames` (`app/api/actions.ts:131-146`), который запускает три записи параллельно:

```ts
const promise1 = addGames(games);            // вставка матчей в таблицу games
const promise2 = updateSeasonTable(seasonsData);  // очки в seasons_table
const promise3 = updateTourTable(toursData);      // очки в tours_table
Promise.all([promise1, promise2, promise3]).then(...)
```

### 3.3. Канал №2: Route Handlers (GET-запросы)

Для чтения данных клиентскими компонентами в проекте используются классические GET-эндпоинты — файлы `route.ts`. Это «мини-backend» внутри Next.

Пример: `app/tours/api/route.ts:32-40`:

```ts
export async function GET() {                    // обработчик GET /tours/api
  try {
    const response = await getTours();           // читает БД
    return Response.json(response, { status: 200 });  // отдаёт JSON
  } catch (error) {
    return Response.json(error, { status: 500 });
  }
}
```

**Кто его вызывает?** Клиентская страница `app/tours/page.tsx` через общий хелпер `getData` из `app/utils/common.ts` (обёртка над `fetch`: кидает ошибку при `!response.ok`, парсит JSON):

```tsx
useEffect(() => {
  getData<ITourWithSeason>(`${URLS.tours}${URLS.api}`, setData, setError);
}, []);                                       // один раз при монтировании
```

Тот же хелпер использует `app/add_games/page.tsx` со своим URL (`${URLS.add_games}${URLS.api}${URLS.get_data}`).

> **Ошибки.** `getData` сам ловит сбои: при неуспешном ответе бросает ошибку внутрь и передаёт её текст коллбэку `setError` → страница рисует `<Callout color='ruby'>`. `setData` и `setError` — опциональные; если `setError` не передан, ошибка перебрасывается дальше (можно дочить `.catch`). ErrorBoundary тут не поможет: границы ошибок ловят только ошибки рендера, а не асинхронные. `<ErrorBoundary>` из `app/components/ErrorBoundary.tsx` оборачивает страницу и ловит ошибки уже в самом рендере (кривые данные, падение Radix/Formik-дерева).

**Почему тут fetch, а не прямой вызов как в seasons?** Потому что `tours/page.tsx` — клиентский компонент (`"use client"`), а клиент не может вызвать функцию чтения БД напрямую. Значение URL склеивается из констант: `URLS.tours` (`/tours`) + `URLS.api` (`/api`) = `/tours/api` — это и есть путь к файлу `app/tours/api/route.ts`.

> **Правило проекта:** чтение серверными компонентами — прямой вызов `get*` функций; чтение клиентскими — через `fetch` к `route.ts`; запись — только Server Actions из `app/api/actions.ts`.

> **Нюанс со статикой:** серверные страницы (`app/page.tsx`, `seasons`, `players`) помечены `export const dynamic = "force-dynamic"`. Без этого Next на этапе `next build` запекает их в статический HTML: данные «замораживаются» моментом сборки, а если БД на билде недоступна (например, нет env-переменной) — try/catch вернёт пустой массив и страница запечётся **пустой** до следующего деплоя. Это ровно та ловушка, из-за которой после миграции на Layero страницы показывали пустые таблицы, хотя API отдавал данные.

---

## Часть 4. PostgreSQL и SQL — по коду проекта

Ты плохо помнишь SQL — нормально, вспомним на реальных запросах проекта.

### 4.1. Что такое PostgreSQL здесь

Это отдельная программа (база данных), которая хранит таблицы. Приложение подключается к ней по сети через строку `POSTGRES_URL_LAYERO` из `.env` (на проде — та же переменная из дашборда хостинга, Layero). Драйвер `postgres` (postgres.js) даёт объект `sql`, через который шлём запросы.

Подключение создаётся **в каждом модуле отдельно** через `createSql()` из `app/lib/db.ts`, например `app/seasons/api.ts:5`:

```ts
const sql = createSql();
```

- внутри `app/lib/db.ts` читается `process.env.POSTGRES_URL_LAYERO`; если её нет — бросается понятная ошибка сразу при импорте модуля (иначе postgres.js молча уходит на дефолт localhost:5432 и падает с неочевидным `ECONNREFUSED`);
- `ssl: "require"` — требовать шифрованное соединение (нужно для облачных БД: Vercel, Neon, Layero).

### 4.2. Как создаются таблицы (DDL): разбор сида

Файл `app/seed/route.ts` — это «конструктор БД». Открывается в браузере по адресу `/seed` и выполняет SQL. Посмотрим на создание таблицы матчей, `app/seed/route.ts:74-86`:

```sql
CREATE TABLE IF NOT EXISTS games (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,   -- UUID, генерируется автоматически, первичный ключ
  season_id UUID NOT NULL,                          -- ссылка на сезон, обязательное
  tour_id UUID NOT NULL,
  time TIMESTAMP NOT NULL,
  date VARCHAR(20) NOT NULL,                        -- строка до 20 символов
  player1 UUID NOT NULL,
  player2 UUID NOT NULL,
  player1_score INT NOT NULL,                       -- целое число
  player2_score INT NOT NULL,
  winner UUID NOT NULL,
  winner_points INT NOT NULL
);
```

**Мини-словарь SQL:**

| Конструкция | Значение |
| :--- | :--- |
| `CREATE TABLE IF NOT EXISTS` | Создать таблицу, только если её ещё нет (повторный `/seed` не упадёт) |
| `UUID`, `INT`, `VARCHAR(20)`, `TIMESTAMP` | Типы данных: UUID / целое / строка(20) / дата-время |
| `PRIMARY KEY` | Первичный ключ — уникальный идентификатор строки |
| `NOT NULL` | Поле обязательно, нельзя вставить «пусто» |
| `DEFAULT uuid_generate_v4()` | Если id не указан при вставке — БД сама сгенерирует UUID |
| `REFERENCES` (есть в др. таблицах) | Внешний ключ: значение должно существовать в другой таблице |

**Связи между таблицами** (по полям `*_id`): матч (`games`) ссылается на сезон и тур, очки (`seasons_table`) — на сезон и игрока. Это классическая схема «один-ко-многим»: у сезона много матчей.

### 4.3. Чтение: SELECT

Самый частый запрос — взять все строки. `app/seasons/api.ts:10`:

```ts
data = await sql`SELECT * FROM seasons;`;
```

- `SELECT *` — выбрать ВСЕ колонки.
- `FROM seasons` — из таблицы `seasons`.
- Результат — массив объектов, который присваивается типизированной переменной `ISeason[]`.

Выборка конкретных колонок — `app/tours/api/route.ts:14`:

```ts
await sql`SELECT id, name FROM seasons;`;   // только id и name, меньше данных
```

### 4.4. Вставка: INSERT

`app/api/actions.ts:40-43` (создание сезона):

```ts
await sql`
  INSERT INTO seasons (id, year, name)
  VALUES (${uuidv4()}, ${Number(year)}, ${`Season ${year}`})
`;
```

- `INSERT INTO <таблица> (<колонки>)` — куда и в какие колонки.
- `VALUES (...)` — какие значения. `${...}` — параметры из JS.

### 4.5. Массовая вставка и UPSERT (самое интересное)

Вот где проект по-настоящему интересен. Запись очков — `app/api/actions.ts:81-91`:

```ts
await sql`
  insert into seasons_table (season_id, player_id, score)
  select uuid(season_id), uuid(player_id), cast(score AS INTEGER)
  from (values ${sql(data)}) as new_season_table_item (season_id, player_id, score)
  on conflict (season_id, player_id) do update
  set score = excluded.score + seasons_table.score
  returning *
`;
```

Разложим по полочкам, потому что это «продвинутый» SQL:

1. **`from (values ${sql(data)})`** — `sql(data)` превращает JS-массив массивов `[[seasonId, playerId, 3], [...]]` в SQL-конструкцию `VALUES (...), (...), (...)`. То есть вставляем много строк одним запросом.

2. **`on conflict (season_id, player_id) do update`** — ключевое слово PostgreSQL **UPSERT** (UPDATE or INSERT). «Если строка с такой парой (season_id, player_id) уже есть — не падай с ошибкой дубля, а сделай UPDATE».

3. **`set score = excluded.score + seasons_table.score`** — магия UPSERT. `excluded` — это значение, которое **пытались** вставить (то есть новые очки). Мы берём: старые очки из таблицы + новые очки = обновлённая сумма. Именно так очки «прибавляются», а не перезаписываются.

**Почему это важно понимать:** повторная отправка формы с теми же матчами прибавит очки ещё раз (удвоит). Защиты от дублей в коде нет — это осознанное решение проекта.

Тот же паттерн для туров — `app/api/actions.ts:118-129`, только ключ три колонки: `on conflict (tour_id, season_id, player_id)`.

### 4.6. Удаление: DELETE

`app/api/actions.ts:32`:

```ts
await sql`DELETE FROM tours WHERE id = ${id}`;
```

- `WHERE` — условие, без него удалились бы ВСЕ строки.

### 4.7. Соединение таблиц: подстановка имён

На главной нужно показать очки с **именами** игроков, но в `seasons_table` лежат только `player_id`. Решение на JS — `app/(home)/api.ts:13-23`:

```ts
data = await sql`SELECT * FROM seasons_table;`;
const players: IPlayer[] = await sql`SELECT * FROM players;`;
const playersMap: IResult = {};
players.forEach((player) => {
  playersMap[`${player.id}`] = player.name;    // { "uuid-1": "Иван", ... }
});
result = data.map((item) => {
  return { ...item, personName: playersMap[item.player_id] };  // подставляем имя по id
});
```

Здесь «JOIN» сделан вручную через словарь (`Map`/объект): два простых SELECT + склейка в JS. Для маленьких объёмов это читаемо и быстро. (Классический SQL-вариант был бы `SELECT * FROM seasons_table JOIN players ON players.id = seasons_table.player_id;` — в проекте он не используется, но знать полезно.)

### 4.8. Полная схема БД (источник — `app/seed/route.ts`)

| Таблица | Что хранит | Связи |
| :--- | :--- | :--- |
| `users` | Пользователи (запас на будущее, в UI нет) | — |
| `players` | Игроки (имя, email, аватар) | — |
| `seasons` | Сезоны (год, название) | — |
| `tours` | Игровые дни (дата, сезон) | `season_id` → `seasons` |
| `games` | Матчи (счёт, победитель) | `season_id`, `tour_id`, `player1/2`, `winner` → UUID игроков |
| `tours_table` | Очки игрока в туре | `tour_id` + `season_id` + `player_id` |
| `seasons_table` | Очки игрока в сезоне | `season_id` + `player_id` |

Расширение `uuid-ossp` даёт функцию `uuid_generate_v4()` для автогенерации UUID (сид, строка 17).

---

## Часть 5. Фронтенд: как устроены экраны

### 5.1. Паттерн раздела

Все разделы (`seasons`, `tours`, `players`) построены по одному шаблону — это помогает ориентироваться:

1. **`page.tsx`** — страница. Либо серверная (читает БД напрямую: `seasons`, `players`), либо клиентская (грузит через fetch: `tours`, `add_games`).
2. **`api.ts`** — функция чтения из БД (`getSeasons`, `getPlayers`).
3. **`dialog.tsx`** — клиентская модалка с формой Formik; сабмитит через Server Action.
4. **`helpers.tsx`** — чистые функции рендера таблицы: `tableHead`, `tableBody`, `skeletonBody` (пока данных нет — рисуются серые плашки `<Skeleton />`).
5. **`types.ts`** — интерфейсы с префиксом `I`.

Пример «скелетона» — `app/seasons/helpers.tsx:16-27`: пока `seasons` пустой, в таблице рисуются пустые `<Skeleton />`, чтобы верстка не прыгала.

### 5.2. Формы: Formik

Проект использует Formik (не React Hook Form). Паттерн — `app/players/dialog.tsx:45-74`:

```tsx
<Formik
  initialValues={{ name: "", email: "" }}
  validate={(values) => { /* ручная валидация, без Yup */ }}
  onSubmit={async (values) => {
    const result = await createPlayer(values);   // Server Action
    if (result.success) { resetForm(); setOpen(false); }
  }}
>
```

Особенности: валидация пишется руками (регулярки на имя и email в `dialog.tsx:47-63`), без библиотеки Yup.

### 5.3. Самая сложная страница: add_games

`app/add_games/page.tsx` — клиентский компонент с динамическим списком матчей:
- `FieldArray` (строка 103) — компонент Formik для массива полей: кнопки «Add game» / «Remove» добавляют и удаляют карточки матчей (до 10).
- `motion.div` (строка 108) — анимация появления карточки из библиотеки `motion`.
- Счёт подсвечивается зелёным у лидера через `comparePoints` (`helpers.ts:134`).
- Валидация: пустые поля запрещены, счёт только числами, ничья (`player1_score === player2_score`) запрещена (`helpers.ts:15-50`).

---

## Часть 6. Потоки данных: три сквозных примера

### 6.1. Открыть главную (только сервер)

```
Браузер → GET /
  → app/page.tsx (сервер)
    → getSeasonsTable()        app/(home)/api.ts:8
      → sql SELECT seasons_table + players
    → рендер TournirTable
  → HTML с готовыми данными в браузер
```
Ни одного fetch в браузере — данные «зашиты» в HTML на сервере.

### 6.2. Добавить сезон (клиент → Server Action → БД)

```
Браузер: клик "Add new Season" → Dialog (клиент, app/seasons/dialog.tsx)
  → createSeason(values)       вызов как функции, но это Server Action
    → app/api/actions.ts:36    выполнение на сервере
      → sql INSERT INTO seasons
      → revalidatePath('/seasons')   сброс кеша
  → страница /seasons перерендеривается с новым сезоном
```

### 6.3. Открыть туры (клиент → Route Handler → БД)

```
Браузер → страница /tours (клиент, "use client")
  → fetch('/tours/api')        app/tours/page.tsx:20
    → app/tours/api/route.ts   GET (сервер)
      → sql SELECT tours + seasons
  → JSON → setData → перерендер таблицы
```

---

## Часть 7. Шпаргалка для возвращения в проект

**Запуск:**
```bash
cd ~/Desktop/js/local-atp
npm install
echo 'POSTGRES_URL_LAYERO=postgres://user:pass@host:5432/db' > .env
npm run dev
# в браузере: http://localhost:3000/seed  ← создаст таблицы и тестовые данные
```

**Проверки перед коммитом:**
```bash
npx tsc --noEmit   # типы — обязан быть 0 ошибок
npm run lint       # 6 известных ошибок в add_games/page.tsx — норма, не добавляй новых
```

**Где что искать:**
| Хочу... | Иду в |
| :--- | :--- |
| Посмотреть SQL-запросы записи | `app/api/actions.ts` |
| Посмотреть схему таблиц | `app/seed/route.ts` |
| Добавить страницу | новая папка в `app/` + файл `page.tsx` + пункт в `app/ui/navigation/Navigation.tsx` |
| Изменить «сколько очков за победу» | `app/add_games/helpers.ts:56` (`const winnerPoints = 3`) |
| Изменить навигацию | `app/ui/navigation/Navigation.tsx` + `app/consts/common.ts` |

**Три вещи, которые легко забыть:**
1. Клиентские страницы не могут читать БД напрямую — только через `fetch` к `route.ts`.
2. После записи в БД нужен `revalidatePath`, иначе страница не обновится.
3. `${...}` внутри `` sql`...` `` — единственный безопасный способ подставлять значения (никогда не склеивай строки через `+`).
