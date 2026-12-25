"use client";
import { ShellMenu } from "../_ui/AppShell";
import { useContext, useCallback, useEffect, useRef, useState } from "react";
import { syncDino } from "./account";
import {
  addPrize,
  matchingPrizes,
  wornPrizes,
  type Progress,
} from "@/lib/park";
import { Inventory } from "./Prizes";
import type { MeUser } from "../providers";
import { Wallet } from "./Wallet";
import { Album, AlbumIcon } from "./Album";
import { reactTo, type Zone } from "./reactions";
import { Dino } from "./Dino";
import { Scenery, Rug } from "./Scenery";
import { Glyph } from "./Glyph";
import {
  type Pet,
  type Act,
  remember,
  moments,
  actions,
  advance,
  payForCare,
  ageAt,
  purchase,
  stages,
  stage,
  wish,
} from "./pet";
import { Icon } from "../_ui/Playroom";
import { Growth, Store, Trust, Welcome } from "./Store";
import { Activity, Feed, Nap, NAP_MS } from "./Activities";
import "./room.css";
import "./play.css";
import "./album.css";
import "./pixel.css";
import "./prizes.css";
import "./room-v2.css";

const stats = [
  ["sat", "Сытость", "food", "#ff7859", "meal"],
  ["mood", "Настроение", "happy", "#f4ac25", "fun"],
  ["energy", "Энергия", "energy", "#9b6eee", "nap"],
  ["clean", "Чистота", "bath", "#3eb5e7", "bath"],
  ["trust", "Доверие", "heart", "#ee6490", "trust"],
] as const;
const items = [
  ["meal", "Еда", "food"],
  ["bath", "Ванна", "bath"],
  ["nap", "Сон", "sleep"],
  ["fun", "Прогулка", "walk"],
] as const;
const sections = [
  "meal",
  "bath",
  "nap",
  "fun",
  "outfit",
  "inventory",
  "rewards",
  "walls",
  "growth",
  "trust",
  "album",
  "wallet",
];
function careAtAction(p: Pet, a: Act, unlimited: boolean, step?: number) {
  const at = Date.now();
  const prev = advance(p, at);
  return { at, prev, next: payForCare(prev, a, at, step, unlimited) };
}
function flyout(rect: DOMRect, previous: number, opposite = false) {
  const edge =
    document.querySelector(".dn-room")?.getBoundingClientRect().left ?? 0;
  // Шесть секторов вокруг мордочки. Не повторяем предыдущий и учитываем края экрана.
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height * 0.42;
  const size = Math.min(rect.width, rect.height);
  const directions = [-1, -1, -1, 1, 1, 1]
    .map((side, i) => ({ side, i }))
    .filter(
      ({ side, i }) =>
        i !== previous &&
        (!opposite || Math.floor(i / 3) !== Math.floor(previous / 3)) &&
        (side < 0 ? cx - edge : window.innerWidth - cx) > size * 0.22 + 62,
    );
  const { side, i } = directions[
    Math.floor(Math.random() * directions.length)
  ] ?? { side: cx < (window.innerWidth + edge) / 2 ? 1 : -1, i: 1 };

  const angle = (i % 3) * 0.43 + Math.random() * 0.32;
  const left = cx + side * size * 0.24 * Math.cos(angle * 0.65);
  const top = cy - size * 0.12 * Math.sin(angle);
  const distance = 68 + Math.random() * 56;
  const dx = Math.min(
    distance * Math.cos(angle),
    (side < 0 ? left - edge : window.innerWidth - left) - 28,
  );
  const dy = Math.min(distance * Math.sin(angle) + 12, top - 52);
  const style = {
    left,
    top,
    "--dx": side * dx + "px",
    "--dy": -dy + "px",
  } as React.CSSProperties;
  return { style, direction: i };
}

