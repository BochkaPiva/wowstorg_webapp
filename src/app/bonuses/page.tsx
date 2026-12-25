"use client";
import { couponDate, couponNames, couponDetails, type Coupon } from "@/lib/greenwich-coupon";
import { TicketMark } from "./TicketMark";

import Link from "next/link";
import React from "react";
import { useJsonResource } from "@/lib/use-json-resource";

import { AppShell } from "@/app/_ui/AppShell";
import { PartnerSkeleton } from "@/app/_ui/Skeleton";
import { useAuth } from "@/app/providers";
import "./bonuses.css";

type OrderRef = {
  id: string;
  eventName: string | null;
  customer: { name: string };
};

type MonthlyBonus = Coupon & {
  id: string;
  code: string;
  discountPercent: number;
  status: "ACTIVE" | "REDEEMED" | "EXPIRED";
  earnedMonth: string | null;
  validFrom: string;
  validUntil: string;
  awardedAt: string;
  redeemedAt: string | null;
  restoredAt: string | null;
  redeemedOrder: OrderRef | null;
};

type HistoryEntry =
  | {
      kind: "BONUS";
      id: string;
      type: "AWARDED" | "REDEEMED" | "RESTORED" | "EXPIRED";
      title: string;
      createdAt: string;
      discountPercent: number;
      code: string;
      order: OrderRef | null;
    }
  | {
      kind: "RATING";
      id: string;
      type: string;
      title: string;
      createdAt: string;
      delta: number;
      originalDelta: number;
      recoveryEndsAt: string | null;
    };

type BonusesData = {
  rating: {
    score: number;
    tierName: string;
    tierDiscountPercent: number;
    monthPosition: number | null;
    monthDelta: number;
    activeParticipants: number;
  };
  activeBonuses: MonthlyBonus[];
  bonuses: MonthlyBonus[];
  history: HistoryEntry[];
};

const signed = (n: number) => (n > 0 ? "+" + n : String(n));
const orderLink = (o: OrderRef) => (
  <Link href={"/orders/" + o.id}>{o.eventName?.trim() || o.customer.name} ↗</Link>
);

