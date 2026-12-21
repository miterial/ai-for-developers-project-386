# Календарь звонков

[![hexlet-check](https://github.com/miterial/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/miterial/ai-for-developers-project-386/actions)

Разработайте совместно с ИИ сервис для бронирования календаря

Учебный проект Хекслета: <https://ru.hexlet.io/programs/ai-for-developers>
Как это должно работать: <https://files.hexlet.app/a/2ipc5m>

MeetMe — общий календарь звонков: владелец календаря публикует типы встреч, а гость
без регистрации бронирует свободный слот на ближайшие 14 дней. Рабочие часы владельца
фиксированы: понедельник–пятница, 09:00–18:00 по `Europe/Berlin`; часовой пояс и часы
задаются в `backend/src/main/resources/application.yml` (`meetme.owner.*`) и проверяются
при старте backend.

## Стек

- Backend: Java 25 (Temurin), Spring Boot 4.2.0, Maven 3.10.3, H2 embedded.
- Frontend: Node.js 26.15.0, pnpm 12.29.0, Vite 8.4.2, React 19.3.1,
  TypeScript 7.0.2.
  - UI: Mantine 9.9.1, including `@mantine/schedule`, `@mantine/dates`,
    `@mantine/form` and `@mantine/notifications`.

## Установка

Проект использует [mise](https://mise.jdx.dev/) для установки инструментов и
[hk](https://hk.jdx.dev/) для Git-хуков.

```bash
git clone https://github.com/miterial/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise install      # установить Java, Maven, Node.js, pnpm и остальные инструменты из mise.toml
mise run setup    # установить зависимости и Git-хуки
```

## Использование

Запустите backend и frontend в двух терминалах из корня репозитория:

```bash
mise run backend   # http://localhost:8080
mise run frontend  # http://localhost:5173
```

Frontend на `http://localhost:5173` проксирует запросы `/api` на backend
`http://localhost:8080` (переопределяется переменной `MEETME_API_PROXY_TARGET`).

Маршруты приложения:

- `/` — лендинг с переходом к бронированию.
- `/booking` — список типов встреч для гостя.
- `/booking/:meetingTypeId` — календарь на 14 дней, слоты выбранного дня, форма имени
  и подтверждение бронирования на той же странице.
- `/admin` — экран владельца календаря: секция создания типа встречи с пресетами
  длительности 15, 30 и 60 минут и секция со списком существующих типов встреч.
- `/admin/meetings` — предстоящие бронирования владельца в `Europe/Berlin`.
- Неизвестные пути перенаправляются на `/`.

### Локальная база данных и её сброс

Backend хранит данные в файловой H2 по пути `./data/booking` относительно корня
репозитория — это каталог `data/` в корне проекта (он добавлен в `.gitignore`).
В нём создаются таблицы `calendar_owner`, `meeting_type` и `booking` и один раз
идемпотентно засевается владелец календаря. При каждом старте backend выполняет
идемпотентную инициализацию схемы и сида, поэтому перезапуск не дублирует данные.

Чтобы сбросить локальные данные:

1. Остановите backend.
2. Удалите каталог `data/` в корне репозитория.
3. Запустите `mise run backend` снова — схема и владелец будут созданы заново.

Строку подключения можно переопределить переменной `SPRING_DATASOURCE_URL`, например
для отдельной временной базы:

```bash
# bash
SPRING_DATASOURCE_URL="jdbc:h2:file:/tmp/meetme-demo;LOCK_TIMEOUT=10000" mise run backend
```

```powershell
# PowerShell
$env:SPRING_DATASOURCE_URL = "jdbc:h2:file:C:/Temp/meetme-demo;LOCK_TIMEOUT=10000"
mise run backend
```

Одновременно с одной файловой базой должен работать только один процесс backend.

### Контракт API

REST API описан на TypeSpec в `contract/main.tsp`. Единая команда генерации
контракта:

```bash
mise run generate
```

Она компилирует TypeSpec и обновляет OpenAPI-документ
`contract/openapi/meetme.openapi.yaml` и TypeScript SDK в
`frontend/src/api/generated/`. Сгенерированные файлы хранятся в репозитории;
не редактируйте их вручную — меняйте `contract/main.tsp` (или
`contract/tspconfig.yaml`) и снова запускайте `mise run generate`. Проверку
актуальности артефактов, валидности OpenAPI и использования SDK можно запустить
отдельно:

```bash
mise run check-contract
```

`mise run check` проверяет актуальность и валидность артефактов, компиляцию
сгенерированного SDK и то, что продакшн-код фронтенда обращается к API только через
сгенерированный SDK. Подходящего генератора
серверной части для Java/Spring Boot в TypeSpec нет, поэтому backend написан вручную
по тому же контракту и покрыт HTTP-тестами и проверками соответствия контракту;
подробности — в `docs/typespec-contract.md`.

## Проверки

```bash
mise install            # установить инструменты из mise.toml
mise run setup          # установить Git-хуки
mise run lint           # проверить код бекенда и фронтенда
mise run test           # запустить тесты бекенда и фронтенда, включая проверки контракта
mise run generate       # собрать OpenAPI и клиентский SDK из TypeSpec-контракта
mise run check-contract # проверить сгенерированные артефакты и использование SDK
mise run test-e2e       # прогнать браузерный сценарий на реальных backend и frontend
mise run check          # запустить все проверки, как в CI
mise run fix            # применить безопасные автоисправления
```

`mise run check` — источник истины: он запускает линтер, проверку типов, API-тесты
(backend, frontend и проверки соответствия контракту), браузерный сценарий на реальном
приложении, проверки workflow, Git-хуки и сканирование секретов. Проверки блокируют
коммит и пуш. Файл `.github/workflows/hexlet-check.yml` не редактируется.

### Автоматический браузерный сценарий

```bash
mise run browser-install # установить Chromium (при необходимости вызывается из test-e2e)
mise run test-e2e        # прогнать сценарий на реальных backend и frontend
```

Задача `mise run test-e2e` сама запускает Spring Boot и Vite на свободных локальных портах
с временной файловой базой H2 через `SPRING_DATASOURCE_URL`, дожидается готовности обоих
процессов, выполняет сценарий в Chromium без моков `fetch` и перехвата запросов, затем
останавливает процессы и удаляет временную базу. Каталог `data/` разработчика не
затрагивается. Сценарий охватывает создание типов встреч в `/admin`, бронирование
гостем в `/booking`, конфликт `409 slot_unavailable` при параллельной попытке, список
бронирований в `/admin/meetings`, перезапуск backend с сохранением данных, неизвестный
тип встречи и узкий мобильный экран. Сценарий входит в `mise run check`.

### Демонстрационный сценарий

1. Запустите `mise run backend` и `mise run frontend` и откройте
   `http://localhost:5173/admin`.
2. Владелец календаря создаёт тип встречи, например `Quick sync` с описанием
   `Half hour chat` и длительностью `30` минут (можно нажать пресет `30 min`).
   Тип появляется в секции списка, а форма очищается.
3. Откройте `http://localhost:5173/booking`, выберите `Quick sync` и в календаре
   на 14 дней нажмите на доступный день — откроется попап со свободными слотами.
4. Выберите слот, введите имя гостя и нажмите `Confirm booking`. На той же странице
   появится подтверждение `You're booked!` с названием типа встречи, временем в вашем
   часовом поясе и именем гостя.
5. Откройте `http://localhost:5173/admin/meetings` — бронирование отображается в
   часовом поясе `Europe/Berlin`: на широком экране в таблице, на узком (до 48em) —
   карточками. Кнопка `Refresh` запрашивает свежий список.
6. Проверьте защиту от двойного бронирования: откройте тот же слот в другом окне,
   введите другое имя и подтвердите бронирование после первого. Второй гость получит
   сообщение `Slot unavailable` с предложением выбрать другой свободный слот, а
   календарь обновится.
7. Остановите и снова запустите backend — созданные типы встреч и бронирования
   сохранятся в `data/`. Для начала с чистой базы остановите backend и удалите
   каталог `data/`.

<!-- Добавьте примеры запуска и запись asciinema — именно это смотрит работодатель -->

## Деплой на Render

Приложение опубликовано на Render как веб-сервис в Docker-контейнере:
<https://meetme-miterial.onrender.com>. Сборка образа описана в `Dockerfile`:
frontend собирается Vite и кладётся в ресурсы backend, backend собирается Maven и
запускается на JRE. Render собирает образ из `Dockerfile` при пуше в `main`;
конфигурация сервиса описана в `render.yaml`. Backend слушает порт из переменной
окружения `PORT` (`server.port: ${PORT:8080}` в `application.yml`), health check —
`/api/health`.

Docker-образ можно собрать и запустить локально:

```bash
docker build -t meetme .
docker run --rm -p 8080:8080 -e PORT=8080 meetme
```

### Подключение Render MCP

MCP-сервер Render подключён в `opencode.json` без секретов: URL
`https://mcp.render.com/mcp` и заголовок `Authorization: Bearer {env:RENDER_API_KEY}`.
Ключ хранится только в переменной окружения. Порядок подключения:

1. Создайте API-ключ в Render Dashboard: Account Settings → API Keys, с минимальными
   правами к нужному workspace.
2. Задайте `RENDER_API_KEY` в окружении, из которого запускается OpenCode
   (`export RENDER_API_KEY=...` в bash или `$env:RENDER_API_KEY = "..."` в PowerShell).
3. Перезапустите OpenCode, чтобы он унаследовал переменную окружения.
4. Проверьте подключение командой `opencode mcp list` — сервер `render` должен быть
   `connected`, затем выберите workspace.
5. Деплой запускается инструментами Render MCP (`trigger_deploy`, `get_deploy`);
   также работает авто-деплой при пуше в `main`.

Подробнее — в `docs/render-mcp.md`.

### Ограничение хранения данных

Backend хранит данные в файловой H2 `./data/booking` внутри контейнера. На бесплатном
тарифе Render диск эфемерный: данные не сохраняются при пересборке и передеплое,
перезапуске или остановке сервиса. Кроме того, файловая H2 допускает только один
процесс backend, поэтому сервис должен работать в одном экземпляре. Для постоянного
хранения нужен Render Disk, платный инстанс без остановки по неактивности или
внешняя база данных.

## Релизы

Релизы автоматизированы через [release-please](https://github.com/googleapis/release-please)
и Conventional Commits. Конфигурация находится в `release-please-config.json`, текущая
версия — в `.release-please-manifest.json` и `version.txt` (стартовая версия `0.1.0`).

Workflow `.github/workflows/release-please.yml` запускается при пуше в ветку `main` и
вручную через `workflow_dispatch`. Release-please анализирует Conventional Commits и создаёт
или обновляет release PR с изменениями `CHANGELOG.md`, `version.txt` и
`.release-please-manifest.json`. После мержа release PR обновлённые changelog и версия
попадают в `main`, а release-please создаёт тег и GitHub Release для новой версии.
Дополнительные секреты не требуются: workflow использует встроенный `GITHUB_TOKEN` с
минимальными правами `contents: write` и `pull-requests: write`.

## Архитектурные решения

- `docs/adr/0001-react-router.md` — маршрутизация на React Router.
- `docs/adr/0002-booking-page-ships-as-a-stub.md` — исходная заглушка `/booking`
  (вытеснена ADR-0003).
- `docs/adr/0003-custom-month-calendar-with-slot-popover.md` — собственный календарь
  по месяцам с попапом слотов.
- `docs/adr/0004-serialize-booking-writes-with-owner-row-lock.md` — сериализация
  создания бронирований блокировкой строки владельца календаря.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## Сценарий использования

1. Владелец календаря открывает `/admin` и создаёт тип встречи: название, описание и
   длительность от 1 до 540 минут. Все типы встреч используют общие рабочие часы
   владельца: понедельник–пятница, 09:00–18:00 по `Europe/Berlin`.
2. Гость заходит без регистрации на `/booking`, выбирает тип встречи, открывает
   календарь на ближайшие 14 дней, выбирает свободный слот и записывается, указав имя.
3. Владелец открывает `/admin/meetings` и видит предстоящие бронирования в часовом
   поясе `Europe/Berlin`.

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
