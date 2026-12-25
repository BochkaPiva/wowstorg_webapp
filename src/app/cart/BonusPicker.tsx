"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { couponDetails, couponNames, type Coupon } from "@/lib/greenwich-coupon";
import "./picker.css";

export type Choice = Coupon & { saving: number; reason: string };
const formatMoneyRub = new Intl.NumberFormat("ru-RU", {
  style: "currency", currency: "RUB", minimumFractionDigits: 0, maximumFractionDigits: 2,
}).format;
const expiry = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Omsk",
});

export function choiceEffect(b: Choice) {
  return b.kind === "RECOVERY" ? "+" + b.recovery + " к рейтингу" : "−" + formatMoneyRub(b.saving);
}

function Ticket({ item, selected, busy, choose, replacing }: {
  item: Choice;
  selected: boolean;
  busy: boolean;
  choose: (id: string) => void;
  replacing: boolean;
}) {
  const name = couponNames[item.kind];
  const action = selected ? "Снять" : replacing ? "Заменить" : "Применить";
  return (
    <article className="gw-option" data-selected={selected} aria-label={name}>
      <div className="gw-label">
        {selected && (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-label="Применён" role="img">
            <circle cx="10" cy="10" r="8.5" />
            <path d="m7 10 2 2 4-4" />
          </svg>
        )}
        <strong>{name}</strong>
        {!item.reason && <b>{choiceEffect(item)}</b>}
      </div>
      <p>{couponDetails(item)}</p>
      {item.reason && <p className="gw-reason">{item.reason}</p>}
      <div className="gw-validity">
        <time dateTime={item.validUntil}>До {expiry.format(new Date(item.validUntil))} по Омску</time>
        {!item.reason && (
          <button type="button" aria-label={action + " · " + name} disabled={busy} onClick={() => choose(selected ? "" : item.id)}>
            {action}
          </button>
        )}
      </div>
    </article>
  );
}

export function BonusPicker({
  items, selected, select, error, loading, retry, busy, invalidReason,
}: {
  items: Choice[];
  selected?: Choice;
  select: (id: string) => void;
  error: string | null;
  loading: boolean;
  retry: () => void;
  busy: boolean;
  invalidReason?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const ready = items.filter((b) => !b.reason);
  const best = Math.max(0, ...ready.map((b) => b.saving));

  function close() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
    toggle.current?.scrollIntoView({ block: "nearest" });
  }
  function choose(id: string) {
    select(id);
    close();
  }

  return (
    <section className="cf-card gw-picker" data-dino="coupon" onKeyDown={(e) => {
      if (open && e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    }}>
      <div className="gw-toggle">
        <button ref={toggle} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 4h16q2 0 2 2v3a3 3 0 0 0 0 6v3q0 2-2 2H4q-2 0-2-2v-3a3 3 0 0 0 0-6V6q0-2 2-2ZM8 16l8-8" />
            <circle cx="8.4" cy="8.4" r=".7"/><circle cx="15.6" cy="15.6" r=".7"/>
          </svg>
          <span>
            Мои бонусы
            {!selected && !error && !invalidReason && (
              <small>
                {loading ? "Загружаем…" : ready.length
                  ? "Доступно " + ready.length + (best ? " · экономия до " + formatMoneyRub(best) : "")
                  : items.length ? "Условия пока не выполнены" : "Пока нет купонов"}
              </small>
            )}
          </span>
          {open ? "Скрыть" : selected ? "Изменить" : ready.length ? "Выбрать" : "Подробнее"}
        </button>
        {!open && selected && <Ticket item={selected} selected busy={busy} choose={choose} replacing={false} />}
      </div>
      {error && (
        <div className="gw-alert" role="alert">
          {selected ? "Не удалось проверить купон. Сохранили последний расчёт." : "Не удалось загрузить бонусы."}
          <button type="button" disabled={busy || loading} onClick={retry}>Повторить</button>
        </div>
      )}
      {invalidReason && (
        <div className="gw-alert" role="alert">
          {invalidReason}
          <button type="button" disabled={busy} onClick={() => choose("")}>Снять</button>
        </div>
      )}
      {open && (
        <div className="gw-options">
          {!!items.length && <p>Один купон на заявку. Для каждой позиции выберем самую выгодную цену.</p>}
          {items.map((b) => (
            <Ticket key={b.id} item={b} selected={selected?.id === b.id}
              busy={busy || (b.id !== selected?.id && (loading || !!error))}
              choose={choose} replacing={!!selected} />
          ))}
          <Link href="/bonuses">{items.length ? "История и условия" : "Как получить купоны"} →</Link>
        </div>
      )}
    </section>
  );
}
