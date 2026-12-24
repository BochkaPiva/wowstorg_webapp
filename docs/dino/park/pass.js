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
    badge(dock, 6 + Math.min(3, Math.floor(p.level / 5)));
    const title = node(
      dock,
      p.tickets ? "Крутить колесо" : available ? "Забрать приз" : "Сезон",
      "span",
    );
    node(title, "Огни аллеи · " + Math.min(20, p.activated) + "/20 дн.", "small");
    dock.title = title.lastChild.textContent;
    dock.setAttribute("aria-label", "Сезон. " + dock.title);
    if (old && s.mine) {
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
    if (dlg.open && view !== 4) {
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
  function mountain(c, m) {
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const grad = c.createLinearGradient(0, 0, 0, 75);
    grad.addColorStop(0, "#24234e");
    grad.addColorStop(1, "#8274c3");
    rect(0, 0, 260, 80, grad);
    for (let j = 0; j < 70; j++) rect((j * 71) % 260, (j * j * 11) % 54, 1, 1, "#fff3efad");
    for (let y = -14; y <= 14; y++) {
      const x = Math.floor(Math.sqrt(196 - y * y));
      rect(208 - x, 24 + y, x * 2, 1, "#ffdda2");
    }
    for (let k = 0; k < 2; k++)
      for (let x = 0; x < 260; x += 2) {
        const y = Math.round(42 + k * 12 + 6 * Math.sin(x / 16) + 5 * Math.cos(x / 7 + k));
        rect(x, y, 2, 80 - y, k ? "#3e4879" : "#655f9e");
      }
    for (let i = 0; i < 26; i++) {
      const x = (i * 43) % 260;
      for (let h = 0; h < 14; h++) {
        const w = Math.floor(h / 2);
        rect(x - w, 47 + (i % 5) + 2 * h, 2 * w + 1, 2, "#262b57");
      }
    }
    rect(0, 67, 260, 13, "#aebdee");
    for (let x = 0; x < 260; x += 3) rect(x, 65 + Math.round(2 * Math.sin(x * 0.24)), 3, 4, "#d9e3ff");
    for (const [i, x] of [142, 161, 227, 246].entries()) {
      rect(x - 1, 52, 2, 16, "#312448");
      rect(x - 4, 47, 8, 10, "#312448");
      rect(x - 2, 45, 4, 3, "#312448");
      rect(x - 3, 49, 6, 6, m.level >= (i + 1) * 5 ? "#ffcc64" : "#707eaf");
      if (m.level >= (i + 1) * 5) rect(x - 1, 49, 2, 6, "#ffffdb");
    }
    rect(178, 69, 34, 3, "#7778ac");
    c.drawImage(sprite(me), 171, 13, 48, 58);
  }
  function wheel(m) {
    const box = node(panel, "", "div", "pp-wheel");
    const c = canvas(box, 246, 246);
    const pi = Math.PI;
    c.translate(123, 123);
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i * pi) / 3);
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 116, (-pi * 2) / 3, -pi / 3);
      c.closePath();
      c.fillStyle = ["#efbe65", "#79dbc1", "#bc9cff"][i % 3];
      c.fill();
      c.strokeStyle = "#231733";
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = "#261e38";
      c.textAlign = "center";
      c.font = "bold 14px Onest,Arial";
      c.fillText(["Пропуск", "Талисман", "Легенда"][i % 3], 0, -73);
      c.fillRect(-3, -105, 6, 6);
      c.restore();
    }
    c.beginPath();
    c.arc(0, 0, 36, 0, 2 * pi);
    c.fillStyle = "#261e38";
    c.fill();
    const center = canvas(box, 48, 58);
    center.canvas.className = "hub";
    center.drawImage(sprite(me), 0, 0, 48, 58);
    const result = node(panel, "", "div", "pp-result");
    function reveal() {
      result.replaceChildren();
      if (m.artifact >= 0) {
        node(result, "+15 монет  ·  Сувенир", "small");
        node(result, scope.artifacts[m.artifact][0], "h2");
        node(result, scope.artifacts[m.artifact][1], "p");
        btn(
          result,
          "В инвентарь",
          () => {
            wheelView = false;
            show(1);
          },
          "pp-link",
        );
      }
    }
    if (m.artifact >= 0) c.canvas.style.transform = "rotate(" + -60 * m.artifact + "deg)";
    if (pendingSpin && m.spins > pendingSpin - 1) {
      pendingSpin = false;
      const anim = c.canvas.animate(
        [{ transform: "rotate(0deg)" }, { transform: "rotate(" + (1440 - 60 * m.artifact) + "deg)" }],
        { duration: reduced ? 1 : 2700, easing: "cubic-bezier(.11,.57,.14,1)" },
      );
      anim.finished.then(reveal);
    } else reveal();
    if (m.tickets) {
      const spin = btn(
        panel,
        "Крутить  ·  " + m.tickets,
        () => {
          pendingSpin = m.spins + 1;
          spin.disabled = true;
          spin.textContent = "Крутим…";
          persist({ op: "spin", serial: m.spins });
          clearTimeout(spinTimer);
          spinTimer = setTimeout(() => {
            if (pendingSpin) {
              pendingSpin = false;
              if (dlg.open && wheelView) show(0);
            }
          }, 8500);
        },
        "pp-primary",
      );
    }
    node(
      panel,
      "Каждое вращение приносит 15 монет и один из трёх сувениров с равным шансом. Скидки и изменение рейтинга пока только для ознакомления.",
      "p",
    );
    btn(
      panel,
      "Назад к сезону",
      () => {
        wheelView = false;
        show(0);
      },
      "pp-link",
    );
  }
  function season(m) {
    const head = node(panel, "", "div", "pp-landscape");
    mountain(canvas(head, 260, 80), m);
    const info = node(head, "");
    const [year, month] = m.month.split("-").map(Number);
    node(
      info,
      "До " +
        new Date(year, month, 0).toLocaleDateString("ru-RU", { day: "numeric", month: "long" }) +
        " включительно",
      "small",
    );
    node(info, "Огни аллеи", "h2");
    node(info, "Уровень " + m.level + " из 20  ·  " + m.xp + " XP", "b");
    const goal = btn(
      panel,
      "",
      () => {
        wheelView = true;
        show(0);
      },
      "pp-goal",
    );
    node(
      goal,
      m.tickets ? "Крутить колесо" : m.wheelEarned ? "Колесо сезона" : "Активные дни",
      "strong",
    );
    node(goal, Math.min(m.activated, 20) + " / 20   ›", "b");
    const lights = node(panel, "", "div", "pp-days");
    for (let k = 0; k < 20; k++) node(lights, "", "i", k < m.activated ? "lit" : "");
    node(
      panel,
      m.wheelEarned
        ? "Сезон пройден. Заработанные вещи и вращения останутся в инвентаре."
        : "Для колеса нужны 1 000 XP и 20 активных дней. За день закончи три разные игры. Дни можно пропускать.",
      "p",
    );
    const claimed = (i) => !!(m.claimed & (1 << (i - 1)));
    if (!focusTier) focusTier = scope.track.findIndex((_, i) => !claimed(i + 1)) + 1 || 20;
    const row = node(panel, "", "div", "pp-track");
    const page = Math.floor((focusTier - 1) / 5) * 5;
    const step = (i) => {
      focusTier = i;
      show(0);
    };
    const arrow = (sign, label) => {
      const a = btn(row, label, () => step(page + 1 + sign * 5));
      a.disabled = page + sign * 5 < 0 || page + sign * 5 > 15;
      a.ariaLabel = sign < 0 ? "Предыдущие уровни" : "Следующие уровни";
    };
    arrow(-1, "‹");
    for (let i = page + 1; i <= page + 5; i++) {
      const prize = scope.track[i - 1];
      const tile = btn(row, "", () => step(i), focusTier === i ? "focus" : "");
      tile.ariaLabel = "Уровень " + i;
      rewardIcon(tile, prize);
      node(tile, (claimed(i) ? "✓ " : "") + i, "b");
      if (i <= m.level && !claimed(i)) tile.classList.add("ready");
    }
    arrow(1, "›");
    const i = focusTier,
      gift = scope.track[i - 1];
    const name =
      typeof gift === "string"
        ? scope.rooms[gift]
        : gift > 0
          ? gift + " " + (gift < 5 ? "монеты" : "монет")
          : scope.medals[-gift][0];
    const duplicate =
      typeof gift === "string" ? m.rooms.includes(gift) : gift < 0 && m.unlocked.includes(-gift);
    const detail = node(panel, "", "div", "pp-detail");
    const d = node(detail, "");
    node(d, duplicate && !claimed(i) ? name + " · повтор" : name, "strong");
    node(
      d,
      claimed(i)
        ? "Получено"
        : m.level < i
          ? "Ещё " + (50 * i - m.xp) + " XP"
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
        },
        "on",
      );
    node(panel, "Сегодня   ·   " + m.todayXp + " / 50 XP", "h3");
    node(
      panel,
      (m.walks === 3 ? "✓ День засчитан" : "Разные игры   " + m.walks + "/3") + "   ·   10 + 10 + 20 XP",
      "strong",
    );
    node(
      panel,
      m.todayBonus
        ? "✓ Бонус дня получен   +10 XP"
        : "Ещё 10 XP за любое одно условие — игру дня, победу, партию с коллегой, закрытую заявку или игру при сытости от 40 и энергии от 30.",
      "p",
    );
    const guide = node(panel, "", "details", "pp-pay");
    node(guide, "Сколько платят за победу", "summary");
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
    items.open = m.artifact >= 0;
    node(items, "Артефакты  ·  " + m.spins, "summary");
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
      const index = mine.target;
      btn(
        panel,
        "Игра дня  ·  " + scope.gameNames[index] + "   →",
        () => {
          close();
          const j = 36 + index;
          if (nearby === j) return stall(index);
          const site = sites[j];
          setRoute(site.x, site.y, site.n);
          intent = j;
        },
        "pp-primary",
      );
      const care = node(panel, "", "div", "pp-care");
      const ready = mine.sat >= 40 && mine.energy >= 30;
      node(care, "Дино после прогулки", "strong");
      const stats = node(care, "", "div", "pp-stats");
      for (const [text, v] of [
        ["Сытость", mine.sat],
        ["Энергия", mine.energy],
        ["Настроение", mine.mood],
        ["Доверие", mine.trust],
      ]) {
        const cell = node(stats, "");
        node(cell, String(v), "b");
        node(cell, text, "small");
      }
      node(
        care,
        mine.walks === 3
          ? "Доверие +1. Сегодня можно играть без расхода сил."
          : (ready ? "Бонус активен. " : "") +
              "Сыграй в три разные игры, чтобы получить +1 к доверию. Победа даёт +8 к настроению, другая партия +5. Каждая стоит 4 сытости и 3 энергии.",
        "p",
      );
      if (!ready && mine.walks < 3) node(care, "Позаботиться о Дино →", "a").href = "/dino";
      btn(
        panel,
        "Снежный король   ·   " + Math.min(3, mine.wins[9]) + "/3 побед",
        () => {
          close();
          openArena();
        },
        "pp-link",
      );
      node(panel, "За три победы на арене — ледяная корона.", "p");
      meter("Победы за неделю в разных играх", mine.week, 5);
      node(panel, "Пять побед в разных играх приносят ещё 20 монет сверх дневного лимита.", "p");
      meter("Монеты за игры сегодня", mine.paid, 15);
      node(
        panel,
        "Первые три разные игры дают по монете. Первая победа дня и победа в игре дня дают ещё по две. Первое улучшение рекорда за день даёт одну.",
        "p",
      );
      node(
        panel,
        "На счету " +
          mine.coins +
          " монет. Первого числа огни и уровни сбрасываются. Вещи остаются в коллекции.",
        "small",
      );
      btn(
        panel,
        "Все игры ярмарки",
        () => {
          close();
          fairGuide();
        },
        "pp-link",
      );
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
    wheelView = !!scope.mine.tickets;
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
