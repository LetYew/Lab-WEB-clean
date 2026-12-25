# Зависимости и npm audit

Полный аудит и npm audit --omit=dev выполнялись отдельно для каждого проекта. До обновления ЛР1 имела 7 находок в инструментах разработки и 0 в production. В каждой из ЛР2 и ЛР3 было 7 находок разработки и 3 production. После обновления в каждом из шести отчётов 0 находок. Это результат базы npm на дату проверки, а не гарантия отсутствия дефектов.

Vitest и coverage-v8 обновлены вместе с 3.2.x до 5.1.2. У версии 5.1.2 есть поддержка Vite 6.4. Next.js оставлен на 15.5.31. Его транзитивные PostCSS 8.5.35 и Sharp 0.35.6 закреплены через overrides. При смене Next.js следует проверить, нужны ли ещё эти ограничения. Принудительный npm audit fix --force не выполнялся.

## @vitest/coverage-v8

Разработка во всех лабораторных, moderate. Наследовал проблемы test-exclude и Vitest. Обновлён синхронно с раннером.

## @vitest/mocker

Разработка во всех лабораторных, moderate. Доступ к файлам и внедрение кода через тестовые подмены. Обновлён вместе с Vitest. [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) [GHSA-qxg6-89mg-rqv8](https://github.com/advisories/GHSA-qxg6-89mg-rqv8)

## glob

Разработка во всех лабораторных, moderate. Обход ограничений поиска и отмены. Уязвимая цепочка исключена из инструментов покрытия. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)

## minimatch

Разработка во всех лабораторных, moderate. Чрезмерная нагрузка и ошибки экранирования масок. Уязвимая версия исключена. [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4)

## next

Production ЛР2 и ЛР3, moderate. Косвенная находка через PostCSS. Исправлена заменой вложенного пакета.

## postcss

Production ЛР2 и ЛР3, high. Вставка HTML и чтение файлов по ссылкам на карты исходников. Обновлён до 8.5.35. [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q) [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849)

## sharp

Production ЛР2 и ЛР3, high. Ошибки библиотек обработки изображений libvips, libheif и librsvg. Обновлён до 0.35.6. [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c) [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w)

## test-exclude

Разработка во всех лабораторных, moderate. Зависел от уязвимых glob и minimatch. Цепочка заменена обновлением coverage-v8.

## tinypool

Разработка во всех лабораторных, critical. Риск выполнения кода в рабочих процессах тестов. Старая версия исключена из дерева Vitest. [GHSA-5gmw-xhrv-c9v3](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3) [GHSA-85c8-ppgw-ccpr](https://github.com/advisories/GHSA-85c8-ppgw-ccpr)

## vitest

Разработка во всех лабораторных, critical. Доступ к файлам через тестовые подмены и уязвимые рабочие процессы. Обновлён до 5.1.2. [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9)
