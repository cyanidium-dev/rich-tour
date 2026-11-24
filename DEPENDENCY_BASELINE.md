# Baseline зависимостей после этапа 1

Дата проверки: 24 ноября 2026 года. Репозиторий: rich-tour. Node.js 24.21.0, npm 11.8.0, lockfile v3; .nvmrc = 24, engines.node = 24.x. Изменения локальные, без push и деплоя.

## Зафиксированные версии

| Пакет | package.json | package-lock.json |
|---|---|---|
| `@eslint/compat` | `2.1.1` | `2.1.1` |
| `@heroui/react` | `3.2.7` | `3.2.7` |
| `@heroui/styles` | `3.2.7` | `3.2.7` |
| `@hookform/resolvers` | `5.9.2` | `5.9.2` |
| `@internationalized/date` | `3.12.4` | `3.12.4` |
| `@portabletext/react` | `8.0.1` | `8.0.1` |
| `@react-aria/i18n` | `3.13.1` | `3.13.1` |
| `@react-aria/ssr` | `3.10.1` | `3.10.1` |
| `@react-aria/utils` | `3.34.1` | `3.34.1` |
| `@react-types/shared` | `^3.37.0` | `3.37.0` |
| `@sanity/client` | `8.16.0` | `8.16.0` |
| `@sanity/webhook` | `^4.0.4` | `4.0.4` |
| `@tailwindcss/postcss` | `4.3.5` | `4.3.5` |
| `@testing-library/dom` | `^10.4.2` | `10.4.2` |
| `@testing-library/react` | `16.3.3` | `16.3.3` |
| `@types/node` | `24.19.2` | `24.19.2` |
| `@types/react` | `19.3.0` | `19.3.0` |
| `@types/react-dom` | `19.3.0` | `19.3.0` |
| `axios` | `^1.21.1` | `1.21.1` |
| `bcryptjs` | `^3.0.3` | `3.0.3` |
| `eslint` | `10.15.0` | `10.15.0` |
| `eslint-config-next` | `16.4.6` | `16.4.6` |
| `framer-motion` | `^13.5.1` | `13.5.1` |
| `jose` | `^6.2.17` | `6.2.17` |
| `jsdom` | `30.1.3` | `30.1.3` |
| `lottie-react` | `^3.1.2` | `3.1.2` |
| `next` | `16.4.6` | `16.4.6` |
| `postcss` | `^8.5.33` | `8.5.33` |
| `prettier` | `3.10.1` | `3.10.1` |
| `react` | `19.3.1` | `19.3.1` |
| `react-aria` | `3.53.1` | `3.53.1` |
| `react-aria-components` | `1.22.1` | `1.22.1` |
| `react-day-picker` | `^10.0.2` | `10.0.2` |
| `react-dom` | `19.3.1` | `19.3.1` |
| `react-hook-form` | `7.92.0` | `7.92.0` |
| `react-imask` | `7.6.1` | `7.6.1` |
| `swiper` | `^14.4.0` | `14.4.0` |
| `tailwind-scrollbar` | `4.0.2` | `4.0.2` |
| `tailwindcss` | `4.3.5` | `4.3.5` |
| `typescript` | `6.0.3` | `6.0.3` |
| `vite` | `^8.3.8` | `8.3.8` |
| `vitest` | `5.1.0` | `5.1.0` |
| `zod` | `4.6.7` | `4.6.7` |

