> Историческая версия. Актуальные права, хранение и результаты ЛР3 приведены в [отчёте магазина](lab3-report.md).

# Приёмка CartManager v0.2

Windows, Node.js 26.15.0, npm 11.21.3, Vitest 5.1.2, Edge через Playwright. В отчёт включены только локальные прогоны. GitHub Actions удалённо не запускался.

## Выполненные команды

| Приложение | npm ci --offline | format:check | lint | typecheck | test | test:coverage | build |
| ---------- | ---------------- | ------------ | ---- | --------- | ---: | ------------: | ----- |
| ЛР1        | OK               | OK           | OK   | OK        |   49 |            49 | OK    |
| ЛР2        | OK               | OK           | OK   | OK        |   74 |            74 | OK    |
| ЛР3        | OK               | OK           | OK   | OK        |  103 |           103 | OK    |

Итого 226 успешных тестов, включая все 216 исходных сценариев. Проверки ожидаемых ошибок адаптированы к возвращаемым кодам. Новый компонентный тест и серверный тест проверяют привязку нескольких ошибок. По четыре дополнительных проверки в ЛР2 и ЛР3 воспроизводят повторы товаров DummyJSON и проверяют конфликт цены, превышение лимита и отрицательное количество. Повторный запуск с покрытием не прибавляется к итогу.

Установки из lock-файлов выполнялись в отдельных каталогах. После ENOSPC при установке ЛР3 удалены временные копии зависимостей и повторён npm ci. Проверки npm run format, format:check, lint, typecheck, test, test:coverage и build прошли в рабочих приложениях. Next.js 15 при сборке предупреждает о распознавании плагина ESLint. Отдельный lint использует правила @next/next recommended и core-web-vitals.

## Покрытие v8

| Приложение | Операторы |  Ветви | Функции | Строки |
| ---------- | --------: | -----: | ------: | -----: |
| ЛР1        |    92,85% | 92,78% |  97,14% | 94,04% |
| ЛР2        |    86,34% | 84,38% |  91,30% | 87,50% |
| ЛР3        |    89,87% | 79,42% |  88,29% | 90,69% |

Показатели относятся к include в vitest.config.ts, а не ко всему дереву. Покрытие строк domain составило 89,65%, 90,32% и 100% соответственно. В ЛР1 оно немного ниже ориентира 90%. У application покрыто 100%, 91,78% и 91,78% строк. В ЛР3 у auth.ts покрыто 100% строк, у CartForm и CartList вместе 82%. Остальные компоненты в этот показатель не входят. После смены версии Vitest и состава модулей сравнивать проценты напрямую с прошлой итерацией нельзя.

## Итоговый реестр

| Пункт | Что проверено                                                                                                                                                                 |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | [Построчный автоматизированный аудит](source-audit.md) 160 файлов, 7828 строк, дополнительно ручной разбор модулей. Сплошное ручное чтение каждой строки не подтверждено      |
| 2–3   | Страницы ЛР1, выбор покупателя и товара, фильтры, удаление, серверный просмотр и вход разделены. Крупнейший исполняемый TS/TSX-модуль укладывается в 150 строк                |
| 4     | CartRepository и CartSession передаются в createCartService в точке сборки приложения                                                                                         |
| 5–6   | BUG-014 и BUG-019 проверены ниже                                                                                                                                              |
| 7     | Типы Result и Failure используются для ожидаемых ошибок. Ошибки конфигурации остаются исключениями                                                                            |
| 8     | По методичкам ЛР2 и ЛР3 общее клиентское состояние реализовано Zustand. Редактор и удаление отправляют уведомления в общий layout. Серверные данные и роль туда не копируются |
| 9     | Проверены GET списка, карточки, фильтра и поиска, POST 201, PUT 200, DELETE 200. Повторный GET вернул неизменённую исходную корзину                                           |
| 10    | [Разбор зависимостей](dependency-audit.md). Оба режима npm audit вернули ноль находок во всех приложениях                                                                     |
| 11    | Выполнены проверки axe-core и браузерные сценарии на 360, 768, 1024 и 1440 px                                                                                                 |
| 12    | Прогоны приведены выше, [инструкция](testing.md)                                                                                                                              |
| 13–14 | [Документация](../README.md), [изменённые файлы](files.md), архив CartManager_v0.2.zip                                                                                        |

## Дефекты

Пути указаны относительно src соответствующего приложения. Для общих модулей приведён один путь. Статус «проверено» включает ранее реализованные и повторно проверенные исправления.

