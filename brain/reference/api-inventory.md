# Реестр HTTP API (сгенерировано из кода)

> **Сгенерировано:** 2026-12-23T08:19:51.235Z
> **Файлов route.ts:** 175
> Команда: `npm run brain:inventory`
> См. также: `brain/reference/README.md` (ручные реестры: prisma-transactions, schedule-after-response).
> Расхождение других доков с этой таблицей — **ошибка документации**.

| HTTP | Путь (App Router) | Файл |
|------|-------------------|------|
| GET | `/api/admin/analytics/export` | `src/app/api/admin/analytics/export/route.ts` |
| GET | `/api/admin/analytics/profitability` | `src/app/api/admin/analytics/profitability/route.ts` |
| GET, POST | `/api/admin/analytics/reconciliation` | `src/app/api/admin/analytics/reconciliation/route.ts` |
| GET | `/api/admin/analytics` | `src/app/api/admin/analytics/route.ts` |
| GET, POST | `/api/admin/inventory-audit/cron` | `src/app/api/admin/inventory-audit/cron/route.ts` |
| POST | `/api/admin/inventory-audit/run` | `src/app/api/admin/inventory-audit/run/route.ts` |
| GET | `/api/admin/inventory-audit/runs/[id]` | `src/app/api/admin/inventory-audit/runs/[id]/route.ts` |
| GET | `/api/admin/inventory-audit/runs` | `src/app/api/admin/inventory-audit/runs/route.ts` |
| GET | `/api/admin/inventory-audit/status` | `src/app/api/admin/inventory-audit/status/route.ts` |
| GET, POST | `/api/admin/loyalty` | `src/app/api/admin/loyalty/route.ts` |
| GET | `/api/admin/loyalty/users/[id]/history` | `src/app/api/admin/loyalty/users/[id]/history/route.ts` |
| POST | `/api/admin/order-cleanup/delete` | `src/app/api/admin/order-cleanup/delete/route.ts` |
| GET | `/api/admin/order-cleanup` | `src/app/api/admin/order-cleanup/route.ts` |
| GET | `/api/admin/quality` | `src/app/api/admin/quality/route.ts` |
| POST | `/api/admin/telegram/director/notify` | `src/app/api/admin/telegram/director/notify/route.ts` |
| GET, PATCH, POST | `/api/admin/telegram/director` | `src/app/api/admin/telegram/director/route.ts` |
| GET, PATCH, POST | `/api/admin/telegram` | `src/app/api/admin/telegram/route.ts` |
| GET | `/api/admin/users/[id]/achievements` | `src/app/api/admin/users/[id]/achievements/route.ts` |
| PATCH | `/api/admin/users/[id]` | `src/app/api/admin/users/[id]/route.ts` |
| GET, POST | `/api/admin/users` | `src/app/api/admin/users/route.ts` |
| GET, DELETE | `/api/archive-records/[kind]/[id]/files/[fileId]` | `src/app/api/archive-records/[kind]/[id]/files/[fileId]/route.ts` |
| GET, PATCH, POST | `/api/archive-records/[kind]/[id]` | `src/app/api/archive-records/[kind]/[id]/route.ts` |
| POST | `/api/archive-records` | `src/app/api/archive-records/route.ts` |
| POST | `/api/auth/first-login` | `src/app/api/auth/first-login/route.ts` |
| POST | `/api/auth/login` | `src/app/api/auth/login/route.ts` |
| POST | `/api/auth/logout` | `src/app/api/auth/logout/route.ts` |
| GET | `/api/auth/me` | `src/app/api/auth/me/route.ts` |
| GET | `/api/catalog/categories` | `src/app/api/catalog/categories/route.ts` |
| GET | `/api/catalog/items` | `src/app/api/catalog/items/route.ts` |
| GET | `/api/catalog/kits` | `src/app/api/catalog/kits/route.ts` |
| GET | `/api/catalog/related` | `src/app/api/catalog/related/route.ts` |
| GET, POST | `/api/contractor-categories` | `src/app/api/contractor-categories/route.ts` |
| GET, DELETE | `/api/contractors/[contractorId]/assets/[assetId]` | `src/app/api/contractors/[contractorId]/assets/[assetId]/route.ts` |
| POST | `/api/contractors/[contractorId]/assets/upload` | `src/app/api/contractors/[contractorId]/assets/upload/route.ts` |
| PATCH | `/api/contractors/[contractorId]/offers/[offerId]` | `src/app/api/contractors/[contractorId]/offers/[offerId]/route.ts` |
| POST | `/api/contractors/[contractorId]/offers` | `src/app/api/contractors/[contractorId]/offers/route.ts` |
| GET, PATCH | `/api/contractors/[contractorId]` | `src/app/api/contractors/[contractorId]/route.ts` |
| GET, POST | `/api/contractors` | `src/app/api/contractors/route.ts` |
| GET, POST, DELETE | `/api/customers/[id]/logo` | `src/app/api/customers/[id]/logo/route.ts` |
| PATCH | `/api/customers/[id]` | `src/app/api/customers/[id]/route.ts` |
| GET, POST | `/api/customers/merge` | `src/app/api/customers/merge/route.ts` |
| GET, POST | `/api/customers` | `src/app/api/customers/route.ts` |
| GET | `/api/dashboard/greenwich` | `src/app/api/dashboard/greenwich/route.ts` |
| GET | `/api/dashboard/issuance-calendar` | `src/app/api/dashboard/issuance-calendar/route.ts` |
| GET | `/api/dashboard/wowstorg/operations` | `src/app/api/dashboard/wowstorg/operations/route.ts` |
| POST | `/api/dashboard/wowstorg/order-attention` | `src/app/api/dashboard/wowstorg/order-attention/route.ts` |
| POST | `/api/dashboard/wowstorg/project-attention` | `src/app/api/dashboard/wowstorg/project-attention/route.ts` |
| GET | `/api/dashboard/wowstorg` | `src/app/api/dashboard/wowstorg/route.ts` |
| GET, POST | `/api/dino/park` | `src/app/api/dino/park/route.ts` |
| GET, PUT | `/api/dino/postcards` | `src/app/api/dino/postcards/route.ts` |
| POST | `/api/dino` | `src/app/api/dino/route.ts` |
| GET | `/api/greenwich/achievements` | `src/app/api/greenwich/achievements/route.ts` |
| GET | `/api/greenwich/bonuses` | `src/app/api/greenwich/bonuses/route.ts` |
| GET | `/api/greenwich/dino-rewards` | `src/app/api/greenwich/dino-rewards/route.ts` |
| GET, POST | `/api/greenwich/feedback` | `src/app/api/greenwich/feedback/route.ts` |
| GET | `/api/greenwich/rating` | `src/app/api/greenwich/rating/route.ts` |
| POST | `/api/greenwich/tower-score` | `src/app/api/greenwich/tower-score/route.ts` |
| GET, PATCH, DELETE | `/api/inventory/collections/[id]` | `src/app/api/inventory/collections/[id]/route.ts` |
| GET, POST | `/api/inventory/collections` | `src/app/api/inventory/collections/route.ts` |
| GET | `/api/inventory/in-rent` | `src/app/api/inventory/in-rent/route.ts` |
| GET, PATCH, DELETE | `/api/inventory/packages/[id]` | `src/app/api/inventory/packages/[id]/route.ts` |
| GET, POST | `/api/inventory/packages` | `src/app/api/inventory/packages/route.ts` |
| GET, POST, DELETE | `/api/inventory/positions/[id]/photo` | `src/app/api/inventory/positions/[id]/photo/route.ts` |
| GET, PUT | `/api/inventory/positions/[id]/related` | `src/app/api/inventory/positions/[id]/related/route.ts` |
| GET, PATCH, DELETE | `/api/inventory/positions/[id]` | `src/app/api/inventory/positions/[id]/route.ts` |
| GET | `/api/inventory/positions/export` | `src/app/api/inventory/positions/export/route.ts` |
| GET, POST | `/api/inventory/positions` | `src/app/api/inventory/positions/route.ts` |
| GET, PATCH, DELETE | `/api/me/notifications` | `src/app/api/me/notifications/route.ts` |
| GET, POST, DELETE | `/api/me/push-subscriptions` | `src/app/api/me/push-subscriptions/route.ts` |
| POST | `/api/orders/[id]/approve` | `src/app/api/orders/[id]/approve/route.ts` |
| POST | `/api/orders/[id]/cancel` | `src/app/api/orders/[id]/cancel/route.ts` |
| POST | `/api/orders/[id]/check-in` | `src/app/api/orders/[id]/check-in/route.ts` |
| POST, PATCH | `/api/orders/[id]/dates` | `src/app/api/orders/[id]/dates/route.ts` |
| POST | `/api/orders/[id]/discount-request/reject` | `src/app/api/orders/[id]/discount-request/reject/route.ts` |
| GET | `/api/orders/[id]/estimate/checklist` | `src/app/api/orders/[id]/estimate/checklist/route.ts` |
| GET | `/api/orders/[id]/estimate/internal` | `src/app/api/orders/[id]/estimate/internal/route.ts` |
| GET | `/api/orders/[id]/estimate` | `src/app/api/orders/[id]/estimate/route.ts` |
| POST | `/api/orders/[id]/force-return-declared` | `src/app/api/orders/[id]/force-return-declared/route.ts` |
| PATCH | `/api/orders/[id]/greenwich-edit` | `src/app/api/orders/[id]/greenwich-edit/route.ts` |
| PATCH | `/api/orders/[id]/internal-note` | `src/app/api/orders/[id]/internal-note/route.ts` |
| POST | `/api/orders/[id]/issue` | `src/app/api/orders/[id]/issue/route.ts` |
| POST | `/api/orders/[id]/quick-supplement/greenwich` | `src/app/api/orders/[id]/quick-supplement/greenwich/route.ts` |
| GET | `/api/orders/[id]/quick-supplement/parent` | `src/app/api/orders/[id]/quick-supplement/parent/route.ts` |
| POST | `/api/orders/[id]/quick-supplement/warehouse` | `src/app/api/orders/[id]/quick-supplement/warehouse/route.ts` |
| POST | `/api/orders/[id]/request-changes` | `src/app/api/orders/[id]/request-changes/route.ts` |
| POST | `/api/orders/[id]/return-declared` | `src/app/api/orders/[id]/return-declared/route.ts` |
| GET | `/api/orders/[id]` | `src/app/api/orders/[id]/route.ts` |
| POST | `/api/orders/[id]/send-estimate` | `src/app/api/orders/[id]/send-estimate/route.ts` |
| POST | `/api/orders/[id]/start-picking` | `src/app/api/orders/[id]/start-picking/route.ts` |
| PATCH | `/api/orders/[id]/warehouse-edit` | `src/app/api/orders/[id]/warehouse-edit/route.ts` |
| GET | `/api/orders/my` | `src/app/api/orders/my/route.ts` |
| POST | `/api/orders` | `src/app/api/orders/route.ts` |
| POST | `/api/projects/[id]/contacts/[contactId]/entries` | `src/app/api/projects/[id]/contacts/[contactId]/entries/route.ts` |
| PATCH, DELETE | `/api/projects/[id]/contacts/[contactId]` | `src/app/api/projects/[id]/contacts/[contactId]/route.ts` |
| GET, POST, PATCH | `/api/projects/[id]/contacts` | `src/app/api/projects/[id]/contacts/route.ts` |
| GET, POST | `/api/projects/[id]/contractors/[assignmentId]/entries` | `src/app/api/projects/[id]/contractors/[assignmentId]/entries/route.ts` |
| PATCH | `/api/projects/[id]/contractors/[assignmentId]` | `src/app/api/projects/[id]/contractors/[assignmentId]/route.ts` |
| GET, POST | `/api/projects/[id]/contractors` | `src/app/api/projects/[id]/contractors/route.ts` |
| POST | `/api/projects/[id]/convert` | `src/app/api/projects/[id]/convert/route.ts` |
| POST | `/api/projects/[id]/draft-order/materialize` | `src/app/api/projects/[id]/draft-order/materialize/route.ts` |
| GET, PATCH, DELETE | `/api/projects/[id]/draft-order` | `src/app/api/projects/[id]/draft-order/route.ts` |
| GET | `/api/projects/[id]/estimate/checklist` | `src/app/api/projects/[id]/estimate/checklist/route.ts` |
| PATCH, DELETE | `/api/projects/[id]/estimate/lines/[lineId]` | `src/app/api/projects/[id]/estimate/lines/[lineId]/route.ts` |
| GET | `/api/projects/[id]/estimate/pdf` | `src/app/api/projects/[id]/estimate/pdf/route.ts` |
| GET, PATCH | `/api/projects/[id]/estimate` | `src/app/api/projects/[id]/estimate/route.ts` |
| POST | `/api/projects/[id]/estimate/sections/[sectionId]/lines` | `src/app/api/projects/[id]/estimate/sections/[sectionId]/lines/route.ts` |
| PATCH, DELETE | `/api/projects/[id]/estimate/sections/[sectionId]` | `src/app/api/projects/[id]/estimate/sections/[sectionId]/route.ts` |
| POST | `/api/projects/[id]/estimate/sections` | `src/app/api/projects/[id]/estimate/sections/route.ts` |
| POST, PATCH, DELETE | `/api/projects/[id]/estimate/versions` | `src/app/api/projects/[id]/estimate/versions/route.ts` |
| PATCH | `/api/projects/[id]/event-dates` | `src/app/api/projects/[id]/event-dates/route.ts` |
| GET, DELETE, PATCH | `/api/projects/[id]/files/[fileId]` | `src/app/api/projects/[id]/files/[fileId]/route.ts` |
| PATCH, DELETE | `/api/projects/[id]/files/folders/[folderId]` | `src/app/api/projects/[id]/files/folders/[folderId]/route.ts` |
| POST | `/api/projects/[id]/files/folders` | `src/app/api/projects/[id]/files/folders/route.ts` |
| GET | `/api/projects/[id]/files` | `src/app/api/projects/[id]/files/route.ts` |
| POST | `/api/projects/[id]/files/upload` | `src/app/api/projects/[id]/files/upload/route.ts` |
| POST | `/api/projects/[id]/orders/link` | `src/app/api/projects/[id]/orders/link/route.ts` |
| GET | `/api/projects/[id]/orders/linkable` | `src/app/api/projects/[id]/orders/linkable/route.ts` |
| PATCH | `/api/projects/[id]/proposals/[proposalId]/structure` | `src/app/api/projects/[id]/proposals/[proposalId]/structure/route.ts` |
| POST | `/api/projects/[id]/proposals/[proposalId]/transfer-to-estimate` | `src/app/api/projects/[id]/proposals/[proposalId]/transfer-to-estimate/route.ts` |
| GET, POST | `/api/projects/[id]/proposals` | `src/app/api/projects/[id]/proposals/route.ts` |
| GET, PATCH | `/api/projects/[id]` | `src/app/api/projects/[id]/route.ts` |
| PATCH, DELETE | `/api/projects/[id]/schedule/days/[dayId]` | `src/app/api/projects/[id]/schedule/days/[dayId]/route.ts` |
| POST | `/api/projects/[id]/schedule/days/[dayId]/slots` | `src/app/api/projects/[id]/schedule/days/[dayId]/slots/route.ts` |
| GET | `/api/projects/[id]/schedule/export` | `src/app/api/projects/[id]/schedule/export/route.ts` |
| GET, POST, PATCH | `/api/projects/[id]/schedule` | `src/app/api/projects/[id]/schedule/route.ts` |
| PATCH, DELETE | `/api/projects/[id]/schedule/slots/[slotId]` | `src/app/api/projects/[id]/schedule/slots/[slotId]/route.ts` |
| POST | `/api/projects/[id]/workspace/items/batch` | `src/app/api/projects/[id]/workspace/items/batch/route.ts` |
| GET | `/api/projects/[id]/workspace/items` | `src/app/api/projects/[id]/workspace/items/route.ts` |
| PATCH | `/api/projects/[id]/workspace` | `src/app/api/projects/[id]/workspace/route.ts` |
| GET | `/api/projects/meta` | `src/app/api/projects/meta/route.ts` |
| GET, POST | `/api/projects` | `src/app/api/projects/route.ts` |
| DELETE | `/api/projects/workspace-templates/[templateId]` | `src/app/api/projects/workspace-templates/[templateId]/route.ts` |
| GET, POST | `/api/projects/workspace-templates` | `src/app/api/projects/workspace-templates/route.ts` |
| POST | `/api/proposals/[id]/attach` | `src/app/api/proposals/[id]/attach/route.ts` |
| POST | `/api/proposals/[id]/convert` | `src/app/api/proposals/[id]/convert/route.ts` |
| GET | `/api/proposals/[id]/exports/[snapshotId]` | `src/app/api/proposals/[id]/exports/[snapshotId]/route.ts` |
| POST | `/api/proposals/[id]/exports` | `src/app/api/proposals/[id]/exports/route.ts` |
| POST | `/api/proposals/[id]/mutations` | `src/app/api/proposals/[id]/mutations/route.ts` |
| GET, PATCH | `/api/proposals/[id]` | `src/app/api/proposals/[id]/route.ts` |
| GET, POST | `/api/proposals` | `src/app/api/proposals/route.ts` |
| POST, GET | `/api/reminders/run` | `src/app/api/reminders/run/route.ts` |
| POST | `/api/standalone-estimates/[id]/convert` | `src/app/api/standalone-estimates/[id]/convert/route.ts` |
| GET | `/api/standalone-estimates/[id]/estimate/pdf` | `src/app/api/standalone-estimates/[id]/estimate/pdf/route.ts` |
| GET, PATCH | `/api/standalone-estimates/[id]/estimate` | `src/app/api/standalone-estimates/[id]/estimate/route.ts` |
| PATCH | `/api/standalone-estimates/[id]/estimate/sections/[sectionId]` | `src/app/api/standalone-estimates/[id]/estimate/sections/[sectionId]/route.ts` |
| GET, PATCH, DELETE | `/api/standalone-estimates/[id]` | `src/app/api/standalone-estimates/[id]/route.ts` |
| POST | `/api/standalone-estimates` | `src/app/api/standalone-estimates/route.ts` |
| POST | `/api/tasks/boards/[id]/columns` | `src/app/api/tasks/boards/[id]/columns/route.ts` |
| GET, PATCH | `/api/tasks/boards/[id]` | `src/app/api/tasks/boards/[id]/route.ts` |
| GET, POST | `/api/tasks/boards` | `src/app/api/tasks/boards/route.ts` |
| PATCH, DELETE | `/api/tasks/checklist/[id]` | `src/app/api/tasks/checklist/[id]/route.ts` |
| POST | `/api/tasks/columns/[id]/archive` | `src/app/api/tasks/columns/[id]/archive/route.ts` |
| PATCH, DELETE | `/api/tasks/columns/[id]` | `src/app/api/tasks/columns/[id]/route.ts` |
| POST | `/api/tasks/columns/[id]/tasks` | `src/app/api/tasks/columns/[id]/tasks/route.ts` |
| GET | `/api/tasks/meta` | `src/app/api/tasks/meta/route.ts` |
| GET | `/api/tasks/my` | `src/app/api/tasks/my/route.ts` |
| GET, POST | `/api/tasks/tasks/[id]/activity` | `src/app/api/tasks/tasks/[id]/activity/route.ts` |
| POST | `/api/tasks/tasks/[id]/checklist` | `src/app/api/tasks/tasks/[id]/checklist/route.ts` |
| POST | `/api/tasks/tasks/[id]/duplicate` | `src/app/api/tasks/tasks/[id]/duplicate/route.ts` |
| GET, PATCH, DELETE | `/api/tasks/tasks/[id]` | `src/app/api/tasks/tasks/[id]/route.ts` |
| POST | `/api/telegram/webhook` | `src/app/api/telegram/webhook/route.ts` |
| GET | `/api/users/greenwich` | `src/app/api/users/greenwich/route.ts` |
| GET | `/api/warehouse/archive` | `src/app/api/warehouse/archive/route.ts` |
| POST | `/api/warehouse/incidents/[id]/repair` | `src/app/api/warehouse/incidents/[id]/repair/route.ts` |
| POST | `/api/warehouse/incidents/[id]/utilize` | `src/app/api/warehouse/incidents/[id]/utilize/route.ts` |
| GET | `/api/warehouse/incidents` | `src/app/api/warehouse/incidents/route.ts` |
| POST | `/api/warehouse/losses/[id]/found` | `src/app/api/warehouse/losses/[id]/found/route.ts` |
| POST | `/api/warehouse/losses/[id]/write-off` | `src/app/api/warehouse/losses/[id]/write-off/route.ts` |
| GET | `/api/warehouse/losses` | `src/app/api/warehouse/losses/route.ts` |
| GET | `/api/warehouse/queue` | `src/app/api/warehouse/queue/route.ts` |
| POST | `/api/warehouse/repair-items/[id]/restore` | `src/app/api/warehouse/repair-items/[id]/restore/route.ts` |
| POST | `/api/warehouse/repair-items/[id]/write-off` | `src/app/api/warehouse/repair-items/[id]/write-off/route.ts` |
| GET | `/api/warehouse/repair-items` | `src/app/api/warehouse/repair-items/route.ts` |
| GET | `/api/work-queue/projects/[id]/preview` | `src/app/api/work-queue/projects/[id]/preview/route.ts` |
| GET | `/api/work-queue` | `src/app/api/work-queue/route.ts` |