export default function BonusesPage() {
  const { state } = useAuth();
  const partner = state.status === "authenticated" && state.user.role === "GREENWICH";
  const { data, loading, error, refresh } = useJsonResource<BonusesData>(
    partner ? "/api/greenwich/bonuses" : null,
    "Не удалось загрузить бонусы",
  );
  const [tab, setTab] = React.useState(0);
  const r = data?.rating;
  const archive = data?.bonuses.filter((b) => b.status !== "ACTIVE") ?? [];
  return (
    <AppShell title="Мои бонусы">
      <main className="gw-wallet">
        <h1 className="pr-title">Мои бонусы</h1>
        {state.status === "authenticated" && !partner ? (
          <p>Раздел доступен сотрудникам Grinvich.</p>
        ) : error ? (
          <p role="alert">
            {error} <button onClick={() => void refresh()}>Повторить</button>
          </p>
        ) : !data || loading || !r ? (
          <PartnerSkeleton kind="bonus" />
        ) : (
          <>
            <section aria-label="Рейтинг и скидка" className="gw-band">
              <div>
                <span>Скидка на аренду</span>
                <strong>{r.tierDiscountPercent}%</strong>
                <small>Уровень «{r.tierName}»</small>
              </div>
              <div>
                <span>Рейтинг</span>
                <strong>
                  {r.score}
                  <i> / 100</i>
                </strong>
                <meter value={r.score} min="0" max="100" aria-label="Рейтинг" />
              </div>
              <div>
                <span>Место за месяц</span>
                <strong>
                  {r.monthPosition ?? "—"}
                  {r.monthPosition && <i> из {r.activeParticipants}</i>}
                </strong>
                <small>
                  {r.monthPosition ? "Баллы месяца " + signed(r.monthDelta) : "Пока вне зачёта"}
                </small>
              </div>
            </section>
            <div className="gw-layout">
              <div>
                <nav aria-label="Разделы бонусов">
                  {["Купоны", "История", "Архив"].map((label, i) => (
                    <button key={label} aria-pressed={i === tab} onClick={() => setTab(i)}>
                      {label}
                      {!i && <span>{data.activeBonuses.length}</span>}
                    </button>
                  ))}
                </nav>
                {tab === 0 && (
                  <>
                    {data.activeBonuses.length === 0 ? (
                      <section className="gw-empty">
                        <TicketMark kind="MONTHLY" />
                        <h2>Пока нет купонов</h2>
                        <p>Скидка уровня уже включена в цены каталога.</p>
                        <Link href="/catalog">Открыть каталог →</Link>
                      </section>
                    ) : (
                      <>
                        <div className="gw-tickets" id="monthly-bonus" data-dino="coupon">
                          {data.activeBonuses.map((b) => {
                            const blocked = b.kind === "RECOVERY" ? !b.recovery : !b.discountPercent;
                            return (
                              <article key={b.id} data-kind={b.kind}>
                                <div className="gw-stub">
                                  <TicketMark kind={b.kind} />
                                  <b>
                                    {b.kind === "MONTHLY"
                                      ? "+" + b.discountPercent + "%"
                                      : b.kind === "RATING_BOOST"
                                        ? "+10"
                                        : b.kind === "LEGEND"
                                          ? "MAX"
                                          : b.recovery ? "+" + b.recovery : "до +5"}
                                  </b>
                                </div>
                                <div>
                                  <div className="gw-origin">
                                    {b.kind === "MONTHLY" ? "Лидер месяца" : "Колесо фортуны"} · до{" "}
                                    <time dateTime={b.validUntil}>{couponDate(b.validUntil)} по Омску</time>
                                  </div>
                                  <h2>{couponNames[b.kind]}</h2>
                                  <p>{couponDetails(b)}</p>
                                  {blocked ? (
                                    <small>
                                      {b.kind === "RECOVERY"
                                        ? "Сейчас талисман не добавит баллов."
                                        : "Сейчас купон не увеличит скидку."}
                                    </small>
                                  ) : (
                                    b.discountPercent > 0 && (
                                      <small>
                                        Скидка на аренду с купоном{" "}
                                        <strong>
                                          {Math.min(
                                            100,
                                            r.tierDiscountPercent + b.discountPercent,
                                          ).toLocaleString("ru-RU")}
                                          %
                                        </strong>
                                      </small>
                                    )
                                  )}
                                  <code>{b.code}</code>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                        <div className="gw-use">
                          <p>Один купон на заявку.</p>
                          <Link href="/cart">В корзину →</Link>
                        </div>
                      </>
                    )}
                  </>
                )}
                {tab === 1 && (
                  <section className="gw-log">
                    {!data.history.length && <p>Здесь появятся начисления и изменения рейтинга.</p>}
                    {data.history.map((e) => (
                      <div key={e.id}>
                        <div>
                          <strong>{e.title}</strong>
                          <p>
                            {couponDate(e.createdAt)}{" "}
                            {e.kind === "BONUS" && (
                              <>
                                · {e.code} {e.order && orderLink(e.order)}
                              </>
                            )}
                          </p>
                          {e.kind === "RATING" && e.recoveryEndsAt && e.delta < 0 && (
                            <p>Восстановится к {couponDate(e.recoveryEndsAt)}</p>
                          )}
                        </div>
                        {e.kind === "RATING" && <b data-loss={e.delta < 0}>{signed(e.delta)}</b>}
                      </div>
                    ))}
                  </section>
                )}
                {tab === 2 && (
                  <section className="gw-log">
                    {!archive.length && <p>Здесь будут использованные и истёкшие купоны.</p>}
                    {archive.map((b) => (
                      <div key={b.id}>
                        <div>
                          <strong>
                            {couponNames[b.kind]}
                            {b.discountPercent ? " +" + b.discountPercent + "%" : ""}
                          </strong>
                          <p>
                            {b.redeemedAt
                              ? "Использован " + couponDate(b.redeemedAt)
                              : "Истёк " + couponDate(b.validUntil)}{" "}
                            · {b.code}
                          </p>
                          {b.redeemedOrder && orderLink(b.redeemedOrder)}
                        </div>
                      </div>
                    ))}
                  </section>
                )}
              </div>
              <aside>
                <h2>Как получить купон</h2>
                <h3>Стать лидером месяца</h3>
                <p>
                  Возвращайте реквизит вовремя и без повреждений. Первое место по баллам за месяц даёт
                  дополнительную скидку на одну заявку в следующем месяце.
                </p>
                <h3>Крутить колесо в парке</h3>
                <p>
                  Билет на колесо выдаётся на 25-м уровне. Наберите 1 000 XP и 20 активных дней за сезон.
                  Чтобы день засчитался, завершите три разные игры. Шесть секторов из восьми дают купон
                  на месяц, два пустые.
                </p>
                <a href="/api/dino/park#season">Открыть сезон Дино →</a>
                <details>
                  <summary>Как применить купон</summary>
                  <p>
                    При оформлении откройте «Мои бонусы» и выберите купон. Код вводить не нужно. По
                    каждой позиции действует более выгодная скидка. На услуги и допвыдачи купоны не
                    распространяются.
                  </p>
                  <p>
                    При отмене до выдачи купон вернётся. У приза с колеса срок останется прежним, у
                    бонуса лидера будет минимум семь дней.
                  </p>
                </details>
              </aside>
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
