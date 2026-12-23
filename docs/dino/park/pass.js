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
  document.body.append(dock, dlg, notice);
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
  const X = 1100,
    Y = 1580;
  function sync(s) {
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
    dock.textContent = "Сезон  ·  " + p.level + "/20";
    if (old && s.mine) {
      const earned = p.coins - old.coins;
      if (p.unlocked.length > old.unlocked.length) warn("В коллекции · " + p.recent[0]);
      else if (earned > 0) warn("+" + earned + " монет   ·   Баланс " + p.coins);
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
      const head = node(panel, "", "div", "pp-hero");
      const h = node(head, "");
      node(
        h,
        ["Зимние каникулы", "Весенний сбор", "Летний тур", "Осенняя ярмарка"][
          Math.floor((Number(mine.month.slice(-2)) % 12) / 3)
        ],
        "h2",
      );
      node(h, "Уровень " + mine.level + " из 20   ·   Баланс " + mine.coins, "b");
      const ctx = canvas(head, 80, 96);
      ctx.drawImage(worldSkin ? sprites[worldSkin] : pose("front"), 0, 0, 80, 96);
      if (art[mine.item]?.naturalWidth) ctx.drawImage(art[mine.item], 0, 0);
      meter("Опыт за месяц", mine.xp, 600);
      const next = Math.floor(mine.level / 5);
      node(
        panel,
        next === 4
          ? "Все призы сезона открыты"
          : scope.medals[6 + next][0] + " на уровне " + (next + 1) * 5,
        "small",
      );
      node(panel, "Сегодня", "h3");
      mine.tasks.forEach((name, j) => {
        const line = node(panel, "", "div", "pp-line");
        node(line, (mine.done[j] ? "✓  " : "○  ") + name);
        node(line, mine.done[j] ? "Готово" : "+10 XP", "b");
      });
      meter("Неделя · победы в разных играх", mine.week, 5);
      node(
        panel,
        "Победи в пяти разных играх за неделю и получи 20 монет и 30 опыта. Победа даёт 5 опыта, поражение или ничья — 1. Уровни обновляются первого числа, вещи остаются.",
        "p",
      );
      meter("Монеты за игры сегодня", mine.paid, 15);
      node(
        panel,
        "Первая победа +5, игра дня +5, победа над коллегой +3, над ботом или на трассе +1. Улучшение рекорда +3. Недельный приз сверх лимита.",
        "p",
      );
      btn(
        panel,
        "К играм",
        () => {
          close();
          fairGuide();
        },
        "pp-primary",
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
      pen.drawImage(worldSkin ? sprites[worldSkin] : pose("front"), Math.round(x) - 16, 116, 32, 40);
      const accessory = art[scope.mine.item];
      if (accessory?.naturalWidth) pen.drawImage(accessory, Math.round(x) - 16, 116, 32, 40);
      label.textContent = "Звёзды " + stars + "   ·   Жизни " + lives;
      if (lives > 0) requestAnimationFrame(frame);
      else btn(panel, "Ещё заезд", () => show(4), "pp-primary");
    }
    requestAnimationFrame(frame);
  }
  dock.onclick = () => show(0);
  return {
    sync,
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
      const img = art[p?.item];
      if (img?.naturalWidth) ctx.drawImage(img, x - 20, y - 43, 40, 48);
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
    },
  };
})();