TypeScript остаётся 6.0.3. @types/react и @types/react-dom остаются 19.3.0, включая overrides. Прямые @react-aria/* и @internationalized/date не обновлялись. Vitest testTimeout = 15_000: отдельный шаг S3a устраняет подтверждённые ревьюером таймауты при нагрузке CPU.

## Локальные проверки

Результаты после обновления зависимостей (S4) и форматирования (S5); полный повтор после изменения документации и smoke фиксируются отдельно в ../refactoring/stage-1-report.md.

| Команда | Фактический результат |
|---|---|
| npm ci | Код 0; added 527 packages, and audited 534 packages; found 0 vulnerabilities |
| npm run typecheck | Код 0; приложение и scripts проверены |
| npm run lint | Код 0; 0 errors, 1 warning в TabMenu.tsx |
| npm run check:architecture | Код 0; checked 482 source files; 0 violations |
| npm run test | Код 0; 57 файлов, 347 тестов passed на Vitest 5.1.0 |
| npm run test:calendar | Код 0; pass 4, fail 0 |
| npm run users:crypto:test | Код 0; Node Crypto and Web Crypto payload formats are compatible |
| npm run build | Код 0; Next.js 16.4.6, 34/34 static pages |
| node ../refactoring/check-npm-ls.mjs | Код 0; 7 замечаний, допустимо 7, недопустимо 0 |
| npm run format:check | Код 0 после S5; All matched files use Prettier code style! |
| npm audit --json | Код 0 перед записью baseline; все уровни 0, total 0 |

В build сохраняется исходное предупреждение Node MODULE_TYPELESS_PACKAGE_JSON для tailwind.config.ts. Новых предупреждений по сравнению с S0 в проверенном build S4 нет. Lint сохраняет исходное предупреждение @next/next/no-location-assign-relative-destination в TabMenu.tsx:43. В тестах присутствует исходное сообщение jsdom Not implemented: navigation to another Document.

## npm audit до и после

| Срез | critical | high | moderate | total |
|---|---:|---:|---:|---:|
| S0, полный audit | 1 | 6 | 9 | 16 |
| После обновлений, полный audit | 0 | 0 | 0 | 0 |

Сводки взяты из фактических JSON S0-audit.log и S6-baseline-audit.json в ../refactoring/stage-1-logs. Финальный production audit после S6 записывается в общий отчёт.

## Известные peer-предупреждения ESLint 10

eslint-plugin-import@2.32.0, eslint-plugin-jsx-a11y@6.10.2 и eslint-plugin-react@7.37.5 внутри eslint-config-next@16.4.6 объявляют peer-диапазоны до ESLint 9; установлен ESLint 10.15.0. npm выводит ERESOLVE overriding peer dependency как предупреждение при успешной установке. Скрипт ревьюера допускает invalid: eslint и только optional extraneous из lockfile; неизвестные ошибки остаются блокером.

## Отложенные major

| Обновление | Причина отсрочки |
|---|---|
| TypeScript 7 | По плану не поддерживается используемым typescript-eslint; остаётся 6.0.3 |
| @types/node 26 | Рантайм и engines проекта — Node 24 |
| @hookform/resolvers 6/7 | Major требует отдельной проверки схем и контрактов форм |
| framer-motion 14 | Major требует отдельной проверки анимаций и интерфейса |
| jsdom 31 | Major среды DOM требует отдельной проверки тестов |

## Данные Sanity и внешние проверки

Ниже сохранены сведения исторического аудита от 27 сентября 2026 года и уточнения владельца от 30 сентября. В этапе 1 эти данные и внешние настройки повторно не проверялись и не изменялись. Отложенные деплой и перевыпуск SANITY_API_TOKEN не выполнялись.

Аудит `users-production` по текущему `USER_DATA_MASTER_KEY`: 957 документов (955 агентов и 2 агентства), все payload читаются; 0 открытых чувствительных полей, неверных lookup, отсутствующих пар `{plain, hash}` и несовпадений временных паролей. Прямой запуск `npm run users:audit` в текущей среде завершается сетевой ошибкой `fetch failed`; тот же код аудита, переданный Node через stdin, успешно проверил документы. Причина различия способов запуска не установлена.

**Блокер:** публичный dataset `production` всё ещё содержит 954 старые пользовательские записи. Агрегированные публичные запросы подтвердили: `password.plain` и `password.hash` у 953 документов, email у 952, телефон у 952, CRM ID у 953, логин у 2. Значения персональных полей и паролей в отчёт не выводились. По плану эти записи пока оставлены для отката; `users:cleanup:apply` допускается только после публикации финальной версии, успешного production smoke и отдельного решения. До этого критерий отсутствия открытых данных в публичных datasets не выполнен.

Локально Node 24 подтверждён. Настройки Node в Vercel и защита ветки GitHub не доступны из этой рабочей копии и не проверены. Наличие и восстановимость отдельной защищённой резервной копии master key также не подтверждены. План смены ключа документирован в README; готового rekey-скрипта нет.

Отдельная задача плана по перевыпуску ранее раскрытого `SANITY_API_TOKEN` перед деплоем остаётся открытой; значение токена в этот отчёт не записывалось.

Полный smoke/e2e для desktop и mobile, входа реальных агентов/агентств, кабинетов, форм с успешной отправкой, CRM retry, Sanity-контента и опубликованного `users-production` не выполнен. Он требует интерактивного браузера, тестовых учётных записей и безопасного окна для операций с рабочими системами. Интерактивный браузер в этой сессии был недоступен.