export function Room({ user, role }: { user: string; role?: MeUser["role"] }) {
  // Access comes from the active session and is never stored with the pet.
  const partner = role === "GREENWICH";
  const unlimited = role === "WOWSTORG";
  const [park, setPark] = useState<Progress | null>(null);
  const [fitting, setFitting] = useState<number[] | null>(null);
  const [focusPrize, setFocusPrize] = useState(-1);
  const [wall, setWall] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ticket = useRef(0);
  const [data, update] = useState<Pet | null>(null);
  const [now, clock] = useState(0);
  const [tab, open] = useState("");
  const [look, tryOn] = useState<number[] | null>(null);
  const [preview, show] = useState<number | null>(null);
  const [message, say] = useState("");
  const [motion, move] = useState("");

  const [gains, setGains] = useState<
    {
      id: number;
      label: string;
      amount: number;
      heart?: boolean;
      style: React.CSSProperties;
    }[]
  >([]);
  const lastDirection = useRef(-1);
  const serial = useRef(0);
  const [failed, fail] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [petButton, attachPet] = useState<HTMLButtonElement | null>(null);

  const lastReaction = useRef("");
  const [memory, setMemory] = useState<Pet["album"][number] | null>(null);

  const showMenu = useContext(ShellMenu);
  const menu = (
    <button
      className="dx-menu"
      aria-label="Открыть меню"
      onClick={(event) => showMenu(event.currentTarget)}
    >
      <Icon name="menu" />
    </button>
  );
  const wallTap = useRef<{ id: number; x: number; y: number } | null>(null);
  const source = useRef("");
  const openedHere = useRef(false);
  const dismiss = useCallback(() => {
    if (openedHere.current) {
      openedHere.current = false;
      history.back();
    } else location.replace("#room");
  }, []);
  const close = useRef<HTMLButtonElement>(null);
  const last = useRef<HTMLElement | null>(null);

  const refresh = useCallback(
    (action?: { op: string; [key: string]: unknown }) => {
      const seq = ++ticket.current;
      setBusy(true);
      return syncDino(user, action)
        .then((s) => {
          if (seq !== ticket.current) return;
          update(s.pet);
          setPark(s.progress);
          fail(false);
          clock(Date.now());
          return s;
        })
        .catch(() => {
          if (seq === ticket.current) fail(true);
        })
        .finally(() => {
          if (seq === ticket.current) setBusy(false);
        });
    },
    [user],
  );
  useEffect(() => {
    const reload = () => {
      if (!document.hidden) void refresh();
    };
    const startup = window.setTimeout(() => void refresh(), 0);
    window.addEventListener("online", reload);
    window.addEventListener("pageshow", reload);
    document.addEventListener("visibilitychange", reload);
    return () => {
      window.clearTimeout(startup);
      window.removeEventListener("online", reload);
      window.removeEventListener("pageshow", reload);
      document.removeEventListener("visibilitychange", reload);
    };
  }, [refresh]);

  useEffect(() => {
    function sync() {
      if (location.hash !== "#room") {
        say("");
        setGains([]);
      }
      const [hash, value] = location.hash.slice(1).split("/");
      setFitting(null);
      setFocusPrize(
        hash === "inventory" && /^\d+$/.test(value) ? Number(value) : -1,
      );
      setWall(
        hash === "walls" && ["blue", "mint", "amber", "fir"].includes(value)
          ? value
          : null,
      );
      if (!sections.includes(hash)) openedHere.current = false;
      open(sections.includes(hash) ? hash : "");
      if (location.hash !== "#room") move("");
      show(null);
      tryOn(null);
      setMemory(null);
    }
    function escape(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        !e.defaultPrevented &&
        !document.querySelector("dialog[open]") &&
        sections.includes(location.hash.slice(1).split("/")[0])
      )
        dismiss();
    }
    const id = setInterval(() => clock(Date.now()), 30000);
    document.addEventListener("keydown", escape);
    window.addEventListener("hashchange", sync);
    sync();
    return () => {
      clearInterval(id);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("hashchange", sync);

      if (timer.current) clearTimeout(timer.current);
    };
  }, [user, dismiss]);
  useEffect(() => {
    if (tab) {
      const target =
        close.current ??
        document.querySelector<HTMLButtonElement>(".dn-room .da-return");
      target?.focus({ preventScroll: true });
      close.current?.parentElement?.scrollTo(0, 0);
    } else if (last.current) {
      const previous = last.current.isConnected
        ? last.current
        : document.querySelector<HTMLElement>(
            '.dn-dock [data-target="' + source.current + '"]',
          );
      previous?.focus({ preventScroll: true });
      last.current = null;
    }
  }, [tab]);
  if (!data || !park)
    return (
      <>
        <Scenery />
        <div className="dn-room">
          <div className="dx-home dn-glass">{menu}</div>
        </div>
        {failed && (
          <button className="dn-retry" onClick={() => void refresh()}>
            Дино не загрузился. Повторить
          </button>
        )}
      </>
    );
  const p = advance(data, now);
  const age = ageAt(p, now),
    actual = stage(age),
    shown = memory?.age ?? preview ?? actual;
  const config = memory?.look ?? look ?? p.outfit;
  const inventory = ["inventory", "rewards", "walls"].includes(tab);
  const inStore = tab === "outfit" || inventory;
  const theme =
    wall && park.rooms.includes(wall) ? wall : wall === "" ? "" : park.theme;
  const gear =
    fitting ??
    (park.unlocked.includes(focusPrize)
      ? addPrize(wornPrizes(park), focusPrize)
      : matchingPrizes(wornPrizes(park), p.outfit, config));
  function save(next: Pet, action: { op: string; [key: string]: unknown }) {
    update(next);
    void refresh(action);
  }
  function flash(msg: string, anim = "wave") {
    if (timer.current) clearTimeout(timer.current);
    say(msg);
    move(anim);
    timer.current = setTimeout(() => {
      say("");
      move("");
    }, 2300);
  }
  function route(to: string) {
    if (!tab && to) {
      openedHere.current = true;
      source.current = to;
      last.current =
        document.activeElement instanceof HTMLButtonElement
          ? document.activeElement
          : document.querySelector(
              to === "inventory"
                ? ".dx-inventory"
                : '.dn-dock [data-target="' + to + '"]',
            );
      location.hash = to;
      return;
    }
    if (to) window.location.replace("#" + to);
    else if (tab) dismiss();
  }
  function showChanges(a: Act, next: Pet, added: boolean, trust: boolean) {
    const target = document.querySelector<HTMLElement>(
      ".da-carrier .dn-art, .da-bather .dn-art, .da-diner .dn-art, .dn-pet .dn-art",
    );
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const main =
      a === "walk" || a === "pet"
        ? "mood"
        : a === "bath"
          ? "clean"
          : a === "nap"
            ? "energy"
            : "sat";
    const amount = next[main] - p[main];
    if (amount <= 0 && !added && !trust) return;
    const label = stats.find(([key]) => key === main)![1];
    const { style, direction } = flyout(rect, lastDirection.current);
    lastDirection.current = direction;
    const gain = { id: ++serial.current, amount, label, style };
    const pending = amount > 0 ? [gain] : [];
    const heart =
      added || trust
        ? [
            {
              id: ++serial.current,
              heart: true,
              amount: 1,
              label: [
                trust ? "Доверие +1" : "",
                added ? "Новый снимок в альбоме" : "",
              ]
                .filter(Boolean)
                .join(". "),
              style: flyout(rect, direction, amount > 0).style,
            },
          ]
        : [];
    setGains((old) => [...old.slice(-3), ...pending, ...heart]);
  }
  const rewards = (
    <>
      <div className="dn-rewards" aria-live="polite">
        {gains.map((g) => (
          <div
            key={g.id}
            style={g.style}
            className={g.heart ? "dn-heart-pop" : undefined}
            aria-label={g.heart ? g.label : g.label + " +" + g.amount}
            onAnimationEnd={() =>
              setGains((all) => all.filter((h) => h.id !== g.id))
            }
          >
            {g.heart ? (
              <>
                <b>+</b>
                <Glyph name="heart" />
              </>
            ) : (
              "+" + g.amount
            )}
          </div>
        ))}
      </div>
    </>
  );
  function act(a: Act, step?: number, zone: Zone = "head") {
    const { at, prev, next } = careAtAction(p, a, unlimited, step);
    clock(at);
    if (next === prev) return;

    const id =
      a === "pet"
        ? zone
        : a === "walk" || a === "bath" || a === "nap"
          ? a
          : actions[a][1] > 0
            ? "meal"
            : null;
    const saved = id ? remember(next, id, at) : next;
    save(saved, { op: "care", action: a, step, zone });
    const added = saved.album.length > prev.album.length;
    showChanges(a, next, added, next.trust > prev.trust);
    if (step !== undefined) return;
    if (actions[a][1] <= 0) route("");
    if (a === "pet") {
      const [action, text] = reactTo(
        zone,
        added ? "" : lastReaction.current,
        next,
      );
      lastReaction.current = action;
      flash(text, action);
      return;
    }
    flash(
      prev.sat === 100 && actions[a][1] > 0 && !next.heavy
        ? prev.character === "girl"
          ? "Я уже сыта"
          : "Я уже сыт"
        : next.heavy && actions[a][1] > 0
          ? wish(next)
          : (a === "nap" && next.character === "girl"
              ? "Я выспалась!"
              : actions[a][5]) +
            (next.cycles > prev.cycles ? "  +12 ч роста" : "") +
            (!unlimited && next.coins > prev.coins ? "  +1 монета" : ""),
      a === "bath"
        ? "bubble"
        : a === "nap"
          ? "wave"
          : actions[a][1] > 0
            ? "munch"
            : "jump",
    );
  }
  function finish() {
    const added = config.flatMap((v, i) =>
      v && !p.owned.includes(i + "-" + v) ? [i + "-" + v] : [],
    );
    if (!added.length) return;
    void refresh({ op: "buy", look: config, storeOnly: true }).then((saved) => {
      if (
        saved &&
        added.every((key) => saved.pet.owned.includes(key)) &&
        location.hash === "#outfit"
      ) {
        route("inventory");
      }
    });
  }
  if (!p.character)
    return (
      <>
        <Scenery key="welcome" />
        <div className="dn-room">
          <div className="dx-home dn-glass">{menu}</div>
          <Welcome
            choose={(character, name) => {
              save({ ...p, character, name }, { op: "name", character, name });
              flash("Привет! Я " + name + "!");
            }}
          />
        </div>
      </>
    );
  if (["bath", "fun"].includes(tab))
    return (
      <>
        <Scenery key={tab} />
        <div className="dn-room">
          {rewards}
          <Activity
            key={tab}
            p={p}
            age={actual}
            act={act}
            tab={tab}
            route={route}
          />
        </div>
      </>
    );
  const sleeping = tab === "nap",
    eating = tab === "meal";
  return (
    <>
      <Scenery
        key="room"
        theme={theme}
        sleepMs={sleeping ? NAP_MS : undefined}
      />
      <div
        className="dn-room dn-v2"
        data-layer={tab || undefined}
        data-detail={(tab && !sleeping && !eating) || undefined}
        onPointerDown={(e) => {
          if (
            e.isPrimary &&
            e.button === 0 &&
            tab &&
            !sleeping &&
            !(e.target as Element).closest("button, .dn-actions, .dn-hud")
          ) {
            wallTap.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }
        }}
        onPointerCancel={() => {
          wallTap.current = null;
        }}
        onPointerUp={(e) => {
          const start = wallTap.current;
          wallTap.current = null;
          if (
            start &&
            e.pointerId === start.id &&
            Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8
          )
            route("");
        }}
        data-sleep={sleeping || undefined}
        style={{ "--night": NAP_MS + "ms" } as React.CSSProperties}
      >
        {rewards}
        {!sleeping && (
          <div className="dn-hud">
            <div className="dn-glass dx-profile">
              {menu}
              <button
                onClick={() => route("growth")}
                aria-label={p.name + ". Имя и рост"}
              >
                <span>{p.name}</span>
                <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden>
                  <path
                    d="m1 1 5 5 5-5"
                    stroke="currentColor"
                    strokeWidth="2"
                    fill="none"
                  />
                </svg>
              </button>
            </div>
            <div className="dn-glass dx-status">
              {stats.map(([id, label, icon, color, section]) => (
                <button
                  key={id}
                  data-target={section}
                  aria-label={label + " " + p[id] + "%"}
                  title={label + " · " + p[id] + "%"}
                  onClick={() => route(section)}
                >
                  <Glyph name={icon} />
                  <span>{label}</span>
                  <strong>{p[id]}</strong>
                  <i>
                    <b style={{ background: color, width: p[id] + "%" }} />
                  </i>
                </button>
              ))}
            </div>
            <div className="dn-glass dx-money">
              <button
                className="dx-inventory"
                aria-label="Инвентарь"
                aria-expanded={inStore}
                title="Инвентарь и магазин"
                onClick={() => route(inStore ? "" : "inventory")}
              >
                <Glyph name="wear" />
                <span>Инвентарь</span>
              </button>
              <button
                aria-label={
                  "Альбом, " + p.album.length + " из " + moments.length
                }
                onClick={() => route("album")}
              >
                <AlbumIcon />
              </button>
              <button
                onClick={() => route("wallet")}
                aria-label={
                  unlimited
                    ? "Кошелёк, монеты без ограничений"
                    : "Кошелёк, " + p.coins + " монет"
                }
              >
                <Glyph name="coin" />
                {unlimited ? <Glyph name="infinity" /> : p.coins}
              </button>
            </div>
            <button
              className="dx-park"
              disabled={busy || failed}
              onClick={() =>
                location.assign(new URL("/api/dino/park", location.href))
              }
            >
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
                <path
                  fill="#3c7954"
                  d="M4 20v-4H1l4-6H3l5-9 5 9h-2l4 6h-5v4zm12-2v-2h-2l3-5h-2l4-7 4 7h-2l3 5h-4v2z"
                />
                <path fill="currentColor" d="M6 16h4v6H6zm11 0h3v5h-3z" />
              </svg>
              В парк<span>→</span>
            </button>
            {failed && (
              <button
                className="dn-glass dx-retry"
                onClick={() => void refresh()}
              >
                Повторить
              </button>
            )}
          </div>
        )}
        <div
          className="dn-scene"
          data-action={motion}
          data-hat={config[1] || config[2] === 7 || undefined}
          data-age={shown}
        >
          <div className="dn-rug">
            <Rug />
          </div>
          <button
            ref={attachPet}
            className="dn-pet"
            disabled={sleeping || eating}
            aria-label={
              inStore
                ? "Посмотреть реакцию на наряд"
                : tab
                  ? "Вернуться в комнату"
                  : "Погладить Дино"
            }
            onClick={(e) => {
              if (tab && !inStore) {
                route("");
                return;
              }
              const rect = e.currentTarget.getBoundingClientRect();
              const y = (e.clientY - rect.top) / rect.height;
              const x = (e.clientX - rect.left) / rect.width;
              const zones = ["head", "nose", "belly", "tail"] as const;
              const zone: Zone =
                e.detail === 0
                  ? (zones.find((z) => !p.album.some((s) => s.id === z)) ??
                    "head")
                  : y < 0.38
                    ? "head"
                    : y < 0.565
                      ? "nose"
                      : x > 0.735
                        ? "tail"
                        : "belly";
              if (inStore) {
                const [action, text] = reactTo(zone, lastReaction.current, {
                  ...p,
                  outfit: config,
                });
                lastReaction.current = action;
                flash(text, action);
                return;
              }
              act("pet", undefined, zone);
            }}
            style={{ height: [78, 88, 100][shown] + "%" }}
          >
            <Dino
              asleep={sleeping || memory?.id === "nap"}
              age={shown}
              sat={memory ? 58 : p.sat}
              heavy={!memory && p.heavy}
              mood={memory ? 85 : p.mood}
              look={config}
              gear={memory ? [] : gear}
              character={p.character}
            />
            {["magic", "dance", "pose"].includes(motion) && (
              <svg
                className="dn-flair"
                viewBox="0 0 400 478"
                aria-hidden="true"
              >
                {[52, 325, 34, 350].map((x, i) => (
                  <g
                    key={x}
                    transform={
                      "translate(" + x + " " + (i < 2 ? 160 : 285) + ")"
                    }
                  >
                    <path
                      style={{ animationDelay: i * 0.17 + "s" }}
                      stroke="#402057"
                      strokeWidth="4"
                      strokeLinejoin="round"
                      fill={motion === "dance" ? "#ac8cf5" : "#ffd648"}
                      d={
                        motion === "dance"
                          ? "M-2 -24L28 -30V5a10 8 0 1 1-6 -8V-20L4 -16V9a10 8 0 1 1-6 -8Z"
                          : "M0 -28Q3 -3 21 0Q3 3 0 28Q-3 3 -21 0Q-3 -3 0 -28Z"
                      }
                    />
                  </g>
                ))}
              </svg>
            )}
            {motion === "bubble" && (
              <div className="dn-foam">
                {Array.from({ length: 12 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      left: ((i * 23) % 91) + "%",
                      animationDelay: i * 0.085 + "s",
                    }}
                  />
                ))}
              </div>
            )}
          </button>
          {sleeping && (
            <span className="dn-snore" aria-hidden="true">
              <i>z</i>
              <i>z</i>
              <i>Z</i>
            </span>
          )}
          <div
            className="dn-speech"
            data-speaking={
              failed ||
              message ||
              preview !== null ||
              p.heavy ||
              p.sat < 25 ||
              p.energy < 30 ||
              p.clean < 45 ||
              undefined
            }
            role="status"
          >
            {failed
              ? "Нет связи. Сохранение не подтверждено"
              : message || (preview !== null ? stages(p)[shown] : wish(p))}
          </div>
        </div>
        {sleeping && <Nap wake={() => act("nap")} leave={() => route("")} />}
        <div className="dn-actions">
          {!tab && (
            <nav className="dn-dock dn-glass" aria-label="Уход за Дино">
              {items.map(([id, label, icon]) => (
                <button key={id} data-target={id} onClick={() => route(id)}>
                  <Glyph name={icon} />
                  {label}
                </button>
              ))}
            </nav>
          )}
          {eating ? (
            <Feed
              close={close}
              unlimited={unlimited}
              busy={busy || failed}
              target={petButton}
              age={actual}
              p={p}
              now={now}
              act={act}
              message={message}
              route={route}
            />
          ) : sleeping ? null : (
            tab && (
              <section
                className="dn-sheet dn-glass"
                data-store={inStore || undefined}
                aria-label={
                  inventory
                    ? "Инвентарь"
                    : inStore
                      ? "Магазин"
                      : "Действия с Дино"
                }
              >
                <button
                  className="dx-close"
                  ref={close}
                  aria-label="Закрыть"
                  onClick={() => route("")}
                >
                  <Icon name="close" />
                </button>
                {inStore && (
                  <nav className="dx-switch" aria-label="Вещи Дино">
                    <button
                      aria-pressed={inventory}
                      onClick={() => route("inventory")}
                    >
                      Инвентарь
                    </button>
                    <button
                      aria-pressed={!inventory}
                      onClick={() => route("outfit")}
                    >
                      Магазин
                    </button>
                  </nav>
                )}
                {tab === "album" && (
                  <Album
                    p={p}
                    memory={memory}
                    select={(m) => {
                      setMemory(m);
                      flash(
                        "",
                        m.id === "nap"
                          ? ""
                          : m.id === "walk"
                            ? "jump"
                            : m.id === "bath"
                              ? "bubble"
                              : m.id === "meal"
                                ? "munch"
                                : reactTo(m.id, "", p)[0],
                      );
                    }}
                    wear={(outfit) => {
                      save(purchase(p, outfit, unlimited), {
                        op: "buy",
                        look: outfit,
                      });
                      route("");
                      flash("Готово!", "jump");
                    }}
                  />
                )}
                {inventory && (
                  <Inventory
                    key={tab}
                    tab={tab}
                    p={p}
                    park={park}
                    gear={gear}
                    focusPrize={focusPrize}
                    theme={theme}
                    wallpaper={setWall}
                    route={route}
                    partner={partner}
                    look={config}
                    busy={busy}
                    failed={failed}
                    preview={(next, index) => {
                      tryOn(next);
                      setFitting(index);
                    }}
                    commit={(action) => void refresh(action)}
                  />
                )}
                {tab === "outfit" && (
                  <Store
                    busy={busy || failed}
                    inventory={() => route("inventory")}
                    unlimited={unlimited}
                    p={p}
                    look={config}
                    onTry={tryOn}
                    buy={finish}
                  />
                )}
                {tab === "growth" && (
                  <Growth
                    rename={(name) => {
                      save({ ...p, name }, { op: "name", name });
                      route("");
                      flash("Я " + name + "!", "wave");
                    }}
                    p={p}
                    age={age}
                    shown={shown}
                    show={show}
                    onTrust={() => route("trust")}
                  />
                )}
                {tab === "trust" && (
                  <Trust
                    p={p}
                    go={(to) => {
                      if (to === "pet") act("pet");
                      else route(to);
                    }}
                  />
                )}
                {tab === "wallet" && (
                  <Wallet
                    p={p}
                    partner={partner}
                    unlimited={unlimited}
                    loading={busy}
                    parkCoins={park.coins}
                    error={failed}
                    retry={() => void refresh()}
                    shop={() => route("outfit")}
                  />
                )}
              </section>
            )
          )}
        </div>
      </div>
    </>
  );
}
