import { Glyph } from "./Glyph";
import { Pixel } from "./Pixel";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { Dino } from "./Dino";
import { actions, mealCost, DAY, type Pet, type Act } from "./pet";
import { Icon } from "../_ui/Playroom";

type Session = {
  p: Pet;
  age: number;
  act: (a: Act, step?: number) => void;
  route: (s: string) => void;
};
function NextCare({
  p,
  route,
  walk = false,
}: Pick<Session, "p" | "route"> & { walk?: boolean }) {
  const [label, to] =
    p.sat < 35
      ? ["Пойдём поедим", "meal"]
      : p.energy < 30
        ? ["Пора вздремнуть", "nap"]
        : walk && p.clean < 50
          ? ["Пойдём в ванну", "bath"]
          : !walk && (p.heavy || p.mood < 65)
            ? ["Пойдём гулять", "fun"]
            : ["Домой", ""];
  return (
    <div className="da-caption da-done" role="status">
      <strong>
        {walk
          ? p.character === "girl"
            ? "Я нагулялась!"
            : "Я нагулялся!"
          : "Чистые лапки!"}
      </strong>
      <button onClick={() => route(to)}>
        {label}
        <Icon name="arrow" size={16} />
      </button>
    </div>
  );
}
function Friend({
  p,
  age,
  seated = false,
}: {
  p: Pet;
  age: number;
  seated?: boolean;
}) {
  return (
    <Dino
      age={age}
      character={p.character}
      sat={p.sat}
      heavy={p.heavy}
      mood={p.mood}
      look={p.outfit}
      seated={seated}
    />
  );
}
export function Activity({ tab, route, ...props }: Session & { tab: string }) {
  return (
    <section className={"dn-activity da-" + tab}>
      <button className="da-return" onClick={() => route("")}>
        <Icon name="back" size={18} />В комнату
      </button>
      {tab === "fun" ? (
        <Swing {...props} route={route} />
      ) : (
        <Bath {...props} route={route} />
      )}
    </section>
  );
}

function useLater() {
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );
  return (fn: () => void, delay: number) => {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(fn, delay);
  };
}

