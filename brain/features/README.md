# Крупные фичи — как вести документацию

Мобильный интерфейс и установка приложения — [Playroom](./playroom-pwa.md).

Состав подрядчиков проекта: [`project-contractors.md`](./project-contractors.md), ADR 017.

Питомец «Мой Дино» — [Дино](./dino.md).

## Где живут длинные ТЗ

Исторические и детальные планы остаются в **[`docs/`](../../docs/)** (например `GREENWICH_ACHIEVEMENTS_IMPLEMENTATION_PLAN.md`, `INVENTORY_AUDIT_SYSTEM_PLAN.md`).

## Когда создавать файл здесь

Создай **`brain/features/<slug>.md`**, если:

- фича затрагивает **несколько модулей** и **схему БД**;
- нужен **короткий** чеклист приёмки и ссылки на API/страницы;
- хочешь, чтобы агент **сначала** прочитал одну страницу, а не весь `docs/`.

## Шаблон карточки фичи

```markdown
# <Название>

## Цель
Одна-две фразы.

## Границы (out of scope)
Что не делаем в этой итерации.

## Затронуто
- Prisma: ...
- API: ...
- UI: ...

## Инварианты
- Не нарушать ADR из brain/decisions/
- ...

## Приёмка
- [ ] ...
## Ссылки
- docs/...
```

## Карточки фич в `brain/features/`

| Тема | Документ |
|------|----------|
| Быстрое ведение позиций инвентаря | [`inventory-position-crud.md`](./inventory-position-crud.md) (редактирование из списка, добавление за один шаг, фото retry, поиск и сортировка) |
| Защита входа от перебора | [`auth-attempt-limits.md`](./auth-attempt-limits.md) (общие DB-счётчики, trusted proxy, Retry-After, совместимость с текущими сессиями) |
| Проекты / мероприятия (ивент-ведение) | [`projects.md`](./projects.md) (спека), [`projects-foundation.md`](./projects-foundation.md) (риски, зависимости, фазы), [`projects-predeploy-checklist.md`](./projects-predeploy-checklist.md) (бакет + env), [`projects-post-implementation-checklist.md`](./projects-post-implementation-checklist.md) (статус MVP + чеклист перед продом) |
| Админ-аналитика | [`admin-analytics.md`](./admin-analytics.md) (редизайн, формулы, вкладки, Excel) |
| Единая идентичность заказчика | [`customer-identity.md`](./customer-identity.md) (нормализация, поиск дублей, безопасное объединение и LTV) |
| Центр уведомлений | [`notifications-center.md`](./notifications-center.md) (in-app уведомления, колокольчик, задел под browser push) |
| Утро/вечер на границах аренды | [`rental-part-of-day.md`](./rental-part-of-day.md) (план в [`docs/RENTAL_PART_OF_DAY_PLAN.md`](../../docs/RENTAL_PART_OF_DAY_PLAN.md)) |
| Связанные позиции / рекомендации в корзине | [`catalog-related-items.md`](./catalog-related-items.md) (план в [`docs/CATALOG_RELATED_ITEMS_PLAN.md`](../../docs/CATALOG_RELATED_ITEMS_PLAN.md)) |
| Задачи / рабочая доска | [`work-tasks.md`](./work-tasks.md) |
| Операционный дашборд | [`dashboard-operations.md`](./dashboard-operations.md) (план в [`docs/DASHBOARD_OPERATIONS_REDESIGN_PLAN.md`](../../docs/DASHBOARD_OPERATIONS_REDESIGN_PLAN.md)) |
| Пересборка карточки проекта | [`project-card-rebuild.md`](./project-card-rebuild.md) (план в [`docs/PROJECT_CARD_REBUILD_PLAN.md`](../../docs/PROJECT_CARD_REBUILD_PLAN.md)) |
| Модульное рабочее пространство проекта V2 | [`project-workspace-v2.md`](./project-workspace-v2.md) (технический план в [`docs/PROJECT_WORKSPACE_V2_TECHNICAL_PLAN.md`](../../docs/PROJECT_WORKSPACE_V2_TECHNICAL_PLAN.md)); заменяет прежнее предположение о фиксированной компоновке, сохраняя доменные инварианты |
| Конструктор мероприятий и быстрых КП | [`event-proposal-builder.md`](./event-proposal-builder.md) (полный план в [`docs/EVENT_PROPOSAL_BUILDER_IMPLEMENTATION_PLAN.md`](../../docs/EVENT_PROPOSAL_BUILDER_IMPLEMENTATION_PLAN.md)); каталог подрядчиков, варианты, перенос в смету и PPTX |
| Брендовый редизайн внутреннего приложения | [`internal-brand-redesign.md`](./internal-brand-redesign.md) |
| Единая рабочая очередь и быстрые расчёты | [`unified-work-queue.md`](./unified-work-queue.md) |
| Финансовая сверка Excel ↔ WebApp | [`financial-reconciliation.md`](./financial-reconciliation.md) |
| Рабочая карточка заявки и перенос дат | [`order-workspace.md`](./order-workspace.md) |
| Подтверждение актуальности заявок Greenwich | [`greenwich-order-confirmations.md`](./greenwich-order-confirmations.md) |
| Рейтинг и уровни скидок Greenwich | [`greenwich-rating-loyalty.md`](./greenwich-rating-loyalty.md) |
| Оценка качества заявок и чистота возврата | [`order-quality-feedback.md`](./order-quality-feedback.md) |
| Центр проверки Telegram-бота | [`telegram-test-center.md`](./telegram-test-center.md) |
| Поручения директора через Telegram | [`telegram-director-tasks.md`](./telegram-director-tasks.md) |

## Индекс существующих крупных тем (в docs)

| Тема | Документ |
|------|----------|
| V1 scope | `docs/v1-scope.md` |
| API обзор | `docs/api.md` |
| Модель данных | `docs/data-model.md` |
| Деплой Vercel + Supabase | `docs/DEPLOY_VERCEL_SUPABASE.md` |
| Ачивки Greenwich | `docs/GREENWICH_ACHIEVEMENTS_IMPLEMENTATION_PLAN.md` |
| Первый вход / пароль | `docs/FIRST_LOGIN_AUTH_PLAN.md` |
| Аудит инвентаря | `docs/INVENTORY_AUDIT_SYSTEM_PLAN.md` |
| Внешние заявки склада | `docs/EXTERNAL_ORDER_FLOW_WAREHOUSE.md` |
| Утро/вечер — оплачиваемые дни аренды | `docs/RENTAL_PART_OF_DAY_PLAN.md` |
| Рентабельность | `docs/ITEM_PROFITABILITY_PLAN.md` |
| Аудит проекта / риски | `docs/PROJECT_AUDIT.md` |
| Редизайн админ-аналитики | `docs/ADMIN_ANALYTICS_REDESIGN.md` |
| Центр внутренних уведомлений | `docs/IN_APP_NOTIFICATIONS_PLAN.md` |
| Telegram | `docs/telegram-notifications.md` |
| Календарь выдачи | `docs/ADMIN_ISSUANCE_CALENDAR.md` |