| ID      | Состояние         | Файлы                                                                                | Проверка или тест                                                                                           |
| ------- | ----------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| BUG-001 | Проверено         | application/overlay-pagination.ts                                                    | matches an independent full-data oracle for each page and customer filter                                   |
| BUG-002 | Проверено         | application/overlay-pagination.ts                                                    | moves an updated cart into and out of customer-filtered results                                             |
| BUG-003 | Проверено         | application/cart-service.ts, application/overlay-pagination.ts                       | clamps a request beyond the last page after deletion                                                        |
| BUG-004 | Проверено         | app/carts/actions.ts, server/auth.ts                                                 | denies local deletion for user                                                                              |
| BUG-005 | Проверено         | application/cart-service.ts                                                          | edits locally without another POST                                                                          |
| BUG-006 | Проверено         | server/api.ts, application/cart-service.ts                                           | distinguishes upstream 404 and 500 responses                                                                |
| BUG-007 | Проверено         | shared/dto-validation.ts, server/dto-validation.ts, server/api.ts                    | rejects mismatched route payload, rejects malformed product                                                 |
| BUG-008 | Проверено         | components/useSearch.tsx, components/search.ts                                       | сохраняет выбранного покупателя при поиске и игнорирует запоздавший ответ                                   |
| BUG-009 | Проверено         | domain/cart.operations.ts                                                            | increments an existing product without exceeding 999                                                        |
| BUG-010 | Проверено         | components/CartForm.tsx                                                              | повторное сохранение заблокировано, проверка disabled у fieldset                                            |
| BUG-011 | Проверено         | infrastructure/storage.ts                                                            | rejects invalid stored item, rejects duplicate cart identifiers                                             |
| BUG-012 | Проверено         | server/auth.ts, server/session.ts                                                    | does not mask configuration errors                                                                          |
| BUG-013 | Проверено         | app/carts/actions.ts                                                                 | checks ids after authorization                                                                              |
| BUG-014 | Проверено         | domain/fields.ts, CartForm.tsx, CartItems.tsx, CustomerPicker.tsx, ProductPicker.tsx | Одновременные ошибки покупателя и двух строк, проверка aria-describedby и серверного результата INVALID     |
| BUG-015 | Проверено         | shared/cartQuery.ts                                                                  | normalizes invalid page, ignores repeated parameters                                                        |
| BUG-016 | Проверено по коду | app/carts/page.tsx, app/api/carts/route.ts                                           | Оба вызывают parseCartQuery, проверены повторные параметры                                                  |
| BUG-017 | Проверено по коду | App.tsx, app/not-found.tsx, app/carts/[id]/page.tsx                                  | Маршрут \*, notFound и returns missing only for 404                                                         |
| BUG-018 | Проверено         | components/useDeleteCart.ts, components/CartActions.tsx, server/overlay.ts           | rejects overlapping changes in one session, сценарий удаления в Edge                                        |
| BUG-019 | Проверено в Edge  | main.tsx, components/useUnsavedChanges.ts, CartForm.tsx                              | check_navigation отклоняет переход по ссылке и возврат через history.back, затем сохраняет введённые данные |
| BUG-020 | Проверено         | components/CustomerPicker.tsx, app/carts/page.tsx                                    | сохраняет выбранного покупателя при поиске и игнорирует запоздавший ответ                                   |

## Браузер и ограничения

Edge проверил CRUD, перезагрузку и сохранение данных в ЛР1, а также CRUD обеих production-сборок Next.js с контролируемыми ответами и повторно с реальным DummyJSON без подмены HTTP. Через /api/carts?limit=50 в каждой сборке подтверждена уникальность товарных ID в корзинах 7 и 38. Проверены вход администратора, сохранение роли, выход и скрытие удаления у гостя. При отклонении перехода по ссылке и истории в редакторе сохраняется значение количества. При закрытии вкладки браузер сам решает, показывать ли beforeunload. Если Navigation API не поддерживает отмену перехода, Next.js не может гарантировать блокировку истории.

На страницах списка, редактирования, входа ЛР3 и в подтверждении удаления в проверенных состояниях axe-core не нашёл нарушений выбранных правил. Измеренная ширина документа совпала с шириной окна. Это выборочная проверка, не сертификация WCAG. [Снимки](screens).

Первая проверка настоящего API выявила повторяющиеся товарные позиции в корзинах 7 и 38. Входной адаптер объединяет совместимые строки, не ослабляя проверку пользовательской формы. Скрипты изолируют кэш Next.js, чтобы не смешивать рабочие и тестовые ответы. Ограничения хранения и учебной авторизации описаны в [архитектуре](architecture.md).