function Swing({ p, age, act, route }: Session) {
  const pivot = useRef<HTMLButtonElement>(null);
  const physics = useRef({
    angle: 0,
    speed: 0,
    x: 0,
    base: 0,
    last: 0,
    drag: false,
    finished: false,
  });
  const [hits, score] = useState(0);
  const tired = hits === 0 && p.energy < 14;
  const done = hits >= 4 || (hits > 0 && p.mood === 100 && p.excess === 0);
  useEffect(() => {
    const body = physics.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const node = pivot.current;
    if (!node) return;
    let limit = 1;
    const measure = () => {
      limit = Math.min(
        1,
        ((node.parentElement?.clientWidth ?? node.offsetWidth) /
          Math.max(node.offsetWidth, 1)) *
          0.59,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (node.parentElement) observer.observe(node.parentElement);
    const ropes = node.querySelectorAll<SVGGElement>(".da-rope");
    const carrier = node.querySelector<HTMLElement>(".da-carrier");
    const shadow = node.querySelector<SVGEllipseElement>(".da-shade");
    let frame = 0,
      previous = performance.now();
    const tick = (time: number) => {
      const dt = Math.max(0, Math.min(0.035, (time - previous) / 1000));
      previous = time;
      if (!body.drag) {
        body.speed += (-12 * Math.sin(body.angle) - 0.72 * body.speed) * dt;
        body.angle += body.speed * dt;
        if (Math.abs(body.angle) > 0.48) {
          body.angle = Math.sign(body.angle) * 0.48;
          body.speed *= 0.3;
        }
      }
      // Оба троса поворачиваются независимо, но с одинаковым углом.
      // Доска остаётся горизонтальной. Координаты в системе SVG 600 × 700.
      const angle = body.angle * (reduced ? 0.1 : limit);
      const x = -380 * Math.sin(angle),
        y = 380 * (Math.cos(angle) - 1);
      ropes.forEach((rope, i) =>
        rope.setAttribute(
          "transform",
          "rotate(" + (angle * 180) / Math.PI + " " + (i ? 434 : 166) + " 60)",
        ),
      );
      if (carrier)
        carrier.style.transform = "translate(" + x / 6 + "%," + y / 7 + "%)";
      if (shadow)
        shadow.setAttribute(
          "transform",
          "translate(" +
            (300 + x) +
            " 0) scale(" +
            (1 + y / 200) +
            " 1) translate(-300 0)",
        );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [tired]);
  if (tired)
    return (
      <div className="da-tired">
        <h2>Пора отдохнуть</h2>
        <p>Для прогулки нужно 14 энергии</p>
        <button className="dn-submit" onClick={() => route("nap")}>
          Вздремнуть
        </button>
      </div>
    );
  function push(isDrag = false) {
    const b = physics.current,
      t = performance.now();
    if (done || b.finished || (t - b.last < 450 && b.last > 0)) return;
    if (isDrag && Math.abs(b.angle) < 0.09) return;
    b.speed = isDrag
      ? 0
      : (Math.abs(b.speed) > 0.25
          ? Math.sign(b.speed)
          : -Math.sign(b.angle) || 1) *
        Math.min(1.65, Math.abs(b.speed) + 0.97);
    b.last = t;
    score(hits + 1);
    act("walk", hits + 1);
    if (hits >= 3) b.finished = true;
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const b = physics.current;
    b.x = e.clientX;
    b.base = b.angle;
  }
  function drag(e: PointerEvent<HTMLButtonElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const b = physics.current,
      dx = e.clientX - b.x;
    if (Math.abs(dx) > 7) b.drag = true;
    if (b.drag) {
      b.angle = Math.max(
        -0.46,
        Math.min(0.46, b.base - dx / e.currentTarget.clientHeight),
      );
      b.speed = 0;
    }
  }
  return (
    <>
      <Pixel
        scenery
        cover
        width={360}
        height={288}
        className="da-park"
        viewBox="0 0 1000 800"
      >
        <defs>
          <linearGradient id="parkSky" x2="0" y2="1">
            <stop stopColor="#92d7ff" />
            <stop offset="1" stopColor="#fff5c3" />
          </linearGradient>
        </defs>
        <path fill="url(#parkSky)" d="M0 0H1000V800H0Z" />
        <circle fill="#fff3ac" cx="730" cy="214" r="73" />
        <g fill="#fffefa">
          <path d="M12 235Q43 155 108 176C118 92 254 110 247 195Q316 182 335 235Z" />
          <path d="M717 310Q745 260 799 268Q857 184 929 244Q973 240 1018 310Z" />
        </g>
        <path
          fill="#8ecbc3"
          d="M0 430Q165 290 443 475Q719 290 1000 390V800H0"
        />
        <path
          fill="#71c5a0"
          d="M0 498Q260 400 500 510Q660 410 1000 477V800H0"
        />
        <path fill="#bce893" d="M0 510Q390 560 1000 513V800H0" />
        <path
          fill="#f3d9ac"
          d="M1000 625Q450 630 191 800H650Q712 695 1000 689Z"
        />
        {[80, 205, 808, 946].map((x, i) => (
          <g
            key={x}
            transform={
              "translate(" +
              x +
              " " +
              (530 + (i % 2) * 35) +
              ") scale(" +
              (i === 0 || i === 3 ? 1.38 : 0.82) +
              ")"
            }
          >
            <ellipse rx="87" ry="15" fill="#6ba986" opacity=".45" />
            <path d="M-11 0L-6 -160H6L11 0Z" fill="#965a48" />
            <path
              fill={i % 2 ? "#409e83" : "#5cb77e"}
              d="M-89 -115Q-60 -300 0 -310Q70 -290 90 -125Q90 -50 0 -58Q-80 -54 -89 -115"
            />
            <path
              d="M0 -63V-213M0 -116L43 -161M0 -154L-36 -186"
              stroke="#286f60"
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        ))}
        {[160, 215, 254, 709, 776, 873, 367, 391, 633].map((x, i) => (
          <g
            key={x}
            transform={"translate(" + x + " " + (584 + (i % 3) * 23) + ")"}
          >
            <path stroke="#539c66" strokeWidth="5" d="M0 0V22" />
            <path
              d="M-10 -3H10M0 -13V7"
              strokeWidth="14"
              strokeLinecap="round"
              stroke={i % 2 ? "white" : "#ffb4bc"}
            />
            <circle cy="-3" r="6" fill="#ffc638" />
          </g>
        ))}
      </Pixel>

      <button
        ref={pivot}
        className="da-swing"
        disabled={done}
        aria-label="Раскачать Дино"
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={(e) => {
          const b = physics.current;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            const moved = b.drag;
            b.drag = false;
            push(moved);
          }
        }}
        onPointerCancel={() => {
          physics.current.drag = false;
        }}
        onClick={(e) => {
          if (!e.detail) push();
        }}
      >
        <svg viewBox="0 0 600 700" className="da-rig" aria-hidden="true">
          <ellipse
            className="da-shade"
            cx="300"
            cy="633"
            rx="157"
            ry="16"
            fill="#326e5d"
            opacity=".23"
          />
          <g strokeLinecap="round" strokeLinejoin="round">
            <path d="M-1800 50H2400" stroke="#743e39" strokeWidth="56" />

            <path d="M-1800 50H2400" stroke="#c67848" strokeWidth="44" />
            <path d="M-1800 37H2400" stroke="#ffba72" strokeWidth="13" />
            <path
              d="M-500 49Q30 47 69 55T224 56M254 51q87 -9 114 0t130 5h200"
              fill="none"
              stroke="#995137"
              strokeWidth="4"
            />
            {[166, 434].map((x) => (
              <g key={x}>
                <rect
                  x={x - 19}
                  y="21"
                  width="38"
                  height="58"
                  rx="9"
                  stroke="#553737"
                  strokeWidth="5"
                  fill="#efad37"
                />
                <path
                  d={"M" + (x - 10) + " 30h18"}
                  stroke="#ffe597"
                  strokeWidth="6"
                />
                <g className="da-rope">
                  <path
                    d={"M" + x + " 60v380"}
                    stroke="#6b3b39"
                    strokeWidth="17"
                  />
                  <path
                    d={"M" + x + " 60v380"}
                    stroke="#ffe6aa"
                    strokeWidth="9"
                  />
                  <path
                    d={"M" + x + " 60v380"}
                    stroke="#cc8652"
                    strokeWidth="9"
                    strokeDasharray="1 17"
                  />
                </g>
                <circle
                  cx={x}
                  cy="60"
                  r="13"
                  stroke="#503237"
                  strokeWidth="5"
                  fill="#ffc638"
                />
                <circle cx={x - 3} cy="57" r="4" fill="white" />
              </g>
            ))}
          </g>
        </svg>
        <Pixel
          scenery
          width={360}
          height={115}
          viewBox="-600 -370 1800 575"
          className="da-leaves"
        >
          {[0, 1].map((side) => (
            <g
              key={side}
              transform={side ? "translate(600 0) scale(-1 1)" : ""}
            >
              <path
                d="M-1800 -1200H-110V-300Q-10 -274 28 -225Q121 -221 87 -144Q154 -95 110 -70Q163 -43 111 19Q108 47 58 47Q35 103 -14 79Q-47 129 -115 92Q-175 144 -280 89Q-414 138 -600 88H-1800Z"
                fill="#25715d"
              />
              {[
                [48, -139, 41],
                [-15, -175, 75],
                [23, -86, 54],
                [76, -76, 39],
                [-43, -67, 52],
              ].map(([x, y, r], k) => (
                <circle
                  key={k}
                  cx={x}
                  cy={y}
                  r={r}
                  fill={k % 2 ? "#317d5c" : "#48995a"}
                />
              ))}
              {[-344, -262, -208, -160, -94, -41, 18, 77, 119].map((x, i) => (
                <circle
                  key={x}
                  cx={x}
                  cy={(i % 3) * 16 - 15}
                  r={i % 2 ? 54 : 42}
                  fill={i % 2 ? "#409867" : "#68b660"}
                />
              ))}
              <path
                d="M19 11Q58 98 18 174"
                stroke="#28765a"
                strokeWidth="6"
                fill="none"
              />
              {[0, 1, 2, 3, 4].map((i) => (
                <path
                  key={i}
                  transform={
                    "translate(" +
                    (i === 4 ? 23 : 34) +
                    " " +
                    (68 + i * 24) +
                    ") scale(" +
                    (i % 2 ? -1 : 1) +
                    " 1)"
                  }
                  fill={i % 2 ? "#5da550" : "#83c95b"}
                  d="M0 0Q15 -30 42 -10Q35 11 0 0Z"
                />
              ))}
              <path
                d="M69 40l23 0m-12 -12v24"
                stroke="#fff4dd"
                strokeWidth="18"
              />
              <circle cx="80" cy="40" r="8" fill="#ffb632" />
            </g>
          ))}
        </Pixel>
        <span className="da-carrier">
          <Pixel
            scenery
            width={150}
            height={175}
            className="da-board"
            viewBox="0 0 600 700"
          >
            {[166, 434].map((x) => (
              <g key={x}>
                <path
                  d={"M" + x + " 440v124"}
                  stroke="#6b3b39"
                  strokeWidth="17"
                />
                <path
                  d={"M" + x + " 440v124"}
                  stroke="#ffe6aa"
                  strokeWidth="9"
                />
                <path
                  d={"M" + x + " 440v124"}
                  stroke="#cc8652"
                  strokeWidth="9"
                  strokeDasharray="1 17"
                />
                <rect
                  x={x - 14}
                  y="524"
                  width="28"
                  height="36"
                  rx="10"
                  stroke="#833d31"
                  strokeWidth="4"
                  fill="#ec8850"
                />
              </g>
            ))}
            <rect
              x="113"
              y="550"
              width="374"
              height="45"
              rx="15"
              stroke="#642e2d"
              strokeWidth="6"
              fill="#d9783d"
            />
            <rect
              x="116"
              y="553"
              width="368"
              height="25"
              rx="11"
              fill="#ffbb4e"
            />
            <path
              stroke="#ffe198"
              strokeWidth="6"
              strokeLinecap="round"
              d="M131 561h338"
            />
            <ellipse
              cx="300"
              cy="561"
              rx="112"
              ry="11"
              fill="#8d373c"
              opacity=".54"
            />
          </Pixel>
          <Friend p={p} age={age} seated />
        </span>
      </button>
      {done ? (
        <NextCare p={p} route={route} walk />
      ) : (
        <div className="da-caption" role="status">
          <strong>
            {["Раскачай Дино", "Ещё разок!", "Выше!", "Ещё один толчок…"][hits]}
          </strong>
          {!hits && <span>Потяни в сторону и отпусти или нажми на качели</span>}
        </div>
      )}
    </>
  );
}

function Bath({ p, age, act, route }: Session) {
  const [popped, pop] = useState<number[]>([]);
  const done = popped.length === 5 || p.clean >= 100;
  function burst(n: number) {
    if (popped.includes(n)) return;
    pop([...popped, n]);
    act("bath", popped.length + 1);
  }
  return (
    <>
      <div className="da-tilewall">
        <div className="da-mirror" />
        <div className="da-soap">
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="da-bather">
        <div className="da-water" />
        <Friend p={p} age={age} />
        <Pixel
          scenery
          width={162}
          height={57}
          className="da-tub"
          viewBox="0 0 540 190"
        >
          <path
            d="M106 123L87 182H122L150 129M434 123L453 182H418L390 129"
            fill="#665586"
          />
          <path
            d="M32 40Q46 155 144 159H396Q494 155 508 40Z"
            fill="#a5d7ed"
            stroke="#456e9a"
            strokeWidth="6"
          />
          <path d="M41 49Q88 139 162 139H378Q462 139 498 49Z" fill="#ebfbff" />
          <path
            d="M22 44Q12 1 61 19Q86 -15 120 18Q155 -5 176 28Q207 2 234 28Q271 3 312 19Q338 -11 376 20Q416 -12 458 19Q501 1 513 44"
            fill="white"
          />
          <rect
            x="10"
            y="35"
            rx="18"
            width="520"
            height="32"
            fill="#fff"
            stroke="#456e9a"
            strokeWidth="6"
          />
          <path
            d="M110 33V80Q110 103 131 103Q149 103 149 76V67Q177 79 183 57V34"
            fill="white"
          />
          <path
            d="M249 99Q260 109 272 100Q282 108 294 99"
            stroke="#87c5de"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </Pixel>
        {[
          [16, 41],
          [32, 20],
          [67, 23],
          [83, 44],
          [51, 58],
        ].map(([x, y], i) => (
          <button
            key={i}
            className="da-bubble"
            aria-label={"Лопнуть пузырь " + (i + 1)}
            style={{
              left: x + "%",
              top: y + "%",
              animationDelay: i * -0.42 + "s",
            }}
            disabled={done || popped.includes(i)}
            onClick={() => burst(i)}
          >
            <span />
            {popped.includes(i) &&
              Array.from({ length: 9 }, (_, j) => (
                <i
                  key={j}
                  style={{ "--turn": j * 40 + "deg" } as CSSProperties}
                />
              ))}
          </button>
        ))}
      </div>
      {done ? (
        <NextCare p={p} route={route} />
      ) : (
        <div className="da-caption">
          <strong>Лопни пузырьки</strong>
        </div>
      )}
    </>
  );
}

const foods = ["berry", "apple", "soup"] as const;
type Food = (typeof foods)[number];
function Dish({ id }: { id: Food }) {
  return (
    <Pixel width={28} height={26} viewBox="0 0 100 92" className="dn-fruit">
      <g
        fill="none"
        stroke="#452447"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        {id === "apple" ? (
          <>
            <path
              d="M50 29C8 3 4 69 37 81L50 78C90 99 104 3 50 29Z"
              fill="#fb5955"
            />
            <path d="M50 28Q50 12 40 7" />
            <path d="M51 21Q56 1 78 9Q73 25 51 21" fill="#72cf78" />
            <path d="M26 48Q26 38 34 36" stroke="#ffdad5" strokeWidth="7" />
          </>
        ) : id === "soup" ? (
          <>
            <path stroke="#fff" d="M38 26Q24 17 38 7M62 26Q48 17 62 7" />
            <path d="M34 69H66V82H34Z" fill="#45ad9f" />
            <path d="M7 43Q13 78 50 78Q87 78 93 43" fill="#6ad9ce" />
            <ellipse cx="50" cy="43" rx="43" ry="13" fill="#ffb138" />
            <path stroke="#ffeed2" d="M29 43Q53 32 68 44Q63 51 43 45" />
          </>
        ) : (
          <>
            <path
              d="M50 36Q21 39 22 13Q46 12 50 36M50 36Q52 4 79 14Q80 41 50 36Z"
              fill="#6fc771"
            />
            {[
              [46, 43],
              [70, 57],
              [34, 62],
            ].map(([x, y], i) => (
              <g key={x}>
                <circle
                  cx={x}
                  cy={y}
                  r={20}
                  fill={i === 2 ? "#927af1" : "#6750ce"}
                />
                <path
                  d={"M" + (x - 10) + " " + (y - 3) + "l5 -5"}
                  stroke="#dbd6ff"
                />
              </g>
            ))}
          </>
        )}
      </g>
    </Pixel>
  );
}

export function Feed({
  close,
  busy,
  unlimited,
  target,
  p,
  age,
  act,
  now,
  message,
  route,
}: Session & {
  close: React.RefObject<HTMLButtonElement | null>;
  target: HTMLButtonElement | null;
  busy: boolean;
  unlimited: boolean;
  now: number;
  message: string;
}) {
  const drag = useRef<{
    x: number;
    y: number;
    pointer: number;
    moved: boolean;
  } | null>(null);
  const [ghost, setGhost] = useState<{
    x: number;
    y: number;
    id: Food;
    near: boolean;
  } | null>(null);
  const [dish, serve] = useState<Food | null>(null);
  const later = useLater();

  function cancel() {
    drag.current = null;
    setGhost(null);
  }
  useEffect(() => {
    window.addEventListener("blur", cancel);
    return () => window.removeEventListener("blur", cancel);
  }, []);
  function feed(id: Food) {
    if (dish || busy || p.heavy || (!unlimited && mealCost[id] > p.coins))
      return;
    serve(id);
    act(id);
    later(() => serve(null), 850);
  }
  function move(e: PointerEvent<HTMLButtonElement>, release = false) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const rect = target?.getBoundingClientRect();
    const x = e.clientX,
      y = e.clientY;
    const id = e.currentTarget.value as Food;
    const near =
      !!rect &&
      Math.abs(rect.left + rect.width / 2 - x) < rect.width * 0.31 &&
      Math.abs(rect.top + rect.height * 0.44 - y) < rect.height * 0.19;
    if (Math.hypot(x - d.x, y - d.y) >= 8) d.moved = true;
    if (release) {
      cancel();
      if (near || !d.moved) feed(id);
    } else if (d.moved) setGhost({ x, y, id, near });
  }
  const ready = age < 2 && p.sat <= 60 && now - p.lastMeal >= DAY;
  return (
    <section className="dn-sheet dn-glass dx-food" aria-label="Кормление">
      <button
        className="dx-close"
        ref={close}
        aria-label="Закрыть"
        onClick={() => route("")}
      >
        <Icon name="close" />
      </button>
      {ghost &&
        createPortal(
          <span className="dx-ghost" style={{ left: ghost.x, top: ghost.y }}>
            <Dish id={ghost.id} />
          </span>,
          document.body,
        )}
      {dish &&
        target &&
        createPortal(
          <span className="da-bite">
            <Dish id={dish} />
          </span>,
          target,
        )}
      <strong>
        {p.heavy
          ? p.character === "girl"
            ? "Переела…"
            : "Переел…"
          : ghost?.near
            ? "Отпускай!"
            : message ||
              (p.sat === 100
                ? p.character === "girl"
                  ? "Я уже сыта"
                  : "Я уже сыт"
                : p.name + ", что на обед?")}
      </strong>
      <small>
        {p.heavy
          ? "Пойдём на качели?"
          : ready
            ? "Нажми или перетащи еду к мордочке · +12 ч роста"
            : "Нажми на еду или перетащи её к мордочке"}
      </small>
      {p.heavy ? (
        <button className="dn-submit" onClick={() => route("fun")}>
          На прогулку
        </button>
      ) : (
        <div>
          {foods.map((id) => {
            const [, sat, mood, energy] = actions[id];
            const price = unlimited ? 0 : mealCost[id];
            return (
              <button
                key={id}
                disabled={!!dish || busy || price > p.coins}
                value={id}
                onPointerDown={(e) => {
                  if (!e.isPrimary || e.button !== 0 || drag.current) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drag.current = {
                    x: e.clientX,
                    y: e.clientY,
                    pointer: e.pointerId,
                    moved: false,
                  };
                }}
                onPointerMove={(e) => move(e)}
                onPointerUp={(e) => move(e, true)}
                onPointerCancel={cancel}
                onLostPointerCapture={cancel}
                onClick={(e) => {
                  if (!e.detail) feed(id);
                }}
              >
                <Dish id={id} />
                <b>{actions[id][0]}</b>
                <span
                  aria-label={
                    "Сытость +" +
                    sat +
                    (energy ? ", энергия +" : ", настроение +") +
                    (energy || mood)
                  }
                >
                  <Glyph name="food" />+{sat}{" "}
                  <Glyph name={energy ? "energy" : "happy"} />+{energy || mood}
                </span>
                <small>
                  {price ? (
                    <>
                      <Glyph name="coin" />
                      {price}
                      {price > p.coins && " · мало монет"}
                    </>
                  ) : (
                    "Бесплатно"
                  )}
                </small>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function Nap({ wake, leave }: { wake: () => void; leave: () => void }) {
  const done = useRef(wake);
  useEffect(() => {
    done.current = wake;
  }, [wake]);
  useEffect(() => {
    const timer = setTimeout(() => done.current(), NAP_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <button className="da-return" onClick={leave}>
      <Icon name="back" size={18} />
      Разбудить
    </button>
  );
}
export const NAP_MS = 20000;
