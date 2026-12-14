"use client";
import Link from "next/link";
import { AppShell } from "@/app/_ui/AppShell";
import { Feature, Tile } from "@/app/_ui/Playroom";
import { useAuth } from "@/app/providers";
import "../inventory.css";

const groups = [
  { title: "Состояние склада", links: [
    ["/inventory/repair", "Ремонт и поломки", "Что требует внимания, из каких заявок и что уже восстановлено."],
    ["/inventory/losses", "Утерянное", "Найти источник утраты, вернуть найденное или оформить списание."],
    ["/inventory/in-rent", "В аренде", "Выданный реквизит и ожидаемые даты возвращения."],
    ["/inventory/warehouse-items", "Складской реквизит", "Инструменты и расходники, которые не видны клиентам."]
  ] },
  { title: "Каталог и комплектация", links: [
    ["/inventory/positions", "Позиции", "Фотографии, цены, доступность и остатки реквизита."],
    ["/inventory/collections", "Категории", "Понятная навигация по каталогу для команды и клиентов."],
    ["/inventory/packages", "Пакеты", "Готовые комплекты с составом и количеством позиций."]
  ] }
];
export default function InventoryItemsPage() {
  const { state } = useAuth();
  return <AppShell title="Инвентарь">{state.status === "authenticated" && state.user.role !== "WOWSTORG" ? <p>Раздел доступен сотрудникам склада.</p> :
    <div className="inventory-workspace">
      <h1 className="pr-title">Инвентарь</h1>
      <Feature art="jenga" title="Готово к событиям" description="Реквизит и состояние склада">
        <Link href="/inventory/positions/new">Новая позиция</Link>
      </Feature>
      {groups.map(group => <section key={group.title} className="mb-6">
        <h2 className="pr-sub">{group.title}</h2>
        <div className="pr-tiles">
          {group.links.map(([href,title],i) => <Tile key={href} href={href} title={title} icon={(["grid","doc","calendar","bag"] as const)[i]}/>)}
        </div>
      </section>)}
    </div>}</AppShell>;
}
