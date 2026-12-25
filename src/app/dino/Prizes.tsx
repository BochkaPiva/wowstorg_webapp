import { WardrobeFilters } from "./WardrobeFilters";
import { groups, type Pet } from "./pet";
import { ItemArt } from "./Dino";
import { addPrize, artifacts, wornPrizes, prizeCovers } from "@/lib/park";
import { useState } from "react";
import { medals, type Progress } from "@/lib/park";
import { prizeArt } from "@/lib/park-art";
import { Pixel } from "./Pixel";

const crops = [
  "4 -18 72 72",
  "16 42 48 48",
  "52 19 32 32",
  "6 28 64 64",
  "12 -12 56 56",
  "0 25 80 80",
  "15 38 50 50",
  "0 49 80 80",
  "44 42 34 34",
  "21 -5 38 38",
  "6 54 68 68",
  "9 -16 62 62",
  "9 -14 62 62",
  "10 5 60 60",
  "15 36 50 50",
  "7 -20 66 66",
  "19 40 52 52",
];

function Paper({ theme }: { theme: string }) {
  const night = theme === "blue",
    mint = theme === "mint";
  return (
    <svg viewBox="0 0 84 68" shapeRendering="crispEdges" aria-hidden="true">
      <path
        fill={
          theme === "fir"
            ? "#428786"
            : theme === "amber"
              ? "#f8af67"
              : night
                ? "#7979c6"
                : mint
                  ? "#91dbce"
                  : "#fac9de"
        }
        d="M0 0h84v68H0z"
      />
      {[7, 16, 25, 34, 43, 52, 61, 70, 79].map((x, i) => (
        <path
          key={x}
          fill={night ? "#fff6b1" : mint ? "#59b2a2" : "#fff1e3"}
          d={`M${x} ${i % 2 ? 15 : 6}h2v2h2v2h-2v2h-2v-2h-2v-2h2z`}
        />
      ))}
      <path fill="#ffebd5" d="M8 49V20h4v-5h4v-3h13v3h5v5h4v29z" />
      <path
        fill={night ? "#3d4883" : "#8bd4fa"}
        d="M12 44V21h4v-4h14v4h4v23z"
      />
      <path fill="#fffaad" d="M16 22h7v7h-7z" />
      <path fill="#63a49c" d="M12 44v-8h6v-3h5v3h5v-5h6v13z" />
      <path fill="#ffecd8" d="M12 30h24v3H12zM4 44h38v5H4zM0 54h84v4H0z" />
      <path fill="#e39978" d="M0 58h84v10H0z" />
      <path fill="#ba675e" d="M50 42h28v20H50z" />
      <path fill="#ffbd81" d="M48 41h32v7H48zm4 9h24v8H52z" />
      <path fill="#764368" d="M62 52h4v3h-4zM59 32h11v9H59z" />
      <path fill="#418873" d="M57 32v-5h-3v-6h6v5h3V16h5v9h4v-4h5v6h-6v5z" />
    </svg>
  );
}
type Props = {
  tab: string;
  park: Progress;
  p: Pet;
  busy: boolean;
  failed: boolean;
  partner: boolean;
  gear: number[];
  focusPrize: number;
  theme: string;
  look: number[];
  wallpaper: (theme: string) => void;
  preview: (look: number[], gear: number[]) => void;
  route: (tab: string) => void;
  commit: (cmd: { op: string; [key: string]: unknown }) => void;
};
export function Inventory({
  tab,
  park,
  p,
  busy,
  failed,
  partner,
  gear,
  focusPrize,
  theme,
  look,
  wallpaper,
  preview,
  route,
  commit,
}: Props) {
  const [filter, setFilter] = useState("all");
  const [picked, select] = useState(focusPrize >= 0 ? "p" + focusPrize : "");
  const equipped = wornPrizes(park);
  const entries = [
    ...p.owned
      .slice()
      .reverse()
      .flatMap((key) => {
        const [slot, index] = key.split("-").map(Number);
        if (!index || !groups[slot]?.[index + 1]) return [];
        return [{ key, slot, index, label: groups[slot][index + 1] }];
      }),
    ...park.unlocked.map((index) => ({
      key: "p" + index,
      slot: -1,
      index,
      label: medals[index][0],
    })),
    ...(p.owned.some((k) => k.startsWith("0-") && k !== "0-0")
      ? [{ key: "0-0", slot: 0, index: 0, label: groups[0][1] }]
      : []),
  ];
  const worn = (slot: number, index: number) =>
    slot === -1
      ? equipped.includes(index)
      : p.outfit[slot] === index &&
        !equipped.some((id) => prizeCovers(id, slot));
  const selected = entries.find((e) => e.key === picked);
  const takingOff = selected && worn(selected.slot, selected.index);
  const replaced = entries.find(
    ({ slot, index }) =>
      slot !== 0 &&
      worn(slot, index) &&
      (slot < 0
        ? !gear.includes(index)
        : look[slot] !== index || gear.some((id) => prizeCovers(id, slot))),
  );
  const changed =
    equipped.length !== gear.length ||
    gear.some((id) => !equipped.includes(id)) ||
    p.outfit.some((v, i) => v !== look[i]);
  const blocked = busy || failed;
  function pick(entry: (typeof entries)[number]) {
    const { key, slot, index } = entry;
    select(key);
    if (slot === -1) {
      preview(p.outfit, addPrize(equipped, index));
      return;
    }
    const next = [...p.outfit];
    next[slot] = index;
    preview(
      next,
      equipped.filter((id) => !prizeCovers(id, slot)),
    );
  }
  function equip() {
    if (!selected) return;
    const next = [...look];
    if (takingOff && selected.slot >= 0) next[selected.slot] = 0;
    const nextGear =
      takingOff && selected.slot === -1
        ? equipped.filter((id) => id !== selected.index)
        : gear;
    preview(next, nextGear);
    if (takingOff) select("");
    commit({ op: "dress", look: next, gear: nextGear });
  }
  const names = [
    ["inventory", "Одежда"],
    ["walls", "Комната"],
    ["rewards", "Награды"],
  ];
  return (
    <div className="di-box">
      <nav aria-label="Инвентарь">
        {names.map(([to, label]) => (
          <button key={to} aria-pressed={tab === to} onClick={() => route(to)}>
            {label}
          </button>
        ))}
      </nav>
      {failed && (
        <button onClick={() => commit({ op: "open" })}>
          Не удалось сохранить. Повторить
        </button>
      )}
      {tab === "inventory" && (
        <>
          {entries.length > 0 && (
            <WardrobeFilters
              label="Фильтр инвентаря"
              choices={[
                ["all", "Всё"],
                ["on", "Надето"],
                ["clothes", "Наряды"],
                ["color", "Окрас"],
              ]}
              current={filter}
              choose={(value) => {
                setFilter(value);
                select("");
                preview(p.outfit, equipped);
              }}
            />
          )}
          <div className="dx-shelf-frame">
            <div className="di-shelf" key={filter}>
              {entries
                .filter(
                  (e) =>
                    filter === "all" ||
                    (filter === "on"
                      ? worn(e.slot, e.index)
                      : filter === "color"
                        ? e.slot === 0
                        : e.slot !== 0),
                )
                .map((entry) => {
                  const { key, slot, index, label } = entry;
                  return (
                    <button
                      key={key}
                      aria-pressed={key === picked}
                      onClick={() => pick(entry)}
                    >
                      <div>
                        {slot === -1 ? (
                          <Pixel
                            width={56}
                            height={56}
                            viewBox={crops[index]}
                            ink={prizeArt[index]}
                          />
                        ) : (
                          <ItemArt slot={slot} index={index} />
                        )}
                      </div>
                      <span>{label}</span>
                      {worn(slot, index) && <small>Надето</small>}
                    </button>
                  );
                })}
              <p className="di-empty">
                {filter === "on"
                  ? "Сейчас на Дино нет вещей"
                  : filter === "color"
                    ? "Новые цвета можно купить в магазине."
                    : "Купи наряд в магазине или забери первую вещь за уровни сезона."}{" "}
                <button onClick={() => route("outfit")}>В магазин →</button>
              </p>
            </div>
          </div>
          <footer>
            {selected ? (
              <>
                <div>
                  <b>{selected.label}</b>
                  <small>
                    {takingOff
                      ? "Сейчас на Дино"
                      : replaced
                        ? "Вместо «" + replaced.label + "»"
                        : changed
                          ? "Примерка"
                          : "В инвентаре"}
                  </small>
                </div>
                <button
                  className="dn-submit"
                  disabled={
                    blocked ||
                    (!changed && (!takingOff || selected.key === "0-0"))
                  }
                  onClick={equip}
                >
                  {takingOff
                    ? selected.key === "0-0"
                      ? "Базовый"
                      : "Снять"
                    : selected.slot === 0
                      ? "Применить"
                      : "Надеть"}
                </button>
              </>
            ) : (
              <span>
                {entries.length
                  ? "Выбери вещь, чтобы примерить её"
                  : "Здесь будут покупки и призы"}
              </span>
            )}
          </footer>
        </>
      )}
      {tab === "walls" && (
        <>
          <div className="dx-shelf-frame">
            <div className="di-shelf di-walls">
              {(
                [
                  ["", "Рассвет", 0],
                  ["mint", "Мята", 8],
                  ["blue", "Лунная ночь", 16],
                  ["amber", "Янтарь", 22],
                  ["fir", "Зимний лес", 24],
                ] as const
              ).map(([key, name, tier]) => {
                const locked = !!key && !park.rooms.includes(key);
                return (
                  <button
                    key={key}
                    disabled={locked}
                    aria-pressed={theme === key}
                    onClick={() => wallpaper(key)}
                  >
                    <div>
                      <Paper theme={key} />
                    </div>
                    <span>{name}</span>
                    <small>
                      {locked
                        ? tier + "-й уровень"
                        : park.theme === key
                          ? "Установлено"
                          : "Доступно"}
                    </small>
                  </button>
                );
              })}
            </div>
          </div>
          <footer>
            <span>
              {theme === park.theme ? "Обои комнаты" : "Предпросмотр обоев"}
            </span>
            <button
              className="dn-submit"
              disabled={blocked || park.theme === theme}
              onClick={() => commit({ op: "room", theme })}
            >
              Применить
            </button>
          </footer>
        </>
      )}
      {tab === "rewards" && (
        <div className="di-awards">
          {partner && <a href="/bonuses">Мои бонусы и купоны →</a>}
          <h3>Подпись под именем в парке</h3>
          {!park.unlocked.length && (
            <p>Забери первую вещь в сезоне, чтобы открыть её подпись.</p>
          )}
          {park.unlocked.map((i) => (
            <button
              key={i}
              disabled={blocked}
              aria-pressed={park.title === i}
              onClick={() =>
                commit({
                  op: "wear",
                  slot: "title",
                  index: park.title === i ? -1 : i,
                })
              }
            >
              <Pixel
                width={38}
                height={38}
                viewBox={crops[i]}
                ink={prizeArt[i]}
              />
              <span>
                {medals[i][2]}
                <small>{medals[i][0]}</small>
              </span>
              <b>{park.title === i ? "Убрать" : "Выбрать"}</b>
            </button>
          ))}
          {park.relics.some(Boolean) && (
            <>
              <h3>Всего выиграно на колесе</h3>
              {park.relics.map((n, i) =>
                n > 0 ? (
                  <p key={i}>
                    {artifacts[i][0]} × {n}
                  </p>
                ) : null,
              )}
            </>
          )}
          <a href="#album">Альбом Дино →</a>
          <a href="/api/dino/park#season">К наградам сезона →</a>
        </div>
      )}
    </div>
  );
}
