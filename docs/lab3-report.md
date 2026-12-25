# ЛР3 · CartManager v0.2

## Текст для отчёта

В интернет-магазине применена проверка роли и принадлежности записи. В методическом примере удаление доступно администратору. В этой предметной области покупатель может удалить свою корзину после подтверждения. Оператор магазина управляет всеми корзинами и может назначить или сменить владельца через выбор покупателя. У сотрудника нет собственной покупательской записи. Гостю открыты каталог, поиск товаров и вход.

В Next.js App Router каждый запрос к закрытым данным получает проверенную сессию. Сервер сопоставляет логины user1 и user2 с DummyJSON userId 1 и 2. В подписанном HMAC-SHA256 содержимом cart_session передаются accountId, role, expiresAt и только для покупателя customerId. Сервер проверяет подпись, строгую схему Zod, срок до восьми часов и соответствие таблице аккаунтов. Cookie использует HttpOnly, SameSite=Lax и Secure при COOKIE_SECURE=true. Подпись не шифрует содержимое.

Список покупателя ограничен серверным customerId. При чтении карточки и перед мутацией прикладной сервис получает актуальную запись с учётом сохранённых изменений и сравнивает userId с customerId. Для покупателя строгая схема принимает только products. Сервер подставляет владельца из сессии. Оператор указывает userId явно. Zod проверяет положительные идентификаторы, 1–100 уникальных позиций и количество 1–999. Ошибки строк выводятся возле полей. Цены берутся из проверенных ответов DummyJSON. Zustand передаёт уведомления между страницами после сохранения и удаления.

Страницы и Server Actions направляют гостя на /login, при недостатке прав на /access-denied. HTTP возвращает 401 или 403 соответственно. Прямой доступ к чужой записи может раскрыть факт её существования. Содержимое не возвращается. Поиск покупателей доступен только оператору.

## Данные и ограничения

При первом доступе к хранилищу версия SQLite 1 обновляется до 2 без удаления базы. Локальные записи получают положительные чётные номера в порядке снимка. У исходных записей сохраняется externalId и вычисляется внутренний номер 2 × externalId − 1. Удалённые оригиналы переводятся по той же формуле и исключаются из выдачи. Для локальных записей операции редактирования и удаления выполняются без внешних PUT и DELETE. Подробности схемы и отката приведены в [архитектуре](architecture.md). Старые закладки на карточки после перехода могут вести к другим записям. Найдите нужную корзину в списке заново.

Перед записью проверяется версия карточки. Условный UPDATE по общей ревизии предотвращает потерю изменений между чтением и завершением сетевых запросов. При конфликте нужно обновить страницу. Даже одновременные изменения разных корзин могут конфликтовать. Синхронное чтение всего снимка подходит для небольшого учебного магазина. Нужен постоянный доступный для записи локальный диск. Нет автоматической синхронизации разных файлов БД, миграции старых временных сессий, централизованного отзыва токенов и автоматического обновления уже открытых вкладок. Вход ограничен в пределах процесса. Для каталога и части операций требуется сеть.

## Запуск

Из корня в PowerShell с Node.js 22.18+ и npm выполните

~~~powershell
Set-Location lab3-secure
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

Задайте в .env.local полученный SESSION_SECRET и три разных пароля USER1_PASSWORD, USER2_PASSWORD, ADMIN_PASSWORD. Для локального HTTP оставьте COOKIE_SECURE=false, для HTTPS включите true. При необходимости задайте CART_DB_PATH, по умолчанию .data/carts.sqlite. Запустите npm run dev и откройте http://localhost:3000/. Для production выполните npm run build и npm start.

## Приёмка 17 декабря 2026 года

В ЛР3 до изменений прошли 130 тестов. После изменений 141 тест в 9 файлах прошёл в обычном режиме и с покрытием. Успешны npm run format:check, npm run lint, npm run typecheck, npm test, npm run test:coverage и npm run build. V8 показал 89,57% инструкций, 82,28% ветвей, 88,13% функций и 91,62% строк в области покрытия. ЛР1 и ЛР2 функционально не изменялись.

Добавлены проверки миграции и повторного открытия, одновременного создания 12 корзин, точного ID, общей сортировки и пагинации, цены со скидкой, вариантов поиска покупателя, клавиатурного выбора, очистки и прокрутки с повторяющимися строками. Адаптированы проверки таблицы, прав, запоздавшего ответа и добавления товара.

