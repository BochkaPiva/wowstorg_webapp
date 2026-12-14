"use client";

import { catalogIllustration } from "./illustration";
import Image from "next/image";
import React from "react";

export type CatalogGridItem = {
  id: string;
  name: string;
  description: string | null;
  type: "ASSET" | "BULK" | "CONSUMABLE";
  pricePerDay: string;
  basePricePerDay?: number;
  loyalty?: {
    discountPercent: number;
    source: "RATING_TIER" | "PERSONAL_OFFER";
    sourceLabel: string;
    offerTitle: string | null;
  } | null;
  photo1Key: string | null;
  availability: { availableNow: number; availableForDates?: number };
};

function typeLabelRu(t: CatalogGridItem["type"]) {
  switch (t) {
    case "ASSET":
      return "Штучный";
    case "BULK":
      return "Мерный";
    case "CONSUMABLE":
      return "Расходник";
  }
}

export const CatalogItemCard = React.memo(function CatalogItemCard({
  item,
  eager = false,
  qtyInCart,
  onDetail,
  onAdd,
  onDec,
  onInc,
  onSetQty,
}: {
  item: CatalogGridItem;
  eager?: boolean;
  qtyInCart: number;
  onDetail: (id: string) => void;
  onAdd: (id: string, pricePerDay: number) => void;
  onDec: (id: string, currentQty: number) => void;
  onInc: (id: string, currentQty: number) => void;
  onSetQty: (id: string, qty: number) => void;
}) {
  const availability = item.availability ?? { availableNow: 0 };
  const available = availability.availableForDates ?? availability.availableNow ?? 0;
  const canAdd = available > qtyInCart;
  const priceNum = Number(item.pricePerDay);
  const [qtyDraft, setQtyDraft] = React.useState<string>(qtyInCart > 0 ? String(qtyInCart) : "");

  React.useEffect(() => {
    setQtyDraft(qtyInCart > 0 ? String(qtyInCart) : "");
  }, [qtyInCart]);

  function commitQty(raw: string) {
    if (raw.trim() === "") {
      onSetQty(item.id, 0);
      setQtyDraft("");
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      onSetQty(item.id, 0);
      setQtyDraft("");
      return;
    }
    const cap = Math.max(0, available);
    const capped = cap <= 0 ? 0 : Math.min(parsed, cap);
    onSetQty(item.id, capped);
    setQtyDraft(capped > 0 ? String(capped) : "");
  }

  const illustration = catalogIllustration(item.name);
  const [failedPhoto, setFailedPhoto] = React.useState<string | null>(null);
  return (
    <article className="mk-card">
      <div className="mk-cardInner">
        <button type="button" aria-label={"Подробнее о позиции " + item.name} onClick={()=>onDetail(item.id)} className="mk-box">
          {item.photo1Key && item.photo1Key !== failedPhoto ? (
            <Image
              src={`/api/inventory/positions/${item.id}/photo?w=720`}
              onError={() => setFailedPhoto(item.photo1Key)}
              alt=""
              fill
              loading={eager ? "eager" : "lazy"}
              unoptimized
              className="mk-cardPhoto"
              style={{ objectFit: "contain" }}
              onLoad={({ currentTarget: photo }) => {
                // Extend the outermost pixels into the gutters, keeping the foreground at its original ratio.
                const { naturalWidth: w, naturalHeight: h, parentElement: frame } = photo;
                if (!frame || !w || !h) return;
                const edge = (size: number) => (50 - 47 * size / Math.max(w, h) + 0.2) + "%";
                frame.style.setProperty("--photo-edge", edge(h) + " " + edge(w));
                frame.style.setProperty("--photo-backdrop", 'url("' + photo.currentSrc + '")');
              }}
            />
          ) : illustration ? (
            <Image src={"/playroom/"+illustration+".webp"} alt="Иллюстрация" fill unoptimized style={{objectFit:"contain"}} />
          ) : (
            <div className="mk-placeholder">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 5h16v14H4zM4 16l4.5-4.5 4 4 2.5-2.5 5 5M16 8.5h.01" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Фото нет</span>
            </div>
          )}
        </button>

      </div>

      <div className="mk-content">
        <button type="button" className="mk-cardLink" title={item.name} onClick={() => onDetail(item.id)}>
          <div className="mk-name">{item.name}</div>
        </button>
        {item.description?.trim() ? <div className="mk-desc">{item.description}</div> : null}

        <div className="mk-cardFacts">
          <div className="mk-price">
            <strong>{item.pricePerDay}</strong>
            <span className="mk-priceUnit">₽ / сутки</span>
            {item.basePricePerDay != null && Number(item.basePricePerDay) > priceNum ? (
              <span className="ml-2 text-xs text-zinc-400 line-through">{item.basePricePerDay} ₽</span>
            ) : null}
          </div>
          <div className="mk-meta">
            <span className="mk-pill">{typeLabelRu(item.type)}</span>
            {item.loyalty?.source === "PERSONAL_OFFER" ? (
              <span className="rounded-full bg-[#6426cf] px-2.5 py-1 text-[11px] font-black text-white">
                Для вас −{item.loyalty.discountPercent}%
              </span>
            ) : null}
          </div>
          <span className="mk-available">В наличии: <strong>{available}</strong></span>
        </div>

        <div className="mk-actions">
          <button type="button" className="mk-detailBtn" onClick={() => onDetail(item.id)}>
            Подробнее <span aria-hidden="true">→</span>
          </button>
          {qtyInCart <= 0 ? (
            <button
              type="button"
              className="mk-addBtn" aria-label={"В корзину · " + item.name}
              onClick={() => onAdd(item.id, priceNum)}
              disabled={!canAdd}
              title={!canAdd ? "Нет доступных на выбранные даты" : undefined}
            >
              <span aria-hidden="true">+</span> В корзину
            </button>
          ) : (
            <div className="mk-qty" aria-label="Количество в корзине">
              <button type="button" onClick={() => onDec(item.id, qtyInCart)} aria-label="Минус">
                −
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={qtyDraft}
                onChange={(e) => {
                  let next = e.target.value.replace(/\D+/g, "");
                  if (next !== "" && available > 0) {
                    const n = Number.parseInt(next, 10);
                    if (Number.isFinite(n) && n > available) next = String(available);
                  }
                  setQtyDraft(next);
                }}
                onBlur={() => commitQty(qtyDraft)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    commitQty(qtyDraft);
                    (e.currentTarget as HTMLInputElement).blur();
                  }
                }}
                aria-label="Количество"
              />
              <button
                type="button"
                onClick={() => onInc(item.id, qtyInCart)}
                aria-label="Плюс"
                disabled={!canAdd}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
});
