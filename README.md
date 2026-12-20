# Календарь звонков

[![hexlet-check](https://github.com/miterial/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/miterial/ai-for-developers-project-386/actions)

Разработайте совместно с ИИ сервис для бронирования календаря

Учебный проект Хекслета: <https://ru.hexlet.io/programs/ai-for-developers>
Как это должно работать: <https://files.hexlet.app/a/2ipc5m>

## Стек

- Backend: Java 25 (Temurin), Spring Boot 4.2.0, Maven 3.10.3, H2 embedded.
- Frontend: Node.js 26.15.0, pnpm 12.29.0, Vite 8.4.2, React 19.3.1,
  TypeScript 7.0.2.
- UI: Mantine 9.9.1, including `@mantine/schedule`, `@mantine/dates`,
  `@mantine/form` and `@mantine/notifications`.

## Установка

<!-- Опишите установку: клонирование, зависимости, переменные окружения -->

```bash
git clone https://github.com/miterial/ai-for-developers-project-386.git
cd ai-for-developers-project-386
```

## Проверки

Проект использует [mise](https://mise.jdx.dev/) и [hk](https://hk.jdx.dev/) для единого набора проверок.

```bash
mise install      # установить инструменты из mise.toml
mise run setup    # установить Git-хуки и Chromium для браузерного сценария
mise run lint     # проверить код бекенда и фронтенда
mise run test     # запустить тесты бекенда и фронтенда
mise run generate # собрать OpenAPI и клиентский SDK из TypeSpec-контракта
mise run check    # запустить все проверки, как в CI
mise run fix      # применить безопасные автоисправления
```

Проверки блокируют коммит и пуш. Файл `.github/workflows/hexlet-check.yml` не редактируется.

### Браузерный end-to-end сценарий

```bash
mise run browser-install # установить Chromium (вызывается также из setup и test-e2e)
mise run test-e2e        # прогнать сценарий на реальных backend и frontend
```

Задача `mise run test-e2e` сама запускает Spring Boot и Vite на свободных локальных портах
с временной файловой базой H2 через `SPRING_DATASOURCE_URL`, дожидается готовности обоих
процессов, выполняет сценарий в Chromium без моков `fetch` и перехвата запросов, затем
останавливает процессы и удаляет временную базу. Каталог `data/` разработчика не
затрагивается. Сценарий входит в `mise run check`.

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

## Контракт API

REST API описан на TypeSpec в `contract/main.tsp`. Единая команда `mise run generate`
компилирует контракт и обновляет OpenAPI-документ `contract/openapi/meetme.openapi.yaml`
и TypeScript SDK в `frontend/src/api/generated/`. Сгенерированные файлы хранятся в
репозитории; не редактируйте их вручную — меняйте TypeSpec и запускайте генерацию.
`mise run check` проверяет актуальность и валидность артефактов и то, что фронтенд
обращается к API только через сгенерированный SDK. Подходящего генератора серверной
части для Java/Spring Boot в TypeSpec нет, поэтому backend написан вручную по тому же
контракту; подробности — в `docs/typespec-contract.md`.

## Использование

```bash
mise run backend   # http://localhost:8080
mise run frontend  # http://localhost:5173
```

<!-- Добавьте примеры запуска и запись asciinema — именно это смотрит работодатель -->

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## Сценарий использования

1. Владелец календаря создаёт тип встречи, которому назначает название, описание и длительность, указывает интервал времени, в котором может состояться этот тип встречи (например, каждый понедельник с 10:00 до 15:00).
2. Гость заходит без регистрации, выбирает тип встречи, открывает календарь на ближайшие 14 дней и записывается на свободный слот.

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
