> Историческая версия. Актуальные права, хранение и результаты ЛР3 приведены в [отчёте магазина](lab3-report.md).

# Проверка исходников

Проверка охватывает собственные файлы src, включая стили, тесты и тестовые данные. Генерация Next.js, зависимости и результаты сборки исключены. Для каждой строки проверены UTF-8, конфликтные маркеры, обходы типизации, отладочные вызовы и границы импортов. Дополнительно применены TypeScript, ESLint, проверка форматирования и функциональные сценарии. Это автоматизированная построчная проверка с ручным разбором логики ключевых модулей.

## lab1-react

30 файлов, 1829 строк.

| Файл                            | Строк | SHA-256, начало |
| ------------------------------- | ----: | --------------- |
| App.tsx                         |    85 | 1f90439c7e0b    |
| application/carts.test.ts       |    15 | 4844f5f2776d    |
| application/carts.ts            |    23 | b5d6970a2731    |
| components/CartForm.tsx         |   135 | 81d9715ddd2c    |
| components/CartItems.tsx        |    78 | beca51c78962    |
| components/CartList.tsx         |    91 | ba75005fe553    |
| components/CartSummary.tsx      |    26 | 030d73866f81    |
| components/CustomerPicker.tsx   |    72 | 39735ec6e8cb    |
| components/ProductPicker.tsx    |    90 | 4b4389ca31ad    |
| components/useSearch.tsx        |    55 | 666d5e9cb3ad    |
| components/useUnsavedChanges.ts |    49 | 248401229015    |
| domain/cart.calculations.ts     |    21 | 94206bb829c7    |
| domain/cart.operations.ts       |    18 | d01b13aa6577    |
| domain/cart.test.ts             |   104 | 5025ced48989    |
| domain/cart.ts                  |     5 | df3eba19c2da    |
| domain/cart.types.ts            |    28 | 71ee29030017    |
| domain/cart.validation.ts       |    20 | e671e9ff2a69    |
| domain/fields.ts                |    12 | 548939788151    |
| domain/permissions.ts           |     3 | 6bd841672ed0    |
| infrastructure/seed.ts          |    26 | 574dcdb9c6e4    |
| infrastructure/storage.test.ts  |   100 | 308fa4343017    |
| infrastructure/storage.ts       |   121 | 45428a91273d    |
| main.tsx                        |    13 | 31d6c722ab69    |
| pages/CartDetailsPage.tsx       |    58 | 75222a633520    |
| pages/CartEditorPage.tsx        |    47 | 47315098000e    |
| pages/CartListPage.tsx          |   113 | abce60e2acfa    |
| shared/confirmDialog.ts         |    35 | d96f78f2f747    |
| shared/formatCurrency.ts        |     2 | ab5391326466    |
| styles.css                      |   378 | 1f7c2e8c6384    |
| test/setup.ts                   |     6 | d397f197ddd1    |

## lab2-next

61 файлов, 2778 строк.

