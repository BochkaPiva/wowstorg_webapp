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
    for (const key of ["mine", "medals", "team", "visitors", "profiles", "games", "gameNames"])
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
    const next = Math.floor(p.level / 5);
    badge(dock, 6 + Math.min(3, next));
    const title = node(dock, "Сезон", "span");
    node(
      title,
      next < 4
        ? scope.medals[6 + next][0] + " · " + (150 * (next + 1) - p.xp) + " XP"
        : "Все огни зажжены",
      "small",
    );
    dock.title = title.lastChild.textContent;
    dock.setAttribute("aria-label", "Сезон. " + dock.title);
    if (old && s.mine) {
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
    ["Сезон", "Призы", "Каток", "Дино"].forEach((v, i) =>
      btn(
        tabbar,
        v,
        () => {
          selected = guestNo;
          show(i);
        },
        i === n ? "on" : "",
      ),
    );
    btn(tabbar, "×", close, "pp-close").ariaLabel = "Закрыть";
    if (n === 0) {
      const head = node(panel, "", "div", "pp-night");
      const h = node(head, "");
      const [year, month] = mine.month.split("-").map(Number);
      const end = new Date(year, month, 0).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
      });
      node(h, "До " + end + " включительно", "small");
      node(h, "Огни аллеи", "h2");
      node(h, "Уровень " + mine.level + " / 20    ·    " + mine.xp + " XP", "strong");
      const ctx = canvas(head, 96, 100);
      ctx.drawImage(sprite(me), 8, 0, 80, 96);
      const next = Math.floor(mine.level / 5);
      node(
        panel,
        next < 4
          ? "Зажги четыре фонаря на Снежной аллее. До приза «" +
              scope.medals[6 + next][0] +
              "» ещё " +
              (150 * (next + 1) - mine.xp) +
              " XP."
          : "Аллея сияет. Все четыре приза открыты!",
        "p",
      );
      const line = node(panel, "", "div", "pp-path");
      for (let j = 0; j < 4; j++) {
        const i = j + 6;
        const prize = btn(
          line,
          "",
          () => {
            selectedLoot = i;
            show(1);
          },
          j < next ? "lit" : j === next ? "next" : "",
        );
        prize.ariaLabel = scope.medals[i][0];
        badge(prize, i);
        node(prize, (mine.unlocked.includes(i) ? "✓ " : "") + 5 * (j + 1) + " ур.", "span");
      }
      const index = mine.day % 6;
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
      node(panel, "Сегодня", "h3");
      mine.tasks.forEach((name, j) => {
        const row = node(panel, "", "div", "pp-line");
        node(row, name);
        node(row, mine.done[j] ? "Готово" : "+10 XP", "b");
      });
      const ready = mine.sat >= 40 && mine.energy >= 30;
      const care = node(panel, "", "div", "pp-care");
      node(care, "Прогулка   ·   " + mine.walks + " из 3 игр", "strong");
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
      if (mine.walks < 3) node(care, "+5 XP за каждую при сытости от 40 и энергии от 30.", "small");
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
      node(
        panel,
        "За пять побед в разных играх — 20 монет и 30 XP. За обычную победу — 5 XP, за ничью или поражение — 1 XP.",
        "p",
      );
      meter("Монеты за игры сегодня", mine.paid, 15);
      node(
        panel,
        "Первая победа +5, игра дня +5, победа над коллегой +3, над ботом или на трассе +1. Улучшение рекорда +3. Недельный приз сверх лимита.",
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
  dock.onclick = () => show(0);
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
