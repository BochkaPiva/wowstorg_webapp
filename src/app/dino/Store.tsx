import { useState } from "react";
import { Dino, ItemArt } from "./Dino";
import {
  type Pet,
  prize,
  type Character,
  stage,
  stages,
  prices,
  groups,
  cost,
} from "./pet";
import { Icon } from "../_ui/Playroom";
import { Glyph } from "./Glyph";

export function Welcome({
  choose,
}: {
  choose: (character: Character) => void;
}) {
  const [selected, pick] = useState<Character | null>(null);
  return (
    <section className="dn-welcome">
      <h1>Кто поселится у тебя?</h1>
      <div>
        {(["boy", "girl"] as const).map((ch) => (
          <button
            key={ch}
            aria-pressed={ch === selected}
            onClick={() => pick(ch)}
          >
            <Dino
              sat={58}
              mood={78}
              character={ch}
              age={0}
              look={[0, 0, 0, 0, 0]}
            />
            <span>{ch === "boy" ? "Мальчик" : "Девочка"}</span>
          </button>
        ))}
      </div>
      <button
        className="dn-submit"
        disabled={!selected}
        onClick={() => selected && choose(selected)}
      >
        Начать дружбу <Icon name="arrow" size={18} />
      </button>
    </section>
  );
}

export function Store({
  p,
  look,
  onTry,
  buy,
}: {
  p: Pet;
  look: number[];
  onTry: (look: number[]) => void;
  buy: () => void;
}) {
  const [slot, select] = useState(5),
    [mine, filter] = useState(false);
  const locked = look[5] === 12 && !p.owned.includes(prize);
  const total = cost(p, look),
    current = look[slot];
  const stock = groups[slot]
    .slice(1)
    .map((label, i) => ({
      label,
      i,
      amount: prices[slot][i],
      owned: !i || p.owned.includes(slot + "-" + i),
    }))
    .filter((item) => (!mine || item.owned) && (slot === 0 || item.i));
  // Сортируем витрину после присвоения постоянных индексов сохранения.
  const featured = [0, 17, 12, 0, 0, 13][slot];
  if (p.character === "girl" && featured)
    stock.sort((a, b) => Number(b.i >= featured) - Number(a.i >= featured));
  function apply(i: number) {
    onTry(look.map((v, k) => (k === slot ? i : v)));
  }
  const basket = look.flatMap((v, k) =>
    v && !p.owned.includes(k + "-" + v) ? [groups[k][v + 1]] : [],
  );
  return (
    <div className="dn-store">
      <div className="ds-top">
        <button aria-pressed={!mine} onClick={() => filter(false)}>
          Магазин
        </button>
        <button
          aria-pressed={mine}
          onClick={() => {
            filter(true);
            onTry(p.outfit);
          }}
        >
          Мои вещи
        </button>
      </div>
      <nav className="ds-filter" aria-label="Категории">
        {[5, 1, 2, 3, 4, 0].map((n) => (
          <button key={n} onClick={() => select(n)} aria-pressed={n === slot}>
            {groups[n][0]}
          </button>
        ))}
      </nav>
      <div className="ds-grid" key={slot + "-" + mine}>
        {stock.map(({ label, i, owned, amount }) => (
          <button
            key={i}
            aria-pressed={i === current}
            onClick={() => apply(i === current ? 0 : i)}
            aria-label={
              label +
              " · " +
              (slot === 5 && i === 12 && !owned
                ? "Награда за альбом"
                : owned
                  ? "В гардеробе"
                  : amount + " монет")
            }
          >
            <div>
              <ItemArt slot={slot} index={i} />
              {i === current && (
                <b>
                  <Icon name="check" size={15} />
                </b>
              )}
            </div>
            <strong>{label}</strong>
            <small>
              {slot === 5 && i === 12 && !owned ? (
                "За альбом"
              ) : owned ? (
                p.outfit[slot] === i ? (
                  "Надето"
                ) : (
                  "В гардеробе"
                )
              ) : (
                <>
                  <Glyph name="coin" />
                  {amount}
                </>
              )}
            </small>
          </button>
        ))}
        {!stock.length && (
          <div className="ds-empty">
            Пока ничего нет
            <button onClick={() => filter(false)}>В магазин</button>
          </div>
        )}
      </div>
      <div className="ds-footer">
        <div>
          <span aria-live="polite">
            {locked ? (
              "Звездопад"
            ) : basket.length ? (
              <>
                <b>{total} мон.</b> · {basket.join(" · ")}
              </>
            ) : (
              "Коснись Дино в примерочной"
            )}
          </span>
          <button onClick={() => onTry(p.outfit)}>Сбросить</button>
        </div>
        <div>
          <button
            className="ds-clear"
            disabled={!current}
            onClick={() => apply(0)}
          >
            {slot === 0 ? "Базовый" : "Снять"}
          </button>
          <button
            className="dn-submit"
            disabled={locked || total > p.coins}
            onClick={buy}
          >
            {locked ? (
              "Собери альбом"
            ) : total > p.coins ? (
              "Не хватает " + (total - p.coins) + " мон."
            ) : total ? (
              <>
                {"Купить за " + total}
                <Glyph name="coin" />
              </>
            ) : (
              "Надеть"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Growth({
  onTrust,
  p,
  age,
  shown,
  show,
}: {
  p: Pet;
  age: number;
  shown: number;
  onTrust: () => void;
  show: (i: number) => void;
}) {
  const actual = stage(age),
    goal = actual === 0 ? 30 : 120;
  return (
    <div className="dg-body">
      <h2>Как я расту</h2>
      <div className="dg-line">
        <strong>
          {Math.floor(age)}
          <small> / {goal} дн.</small>
        </strong>
        <span>
          {actual === 2
            ? p.character === "girl"
              ? "Дино выросла"
              : "Дино вырос"
            : actual === 0
              ? "До второго этапа"
              : p.character === "girl"
                ? "До взрослой"
                : "До взрослого"}
        </span>
      </div>
      <div className="dg-track">
        <div style={{ width: (age / goal) * 100 + "%" }} />
      </div>
      <div className="dg-ages">
        {stages(p).map((s, i) => (
          <button key={s} onClick={() => show(i)} aria-pressed={i === shown}>
            <Dino
              look={p.outfit}
              character={p.character}
              age={i}
              sat={p.sat}
              heavy={p.heavy}
              mood={p.mood}
            />
            <strong>{s}</strong>
            <small>
              {i === actual
                ? "Сейчас"
                : ["С рождения", "С 30-го дня", "С 120-го дня"][i]}
            </small>
          </button>
        ))}
      </div>
      <div className="dg-fact">
        <Glyph name="food" />
        <div>
          <strong>Рост от еды</strong>
          <small>
            {actual === 2
              ? "Все этапы пройдены"
              : "При сытости до 60 еда даёт +12 ч раз в сутки."}
          </small>
        </div>
        <b>+{p.cycles * 12} ч</b>
      </div>
      <button className="dg-fact dg-trust" onClick={onTrust}>
        <Glyph name="heart" />
        <div>
          <strong>Доверие</strong>
          <small>Занятия на сегодня</small>
        </div>
        <b>{p.trust} / 100</b>
        <Icon name="arrow" size={16} />
      </button>
    </div>
  );
}

const dailyCare = [
  ["pet", "Погладить", "pet"],
  ["meal", "Покормить", "meal"],
  ["walk", "Качнуть на качелях", "fun"],
  ["bath", "Лопнуть пузырёк", "bath"],
  ["nap", "Дождаться пробуждения", "nap"],
] as const;
export function Trust({ p, go }: { p: Pet; go: (to: string) => void }) {
  const full = p.trust >= 100;
  const count = dailyCare.filter(([id]) => p.daily.includes(id)).length;
  return (
    <div className="dg-body dt-list">
      <h2>
        Доверие <span>{p.trust} / 100</span>
      </h2>
      <p>
        {full
          ? "Дино полностью тебе доверяет."
          : count === dailyCare.length
            ? "Сегодня всё сделано. Доверие сохранится, завтра можно продолжить."
            : "Каждое занятие даёт +1 один раз в день. Все блюда считаются одним кормлением."}
      </p>
      {dailyCare.map(([id, label, to]) => {
        const done = p.daily.includes(id);
        const unavailable =
          id === "bath" && p.clean === 100
            ? p.character === "girl"
              ? "Уже чиста"
              : "Уже чист"
            : id === "meal" && p.heavy
              ? p.character === "girl"
                ? "Переела"
                : "Переел"
              : id === "walk" && p.energy < 14
                ? "Нужен сон"
                : null;
        return (
          <button
            key={id}
            disabled={done || !!unavailable}
            data-done={done}
            onClick={() => go(to)}
          >
            {label}
            {done ? (
              <span>
                <Icon name="check" size={16} />
                Готово
              </span>
            ) : unavailable ? (
              <small>{unavailable}</small>
            ) : (
              <span>
                {!full && "+1"}
                <Icon name="arrow" size={15} />
              </span>
            )}
          </button>
        );
      })}
      <small>Новый день начинается в 00:00 по Омску.</small>
    </div>
  );
}