| Файл                              | Строк | SHA-256, начало |
| --------------------------------- | ----: | --------------- |
| app/api/carts/route.ts            |     8 | a55f2078c950    |
| app/api/products/route.ts         |     5 | 2b9e367ad563    |
| app/api/users/route.ts            |     5 | 8a59004725ba    |
| app/carts/[id]/edit/page.tsx      |    23 | 0c2f28ef4c12    |
| app/carts/[id]/page.tsx           |    27 | c3b80a24cfc9    |
| app/carts/actions.ts              |    21 | d101a8cfa021    |
| app/carts/error.tsx               |    10 | 6c6f625dd309    |
| app/carts/loading.tsx             |     7 | d63782999fc7    |
| app/carts/new/page.tsx            |    13 | 808548441ee1    |
| app/carts/page.tsx                |    48 | 993ba219cd23    |
| app/layout.tsx                    |    27 | 762624df75d4    |
| app/not-found.tsx                 |    10 | 3f5aef51d8db    |
| app/page.tsx                      |     4 | 3a0a425f91fc    |
| application/cart-service.ts       |    91 | 42bdd6487a13    |
| application/overlay-pagination.ts |    75 | f7120df76f99    |
| application/result.ts             |    22 | adfef9ff8702    |
| components/CartActions.tsx        |    21 | 980c762b9c61    |
| components/CartDetails.tsx        |    29 | 9c35976c36cc    |
| components/CartFilters.tsx        |    74 | 1ca609f03074    |
| components/CartForm.tsx           |   135 | 81d9715ddd2c    |
| components/CartItems.tsx          |    78 | beca51c78962    |
| components/CartList.tsx           |    91 | ba75005fe553    |
| components/CartNotice.tsx         |    22 | 9f1e15908d9e    |
| components/CartSummary.tsx        |    26 | 030d73866f81    |
| components/CustomerPicker.tsx     |    72 | 39735ec6e8cb    |
| components/Editor.tsx             |    38 | f99f9b580a39    |
| components/ProductPicker.tsx      |    92 | 6cfa4d8cdb37    |
| components/search.ts              |    21 | d00d695eb624    |
| components/store.ts               |    14 | ba6b8840d66f    |
| components/useDeleteCart.ts       |    35 | ac4a6aa95ba2    |
| components/useSearch.tsx          |    55 | 666d5e9cb3ad    |
| components/useUnsavedChanges.ts   |    57 | 2a2a3bd264a1    |
| components/Workspace.tsx          |   123 | b313898341af    |
| domain/cart.calculations.ts       |    21 | 94206bb829c7    |
| domain/cart.operations.ts         |    18 | d01b13aa6577    |
| domain/cart.test.ts               |   104 | 5025ced48989    |
| domain/cart.ts                    |     5 | df3eba19c2da    |
| domain/cart.types.ts              |    28 | 71ee29030017    |
| domain/cart.validation.ts         |    23 | fdfc11d03a77    |
| domain/fields.ts                  |    12 | 0aa0558fccf7    |
| domain/permissions.ts             |     3 | 6bd841672ed0    |
| server/api.test.ts                |    87 | 5f37c3442c00    |
| server/api.ts                     |   104 | 441720f11767    |
| server/cart-query.ts              |     1 | a12141392c25    |
| server/cart-service.test.ts       |    76 | 306fea1ce69a    |
| server/cart-service.ts            |    24 | 10f695abe5c5    |
| server/dto-validation.test.ts     |    54 | f711ee33012d    |
| server/dto-validation.ts          |     1 | f5c1fee684d9    |
| server/http.ts                    |    27 | 5a7ad9192655    |
| server/mutation.ts                |    37 | 5068bcbd129b    |
| server/normalize.ts               |    40 | 033bbb45c5e3    |
| server/overlay-pagination.test.ts |   113 | 1e125d5755f8    |
| server/overlay.ts                 |    53 | 359fdf8422f0    |
| shared/cartQuery.test.ts          |    20 | 13b5b4300b6d    |
| shared/cartQuery.ts               |    17 | 53b1f3003f9e    |
| shared/confirmDialog.ts           |    35 | d96f78f2f747    |
| shared/dto-validation.ts          |    89 | 04eb13de19f9    |
| shared/formatCurrency.ts          |     2 | ab5391326466    |
| styles.css                        |   378 | 1f7c2e8c6384    |
| test/seed.ts                      |    26 | 574dcdb9c6e4    |
| test/server-only.ts               |     1 | 8e609bb71c20    |

## lab3-secure

69 файлов, 3221 строк.

