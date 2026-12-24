// Served only inside the signed-in park. Labels from profiles always use textContent.
club = (() => {
  const dlg = document.createElement("dialog"),
    tabbar = document.createElement("nav");
  dlg.id = "passport";
  const panel = document.createElement("section"),
    dock = document.createElement("button"),
    notice = document.createElement("output");
  dock.id = "park-pass";
  dock.textContent = "Мой сезон";
  notice.id = "park-alert";
  const close = () => dlg.close();
  const node = (el, txt, tag = "div", cls = "") => {
    const n = document.createElement(tag);
    n.textContent = txt;
    n.className = cls;
    el.append(n);
    return n;
  };
  const btn = (el, label, action, cls = "") => {
    const n = node(el, label, "button", cls);
    n.onclick = action;
    return n;
  };
  const back = node(document.body, "В комнату", "a", "park-back");
  back.href = "/dino";
  const header = document.querySelector("header");
  header.prepend(back);
  back.setAttribute("aria-label", "В комнату");
  header.insertBefore(dock, $("sky"));
  document.body.append(dlg, notice);
  dlg.append(tabbar, panel);
  const art = prizeArt.map((s) => {
    let i = new Image();
    i.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="96" viewBox="0 0 80 96">' +
          s +
          "</svg>",
      );
    return i;
  });
  let scope = {},
    view = 0,
    selected,
    round = 0,
    timer,
    loaded = false,
    selectedLoot = 0,
    queued = Promise.resolve();
  function warn(message) {
    clearTimeout(timer);
    notice.textContent = message;
    notice.hidden = false;
    timer = setTimeout(() => (notice.hidden = true), 5000);
  }
  function persist(action) {
    queued = queued
      .then(async () => {
        const res = await fetch(location.pathname, {
          method: "POST",
          headers: { "X-Park-Player": token, "Content-Type": "application/json" },
          body: JSON.stringify(action),
          keepalive: true,
        });
        if (!res.ok) throw Error();
      })
      .catch(() => warn("Не удалось сохранить изменение. Попробуй ещё раз."));
  }
  function wear(slot, index) {
    persist({ op: "wear", slot, index });
  }
  function player(id) {
    return scope.profiles?.[scope.visitors?.[id]];
  }
  const pictures = new Map();
  const blank = document.createElement("canvas");
  blank.width = 80;
  blank.height = 96;
  const banner = node(document.body, "", "div", "park-wait");
  banner.setAttribute("role", "status");
  function status(message, action, label = "Повторить") {
    banner.hidden = !message;
    banner.replaceChildren();
    if (message) node(banner, message, "span");
    if (action) btn(banner, label, action);
  }
  status("Входим в парк…");
  async function load(s) {
    await Promise.all(
      Object.entries(s.portraits || {}).map(async ([number, svg]) => {
        const img = new Image();
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
        await img.decode();
        const frame = document.createElement("canvas");
        frame.width = 80;
        frame.height = 96;
        const ink = frame.getContext("2d");
        ink.imageSmoothingEnabled = false;
        ink.drawImage(img, 0, 0, 80, 96);
        const prize = art[s.profiles[number].item];
        if (prize) {
          await prize.decode();
          ink.drawImage(prize, 0, 0, 80, 96);
        }
        pictures.set(Number(number), frame);
      }),
    );
  }
  function sprite(id) {
    if (id <= 0 || id == null) return null;
    return pictures.get(scope.visitors?.[id]) || blank;
  }
  const X = 1100,
    Y = 1580;
  function sync(s) {
    if (s.visitors) scope.visitors = s.visitors;
    if (!s.mine && !s.team && !s.profiles && !s.issue) return;
    if (s.issue) warn(s.issue);
    const old = scope.mine;
    for (const key of [
      "mine",
      "medals",
      "team",
      "visitors",
      "profiles",
      "games",
      "gameNames",
      "artifacts",
      "track",
      "rooms",
      "winPayout",
    ])
      if (s[key]) scope[key] = s[key];
    const p = scope.mine;
    if (!p) return;
    if (!loaded) {
      loaded = true;
      readFest();
      refreshPass();
    }
    stamps = p.stamps;
    trophies = p.cups;
    days = p.feathers;
    buddy = p.bird;
    lastDaily = p.daily & 1 ? p.day : -1;
    dock.replaceChildren();
    const available = p.level > 0 && p.claimed !== (1 << p.level) - 1;
    node(dock, String(p.level), "b", "bp-number");
    const title = node(dock, "Сезон", "span");
    bar(title, p.level === 20 ? 50 : p.xp % 50, 50);
    dock.classList.toggle("has-loot", !!(p.tickets || available));
    dock.title =
      "Сезон · Уровень " +
      p.level +
      " · " +
      p.xp +
      " XP" +
      (p.tickets ? " · Есть билет" : available ? " · Забрать награды" : "");
    dock.setAttribute("aria-label", dock.title);
    if (pendingSpin && p.spins >= pendingSpin && (!dlg.open || !wheelView || view !== 0)) {
      pendingSpin = false;
      clearTimeout(spinTimer);
    }
    if (old && s.mine && old.spins === p.spins) {
      if (p.month !== old.month) focusTier = 0;
      const earned = p.coins - old.coins;
      if (p.unlocked.length > old.unlocked.length) warn("В коллекции · " + p.recent[0]);
      else if (p.day === old.day && p.walks > old.walks) {
        const gain = p.mood - old.mood;
        warn(
          [
            gain > 0 && "Настроение +" + gain,
            p.trust > old.trust && "Доверие +1",
            p.xp > old.xp && "+" + (p.xp - old.xp) + " XP",
            earned > 0 && "+" + earned + " монет",
          ]
            .filter(Boolean)
            .join("  ·  "),
        );
      } else if (earned > 0) warn("+" + earned + " монет   ·   Баланс " + p.coins);
      else if (p.xp > old.xp) warn("+" + (p.xp - old.xp) + " опыта сезона");
    }
    if (
      dlg.open &&
      view !== 4 &&
      (view !== 0 || (performance.now() >= rollingUntil && JSON.stringify(old) !== JSON.stringify(p)))
    ) {
      const pos = panel.scrollTop;
      show(view);
      panel.scrollTop = pos;
    }
  }
  function canvas(el, width, height) {
    const cv = node(el, "", "canvas");
    cv.width = width;
    cv.height = height;
    const pen = cv.getContext("2d");
    pen.imageSmoothingEnabled = false;
    return pen;
  }
  function badge(el, index) {
    const pen = canvas(el, 80, 96);
    if (!art[index]?.naturalWidth) return;
    if (index === 7) {
      const c = pen;
      for (const [x, y] of [
        [13, 59],
        [33, 39],
        [50, 55],
      ]) {
        c.fillStyle = "#448bb8";
        c.fillRect(x, y, 16, 9);
        c.fillStyle = "#72e4ff";
        c.fillRect(x, y - 3, 16, 8);
        c.fillStyle = "#c6fffe";
        c.fillRect(x + 4, y - 9, 10, 10);
        c.fillRect(x + 20, y - 8, 4, 4);
      }
      return;
    }
    const [x, y, w, h] = [
      [7, 1, 66, 30],
      [19, 50, 42, 31],
      [57, 23, 23, 24],
      [10, 46, 56, 38],
      [14, 2, 52, 28],
      [3, 50, 70, 34],
      [17, 49, 47, 26],
      [0, 83, 80, 13],
      [43, 44, 30, 29],
      [25, 0, 31, 30],
      [7, 80, 66, 16],
      [11, 1, 58, 28],
      [12, 0, 56, 30],
      [12, 24, 56, 20],
      [17, 46, 46, 30],
      [11, 0, 58, 27],
    ][index];
    const s = Math.min(63 / w, 58 / h);
    pen.drawImage(art[index], x, y, w, h, (80 - w * s) / 2, (96 - h * s) / 2, w * s, h * s);
  }
  function meter(label, v, total) {
    const line = node(panel, "", "div", "pp-line");
    node(line, label, "strong");
    node(line, v + " / " + total, "b");
    const m = node(panel, "", "meter");
    m.min = 0;
    m.max = total;
    m.value = v;
  }
  let focusTier = 0,
    wheelView = false,
    pendingSpin = false,
    spinTimer;
  function rewardIcon(el, reward) {
    if (typeof reward === "number" && reward < 0) return badge(el, -reward);
    const c = canvas(el, 40, 40);
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    if (typeof reward === "number") {
      for (const [x, y] of [
        [6, 9],
        [13, 14],
      ])
        for (const [i, col] of ["#5a2742", "#ed8636", "#ffce45"].entries()) {
          rect(x + i * 2, y + 4, 21 - i * 4, 14, col);
          rect(x + 3, y + i * 2, 15, 22 - i * 4, col);
        }
      rect(22, 19, 3, 12, "#d27936");
      rect(20, 18, 2, 11, "#fff59a");
    } else {
      rect(3, 7, 34, 27, "#241931");
      rect(5, 9, 30, 23, reward === "blue" ? "#6266bc" : "#89ded3");
      rect(7, 27, 26, 4, "#f8bc7e");
      rect(10, 12, 9, 11, "#fff4c5");
      rect(24, 20, 6, 6, "#8a4c51");
      rect(23, 16, 8, 5, "#419680");
      rect(25, 13, 4, 6, "#72ca70");
    }
  }
  // A small, native-resolution winter diorama behind the pass and the wheel.
  function panorama(el) {
    const c = canvas(el, 400, 144);
    c.canvas.className = "bp-sky";
    const r = (x, y, w, h, col) => {
      c.fillStyle = col;
      c.fillRect(Math.floor(x), Math.floor(y), w, h);
    };
    const disc = (x, y, radius, col) => {
      for (let i = -radius; i <= radius; i++) {
        const d = Math.round(Math.sqrt(radius * radius - i * i));
        r(x - d, y + i, d * 2 + 1, 1, col);
      }
    };
    let seed = 345;
    const random = (n) => {
      seed = (seed * 16807) % 2147483647;
      return Math.floor((seed / 2147483647) * n);
    };
    const sky = c.createLinearGradient(0, 0, 0, 108);
    ["#121639", "#32347b", "#7760be", "#f7a69d"].forEach((k, i) => sky.addColorStop(i / 3, k));
    r(0, 0, 400, 144, sky);
    for (let x = 0; x < 400; x += 2) {
      const y = 37 + 18 * Math.sin(x / 49) + 10 * Math.cos(x / 29),
        h = 21 + random(12);
      for (let i = 0; i < h; i++) r(x, y - i, 2, 1, "rgba(76,255,213," + 0.5 * (1 - i / h) ** 2 + ")");
    }
    for (let j = 0; j < 145; j++) {
      const x = random(400),
        y = random(74);
      r(x, y, 1, 1, "#fffcdfad");
      if (!(j % 13)) {
        r(x - 1, y, 3, 1, "#fffcdf");
        r(x, y - 1, 1, 3, "#fffcdf");
      }
    }
    disc(234, 38, 26, "#fffad615");
    disc(234, 38, 21, "#fffad633");
    disc(234, 38, 17, "#ffedbc");
    disc(229, 32, 3, "#ffdb9c");
    disc(238, 44, 4, "#ffe0a5");
    for (let k = 0; k < 3; k++) {
      for (let x = 0; x < 400; x++) {
        const f = (x + 28 * k) % 86,
          z = Math.min(f, 86 - f);
        const y = 43 + k * 19 + Math.floor(z * 0.81 + 6 * Math.cos(x / 19 + k) + random(3));
        r(x, y, 1, 144, ["#7464b7", "#4b498f", "#303565"][k]);
        if (z < 21)
          r(
            x,
            y,
            1,
            Math.max(1, Math.round((22 - z) * 0.45 + random(4))),
            ["#d6c8ff", "#928dd1", "#6464a2"][k],
          );
      }
    }
    function pine(x, y, h, dark) {
      r(x - 1, y - h, 3, h, "#22254a");
      for (let i = 0; i < 4; i++) {
        const top = y - h + i * h * 0.16;
        for (let j = 0; j < h * 0.31; j += 2) {
          const w = Math.round(j * (0.35 + 0.1 * i));
          r(x - w, top + j, 2 * w + 1, 2, dark ? "#171f4a" : "#363776");
          if (j < h * 0.19 || random(4) === 1) r(x - w, top + j, w + 1, 2, dark ? "#5864a3" : "#919ad5");
        }
      }
    }
    for (let i = 0; i < 36; i++) pine(random(400), 106 + random(6), 10 + random(26), false);
    for (const x of [75, 107, 131, 156, 255, 283, 306, 332]) {
      let y = 92 + random(8);
      r(x, y, 22, 15, "#4e3157");
      r(x + 16, y - 10, 3, 9, "#342349");
      for (let j = 0; j < 12; j++) {
        r(x + j - 1, y - j, 25 - j * 2, 2, "#ab5b78");
        r(x + j - 2, y - j - 1, 4, 2, "#eee4ff");
        r(x + 21 - j, y - j - 1, 4, 2, "#d2c9ff");
      }
      for (let j = 3; j < 21; j += 7) {
        r(x + j, y + 4, 4, 6, "#ff984a");
        r(x + j, y + 4, 3, 4, "#ffe993");
      }
    }
    for (let x = 0; x < 400; x++) {
      const h = Math.floor(112 + 4 * Math.cos(x / 15));
      r(x, h, 1, 36, "#828ccc");
      r(x, h, 1, 4, "#d9e4ff");
      r(x, Math.floor(122 + 5 * Math.sin(x / 34)), 1, 32, "#505d9d");
    }
    for (const x of [50, 83, 111, 142, 269, 294, 333, 363]) pine(x, 128, 40 + random(48), true);
    for (const x of [157, 244]) {
      r(x - 2, 95, 4, 31, "#212046");
      r(x - 5, 121, 10, 5, "#302549");
      disc(x, 91, 14, "#ffbd601f");
      disc(x, 91, 10, "#ffbd6033");
      r(x - 5, 84, 11, 15, "#382044");
      r(x - 3, 86, 7, 10, "#ff9948");
      r(x - 2, 86, 4, 9, "#fff0a0");
      r(x - 7, 83, 15, 3, "#302450");
      r(x - 4, 80, 9, 3, "#433759");
      r(x - 2, 78, 5, 2, "#ffe09c");
    }
    for (let x = 0; x < 400; x++) {
      const y = 10 + Math.floor(22 * Math.sin((Math.PI * x) / 130) ** 2);
      r(x, y, 1, 1, "#161833");
      if (x % 13 === 0) {
        disc(x, y + 4, 5, "#ffc66928");
        r(x - 1, y, 3, 3, "#3a2953");
        r(x - 1, y + 3, 3, 4, ["#ffa358", "#7deedd", "#ffd165", "#ff8d9c"][(x / 13) % 4]);
        r(x - 1, y + 3, 1, 2, "#ffffdf");
      }
    }
    r(174, 120, 54, 4, "#36386e");
  }
  function bar(el, value, max) {
    const base = node(el, "", "div", "bp-bar");
    node(base, "", "i").style.width = Math.min(100, (100 * value) / max) + "%";
  }
  function playerArt(el) {
    const c = canvas(el, 80, 96);
    c.canvas.className = "bp-pet";
    c.drawImage(sprite(me), 0, 0);
  }
  const glyphs = [
    [
      "    kkkkkkk   ",
      "   kyyyyyyyk  ",
      "  kywwwwwwyk  ",
      "  kyoooyyyyk  ",
      "  kyyyyoyyyk  ",
      "  kyyyooyyyk  ",
      "   kyoooyyk   ",
      "  kyyyyoyyyk  ",
      "  kyyooyyyyk  ",
      "  kywwwwwwyk  ",
      "  kyyyyyyyk   ",
      "   kkkkkkk    ",
    ],
    [
      "      kk      ",
      "     kyyk     ",
      "      kk      ",
      "    kkyykk    ",
      "   kywwwwyk   ",
      "  kywggggwyk  ",
      "  kygwgwggyk  ",
      "  kygwwwggyk  ",
      "  kyggwgggyk  ",
      "   kyggggyk   ",
      "    kkyykk    ",
      "      kk      ",
    ],
    [
      "      ww      ",
      "     wyyw     ",
      "  w   yy   w  ",
      " wyw kyyk wyw ",
      "  kykywwykyk  ",
      "  kyyyppyyyk  ",
      "  kyyppppyyk  ",
      "  koyyppyyok  ",
      "  kooooooook  ",
      "  kwwwwwwwwk  ",
      "  kyyyyyyyyk  ",
      "   kkkkkkkk   ",
    ],
    [
      "              ",
      "              ",
      "              ",
      "              ",
      "              ",
      "    mmmmmm    ",
      "    mmmmmm    ",
      "              ",
      "              ",
      "              ",
      "              ",
      "              ",
    ],
  ];
  function emblem(c, index, x, y, size) {
    const palette = {
      k: "#271c48",
      w: "#fffad9",
      y: "#ffcc4c",
      o: "#e87e30",
      g: "#0cab99",
      p: "#bb51e0",
      m: "#8791bc",
    };
    glyphs[index].forEach((row, i) =>
      [...row].forEach((key, j) => {
        if (palette[key]) {
          c.fillStyle = palette[key];
          c.fillRect(x + (j - 7) * size, y + (i - 6) * size, size, size);
        }
      }),
    );
  }
  function drawWheel(el) {
    const box = node(el, "", "div", "bp-dial");
    const disc = node(box, "", "div", "bp-disc");
    const c = canvas(disc, 720, 720);
    const circle = (radius, color) => {
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    };
    c.translate(360, 360);
    circle(356, "#11132e");
    circle(349, "#ffe398");
    circle(343, "#ab593e");
    circle(336, "#582849");
    circle(310, "#ffd778");
    circle(302, "#1c1734");
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * Math.PI) / 4);
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 300, -Math.PI * 0.625, -Math.PI * 0.375);
      c.closePath();
      const fill = c.createLinearGradient(0, -90, 0, -300);
      fill.addColorStop(0, ["#93422c", "#025e68", "#522890", "#1a203f"][i % 4]);
      fill.addColorStop(1, ["#ffa33a", "#28ccb6", "#ae66ff", "#323961"][i % 4]);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = "#231839";
      c.lineWidth = 6;
      c.stroke();
      const symbol = canvas(disc, 42, 36);
      symbol.canvas.className = "bp-symbol";
      symbol.canvas.style.left = 50 + 29 * Math.sin((i * Math.PI) / 4) + "%";
      symbol.canvas.style.top = 50 - 29 * Math.cos((i * Math.PI) / 4) + "%";
      emblem(symbol, i % 4, 21, 18, 3);
      c.restore();
    }
    for (let i = 0; i < 32; i++) {
      c.save();
      c.rotate((i * Math.PI) / 16);
      c.translate(0, -323);
      circle(12, "#8f413a");
      circle(9, i % 2 ? "#ffb04e" : "#fff5ae");
      circle(4, "#fffce1");
      c.restore();
    }
    circle(104, "#231738");
    circle(96, "#ffba44");
    circle(88, "#fff2a4");
    circle(82, "#282155");
    playerArt(box);
    node(box, "", "div", "bp-pointer");
    return disc;
  }
  let weeklyTab = false,
    rollingUntil = 0,
    railObserver;
  function wheel(m) {
    const stage = node(panel, "", "div", "bp-wheel");
    panorama(stage);
    const reel = drawWheel(stage);
    const body = node(stage, "", "div", "bp-info");
    btn(
      body,
      "‹  К наградам",
      () => {
        wheelView = false;
        show(0);
      },
      "bp-back",
    );
    node(body, "Колесо фортуны", "h2");
    const outcome = node(body, "", "div", "bp-result");
    outcome.setAttribute("role", "status");
    const odds = node(body, "", "div", "bp-odds");
    [...scope.artifacts.map((x) => x[0]), "Без приза"].forEach((label, i) => {
      const line = node(odds, "", "div");
      emblem(canvas(line, 42, 36), i, 21, 18, 3);
      node(line, label, "span");
      node(line, "25%", "b");
    });
    const rules = node(
      body,
      "Выигрыш приносит сувенир и 15 монет. Пустой сектор расходует билет без награды.",
      "p",
    );
    rules.hidden = m.spins > 0 && !m.tickets;
    const action = node(body, "", "div");
    function reveal() {
      outcome.replaceChildren();
      action.replaceChildren();
      if (m.spins) {
        const win = m.artifact >= 0;
        node(outcome, win ? scope.artifacts[m.artifact][0] + "  ·  +15 монет" : "Без приза", "strong");
        node(
          outcome,
          win
            ? "Сувенир в инвентаре. Скидки пока демонстрационные."
            : "Выпал пустой сектор. Награды за уровни остались у тебя.",
          "small",
        );
      }
      if (m.tickets) {
        const spin = btn(
          action,
          "Крутить за 1 билет",
          () => {
            if (pendingSpin || performance.now() < rollingUntil) return;
            pendingSpin = m.spins + 1;
            spin.disabled = true;
            spin.textContent = "Проверяем билет…";
            persist({ op: "spin", serial: m.spins });
            clearTimeout(spinTimer);
            spinTimer = setTimeout(() => {
              if (!pendingSpin) return;
              pendingSpin = false;
              if (dlg.open && wheelView && view === 0) {
                show(0);
                node(
                  panel.querySelector(".bp-result"),
                  "Нет ответа. Обнови парк, чтобы проверить билет.",
                  "small",
                );
              }
            }, 9000);
          },
          "pp-primary",
        );
        spin.disabled = !!pendingSpin;
        node(action, "Билетов в запасе · " + m.tickets, "small");
      } else if (m.wheelEarned) {
        btn(
          action,
          "В инвентарь",
          () => {
            wheelView = false;
            show(1);
          },
          "pp-primary",
        );
      } else {
        node(action, "Для билета нужны 20-й уровень и 20 активных дней.", "strong");
        node(
          action,
          "Уровень " + m.level + "/20   ·   Дни " + Math.min(20, m.activated) + "/20",
          "small",
        );
      }
    }
    const stop = m.spins ? -45 * ((m.artifact < 0 ? 3 : m.artifact) + (m.spins % 2) * 4) : 0;
    reel.style.transform = "rotate(" + stop + "deg)";
    const icons = reel.querySelectorAll(".bp-symbol");
    for (const icon of icons) icon.style.transform = "rotate(" + -stop + "deg)";
    if (pendingSpin && m.spins >= pendingSpin) {
      pendingSpin = false;
      clearTimeout(spinTimer);
      const duration = reduced ? 1 : 3450;
      rollingUntil = performance.now() + duration;
      node(outcome, "Колесо вращается…", "strong");
      const animation = reel.animate(
        [
          { transform: "rotate(" + lastStop + "deg)" },
          { transform: "rotate(" + (1800 + stop) + "deg)" },
        ],
        { duration, easing: "cubic-bezier(.14,.58,.16,1)" },
      );
      for (const icon of icons)
        icon.animate(
          [
            { transform: "rotate(" + -lastStop + "deg)" },
            { transform: "rotate(" + (-1800 - stop) + "deg)" },
          ],
          { duration, easing: "cubic-bezier(.14,.58,.16,1)" },
        );
      animation.onfinish = reveal;
    } else reveal();
    lastStop = stop;
  }
  let lastStop = 0;
  function gameDay(index) {
    close();
    const j = 36 + index;
    if (nearby === j) return stall(index);
    const site = sites[j];
    setRoute(site.x, site.y, site.n);
    intent = j;
  }
  function missions(el, m) {
    el.replaceChildren();
    const tabs = node(el, "", "div", "bp-tabs");
    for (const [i, label] of ["Сегодня", "Неделя"].entries()) {
      const b = btn(
        tabs,
        label,
        () => {
          weeklyTab = !!i;
          missions(el, m);
        },
        weeklyTab === !!i ? "active" : "",
      );
      b.setAttribute("aria-pressed", String(weeklyTab === !!i));
    }
    const task = (title, current, goal, prize) => {
      const line = node(el, "", "div", "bp-task" + (current >= goal ? " done" : ""));
      node(line, current >= goal ? "✓" : Math.min(current, goal) + "/" + goal, "b");
      node(line, title, "span");
      node(line, prize, "strong");
    };
    if (weeklyTab) {
      task("Сыграть в 6 разных игр", m.variety, 6, "+10 XP");
      task("Провести 3 активных дня", m.weekDays, 3, "+20 XP");
      task("Победить в 5 разных играх", m.week, 5, "+20 монет");
      node(
        el,
        "Активный день — три разные игры. Новая неделя начинается в понедельник по Омску.",
        "small",
      );
    } else {
      task("Закончить первую игру", m.walks, 1, "+10 XP");
      task("Попробовать другую игру", m.walks, 2, "+10 XP");
      task("Сыграть ещё в одну новую игру", m.walks, 3, "+20 XP");
      task(
        m.todayBonus ? "Бонус дня получен" : "Бонус дня · игра дня или победа",
        +m.todayBonus,
        1,
        "+10 XP",
      );
      btn(el, "Игра дня  ·  " + scope.gameNames[m.target] + "  →", () => gameDay(m.target), "bp-play");
    }
  }
  function season(m) {
    const hero = node(panel, "", "div", "bp-hero");
    const scene = node(hero, "", "div", "bp-scene");
    panorama(scene);
    playerArt(scene);
    const info = node(hero, "", "div", "bp-level");
    const [year, month] = m.month.split("-").map(Number);
    node(
      info,
      "До " +
        new Date(year, month, 0).toLocaleDateString("ru-RU", { day: "numeric", month: "long" }) +
        " включительно",
      "small",
    );
    node(info, "Огни аллеи", "h2");
    const row = node(info, "", "div", "bp-rank");
    node(row, String(m.level), "b");
    const summary = node(row, "");
    node(summary, "Уровень", "strong");
    node(summary, m.level === 20 ? "Максимум" : (m.xp % 50) + " / 50 XP", "small");
    bar(info, m.level === 20 ? 50 : m.xp % 50, 50);
    node(info, m.xp + " / 1 000 XP за сезон", "small");
    const tasks = node(hero, "", "div", "bp-missions");
    missions(tasks, m);
    const strip = node(panel, "", "div", "bp-strip");
    const head = node(strip, "", "div", "bp-head");
    node(head, "Награды", "h3");
    const claimed = (i) => !!(m.claimed & (1 << (i - 1)));
    if (!focusTier) focusTier = Math.max(1, m.level);
    const rail = node(strip, "", "div", "bp-rail");
    const detail = node(strip, "", "div", "pp-detail");
    const cells = [];
    const label = (gift) =>
      typeof gift === "string"
        ? scope.rooms[gift]
        : gift > 0
          ? gift + " " + (gift < 5 ? "монеты" : "монет")
          : scope.medals[-gift][0];
    const select = (i, animate = false) => {
      focusTier = i;
      cells.forEach((item, k) => item.setAttribute("aria-pressed", String(i === k + 1)));
      const cell = cells[i - 1];
      rail.scrollTo({
        left: cell.offsetLeft + (cell.offsetWidth - rail.clientWidth) / 2,
        behavior: animate && !reduced ? "smooth" : "instant",
      });
      left.disabled = i <= 1;
      right.disabled = i >= 20;
      const gift = scope.track[i - 1],
        duplicate =
          typeof gift === "string" ? m.rooms.includes(gift) : gift < 0 && m.unlocked.includes(-gift);
      detail.replaceChildren();
      const d = node(detail, "");
      node(d, label(gift), "strong");
      node(
        d,
        claimed(i)
          ? "Получено"
          : m.level < i
            ? "До уровня " + i + " ещё " + (50 * i - m.xp) + " XP"
            : duplicate
              ? "За повтор +5 монет"
              : "Награда за " + i + "-й уровень",
        "small",
      );
      if (!claimed(i) && m.level >= i) {
        const take = btn(
          detail,
          "Забрать",
          () => {
            take.disabled = true;
            persist({ op: "claim", month: m.month, tier: i });
            setTimeout(() => (take.disabled = false), 5000);
          },
          "on",
        );
      } else if (claimed(i) && !(gift > 0))
        btn(
          detail,
          "Открыть",
          () => {
            selectedLoot = gift < 0 ? -gift : 0;
            show(1);
            if (typeof gift === "string") panel.querySelector("details").open = true;
          },
          "on",
        );
      const goal = btn(
        detail,
        "",
        () => {
          wheelView = true;
          show(0);
        },
        "bp-goal",
      );
      const icon = canvas(goal, 48, 48);
      for (let k = 0; k < 8; k++) {
        icon.beginPath();
        icon.moveTo(24, 24);
        icon.arc(24, 24, 20, (k * Math.PI) / 4, ((k + 1) * Math.PI) / 4);
        icon.fillStyle = ["#ffbc51", "#9050e0", "#48c9c1", "#39416e"][k % 4];
        icon.fill();
      }
      icon.strokeStyle = "#ffe38d";
      icon.lineWidth = 3;
      icon.beginPath();
      icon.arc(24, 24, 20, 0, Math.PI * 2);
      icon.stroke();
      icon.fillStyle = "#fff2b8";
      icon.fillRect(20, 19, 8, 9);
      icon.fillRect(21, 0, 6, 10);
      const copy = node(goal, "");
      node(copy, "Колесо фортуны  ›", "strong");
      node(
        copy,
        m.tickets
          ? "Билеты · " + m.tickets
          : m.wheelEarned
            ? "Итог вращения"
            : "Ур. " + m.level + "/20  ·  Дни " + Math.min(m.activated, 20) + "/20",
        "small",
      );
    };
    const available = scope.track.filter((_, i) => i < m.level && !claimed(i + 1)).length;
    if (available) {
      const collect = btn(
        head,
        available === 1 ? "Забрать приз" : "Забрать все · " + available,
        () => {
          collect.disabled = true;
          persist({ op: "claim", month: m.month, tier: "all" });
          setTimeout(() => (collect.disabled = false), 5000);
        },
        "bp-find",
      );
    }
    const left = btn(head, "‹", () => select(Math.max(1, focusTier - 1), true), "bp-arrow");
    const right = btn(head, "›", () => select(Math.min(20, focusTier + 1), true), "bp-arrow");
    left.ariaLabel = "Предыдущий уровень";
    right.ariaLabel = "Следующий уровень";
    scope.track.forEach((gift, k) => {
      const i = k + 1;
      const tile = btn(
        rail,
        "",
        () => select(i, true),
        "bp-tier " +
          (m.level >= i ? "earned " : "") +
          (claimed(i) ? "claimed" : m.level >= i ? "ready" : "locked"),
      );
      tile.ariaLabel =
        "Уровень " +
        i +
        " · " +
        label(gift) +
        (claimed(i) ? " · получено" : m.level >= i ? " · можно забрать" : " · закрыто");
      node(tile, String(i), "b");
      const prize = node(
        tile,
        "",
        "div",
        typeof gift === "string" ? "room" : gift > 0 ? "cash" : i % 5 === 0 ? "epic" : "item",
      );
      rewardIcon(prize, gift);
      node(prize, gift > 0 ? "×" + gift : label(gift), "span");
      node(prize, claimed(i) ? "✓" : m.level >= i ? "!" : "", "i");
      cells.push(tile);
    });
    rail.onkeydown = (e) => {
      const sign = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
      if (!sign) return;
      e.preventDefault();
      const next = Math.max(1, Math.min(20, cells.indexOf(document.activeElement) + 1 + sign));
      cells[next - 1].focus({ preventScroll: true });
      select(next, true);
    };
    select(focusTier);
    // Keep the chosen tier visible when the phone rotates.
    if (typeof ResizeObserver !== "undefined") {
      railObserver?.disconnect();
      railObserver = new ResizeObserver(() => {
        const cell = cells[focusTier - 1];
        if (cell && rail.clientWidth)
          rail.scrollLeft = cell.offsetLeft + (cell.offsetWidth - rail.clientWidth) / 2;
      });
      railObserver.observe(rail);
    }
    const more = node(panel, "", "div", "bp-more");
    btn(
      more,
      "Все игры",
      () => {
        close();
        fairGuide();
      },
      "pp-link",
    );
    btn(
      more,
      "Снежный король  ·  " + Math.min(3, m.wins[9]) + "/3",
      () => {
        close();
        openArena();
      },
      "pp-link",
    );
    const guide = node(panel, "", "details", "pp-pay bp-guide");
    node(guide, "Правила, состояние Дино и награды за игры", "summary");
    node(
      guide,
      "Для билета нужны 20-й уровень и 20 дней по три разные игры в течение месяца. Дни можно пропускать. Первого числа все открытые призы переходят в инвентарь.",
      "p",
    );
    node(
      guide,
      "Бонус дня +10 XP начисляется один раз. Вместо победы или игры дня можно сыграть с коллегой, зайти в комнату после закрытия основной заявки Grinvich или сыграть одну из первых трёх игр при сытости от 40 и энергии от 30.",
      "p",
    );
    const care = node(guide, "", "div", "pp-care");
    const ready = m.sat >= 40 && m.energy >= 30;
    node(care, "Дино после прогулки", "strong");
    const stats = node(care, "", "div", "pp-stats");
    for (const [text, v] of [
      ["Сытость", m.sat],
      ["Энергия", m.energy],
      ["Настроение", m.mood],
      ["Доверие", m.trust],
    ]) {
      const cell = node(stats, "");
      node(cell, String(v), "b");
      node(cell, text, "small");
    }
    node(
      care,
      m.walks === 3
        ? "Доверие +1. Сегодня можно играть без расхода сил."
        : (ready ? "Бонус активен. " : "") +
            "Сыграй в три разные игры, чтобы получить +1 к доверию. Победа даёт +8 к настроению, другая партия +5. Каждая стоит 4 сытости и 3 энергии.",
      "p",
    );
    if (!ready && m.walks < 3) node(care, "Позаботиться о Дино →", "a").href = "/dino";
    node(guide, "Монеты за игры сегодня · " + m.paid + "/15", "strong");
    node(
      guide,
      "Первые три разные игры дают по монете. Первая победа дня и победа в игре дня дают ещё по две. Первое улучшение рекорда за день даёт одну.",
      "p",
    );
    node(
      guide,
      "На счету " +
        m.coins +
        " монет. Первого числа огни и уровни сбрасываются. Вещи остаются в коллекции.",
      "small",
    );
    node(
      guide,
      "В каждой игре за день платим за лучшую победу. Если выиграешь в более сложном режиме, получишь разницу. За победу над коллегой — 4 монеты. В таблице сначала классика, затем Кубок.",
      "p",
    );
    scope.games.forEach((kind, i) => {
      const amounts = scope.winPayout[kind];
      const line = node(guide, "", "div", "pp-line");
      node(line, scope.gameNames[i]);
      node(line, amounts[0] === amounts[1] ? String(amounts[0]) : amounts.join(" / "), "b");
    });
  }
  function inventory(m) {
    node(panel, "Монеты   ·   " + m.coins, "h2");
    const room = node(panel, "", "details", "pp-pay");
    node(room, "Комната  ·  " + (scope.rooms[m.theme] || "Обычная"), "summary");
    for (const key of ["", "mint", "blue"]) {
      const own = !key || m.rooms.includes(key);
      const line = btn(
        room,
        (scope.rooms[key] || "Обычная") +
          (own
            ? key === m.theme
              ? "  ✓"
              : "  ·  Применить"
            : key === "mint"
              ? "  ·  8-й уровень"
              : "  ·  16-й уровень"),
        () => persist({ op: "room", theme: key }),
        "pp-link",
      );
      line.disabled = !own || m.theme === key;
    }
    const items = node(panel, "", "details", "pp-pay");
    items.open = m.relics.some(Boolean);
    node(items, "Артефакты  ·  " + m.relics.reduce((a, b) => a + b, 0), "summary");
    node(
      items,
      "Предпросмотр. Сувениры сохраняются в инвентаре. На цены заявок и рабочий рейтинг они пока не влияют.",
      "p",
    );
    scope.artifacts.forEach(([title, desc], i) => {
      node(items, title + "   × " + m.relics[i], "strong");
      node(items, desc, "p");
    });
    const sample = node(items, "", "details", "pp-pay");
    node(sample, "Как это будет работать", "summary");
    node(sample, "Пример для аренды на 10 000 ₽. Условия расчёта демонстрационные.", "p");
    const label = node(sample, "Рейтинг до применения", "label");
    const slider = node(label, "", "input");
    slider.type = "range";
    slider.max = 100;
    slider.value = 85;
    const quote = node(sample, "", "div");
    const percent = (n) => (n >= 90 ? 30 : n >= 75 ? 25 : n >= 60 ? 20 : 10);
    function estimate() {
      const score = Number(slider.value),
        discount = percent(score);
      quote.replaceChildren();
      node(quote, "Рейтинг " + score + "   ·   Скидка " + discount + "%", "strong");
      for (const [title, tier] of [
        ["Без артефакта", discount],
        ["Пропуск +10", percent(score + 10)],
        ["Легенда", 30],
      ]) {
        const row = node(quote, "", "div", "pp-line");
        node(row, title);
        node(row, ((100 - tier) * 100).toLocaleString("ru-RU") + " ₽", "b");
      }
      node(
        quote,
        "Если идеальный возврат принесёт 2 балла, с талисманом будет 4. На цену этой заявки талисман не влияет.",
        "p",
      );
    }
    slider.oninput = estimate;
    estimate();
    node(panel, "Гардероб", "h3");
  }
  function show(n = 0) {
    if (!scope.mine) return;
    railObserver?.disconnect();
    dlg.classList.toggle("battle", n === 0);
    dlg.setAttribute("aria-label", ["Сезон", "Инвентарь", "Каток", "Дино", "Слалом"][n]);
    view = n;
    round++;
    keys.clear();
    press = null;
    if (!dlg.open) dlg.showModal();
    panel.replaceChildren();
    panel.scrollTop = 0;
    tabbar.replaceChildren();
    const mine = scope.mine,
      t = scope.team;
    ["Сезон", "Инвентарь", "Каток", "Дино"].forEach((v, i) =>
      btn(
        tabbar,
        v,
        () => {
          wheelView = false;
          selected = guestNo;
          show(i);
        },
        i === n ? "on" : "",
      ),
    );
    btn(tabbar, "×", close, "pp-close").ariaLabel = "Закрыть";
    if (n === 0) {
      if (wheelView) {
        wheel(mine);
        return;
      }
      season(mine);
    } else if (n === 1) {
      inventory(mine);
      const list = node(panel, "", "div", "pp-list");
      const idx = selectedLoot;
      scope.medals.forEach(([title], j) => {
        const cell = btn(
          list,
          "",
          () => {
            selectedLoot = j;
            show(1);
          },
          j === idx ? "on" : "",
        );
        cell.setAttribute("aria-label", title);
        cell.title = title;
        badge(cell, j);
        node(cell, mine.unlocked.includes(j) ? "✓" : "·", "i");
      });
      const [label, desc, title] = scope.medals[idx];
      node(panel, label, "h2");
      node(panel, desc, "p");
      if (mine.unlocked.includes(idx)) {
        btn(
          panel,
          mine.item === idx ? "Снять" : "Надеть",
          () => wear("item", mine.item === idx ? -1 : idx),
          "pp-primary",
        );
        btn(
          panel,
          mine.title === idx ? "Убрать титул" : "Титул «" + title + "»",
          () => wear("title", mine.title === idx ? -1 : idx),
          "pp-link",
        );
      } else node(panel, "Титул «" + title + "» откроется вместе с предметом.", "small");
      node(panel, "Спутники", "h3");
      for (let i = 0; i < 3; i++) {
        const line = btn(
          panel,
          birds[i] +
            "  ·  " +
            (mine.birds[i]
              ? mine.bird === i
                ? "Отпустить"
                : "Позвать"
              : [1, 3, 6][i] + " куб. или " + [2, 6, 12][i] + " пер."),
          () => wear("bird", mine.bird === i ? -1 : i),
          "pp-link",
        );
        line.disabled = !mine.birds[i];
      }
    } else if (n === 2) {
      node(panel, t.opened ? "Каток открыт" : "Строим каток", "h2");
      const pen = canvas(panel, 288, 94);
      rink(pen, 144, 49, 1);
      meter("Партии команды", t.games, 100);
      meter("Победы в Кубке", t.cups, 30);
      meter("Идеальные возвраты Grinvich", t.orders, 15);
      node(
        panel,
        "Вместе строим каток на Снежной аллее. Засчитываются идеальные возвраты с запуска события. Всем участникам достанутся коньки.",
        "p",
      );
      if (t.opened) btn(panel, "На лёд", () => show(4), "pp-primary");
      else
        btn(
          panel,
          "К стройке",
          () => {
            close();
            walkTo(X, Y + 52);
          },
          "pp-primary",
        );
    } else if (n === 3) {
      const who = scope.profiles[selected] || scope.profiles[guestNo];
      node(panel, who.name + "  ·  " + who.level + " ур.", "h2");
      if (who.item >= 0)
        node(
          panel,
          scope.medals[who.item][0] +
            " · " +
            ([4, 5, 9].includes(who.item) ? "легендарный" : "редкий") +
            " предмет",
          "small",
        );
      node(panel, who.title || "Участник ярмарки", "strong");
      const fav = Math.max(...who.plays);
      node(
        panel,
        fav ? "Любимая игра · " + scope.gameNames[who.plays.indexOf(fav)] : "Первая партия ещё впереди",
        "p",
      );
      const strip = node(panel, "", "div", "pp-list");
      for (const j of who.unlocked) badge(strip, j);
      if (who.recent.length) node(panel, "Последние награды · " + who.recent.join(", "), "p");
      for (const [key, num] of Object.entries(who.records)) {
        const kind = key.replace(/(Cup|Free|Day\d+)$/, "").replace(/V2$/, "");
        if (!scope.games.includes(kind)) continue;
        const row = node(panel, "", "div", "pp-line");
        node(
          row,
          scope.gameNames[scope.games.indexOf(kind)] +
            (key.endsWith("Cup")
              ? " · Кубок"
              : key.includes("Day")
                ? " · День " + key.split("Day")[1]
                : ""),
        );
        node(row, formatScore(kind, num), "b");
      }
      node(panel, "В парке", "h3");
      for (const k of Object.values(scope.visitors)) {
        const other = scope.profiles[k];
        if (other)
          btn(
            panel,
            other.name + (k === guestNo ? " · вы" : ""),
            () => {
              selected = k;
              show(3);
            },
            "pp-link",
          );
      }
    } else skate(round);
  }

  function rink(c, x, y, s) {
    const t = scope.team;
    if (!t) return;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const r = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const stage = Number(t.games >= 100) + Number(t.cups >= 30) + Number(t.orders >= 15);
    for (let j = -32; j <= 32; j += 2) {
      let w = 96 - Math.max(0, Math.abs(j) - 20) * 2;
      r(-w, j + 5, w * 2, 2, "#413c71");
      r(-w, j, w * 2, 2, j < -27 || j > 27 ? "#efcb80" : stage > 1 ? "#8fddf6" : "#ccd7f3");
    }
    for (let i = 0; i < 12; i++) r(i * 12 - 79, ((i * 13) % 38) - 18, 17, 2, "#f8fafc");
    for (const i of [-1, 1]) {
      const left = i * 87 - 4;
      r(left, -34, 8, 57, "#59365a");
      r(left + 1, -32, 5, 52, "#9d6245");
      for (let k = 0; k < 4; k++) {
        const y = -31 + k * 13;
        r(left - 1, y, 10, 5, "#eb664d");
        r(left - 2, y - 2, 12, 2, "#fff8eb");
      }
      r(left - 3, -40, 14, 7, "#fff8ed");
      r(i * 59 - 12, 30, 24, 4, "#fff8ed");
    }
    if (stage > 0)
      for (let j = -78; j <= 78; j += 13) {
        r(j, -40, 4, 17, "#82435b");
        r(j, -42, 5, 4, "#ffbc69");
      }
    if (stage > 1)
      for (let j of [-63, 63]) {
        r(j, -46, 3, 23, "#493452");
        r(j - 3, -48, 9, 10, "#ffed9e");
      }
    if (t.opened) {
      for (let j = -60; j <= 60; j += 12) r(j, -32, 4, 4, j % 24 ? "#ff8860" : "#ffed80");
    } else {
      c.restore();
      if (c === ctx) return;
      plaque(c, x, y);
      return;
    }
    c.restore();
  }
  function plaque(c, x, y) {
    const t = scope.team;
    if (!t || t.opened) return;
    const stage = Number(t.games >= 100) + Number(t.cups >= 30) + Number(t.orders >= 15);
    c.save();
    c.translate(x, y);
    const r = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    r(-42, -12, 84, 23, "#623451");
    r(-40, -10, 80, 19, "#ffc270");
    c.fillStyle = "#402544";
    c.font = "bold 10px Onest";
    c.textAlign = "center";
    c.fillText("Каток · " + stage + "/3", 0, 3);
    c.restore();
  }
  function skate(id) {
    node(panel, "Ледовый слалом", "h2");
    node(panel, "Касайся дорожек или жми ← →. Собирай звёзды и объезжай конусы.", "p");
    const pen = canvas(panel, 288, 170),
      cv = pen.canvas;
    let target = 1,
      x = 144,
      at = performance.now(),
      stars = 0,
      lives = 3,
      rows = [],
      next = 0,
      elapsed = 0;
    const label = node(panel, "", "h3");
    cv.onpointerdown = (e) => {
      target = Math.min(
        2,
        Math.max(0, Math.floor(((e.clientX - cv.getBoundingClientRect().left) * 3) / cv.clientWidth)),
      );
    };
    const star = [
      "     o     ",
      "    oyo    ",
      "    oyo    ",
      "oooowyyoooo",
      " owwyyyyyo ",
      "  oyyyyyo  ",
      "   oyyyo   ",
      "  oyyayyo  ",
      "  oao oao  ",
      "  oo   oo  ",
    ];
    const block = (u, v, w, h, color) => {
      pen.fillStyle = color;
      pen.fillRect(Math.round(u), Math.round(v), w, h);
    };
    let lastLane = 1,
      flash = 0;
    scope.steer = (v) => (target = Math.max(0, Math.min(2, target + v)));
    function frame(now) {
      if (!dlg.open || id !== round) return;
      const dt = Math.min(0.05, (now - at) / 1000);
      at = now;
      elapsed += dt;
      next -= dt;
      if (next < 0) {
        const good = (lastLane + 1 + Math.floor(Math.random() * 2)) % 3;
        lastLane = good;
        rows.push({ x: 48 + good * 96, y: -18 });
        next = Math.max(0.53, 1.22 - elapsed * 0.028);
      }
      flash = Math.max(0, flash - dt);
      block(0, 0, 288, 170, "#89c5ee");
      block(96, 0, 96, 170, "#9ad6f4");
      block(96 * target + 9, 0, 78, 170, "#e6fcff36");
      const scroll = Math.floor(83 * elapsed + 2.5 * elapsed ** 2);
      for (let i = 0; i < 45; i++) {
        const u = 14 + ((i * 79) % 258),
          v = ((i * 53 + scroll) % 214) - 22;
        block(u, v, 2, 7 + (i % 15), i % 2 ? "#fff3" : "#406bcc20");
        if (i % 3 === 0) block(u + 3, v + 7, 1, 9, "#e6fcff88");
      }
      for (let u of [95, 191])
        for (let i = 0; i < 9; i++) block(u, ((i * 24 + scroll) % 216) - 20, 2, 10, "#f4fbff");
      for (const u of [0, 278]) {
        block(u, 0, 10, 170, "#543556");
        block(u + 1, 0, 8, 170, "#fff7ef");
        for (let j = 0; j < 7; j++) {
          const y = ((j * 32 + scroll) % 224) - 32;
          block(u + 1, y, 8, 17, "#df5362");
          block(u + 3, y, 2, 17, "#ff9e85");
        }
      }
      x += (48 + target * 96 - x) * Math.min(1, dt * 16);
      for (const row of rows) {
        row.y += dt * Math.min(224, 83 + elapsed * 5);
        for (let u of [48, 144, 240]) {
          if (u === row.x) {
            if (row.hit) continue;
            block(u - 9, row.y + 11, 18, 3, "#5c70ad66");
            for (let i = 0; i < star.length; i++) {
              for (let j = 0; j < 11; j++) {
                const color = { o: "#683550", a: "#fa8c2d", y: "#ffd631", w: "#fff6b0" }[star[i][j]];
                if (color) block(u + j * 2 - 11, row.y + i * 2 - 10, 2, 2, color);
              }
            }
          } else {
            block(u - 12, row.y + 8, 26, 3, "#54659b78");
            block(u - 13, row.y + 5, 26, 4, "#64334d");
            pen.fillStyle = "#f26245";
            for (let j = 1; j <= 6; j++) pen.fillRect(u - j * 2, row.y - 12 + j * 3, j * 4, 3);
            pen.fillStyle = "white";
            pen.fillRect(u - 7, row.y, 14, 3);
          }
        }
        if (row.y >= 135 && !row.hit) {
          row.hit = true;
          if (Math.abs(x - row.x) < 34) stars++;
          else {
            lives--;
            flash = 0.24;
          }
        }
      }
      rows = rows.filter((r) => r.y < 192);
      block(x - 12, 152, 24, 5, "#35498860");
      block(x - 8, 155, 2, 15, "#fff9");
      block(x + 6, 155, 2, 15, "#fff9");
      if (flash > 0) block(9, 0, 270, 170, "#fa782038");
      pen.drawImage(sprite(me), Math.round(x) - 16, 116, 32, 40);
      label.textContent = "Звёзды " + stars + "   ·   Жизни " + lives;
      if (lives > 0) requestAnimationFrame(frame);
      else btn(panel, "Ещё заезд", () => show(4), "pp-primary");
    }
    requestAnimationFrame(frame);
  }
  dock.onclick = () => {
    focusTier = 0;
    selectedLoot = scope.mine.item >= 0 ? scope.mine.item : 0;
    wheelView = false;
    show(0);
  };
  return {
    sync,
    load,
    status,
    sprite,
    warn,
    wear,
    save: (_, data) => loaded && persist({ op: "festival", data }),
    get open() {
      return dlg.open;
    },
    get profiles() {
      return scope.profiles || {};
    },
    get mine() {
      return scope.mine;
    },
    label(id) {
      const p = player(id);
      return p ? p.name + (p.title ? " · " + p.title : "") : "";
    },
    equip(id, x = 0, y = 0) {
      const p = player(id);
      if (!p) return;
      if (id === me && p?.title) {
        ctx.save();
        ctx.font = "bold 8px Onest";
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff2c0";
        ctx.strokeStyle = "#2f2347";
        ctx.lineWidth = 2;
        ctx.strokeText(p.title, x, y + 15);
        ctx.fillText(p.title, x, y + 15);
        ctx.restore();
      }
    },
    hit(x, y) {
      if (!scope.mine) return false;
      for (const [id, , u, v] of peers)
        if (Math.hypot(x - u, y - v + 20) < 23) {
          selected = scope.visitors[id];
          show(3);
          return true;
        }
      if (Math.abs(x - X) < 96 && Math.abs(y - Y) < 34) {
        show(2);
        return true;
      }
      return false;
    },
    key(e) {
      if (!dlg.open) return false;
      if (view === 4 && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) scope.steer(e.key === "ArrowLeft" ? -1 : 1);
      }
      return true;
    },
    sign() {
      plaque(ctx, X - xoff, Y - yoff - 35);
    },
    ice() {
      if (scope.team) rink(ctx, X - xoff, Y - yoff, 1);
      if (!scope.mine) return;
      const lit = Math.floor(scope.mine.level / 5);
      ctx.save();
      for (const [j, d] of [-78, -54, 54, 78].entries()) {
        const x = X - xoff + d,
          y = Y - yoff - 29;
        if (x < -16 || x > w + 16 || y < -16 || y > h + 32) continue;
        ctx.fillStyle = "#352c52";
        ctx.fillRect(x - 1, y, 2, 10);
        ctx.fillRect(x - 4, y - 7, 8, 9);
        ctx.fillRect(x - 2, y - 9, 4, 2);
        ctx.fillStyle = j < lit ? "#ffca57" : "#696791";
        ctx.fillRect(x - 3, y - 6, 6, 6);
        ctx.fillStyle = j < lit ? "#fffbd0" : "#9797b5";
        ctx.fillRect(x - 2, y - 5, 4, 4);
      }
      ctx.restore();
    },
  };
})();