В Edge с реальным DummyJSON и с локальным HTTP-имитатором пройдены ширины 360, 768, 1024, 1440 и 1920 для каталога, диалога выбора, списков покупателя и оператора. Проверены ширина документа, таблиц и диалога, границы открытого списка покупателей, Escape и возврат фокуса. На 360 и 1440 axe-core не выявил нарушений в этих состояниях. Автоматическая проверка не гарантирует полное соответствие WCAG.

Проверены фильтрация по покупателю, поиск товара, категория, сортировка и переход на вторую страницу, создание, правка состава, два удаления в независимых профилях, 401/403, запреты прямых URL, сохранение номера и количества после перезапуска. Оба отказа Server Actions в priority-smoke дали 303. В первом живом прогоне цифра находилась также в названии. Исправлено точное сопоставление ID. Для проверки миграции использована временная копия реальной БД, исходный файл открывался только для чтения. Для владельцев за пределами тестового справочника добавлены синтетические имена в сценарии копии. Сохранены 2 записи, отметок удаления в копии было 0. Перенос отметок проверен синтетическим тестом. Файл пользователя останется версии 1 до первого обращения новой сборки к корзинам.

## Сценарии для скриншотов

1. Каталог с миниатюрами, фильтром категории и сортировкой.
2. Список «Мои корзины» и окно выбора товара.
3. Ошибка количества и итог после исправления.
4. Отказ в доступе к чужой карточке.
5. Список оператора и открытый поиск покупателя.
6. Уведомление об успешной правке, затем подтверждение удаления.
7. Терминал с результатами тестов и сборки.

## Изменённые и новые файлы итерации

CustomerPicker.tsx заменён на CustomerCombobox.tsx.

- `lab3-secure/src/app/api/products/route.ts`
- `lab3-secure/src/app/carts/[id]/edit/page.tsx`
- `lab3-secure/src/app/carts/[id]/page.tsx`
- `lab3-secure/src/app/carts/new/page.tsx`
- `lab3-secure/src/app/carts/page.tsx`
- `lab3-secure/src/app/layout.tsx`
- `lab3-secure/src/app/page.tsx`
- `lab3-secure/src/application/cart-service.ts`
- `lab3-secure/src/application/overlay-pagination.ts`
- `lab3-secure/src/components/CartActions.tsx`
- `lab3-secure/src/components/CartFilters.tsx`
- `lab3-secure/src/components/CartForm.tsx`
- `lab3-secure/src/components/CartList.tsx`
- `lab3-secure/src/components/CartNotice.tsx`
- `lab3-secure/src/components/CustomerCombobox.tsx`
- `lab3-secure/src/components/Editor.tsx`
- `lab3-secure/src/components/Navigation.tsx`
- `lab3-secure/src/components/ProductPicker.tsx`
- `lab3-secure/src/components/ProductTable.tsx`
- `lab3-secure/src/components/Workspace.tsx`
- `lab3-secure/src/components/components.test.tsx`
- `lab3-secure/src/components/search.ts`
- `lab3-secure/src/components/store.ts`
- `lab3-secure/src/components/useDeleteCart.ts`
- `lab3-secure/src/components/useSearch.tsx`
- `lab3-secure/src/domain/cart.types.ts`
- `lab3-secure/src/domain/catalog.test.ts`
- `lab3-secure/src/domain/catalog.ts`
- `lab3-secure/src/domain/identity.ts`
- `lab3-secure/src/server/api.ts`
- `lab3-secure/src/server/auth.test.ts`
- `lab3-secure/src/server/cart-service.test.ts`
- `lab3-secure/src/server/cart-service.ts`
- `lab3-secure/src/server/dto-validation.ts`
- `lab3-secure/src/server/mutation.ts`
- `lab3-secure/src/server/overlay-pagination.test.ts`
- `lab3-secure/src/server/overlay.ts`
- `lab3-secure/src/shared/cartQuery.test.ts`
- `lab3-secure/src/shared/cartQuery.ts`
- `lab3-secure/src/shared/dto-validation.ts`
- `lab3-secure/src/styles.css`
- `scripts/mock.cjs`
- `scripts/shop-smoke.py`
- `scripts/priority-smoke.py`
- `README.md`
- `docs/architecture.md`
- `docs/testing.md`
- `docs/api-contracts.md`
- `docs/lab3-report.md`