| Файл                              | Строк | SHA-256, начало |
| --------------------------------- | ----: | --------------- |
| app/api/carts/route.ts            |     8 | a55f2078c950    |
| app/api/products/route.ts         |     5 | 2b9e367ad563    |
| app/api/users/route.ts            |     5 | 8a59004725ba    |
| app/carts/[id]/edit/page.tsx      |    26 | ad322fd5a8b8    |
| app/carts/[id]/page.tsx           |    28 | d505e778b7b6    |
| app/carts/actions.ts              |    23 | af39077e5e6a    |
| app/carts/error.tsx               |    10 | 6c6f625dd309    |
| app/carts/loading.tsx             |     7 | d63782999fc7    |
| app/carts/new/page.tsx            |    18 | 51fcf8834fc1    |
| app/carts/page.tsx                |    49 | 3b288e605eac    |
| app/layout.tsx                    |    41 | 79cdc7720356    |
| app/login/page.tsx                |     1 | 03140241fd3f    |
| app/not-found.tsx                 |    10 | 3f5aef51d8db    |
| app/page.tsx                      |     4 | 3a0a425f91fc    |
| application/cart-service.ts       |    91 | 42bdd6487a13    |
| application/overlay-pagination.ts |    75 | f7120df76f99    |
| application/result.ts             |    22 | adfef9ff8702    |
| components/CartActions.tsx        |    21 | 980c762b9c61    |
| components/CartDetails.tsx        |    29 | 9c35976c36cc    |
| components/CartFilters.tsx        |    74 | 1ca609f03074    |
| components/CartForm.tsx           |   135 | 81d9715ddd2c    |
| components/CartItems.tsx          |    78 | beca51c78962    |
| components/CartList.tsx           |    91 | ba75005fe553    |
| components/CartNotice.tsx         |    22 | 9f1e15908d9e    |
| components/CartSummary.tsx        |    26 | 030d73866f81    |
| components/components.test.tsx    |   175 | 90e22d9edd1b    |
| components/CustomerPicker.tsx     |    72 | 39735ec6e8cb    |
| components/Editor.tsx             |    38 | f99f9b580a39    |
| components/LoginForm.tsx          |    30 | 59d1f3fc6fdc    |
| components/ProductPicker.tsx      |    92 | 6cfa4d8cdb37    |
| components/search.ts              |    21 | d00d695eb624    |
| components/store.ts               |    14 | ba6b8840d66f    |
| components/useDeleteCart.ts       |    35 | ac4a6aa95ba2    |
| components/useSearch.tsx          |    55 | 666d5e9cb3ad    |
| components/useUnsavedChanges.ts   |    57 | 2a2a3bd264a1    |
| components/Workspace.tsx          |   123 | b313898341af    |
| domain/cart.calculations.ts       |    21 | 94206bb829c7    |
| domain/cart.operations.ts         |    18 | d01b13aa6577    |
| domain/cart.test.ts               |   104 | 5025ced48989    |
| domain/cart.ts                    |     5 | df3eba19c2da    |
| domain/cart.types.ts              |    22 | 016dedcfb193    |
| domain/cart.validation.ts         |     6 | 65dd982cb433    |
| domain/fields.ts                  |    21 | 81d3d383604e    |
| domain/permissions.ts             |     3 | 6bd841672ed0    |
| domain/schema.ts                  |    23 | 314efd21c978    |
| server/api.test.ts                |    98 | 8d19173af97d    |
| server/api.ts                     |    98 | 6e12a5fd8367    |
| server/auth.test.ts               |   111 | e2fe57ca2815    |
| server/auth.ts                    |    27 | 8e406b592430    |
| server/cart-query.ts              |     1 | a12141392c25    |
| server/cart-service.test.ts       |    76 | 306fea1ce69a    |
| server/cart-service.ts            |    24 | 10f695abe5c5    |
| server/dto-validation.test.ts     |    54 | f711ee33012d    |
| server/dto-validation.ts          |    46 | cb84ce295e6a    |
| server/http.ts                    |    27 | 5a7ad9192655    |
| server/login.ts                   |    46 | 58721eb570a2    |
| server/mutation.ts                |    37 | 5068bcbd129b    |
| server/normalize.ts               |    40 | 033bbb45c5e3    |
| server/overlay-pagination.test.ts |   113 | 1e125d5755f8    |
| server/overlay.ts                 |    53 | 359fdf8422f0    |
| server/session.ts                 |    26 | 8403c422098b    |
| shared/cartQuery.test.ts          |    20 | 13b5b4300b6d    |
| shared/cartQuery.ts               |    17 | 53b1f3003f9e    |
| shared/confirmDialog.ts           |    35 | d96f78f2f747    |
| shared/dto-validation.ts          |    31 | 6a17386efbd8    |
| shared/formatCurrency.ts          |     2 | ab5391326466    |
| styles.css                        |   378 | 1f7c2e8c6384    |
| test/seed.ts                      |    26 | 574dcdb9c6e4    |
| test/server-only.ts               |     1 | 8e609bb71c20    |

## Выводы

- В production-коде application и domain не обнаружено импортов React, Next.js, Zustand, server или infrastructure. В тесте application/carts.test.ts ЛР1 используются демонстрационные данные infrastructure/seed.
- Временные данные формы остаются локальными. Для общего уведомления и выбора товара в ЛР2 и ЛР3 используются селекторы Zustand.
- При проверке DTO на данных внешнего сервиса обнаружены повторяющиеся строки. Адаптер normalizePayload и тесты в server/api.test.ts проверяют безопасное объединение.
- Перенос расчётов и сценариев в application позволил оставить HTTP-методы и cookies на серверной границе. В ЛР1 осталась прямая композиция App и LocalStorage.
- Для файлов .ts и .tsx вне тестов максимум составляет 135 строк. Крупный styles.css проверялся отдельно на повтор правил, видимый фокус и адаптивность. Совпадающие учебные модули остаются внутри отдельных проектов.
