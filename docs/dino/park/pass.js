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
  const paths = {
    back:"M20 12H4m7-7-7 7 7 7", next:"M9 5l7 7-7 7",
    people:"M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M8.5 3a4 4 0 1 0 .01 0M16 4a4 4 0 0 1 0 7m2 4a4 4 0 0 1 4 4v2",
    more:"M5 12h.1m6.9 0h.1m6.9 0h.1",
    photo:"M3 8v11q0 2 2 2h12M7 5q0-2 2-2h11q2 0 2 2v10q0 2-2 2H9q-2 0-2-2zM7 6l7.5 5L22 6",
    game:"M5 6Q8 5 12 6Q18 5 19 6Q21 7 22 17Q22 21 19 19L16 16H8L5 19Q1 21 2 16Q3 7 5 6ZM6 11h4M8 9v4m7-1h.2m2-2h.2",
    map:"M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17m6-14v17",
    frost:"M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3m0 16-3-3-3 3M4 11l4-1-1-4m13 7-4 1 1 4M7 18l1-4-4-1m13-7-1 4 4 1",
    fire:"M12 22a8 8 0 0 0 7-12c-1 2-2 3-3 3 1-6-2-9-5-11 1 6-7 7-7 14 0 3 3 6 8 6Z",
    clock:"M12 5a8.5 8.5 0 1 0 .01 0M10 2h4M12 9v5l3-2",
    ticket:"M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6zM9 5v2m0 4v2m0 4v2",
    close:"M6 6l12 12M6 18 18 6", help:"M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 5 2q-2 1-2 3M12 17v.1",
    lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3"
  };
  function icon(host, name, size=21) {
    const ns="http://www.w3.org/2000/svg", svg=document.createElementNS(ns,"svg");
    for(const [k,v] of Object.entries({width:size,height:size,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":name==="more"?4:1.8,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"})) svg.setAttribute(k,v);
    const path=document.createElementNS(ns,"path");
    path.setAttribute("d",paths[name]);svg.append(path);host.prepend(svg);
  }
  function iconBtn(parent,label,shape,click){
    const b=btn(parent,"",click,"park-round");
    b.ariaLabel=label;b.title=label;icon(b,shape);return b;
  }
  back.textContent="";icon(back,"back");
  const side=node(document.body,"","aside","park-side");
  iconBtn(side,"Игроки","people",()=>{atlas();guestMode(true);});
  const extras=iconBtn(side,"Меню парка","more",()=>show(8));
  const nav=node(document.body,"","nav","park-dock");
  nav.ariaLabel="Дино-парк";
  const postcards=btn(nav,"Открытки",()=>{
    if(photos.size) openPost();
    else show(9);
  });
  icon(postcards,"photo");
  const gamesButton=btn(nav,"Игры",()=>fairGuide(),"dx-action dx-main");
  icon(gamesButton,"game",23);
  const map=$("map");
  nav.append(map);map.replaceChildren("Карта");icon(map,"map");
  const pattern=$("pass");
  $("park-actions").prepend($("dash"));
  pattern.querySelector("canvas").hidden=true;
  icon(pattern,"frost",18);$("park-actions").append(pattern);
  document.querySelectorAll("dialog:not([data-dino])").forEach(d=>d.dataset.dino="park");
  const surfaces = {1:"Птицы ярмарки",2:"Каток",3:"Игроки",4:"Ледовый слалом",5:"Зимняя почта",6:"Северное сияние",8:"Меню парка",9:"Мои открытки"};
  let previousLayer=null;
  function layer(n,from,origin){
    previousLayer={view:from, top:panel.scrollTop, origin, parent:previousLayer};
    show(n);
  }
  function goBack(){
    const prev=previousLayer;
    previousLayer=prev?.parent ?? null;
    if (view===6) depart();
    if (!prev) { close(); return; }
    wheelView=false;
    show(prev.view);
    panel.scrollTop=prev.top;
    panel.querySelector(prev.origin)?.focus({preventScroll:true});
  }
  dlg.addEventListener("cancel",e=>{
    if (previousLayer) {e.preventDefault();goBack();}
  });
  function barTitle(text,m) {
    const arrow=iconBtn(tabbar,"Назад","back",goBack);
    if (!previousLayer) arrow.classList.add("pp-close");
    node(tabbar,text,"h2");
    if (wheelView && view===0) icon(node(tabbar,"Билет · "+m.tickets,"span","park-pill"),"ticket",16);
    else if (view===0) iconBtn(tabbar,"Правила сезона","help",()=>{
      const guide=panel.querySelector(".bp-guide");guide.open=true;guide.scrollIntoView({block:"start"});
      guide.querySelector("summary").focus({preventScroll:true});
    });
    if(previousLayer) iconBtn(tabbar,"Закрыть","close",close).classList.add("pp-close");
  }
  function options(){
    const menu=node(panel,"","div","park-menu");
    for(const [id,label] of [[3,"Мой Дино и игроки"],[1,"Птицы ярмарки"],[2,"Общий каток"]]){
      const b=btn(menu,label,()=>{selected=guestNo;layer(id,8,".park-option-"+id)},"dx-action park-option-"+id);
      icon(b,"next",16);
    }
    btn(menu,"Рекорды парка",()=>{close();showScores()},"dx-action");
    btn(menu,"Снежный король",()=>{close();openArena()},"dx-action");
    btn(menu,$("sky").ariaLabel || "Сменить время суток",()=>{$("sky").click();close()},"dx-action");
    const bag=node(menu,"Инвентарь в комнате","a","dx-action");
    bag.href="/dino#inventory";
    for (const item of [...menu.children].slice(3)) icon(item,"next",16);
  }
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
    if (s.signals) receiveSignals(s.signals);
    if (!s.mine && !s.team && !s.profiles && !s.issue) return;
    if (s.issue) warn(s.issue);
    const old = scope.mine;
    if (s.partnerCoupons !== undefined) scope.partnerCoupons = s.partnerCoupons;
    for (const key of [
      "mine",
      "medals",
      "mailRoute",
      "mailBag",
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
    if (old && old.day !== p.day) {
      renew();
      readFest();
      refreshPass();
      if (dlg.open && view === 5) show(5);
    }
    if (!loaded) {
      loaded = true;
      today = p.day;
      readFest();
      refreshPass();
      if (location.hash === "#frost" || signals.mine) requestAnimationFrame(() => show(6));
      else if (location.hash === "#season") requestAnimationFrame(() => dock.click());
      else if (location.hash === "#story") requestAnimationFrame(() => show(5));
      else if (!p.welcomed || location.hash === "#welcome") requestAnimationFrame(() => show(7));
    }
    stamps = p.stamps;
    trophies = p.cups;
    days = p.feathers;
    buddy = p.bird;
    lastDaily = p.daily & 1 ? p.day : -1;
    dock.replaceChildren();
    const available = p.level > 0 && p.claimed !== (1 << Math.min(p.level,24)) - 1;
    node(dock, String(p.level), "b", "bp-number");
    const title = node(dock, "Сезон", "span");
    passBar(title,p);
    const unread = (p.readChapter ?? -1) < p.chapter;
    dock.classList.toggle("has-loot", !!(p.tickets || available || unread));
    dock.title =
      "Сезон · Уровень " +
      p.level +
      " · " +
      p.xp +
      " XP" +
      (p.tickets ? " · Есть билет" : available ? " · Забрать награды" : "") +
      (unread ? " · Письмо Деда Мороза" : "");
    dock.setAttribute("aria-label", dock.title);
    if (pendingSpin && p.spins >= pendingSpin && (!dlg.open || !wheelView || view !== 0)) {
      pendingSpin = false;
      clearTimeout(spinTimer);
    }
    if (old && s.mine && old.spins === p.spins) {
      if (p.month !== old.month) focusTier = 0;
      const earned = p.coins - old.coins;
      const found = p.month === old.month && (p.postmarks & ~old.postmarks);
      if (p.sentToday && !old.sentToday) {
        const gain = p.xp-old.xp;
        if (!dlg.open) advise(p.dispatch.reply, gain>0 ? "Получено +"+gain+" XP" : "Открытка доставлена",()=>dock.click());
      } else if (p.photoReady && !old.photoReady && !p.sentToday && !found) {
        if (fest.open && mode==="craft" && game) receipt(game);
        else advise("Жду снимок! Место — "+sites[p.dispatch.place].n+".","К месту съёмки",travelPhoto);
      } else if (found) {
        const i = Math.floor(Math.log2(found));
        const text = p.postmarks === 15 ? "Все марки найдены! Сумка почтальона в инвентаре" :
          "Найдена марка «" + scope.mailRoute[i].name + "» · " + markCount(p) + "/4";
        warn(text);
        const kind = scope.mailRoute[i].game;
        if (fest.open && mode === "craft" && (game?.solo === kind || game?.kind === kind)) {
          game.mailFound = text;
          if (game.solo && !game.live) receipt(game);
        }
      }
      else if (unread && old.chapter < p.chapter && !dlg.open)
        advise(p.chapter===5 ? "Спасибо, Дино! Оставил тебе письмо." : p.chapter===4 ? "Четыре фонаря горят! Встретимся у катка?" : "Вижу новый огонёк! Проверь почту.", "Прочитать письмо",()=>show(5));
      else if (p.signalGift && !old.signalGift && !(dlg.open && view===6)) warn(p.signalHero ? "Сияние зажглось! +10 монет" : "Подарок от Деда Мороза · +3 монеты");
      else if (p.unlocked.length > old.unlocked.length) warn("В коллекции · " + p.recent[0]);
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
    if (dlg.open && view === 6) { updateLights(); return; }
    if (
      dlg.open &&
      view !== 7 &&
      view !== 4 &&
      view !== 5 &&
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
      [15, 45, 45, 28],
      [0, 83, 80, 13],
      [43, 44, 30, 29],
      [25, 0, 31, 30],
      [7, 80, 66, 16],
      [11, 1, 58, 28],
      [12, 0, 56, 30],
      [12, 24, 56, 20],
      [17, 46, 46, 30],
      [11, 0, 58, 27],
      [21, 49, 46, 34],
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
    if (reward==="ticket") {
      for(const [offset,col] of [[0,"#4b2148"],[2,"#df7330"],[4,"#ffdb66"]]) {
        rect(1+offset,7+offset,38-offset*2,26-offset*2,col);
        rect(4+offset,5+offset,32-offset*2,30-offset*2,col);
      }
      for(let y=10;y<31;y+=5) rect(26,y,2,3,"#a85442");
      rect(15,13,3,14,"#a85442");rect(10,18,13,4,"#a85442");
      rect(14,17,5,6,"#fff4b8");
    } else if (typeof reward === "number") {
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
      rect(5, 9, 30, 23, {blue:"#6266bc",amber:"#f39c61",fir:"#377579",mint:"#89ded3"}[reward]);
      if(reward==="fir") for(let i=0;i<3;i++)rect(24-i*2,12+4*i,3+i*4,4,"#dbfbf0");
      if(reward==="amber"){rect(23,11,2,9,"#fffbe8");rect(20,14,8,2,"#fffbe8");}
      rect(7, 27, 26, 4, "#f8bc7e");
      rect(10, 12, 9, 11, "#fff4c5");
      rect(24, 20, 6, 6, "#8a4c51");
      rect(23, 16, 8, 5, "#419680");
      rect(25, 13, 4, 6, "#72ca70");
    }
  }
  // A small, native-resolution winter diorama behind the pass and the wheel.
  function panorama(el, lit) {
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
    for (let x = 0; (lit == null || lit === 5) && x < 400; x += 2) {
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
    const lamps = lit == null ? [157, 244] : [158, 180, 220, 242];
    for (const [i, x] of lamps.entries()) {
      const on = lit == null || i < lit;
      r(x - 2, 95, 4, 31, "#212046");
      r(x - 5, 121, 10, 5, "#302549");
      if (on) {
        disc(x, 91, 14, "#ffbd601f");
        disc(x, 91, 10, "#ffbd6033");
      }
      r(x - 5, 84, 11, 15, "#382044");
      r(x - 3, 86, 7, 10, on ? "#ff9948" : "#6868ac");
      r(x - 2, 86, 4, 9, on ? "#fff0a0" : "#989ccc");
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
    if (lit == null) r(174, 120, 54, 4, "#36386e");
    if (lit === 5) {
      r(199, 82, 3, 42, "#36224a");
      beacon(c, 200, 78);
    }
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
  function tooLateForTicket(m) {
    const [year, month] = m.endMonth.split("-").map(Number);
    const daysLeft = Date.UTC(year, month, 1) / 86400000 - m.day - Number(m.walks === 3);
    return !m.wheelEarned && m.activated + daysLeft < 20;
  }
  function wheel(m) {
    const stage = node(panel, "", "div", "bp-wheel");
    const reel = drawWheel(stage);
    const body = node(stage, "", "div", "bp-info");
    node(body,m.wheelEarned?"Уровень 25":"Предпросмотр · Уровень 25","small","wheel-caption");
    node(body, "Что может выпасть", "h2");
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
      scope.partnerCoupons
        ? "Выигрыш даёт купон на одну заявку и 15 монет. Купон действует месяц. Пустой сектор расходует билет."
        : "Выигрыш приносит сувенир и 15 монет. Пустой сектор расходует билет без награды.",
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
            ? scope.partnerCoupons
              ? scope.artifacts[m.artifact][1] + " Срок купона смотри в «Моих бонусах»."
              : "Сувенир в инвентаре."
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
      } else if (m.wheelEarned) {
        btn(
          action,
          scope.partnerCoupons ? "Мои бонусы" : "Мои сувениры",
          () => {
            wheelView = false;
            location.assign(scope.partnerCoupons ? "/bonuses" : "/dino#rewards");
          },
          "pp-primary",
        );
      } else {
        node(action, tooLateForTicket(m)
          ? "В этом сезоне уже не набрать 20 активных дней. Призы за уровни по-прежнему доступны."
          : "Билет на уровне 25. Набери 1 000 XP и 20 активных дней. Для зачёта дня заверши три разные игры.", "strong");
        node(
          action,
          "Уровень " + m.level + "/25   ·   Дни " + Math.min(20, m.activated) + "/20",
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
  function beacon(c, x, y) {
    c.save();
    c.translate(x, y);
    const glow = c.createRadialGradient(0, 0, 3, 0, 0, 21);
    glow.addColorStop(0, "#ffb742bf");
    glow.addColorStop(1, "#ff993300");
    c.fillStyle = glow;
    c.fillRect(-21, -21, 42, 42);
    const rows = [1, 1, 2, 2, 3, 9, 9, 8, 7, 6, 5, 5, 5, 6, 6, 6];
    rows.forEach((w, i) => {
      const gap = Math.max(0, (i - 11) * 2 - 1);
      c.fillStyle = i < 8 ? "#fff7a2" : "#ffbd40";
      c.fillRect(-w, i - 8, w - gap + 1, 1);
      c.fillRect(gap, i - 8, w - gap + 1, 1);
    });
    c.restore();
  }
  function receipt(a) {
    if (scope.mine?.photoReady && !scope.mine.sentToday && !$("tools").querySelector(".trail-trip")) {
      const link=btn($("tools"),"Снять открытку · "+sites[scope.mine.dispatch.place].n,()=>{
        fest.close();
        travelPhoto();
      },"trail-trip");
      $("tools").prepend(link);
    }
    if (!a.mailFound || $("tools").querySelector(".mail-found")) return;
    const link = btn($("tools"), a.mailFound, () => { fest.close(); show(5); }, "mail-found");
    $("tools").prepend(link);
    delete a.mailFound;
  }
  function nextGame(m) {
    if (m.walks >= 3) return m.target;
    for (let i = 0; i < 6; i++) {
      const id = (m.target + i) % 6;
      if (!(m.outings & (1 << id))) return id;
    }
    return m.target;
  }
  const motifs = [
    ["...###...", "...#+#...", "...###...", ".........", ".###.###.", ".#+#.#+#.", ".###.###."],
    ["....#....", ".+++++++.", "+...#...+", ".+++++++.", "....#....", "....#....", "..#####.."],
    ["....#++..", "....#++++", "....#++..", "....#....", ".++.#....", ".++.#....", "####..###"],
    [".....###.", "..######.", "..###..#.", "..#....#.", "..#..+++.", "+++..+++.", "+++......"],
  ];
  const markCount = m => scope.mailRoute.filter((_, i) => m.postmarks & (1 << i)).length;
  function stamp(el, i, found) {
    const c = canvas(el, 32, 28);
    const paper = found ? "#fff4ce" : "#959cbd";
    c.fillStyle = paper;
    c.fillRect(0,0,32,28);
    for (let x = 1; x < 32; x+=4) {
      c.clearRect(x,0,2,2);
      c.clearRect(x,26,2,2);
    }
    for (let y = 1; y < 28; y+=4) {
      c.clearRect(0,y,2,2);
      c.clearRect(30,y,2,2);
    }
    c.fillStyle = found ? ["#a3425c","#007975","#4258a2","#7637a3"][i] : "#34395c";
    c.fillRect(3,3,26,22);
    motifs[i].forEach((row,y) => [...row].forEach((pixel,x) => {
      if (pixel === ".") return;
      c.fillStyle = pixel === "#" ? paper : found ? "#ffd053" : "#cad0ec";
      c.fillRect(7+x*2,7+y*2,2,2);
    }));
    c.canvas.setAttribute("aria-hidden","true");
  }
  function mailHunt(body, m, page) {
    const route = scope.mailRoute;
    const album = node(body, "", "div", "bp-album");
    const strip = node(album, "", "div", "bp-stamps");
    const info = node(album, "", "div", "bp-clue");
    const buttons = [];
    const count = markCount(m);
    const ready = i => route[i] && m.level >= route[i].level && !(m.postmarks & (1 << i));
    const next = route.findIndex((_,i) => ready(i));
    function inspect(i) {
      const stop = route[i];
      info.replaceChildren();
      buttons.forEach((b,j) => b.setAttribute("aria-pressed", String(j === i)));
      const found = m.postmarks & (1 << i);
      const title = count === 4 ? "Сумка почтальона твоя!" :
        found ? "Марка «" + stop.name + "» найдена" :
        ready(i) ? "Собери 4 марки и получи сумку почтальона" : "Марка откроется на уровне " + stop.level;
      node(info, title, "strong");
      node(info, ready(i) ? stop.task :
        count === 4 ? "Собраны все четыре марки. Сумка останется у тебя и после сезона." :
        "За четыре марки получишь сумку почтальона. Собери их до конца сезона.", "span");
      if (count === 4) btn(info, "Примерить в комнате", () => rewardRoom(-scope.mailBag));
      else if (ready(i)) {
        const index = scope.games.indexOf(stop.game);
        btn(info, ["К башне баланса", "К кольцебросу", "На мини-гольф", "На сцену"][i], () => {
          if (index < 6) {
            if (stop.game === "stack" && !m.plays[index]) cupMode = false;
            gameDay(index);
          } else {
            close();
            const j = stop.game === "stage" ? 6 : 43;
            if (nearby === j) return actionAt(j);
            const site = sites[j];
            setRoute(site.x, site.y, site.n);
            intent = j;
          }
        }, "bp-find-mark");
      }
    }
    for (const [i, stop] of route.entries()) {
      const found = !!(m.postmarks & (1 << i));
      const b = btn(strip, "", () => inspect(i));
      b.ariaLabel = stop.name + (found ? " · найдена" : ready(i) ? " · найти" : " · уровень " + stop.level);
      b.classList.toggle("sealed", !found && !ready(i));
      stamp(b, i, found);
      buttons.push(b);
    }
    node(strip, "Марки " + count + "/4", "strong");
    inspect(ready(page) ? page : next >= 0 ? next : Math.min(3, m.chapter + 1));
  }
  function pilotPortrait(host, cls) {
    const pen = canvas(host,56,60);
    pen.canvas.className = cls;
    pen.canvas.setAttribute("aria-hidden","true");
    moroz(pen,27,29,true);
  }
  function northernLights(c,x,y,width,t) {
    c.save();
    for(let i=0;i<width;i+=2) {
      const v = Math.round(y+Math.sin(i/31+t)*7+Math.cos(i/15-t)*3);
      const height = Math.floor(17+9*Math.cos(i/36+t));
      for(let k=0;k<5;k++){
        c.fillStyle = ["#81ffce9c","#59efde66","#66bbee44","#997fff44","#c49aff22"][k];
        c.fillRect(x+i,v-Math.floor(height*k/4),2,Math.ceil(height/4));
      }
    }
    c.restore();
  }
  let signals = { crew: [], success: [] }, lampUI, airPoint,
    lastInvite = -120, pendingSignal = "", lastLight = false;
  const bufferedArrows = [];
  const directions = ["←", "↑", "↓", "→"];
  const nearPilot = () => Math.hypot((P.x-X)/122,(P.y-Y)/86) <= 1;
  const finalist = m => m.level >= m.finaleLevel;
  const nextLamp = m => (Math.floor(m.level/5)+1)*5;
  const remaining = m => "До " + nextLamp(m) + "-го уровня ещё " + (nextLamp(m)*50-m.xp) + " XP";
  function invitation(host) {
    const b = btn(host, "", () => show(6), "frost-call");
    pilotPortrait(b,"frost-face");
    const t = node(b,"","span");
    node(t, "Финал · Северное сияние", "strong");
    node(t, "", "small", "frost-count");
    node(b,"›","b");
    callCount();
  }
  function callCount() {
    const m = scope.mine;
    if (!m) return;
    for (const label of panel.querySelectorAll(".frost-count"))
      label.textContent = !finalist(m) ? "Фонари " + Math.floor(m.level/5) + "/4 · Откроется на уровне " + m.finaleLevel :
        signals.crew.length ? "У катка " + signals.crew.length + " из 4" + (signals.crew.length<4?" · присоединиться":" · команда в сборе") :
        m.auroraFinal ? "Пройдено · Помочь друзьям" : "Соберите четверых у катка";
  }
  function depart() {
    bufferedArrows.length = 0;
    if (signals.mine) emit({op:"signal",action:"leave",ticket:signals.mine.seat});
  }
  dlg.addEventListener("close", () => {
    previousLayer=null;
    if (view === 6) depart();
  });
  function receiveSignals(s) {
    const prev = signals;
    signals = s;
    if (s.mine?.ticket !== prev.mine?.ticket || s.mine?.index === 5) bufferedArrows.length = 0;
    if (s.mine?.ticket !== prev.mine?.ticket || s.mine?.index !== prev.mine?.index) {
      pendingSignal = "";
      if (bufferedArrows.length && view === 6 && dlg.open) pushArrow(bufferedArrows.shift());
    }
    if (s.mine && loaded && !(view === 6 && dlg.open)) depart();
    if (!s.success.length && prev.success.length) lastLight = false;
    if (s.success.length && !prev.success.length) {
      if (!dlg.open) warn("Над катком зажглось северное сияние!");
      lastLight = s.success.includes(me);
    }
    if (s.crew.length !== prev.crew.length) {
      callCount();
      if (s.crew.length && s.crew.length < 4 && !s.mine && !dlg.open && !fest.open &&
          clock - lastInvite > 90 && scope.mine && finalist(scope.mine)) {
        lastInvite = clock;
        advise("Друзья собираются у катка. Ждём и тебя!", "К команде",()=>show(6));
      }
    }
    if (dlg.open && view === 6 && lampUI) updateLights();
  }
  function pushArrow(i) {
    const k = signals.mine;
    if (!k || !k.pattern.length || k.index === 5) return;
    if (pendingSignal) {
      if (bufferedArrows.length < 4-k.index) bufferedArrows.push(i);
      return;
    }
    const tag = k.ticket + k.index;
    pendingSignal = tag;
    const release = () => {
      if (pendingSignal !== tag) return;
      pendingSignal = "";
      bufferedArrows.length = 0;
    };
    emit({op:"signal", action:"step", direction:i, ticket:k.ticket, index:k.index}).then(ok=>{ if (!ok) release(); });
    setTimeout(release,2500);
  }
  function startParty() {
    if (!finalist(scope.mine)) {
      if (scope.mine.walks < 3) gameDay(nextGame(scope.mine));
      else dock.click();
      return;
    }
    if (!nearPilot()) {
      close();
      const places = [-66,-22,22,66];
      const targets = places.map((_,i) => places[(i+me)%4]);
      const dx = targets.find(d=>!peers.some(([id,,x,y])=>id!==me && Math.hypot(X+d-x,Y+56-y)<35)) ?? targets[0];
      setRoute(X+dx, Y+56, "В гости к Деду Морозу");
      intent = 500;
      return;
    }
    const b = lampUI.action;
    b.disabled = true;
    emit({op:"walk", x:P.x, y:P.y, face:P.last, wave:true}).then(ok => {
      if (ok && dlg.open && view === 6)
        return emit({op:"signal",action:"join",month:scope.mine.month});
    }).finally(()=>{ b.disabled = false; });
  }
  function winterQuest() {
    const sky = node(panel,"","div","bp-flight frost-night");
    panorama(sky,scope.mine.chapter);
    const pen = canvas(sky,400,144);
    pen.canvas.className = "frost-scene";
    const main = node(panel,"","div","frost-main");
    const line = node(main,"","div","frost-line");
    const time = node(tabbar,"","span","park-pill");
    tabbar.querySelector("button.pp-close:not(:first-child)")?.before(time);
    const title = node(line,"Северное сияние","h2");
    const count = node(line,"","strong");
    const dialog = node(main,"","div","frost-speech");
    const helper = btn(dialog,"",()=> {
      lampUI.more = !lampUI.more;
      lampUI.key = "";
      updateLights();
    },"frost-seat");
    helper.ariaLabel = "Спросить Деда Мороза";
    const face = canvas(helper,58,62);
    const speech = node(dialog,"","p");
    speech.setAttribute("aria-live","polite");
    const crew = node(main,"","div","frost-crew");
    const lamps = Array.from({length:4},()=>{
      const cell = node(crew,"");
      const light = canvas(cell,40,42);
      const name = node(cell,"","span");
      return {cell,light,name,state:node(cell,"","small")};
    });
    const play = node(main,"","div","frost-play");
    const step=node(play,"","div","signal-step");
    const sequence = node(play,"","div","frost-notes");
    const notes = Array.from({length:5},()=>node(sequence,"","b"));
    const pad = node(play,"","div","frost-pad");
    directions.forEach((symbol,i)=>{
      const b = btn(pad,symbol,()=>pushArrow(i));
      b.ariaLabel = ["Влево","Вверх","Вниз","Вправо"][i];
    });
    const tip = node(main,"","p","frost-tip");
    const action = btn(main,"",startParty,"pp-primary");
    const back = btn(main,"К сезону",()=>{depart();dock.click();},"bp-rewards");
    lampUI = { time,title,count,step,speech,lamps,play,notes,tip,action,back,pen,helper,repeat:scope.mine.signalHero, gifted:scope.mine.signalGift };
    updateLights();
    const paint = () => {
      if (view !== 6 || !dlg.open || lampUI.pen !== pen) return;
      const t = reduced ? 0 : performance.now()/1000;
      pen.clearRect(0,0,400,144);
      if (scope.mine.auroraFinal || (finalist(scope.mine) && signals.success.length)) northernLights(pen,0,36,400,t*.72);
      for (const [i,d] of [-105,-35,35,105].entries()) {
        const a=200+d, b=97+Math.round(3*Math.sin(t*2+i));
        if (!finalist(scope.mine)) break;
        if (signals.crew[i]?.[1] || signals.success.length) beacon(pen,a,b);
        else if (signals.crew[i]) {
          pen.fillStyle="#ffe193"; pen.fillRect(a-3,b-3,6,6);
        }
      }
      face.clearRect(0,0,58,62);
      moroz(face,28,29,lampUI.more || (t%6<1.7 && t%.65<.36),t%4>3.89,true);
      if (!reduced) setTimeout(paint,110);
    };
    lampUI.paint = paint;
    paint();
  }
  function updateLights() {
    const {time,title,speech,lamps,play,notes,tip,action,back} = lampUI;
    const m = scope.mine;
    const {crew,left,success,mine} = signals;
    const ready = !!mine?.pattern.length;
    const won = success.includes(me);
    const lit = crew.find(([id])=>id===me)?.[1] || 0;
    const key = JSON.stringify([signals,m.signalHero,m.signalGift,m.auroraFinal,m.xp,m.walks,nearPilot()]);
    if (key === lampUI.key) return;
    lampUI.key = key;
    if (reduced) lampUI.paint?.();
    if (!finalist(m)) {
      const next = nextLamp(m);
      time.textContent = "Ур. " + m.level + "/" + m.finaleLevel;
      title.textContent = "Фонари · " + Math.floor(m.level/5) + " из 4";
      lampUI.helper.setAttribute("aria-pressed", String(!!lampUI.more));
      speech.textContent = lampUI.more ?
        "На 20-м уровне соберите четверых у катка. Я дам каждому по огню. Зажжёте их вместе, и над парком вспыхнет сияние!" :
        ["Метель замела дорогу к катку! Сыграй в парке, чтобы зажечь первый фонарь. Я увижу его из саней.",
         "От моста уже видно первый фонарь! Зажги второй, чтобы я разглядел поворот у пруда.",
         "Полпути позади. За прудом две тропы, а снег всё идёт. Покажешь дорогу третьим огоньком?",
         "Уже слышу музыку с катка! Зажги последний фонарь и зови ещё троих на финал."][Math.floor(m.level/5)];
      for (const [i,{cell,name,light}] of lamps.entries()) {
        const level=(i+1)*5, on=m.level>=level;
        cell.classList.toggle("lit",on);
        cell.classList.toggle("next-lamp",level===next);
        lantern(light,on,level===next);
        name.textContent="Ур. " + level;
        cell.ariaLabel=name.textContent + (on ? " · горит" : level===next ? " · следующий" : " · закрыт");
      }
      play.hidden = back.hidden = true;
      action.hidden = false;
      action.textContent = journeyButton(m)[0];
      action.onclick = journeyButton(m)[1];
      tip.textContent = remaining(m) + ". " + (m.walks<3 ? "Сегодня сыграно " + m.walks + " из 3 разных игр. Побеждать необязательно." : "Три игры на сегодня пройдены. Проверь задания недели.");
      return;
    }
    time.textContent = mine ? left + " с" : success.length ? "Финал" : "Ур. " + m.level;
    if (mine) icon(time,"clock",15);
    title.textContent = success.length ? "Небо засияло!" : m.auroraFinal && !mine ? "Сияние зажжено" : "Зажгите четыре огня";
    lampUI.count.textContent=(success.length || crew.filter(([,on])=>on).length)+" / 4";
    if(ready) lampUI.step.textContent="Твой сигнал · Шаг "+Math.min(5,mine.index+1)+" из 5";
    const phase = success.length ? "win" : !mine ? "start" : !ready ? "wait" : lit ? "lit" : "play";
    if (phase !== lampUI.phase) { lampUI.more=false; lampUI.phase=phase; }
    lampUI.helper.setAttribute("aria-pressed",String(!!lampUI.more));
    const missing = 4-crew.length;
    const words = lampUI.more ?
      ({start:"У каждого своя комбинация стрелок. Когда все огни загорятся вместе, над катком появится сияние.",
        wait:"Подскажи друзьям, куда нажать. В «Сезоне» выберите «Северное сияние», дойдите до катка и возьмите огонь.",
        play:"Ошибся? Изменится только твоя комбинация. У вас есть минута на всех.",
        lit:"Если мой огонёк погаснет, повтори новые стрелки. Друзья продолжат со своего места.",
        win:"Сияние останется до конца сезона. А ты сможешь помочь другой четвёрке."})[phase] :
      success.length ?
      "Глядите, звезда зажглась! Спасибо вам четверым. Теперь эту аллею даже в метель видно издалека." :
      !mine ?
      m.auroraFinal ? "Спасибо за свет, Дино! Если друзья ещё в пути, можешь помочь им зажечь небо." :
      nearPilot() ? "Бери огонь! Когда у катка соберутся четверо с уровнем 20 или выше, я покажу каждому свой сигнал." :
      "Все фонари горят! Зови к катку ещё троих с уровнем 20 или выше. Зажжём звезду вместе, и небо засияет." :
      !ready ? "Твой огонь готов. " + (missing===1?"Ждём ещё одного друга.":missing===2?"Ждём ещё двоих.":"Ждём ещё троих.") + " Начнём, как только все возьмут огонь." :
      lit ? "«Вижу твой огонь! Ждём остальных. Если погаснет, зажги ещё раз.»" :
      mine.misses && !mine.index ? "«Ветер сбил сигнал. Лови новую комбинацию!»" :
      "Повтори стрелки слева направо. Твой огонь горит 18 секунд. Все четыре должны светиться одновременно.";
    if (speech.textContent !== words) speech.textContent = words;
    for (const [i,{cell,name,light}] of lamps.entries()) {
      const [id,on] = success.length ? [success[i],1] : crew[i] || [];
      cell.classList.toggle("mine",id===me);
      lamps[i].state.textContent = success.length?"Зажжён":on?"Горит · "+on+" с":!id?"Свободно":ready && id===me?"Твой сигнал":"Готовится";
      cell.classList.toggle("lit",!!on);
      light.clearRect(0,0,40,42);
      if (id) {
        const img = sprite(id);
        if (img) light.drawImage(img,4,2,32,39);
        if (on) {
          light.save(); light.scale(.5,.5); beacon(light,68,11); light.restore();
        }
      } else {
        light.fillStyle = "#79789f";
        light.fillRect(17,8,6,4); light.fillRect(13,12,14,3); light.fillRect(11,15,18,2);
        light.fillRect(13,17,14,13); light.fillRect(11,29,18,3);
        light.fillStyle = "#383658"; light.fillRect(15,17,10,11);
        light.fillStyle = "#56557a"; light.fillRect(17,18,2,8);
      }
      name.textContent = id ? id === me ? "Ты" : player(id)?.name || "Дино" : "Ждём";
      name.title = name.textContent;
    }
    play.hidden = !ready || !!lit;
    if (ready) notes.forEach((n,i)=>{
      n.textContent = directions[mine.pattern[i]];
      n.className = i < mine.index ? "done" : i === mine.index ? "now" : "";
    });
    action.hidden = !!mine || !!success.length || crew.length === 4;
    action.textContent = nearPilot() ? "Взять огонь" : "Идти к катку";
    back.textContent = mine ? "Выйти из команды" : won && m.auroraFinal ? "Письмо Деда Мороза" : "К сезону";
    back.onclick = () => {
      if (won && m.auroraFinal) return layer(5,6,".bp-rewards");
      depart();
      dock.click();
    };
    tip.textContent = won ? lastLight && !lampUI.repeat ? (lampUI.gifted ? "+7 монет за помощь. Подарок в кошельке." : "+10 монет в кошельке. Спасибо за помощь!") : "Спасибо за помощь! Награда уже у тебя." :
      success.length ? "Сияние останется до конца сезона." :
      lit ? "До угасания твоего огня " + lit + " с" :
      ready ? "Нажимай на экране или используй стрелки клавиатуры." :
      mine ? "Попроси троих друзей с уровнем 20 или выше открыть «Сезон» → «Финал» и взять огонь." :
      crew.length === 4 && !mine ? "Команда в сборе. Следующий заход через минуту или раньше." :
      m.signalHero ? "Твой подарок уже в кошельке. Можешь помочь другим без повторной награды." :
      m.signalGift ? "Общий подарок уже у тебя. За участие получишь ещё 7 монет." :
      "За первое сияние всем по 3 монеты, участникам ещё по 7.";
    back.hidden = false;
  }
  const help = node(document.body,"","aside");
  help.id="frost-help";
  help.hidden=true;
  const follow=btn(help,"",()=>{ help.hidden=true; helpAction?.(); });
  pilotPortrait(follow,"");
  const messageBox=node(follow,"","span");
  btn(help,"×",()=>{help.hidden=true;}).ariaLabel="Закрыть подсказку";
  let helpAction, helpUntil=0, visitedRink=false, firstGuide=false;
  function advise(text,label,action) {
    messageBox.textContent=text;
    node(messageBox,label+" →","strong");
    helpAction=action;
    helpUntil=clock+9;
    help.hidden=false;
  }
  function guide() {
    const m=scope.mine;
    const busy = target || ride || gag || pendingPhoto || !$("souvenir").hidden ||
      (act && clock - act.time < 3) || !$("keys").hidden;
    if (!help.hidden && (clock >= helpUntil || busy)) help.hidden=true;
    if (busy || clock<3 || !help.hidden || !document.body.classList.contains("live") || m.auroraFinal) return;
    if(nearPilot() && !visitedRink && !signals.mine) {
      visitedRink=firstGuide=true;
      advise(finalist(m) ? "Бери огонь и зови троих друзей с уровнем 20 или выше." :
        remaining(m) + ". Тогда зажжётся следующий фонарь.", "Огни аллеи",()=>show(6));
    } else if(!firstGuide && clock>6 && !P.moving && !atCamera() && !uploading) {
      firstGuide=true;
      if(finalist(m)) advise("Все фонари горят! Соберём четверых у катка?", "Финал сезона",()=>show(6));
      else if(!m.sentToday) advise(m.photoReady ? m.dispatch.request : "Зимняя почта. "+m.dispatch.title,journeyButton(m)[0],journeyButton(m)[1]);
    }
  }
  function frostWorld() {
    if (!scope.mine || viewMatch) return;
    guide();
    const x = X-xoff-34, y = Y-yoff+1;
    airPoint = reduced ? null : sleighAt(clock, wins === 7 ? arrived : -Infinity);
    if (x>-160 && x<w+160 && y>-80 && y<h+140) {
      if (scope.team.aurora) northernLights(ctx,x-86,y-86,240,reduced?0:clock*.45);
      if (!airPoint) {
        ctx.save(); ctx.translate(x,y-5);ctx.scale(.86,.86);
        moroz(ctx,0,0,!reduced && clock%8<1.8 && clock%0.6<0.3,!reduced && clock%4<.12);
        ctx.restore();
      } else {
        // The letter stays at the meeting point while the troika is away.
        ctx.save();
        ctx.translate(x,y);
        ctx.fillStyle="#3f3159";ctx.fillRect(-3,5,7,15);ctx.fillRect(-8,18,17,3);
        ctx.fillStyle="#bb6956";ctx.fillRect(-1,6,3,12);
        ctx.fillStyle="#d7ecff";ctx.fillRect(-7,18,8,1);
        ctx.fillStyle="#382046";ctx.fillRect(-11,-9,23,17);
        ctx.fillStyle="#ffe4ac";ctx.fillRect(-10,-8,21,15);
        ctx.fillStyle="#bf704e";
        for(let j=-10;j<=10;j++) ctx.fillRect(j,-Math.floor(Math.abs(j)*.7),1,2);
        ctx.fillStyle="#ce2a41";ctx.fillRect(-2,-2,5,5);
        ctx.fillStyle="#ff9d64";ctx.fillRect(-1,-1,2,1);
        ctx.fillStyle="#f7fcff";ctx.fillRect(-10,-10,21,2);ctx.fillRect(4,-8,4,2);
        ctx.restore();
      }
    }
    if (airPoint) {
      const u = airPoint.x-xoff, v = airPoint.y-yoff;
      if (u < -90 || u > w+90 || v < -40 || v > h+40) return;
      ctx.save();
      ctx.translate(u,v);
      ctx.scale(airPoint.facing,1);
      troika(ctx,0,0,clock*8,airPoint.size);
      ctx.restore();
    }
  }
  function lantern(c,on,current) {
    c.clearRect(0,0,40,42);
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const trim=on?"#ffad58":current?"#e1ddff":"#7779a2";
    if(on){
      r(4,8,32,30,"#ffac4212"); r(7,6,26,34,"#ffbe6526");
    }
    r(17,4,6,6,trim);r(19,6,2,4,"#261d43");
    r(14,10,12,3,trim); r(11,13,18,3,trim);
    r(9,16,22,2,trim); r(12,18,16,14,trim);
    r(14,18,12,13,on?"#ff8031":"#343758");
    if(on) {
      r(16,23,8,7,"#ffcf47");r(18,20,4,10,"#fffcae");r(17,25,5,5,"#fffced");
      r(14,13,10,1,"#fff8ad");
    } else r(16,19,2,9,current?"#9497bd":"#57587a");
    r(10,32,20,3,trim);r(14,35,12,2,trim);
  }
  const letters = [
    ["Дорогу замело", "Дино, везу звезду на каток, а в метель пропустил поворот. Поможешь? Зажги четыре фонаря вдоль аллеи. По ним я найду дорогу."],
    ["Свет у моста", "Первый огонёк отразился в реке. Едва успел придержать тройку перед мостом! Теперь бы разглядеть поворот у пруда."],
    ["Следы на снегу", "У пруда светло! Только следы под фонарём утиные. Мне бы к сцене, а эти трое явно идут купаться."],
    ["Заиграла музыка", "Третий фонарь осветил сцену. Мои кони теперь идут в такт! Зажжёшь последний огонь у катка? Там нам понадобятся друзья."],
    ["Звезда на месте", "Довёз! Звезду надо зажечь с четырёх сторон сразу. Зови ещё троих с уровнем 20 или выше. Каждому из вас я доверю один огонь."],
    ["Северное сияние", "Гляди, как далеко видно нашу звезду! Я уже за лесом, а снег под полозьями всё ещё зелёный и розовый. Спасибо вам четверым!"],
  ];
  function flight(m, page = m.chapter) {
    const sky = node(panel, "", "div", "bp-flight");
    if (previousLayer) iconBtn(sky,"Назад","back",goBack).classList.add("letter-back");
    panorama(sky, page);
    const sled = canvas(sky, 162, 62);
    sled.canvas.className = "bp-sled";
    const rideFrame = () => {
      if (!dlg.open || !sled.canvas.isConnected) return;
      sled.clearRect(0,0,162,62);
      troika(sled,83,31,reduced ? 0 : performance.now()*.007);
      if (!reduced) setTimeout(rideFrame,80);
    };
    rideFrame();
    const body = node(panel, "", "div", "bp-letter");
    const paging = node(body, "", "div", "bp-pages");
    node(paging, "Дед Мороз  ·  Фонари " + Math.min(page, 4) + "/4", "strong");
    function turn(n) {
      panel.replaceChildren();
      panel.scrollTop = 0;
      flight(m, n);
    }
    if (m.chapter > 0) {
      for (const d of [-1, 1]) {
        const b = btn(paging, d < 0 ? "←" : "→", () => turn(page + d));
        b.disabled = page + d < 0 || page + d > m.chapter;
        b.ariaLabel = d < 0 ? "Предыдущее письмо" : "Следующее письмо";
      }
    }
    node(body, letters[page][0], "h2");
    node(body, letters[page][1], "p");
    const hint = [
      "Присылай мне открытки. На уровнях 5, 10, 15 и 20 зажгутся фонари. В финале четверо Дино зажгут звезду вместе.",
      "Второй фонарь зажжётся на 10-м уровне. Шарф за первый ждёт в наградах сезона.",
      "Следующий огонь на 15-м уровне. Опыт дают даже за проигрыш в трёх разных играх за день.",
      "На 20-м уровне загорится четвёртый фонарь и откроется финал у катка.",
      "У каждого будет свой ряд стрелок. Чтобы зажечь звезду, все четыре огня должны гореть одновременно.",
      "Финал пройден. Звезда останется у катка до конца сезона. Можно помочь другой команде.",
    ];
    node(body, hint[page], "p", "bp-tip");
    if (page < m.chapter) btn(body, "Следующее письмо", () => turn(page + 1), "pp-primary");
    else if (page === 5 && m.tickets)
      btn(body, "К колесу фортуны", () => { wheelView = true; show(0); }, "pp-primary");
    else if(page>=4) btn(body, page === 5 ? "Помочь друзьям" : "К финалу", () => show(6), "pp-primary");
    else btn(body,"Поручение на сегодня",()=>dock.click(),"pp-primary");
    const stamps=node(body,"","details","trail-extra");
    node(stamps,"Коллекция марок · "+markCount(m)+"/4","summary");
    mailHunt(stamps, m, page);
    btn(body, "Первое письмо Деда Мороза", () => show(7), "bp-rewards");
    btn(sky, "×", close, "pp-close").ariaLabel = "Закрыть";
    if ((m.readChapter ?? -1) < page)
      persist({ op: "readStory", month: m.month, chapter: page });
  }
  let cameraPlace = -1, uploading = false;
  function atCamera(){
    const m = scope.mine, s = sites[cameraPlace];
    if (!s || !m || uploading || m.sentToday || !m.photoReady || m.dispatch.place!==cameraPlace) return false;
    if (Math.hypot(P.x-s.x,P.y-s.y)>130) { cameraPlace=-1; return false; }
    return true;
  }
  function atPhoto() {
    const m=scope.mine;
    if (!m?.photoReady || m.sentToday) return;
    cameraPlace=m.dispatch.place;
    if (!atCamera()) {warn("Подойди ближе к месту съёмки.");return;}
    if (flocks.has(cameraPlace)) emit({op:"walk",x:P.x,y:P.y,face:P.last,call:cameraPlace});
    firstGuide=true;
    help.hidden=true;
  }
  function travelPhoto() {
    const m=scope.mine;
    if (!m || !m.photoReady || m.sentToday) return;
    close();
    const s=sites[m.dispatch.place];
    if (Math.hypot(P.x-s.x,P.y-s.y)<100) return atPhoto();
    setRoute(s.x,s.y,"Снимок · "+s.n);
    intent=501;
  }
  function shootCard(){
    if (!atCamera()) return false;
    const i=cameraPlace, day=scope.mine.day;
    cameraPlace=-1;
    uploading=true;
    emit({op:"walk",x:P.x,y:P.y,face:P.last,wave:true}).then(ok=>{
      if(!ok){uploading=false;warn("Нет связи. Попробуй ещё раз.");return;}
      queuePhoto(i,.25,day);
    });
    return true;
  }
  function journeyButton(m) {
    if (!m.photoReady) return ["Играть · "+scope.gameNames[m.target],()=>gameDay(m.target)];
    if (!m.sentToday) return [uploading ? "Сохраняем снимок…" : "К месту съёмки",travelPhoto];
    if (m.walks<3) {
      const i=nextGame(m);
      return ["Играть · "+scope.gameNames[i],()=>gameDay(i)];
    }
    return ["Моя открытка",()=>{close();openPost(m.dispatch.place);}];
  }
  function missions(el, m) {
    el.replaceChildren();
    const tabs = node(el, "", "div", "bp-tabs");
    for (const [i, label] of ["Сегодня", "Неделя","Письма"].entries()) {
      const b = btn(tabs,label,()=>{
        if(i===2) return layer(5,0,".bp-mail");
        weeklyTab=!!i;
        missions(el,m);
      },i===Number(weeklyTab)?"active":"");
      if(i!==2) b.setAttribute("aria-pressed", String(weeklyTab===!!i));
      else {
        b.classList.add("bp-mail");
        if((m.readChapter??-1)<m.chapter) b.classList.add("unread");
      }
    }
    if (weeklyTab) {
      for (const [task,n,limit,reward] of [
        ["Открытки Деду Морозу",m.weekCards,2,"по 40 XP"],
        ["Разные игры",m.variety,6,"10 XP"],
        ["Дни с тремя играми",m.weekDays,3,"20 XP"],
        ["Победы в разных играх",m.week,5,"20 монет"],
      ]) {
        if (finalist(m) && reward.includes("XP")) continue;
        const row=node(el,"","div","bp-task"+(n>=limit?" done":""));
        node(row,Math.min(n,limit)+"/"+limit,"b");
        node(row,task,"span");
        node(row,n>=limit?"Готово":reward,"strong");
      }
      if (finalist(m)) node(el,"Весь опыт за сюжет уже собран. Дни для бонусных уровней считаются с начала сезона.","p","trail-story");
      node(el,"Обновление в понедельник по Омску.","small");
      return;
    }
    const d=m.dispatch;
    const line=node(el,"","div","trail-title");
    pilotPortrait(line,"trail-portrait");
    const copy=node(line,"");
    if (finalist(m)) {
      const ready = !m.auroraFinal;
      const game = nextGame(m);
      const title = ready ? "Зажгите звезду" : m.wheelEarned ? "Звезда над катком" : "За билетом на колесо";
      node(copy,ready ? "Финал · 4 игрока" : "Сюжет пройден","small");
      node(copy,title,"strong");
      node(el,ready ? "Я у катка! Зови ещё троих с уровнем 20 или выше. Возьмите по огню и повторите мои сигналы." :
        m.wheelEarned ? "Спасибо, тройка добралась домой! Теперь ты можешь зажечь звезду с другой командой." :
        "Спасибо за свет! Теперь можешь собрать 20 активных дней. В каждый такой день закончи три разные игры.","p","trail-story");
      const count = Math.min(m.walks,3);
      if (!m.wheelEarned) node(el,"Разных игр сегодня "+count+"/3 · "+(count===3?"День засчитан":"Активных дней "+m.activated+"/20"),"div","trail-step");
      if (ready) btn(el,"К катку",()=>layer(6,0,".bp-play"),"bp-play");
      else if (m.tickets) btn(el,"К колесу фортуны",()=>{wheelView=true;layer(0,0,".bp-play");},"bp-play");
      else if (count<3) btn(el,"Играть · "+scope.gameNames[game],()=>gameDay(game),"bp-play");
      else btn(el,"Помочь друзьям",()=>layer(6,0,".bp-play"),"bp-play");
      if (m.photoReady && !m.sentToday)
        btn(el,"Снять открытку · "+sites[d.place].n,travelPhoto,"trail-side");
      else if (ready && count<3)
        btn(el,"Играть · "+scope.gameNames[game],()=>gameDay(game),"trail-side");
      return;
    }
    node(copy,"Зимняя почта · "+(d.index+1)+" из "+d.total,"small");
    node(copy,d.title,"strong");
    node(el,m.sentToday ? d.reply : m.photoReady ? d.request :
      "Сыграй в «"+scope.gameNames[m.target]+"» или заверши матч с коллегой. Тогда сможешь снять открытку.","p","trail-story");
    const [text,go]=journeyButton(m);
    const step=m.sentToday ?
      (m.walks<3 ? "Открытка доставлена. До активного дня ещё "+(3-m.walks)+" "+(m.walks===2?"игра.":"игры.") : "На сегодня всё. Следующее письмо придёт завтра.") :
      m.photoReady ? sites[d.place].n+" · "+[cardXp(m)>0 && "+"+cardXp(m)+" XP",m.trust<100 && "+1 к доверию"].filter(Boolean).join("  ") :
      "За открытку";
    const reward=node(el,step.replace(/ · $/,""),"div","trail-step");
    if(!m.sentToday && !m.photoReady) {
      if(cardXp(m)>0) node(reward,"+"+cardXp(m)+" XP","b");
      if(m.trust<100) node(reward,"+1 к доверию","b");
      if(!reward.childElementCount) reward.hidden=true;
    }
    const goButton=btn(el,text,go,"bp-play");
    if(!m.photoReady && !m.sentToday) icon(goButton,"game");
    goButton.disabled=uploading && !m.sentToday;
  }
  function cardXp(m) {
    const page = m.sentCards < 12 && m.sentCards % 4 === 3;
    return Math.min(1000-m.xp,(m.weekCards<2?40:0)+(page?50:0));
  }
  function passBar(host,m){
    if(m.level<20) return bar(host,m.xp%50,50);
    const start=m.bonusDays[m.level-21]||0;
    const end=m.bonusDays[m.level-20];
    return end ? bar(host,m.activated-start,end-start) : bar(host,1,1);
  }
  function seasonTime(m) {
    const [year,month]=m.endMonth.split("-").map(Number);
    const until=Date.UTC(year,month,1);
    const days=until/86400000-m.day;
    const form=days%100>=11&&days%100<=14?"дней":days%10===1?"день":days%10>=2&&days%10<=4?"дня":"дней";
    const date=new Date(until-86400000).toLocaleDateString("ru-RU",{day:"numeric",month:"long",timeZone:"UTC"});
    return {date,left:days<=1?"Последний день":(form==="день"?"Остался ":"Осталось ")+days+" "+form};
  }
  function drawEnvelope(box) {
    const c=canvas(box,220,138);
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const ink="#492441",cream="#ffe8b7";
    for (let i=0;i<5;i++){
      const pad=[6,3,1,0,0][i];
      rect(6+pad,10+i,208-pad*2,119-2*i,ink);
    }
    rect(9,14,202,109,"#be7348");
    rect(10,14,200,106,"#ffedc1");
    for(let i=0;i<200;i++) {
      const slope=Math.floor(Math.min(i,199-i)*.64),x=i+10;
      rect(x,15,1,104,(i%11===0?"#f6c88e":"#f8ce97"));
      rect(x,116-slope,1,slope+4,"#c58859");
      rect(x,119-slope,1,slope+1,cream);
      rect(x,14,1,slope+5,"#ab6c4c");
      rect(x,14,1,slope+3,"#ffe8b5");
      rect(x,14,1,slope,"#fff3d4");
      if(i%24<14) {
        const ribbon=i%24<7?"#ca4840":"#328194";
        rect(x,14,1,4,ribbon);
        rect(x,116,1,4,ribbon);
      }
    }
    for(const x of [10,206])for(let i=0;i<100;i+=2)if(i%22<14)rect(x,17+i,4,2,i%22<7?"#cf4d42":"#398396");
    for(const [radius,color,dy] of [[22,ink,2],[21,"#992840",1],[20,"#d53940",0],[18,"#ff7254",-1],[16,"#af2038",0],[14,"#de3d39",0]]){
      for(let y=-radius;y<=radius;y++){
        const w=Math.round(Math.sqrt(radius**2-y*y));
        rect(110-w,76+y+dy,w*2+1,1,color);
      }
    }
    for(let k=-10;k<=10;k++){
      rect(109,76+k,3,1,"#ffdf98");rect(110+k,75,1,3,"#ffdf98");
      if(Math.abs(k)<8)for(const d of [-1,1])rect(109+k,75+k*d,2,2,"#ffdf98");
    }
    rect(108,74,5,5,"#fff5d6");
    for (const side of [-1,1]) {
      for(let i=0;i<22;i++) {
        const x=110+side*(29+i*2), y=95+Math.floor(Math.sin(i/8)*6);
        rect(x,y,3,2,"#246862");
        if(i%2) {
          for(let j=0;j<6;j++) for(const dy of [-1,1])rect(x+side*j,y+dy*j,2,2,dy>0?"#248873":"#397967");
        }
        if(i===6||i===16)rect(x,y-3,4,4,"#e8453f");
      }
    }
  }
  let openedMonth="";
  function welcomeLetter(m, step=0) {
    const name=scope.profiles[guestNo]?.name || "Дино";
    const {date,left}=seasonTime(m);
    function done() {
      openedMonth=m.month;
      if (!m.welcomed) persist({op:"readStory",month:m.month,chapter:0,welcome:true});
    }
    function turn(n) {
      panel.replaceChildren();
      panel.scrollTop=0;
      welcomeLetter(scope.mine,n);
    }
    const page=node(panel,"","div",step===0?"sealed-note":"winter-note");
    const dismiss=btn(page,"×",()=>{done();close();},"pp-close");
    dismiss.ariaLabel="Закрыть письмо";
    if (!step) {
      const letter=btn(page,"",()=>turn(1),"open-mail");
      node(letter,"Зимняя почта","small");
      node(letter,"Для тебя, "+name+"!","strong");
      drawEnvelope(letter);
      node(letter,"Открыть письмо","span");
      letter.focus({preventScroll:true});
      return;
    }
    const sky=node(page,"","div","bp-flight");
    panorama(sky,Math.min(4,m.chapter));
    const ink=canvas(sky,400,144);
    ink.canvas.className="note-ink";
    if(step===1) troika(ink,193,60,1.6,1.52);
    else {
      ink.drawImage(sprite(me),147,59,56,67);
      moroz(ink,240,95,true);
    }
    const paper=node(page,"","div","note-copy");
    node(paper,step===1?"Письмо Деда Мороза":"Огни аллеи · "+left.toLowerCase(),"small");
    node(paper,step===1?"Привет, "+name+"!":"Как зажечь огни","h2");
    if (step===1) {
      node(paper,"Везу новогоднюю звезду на каток. Только за ночь намело столько снега, что я дважды объехал одну и ту же ёлку!","p");
      node(paper,"Поможешь найти дорогу? Присылай мне снимки парка и зажги четыре фонаря. По ним я найду вас даже в метель.","p");
      node(paper,"Твой Дед Мороз","strong","note-sign");
    } else {
      node(paper,"Сыграй в игру дня или с коллегой. Затем выбери «К месту съёмки» и сделай открытку. За игры и снимки ты получишь опыт.","p");
      const lights=node(paper,"","div","note-lights");
      for(let i=1;i<=4;i++){
        const lamp=node(lights,"");
        lantern(canvas(lamp,40,42),m.level>=i*5,true);
        node(lamp,"Ур. "+i*5,"b");
      }
      node(paper,"Фонари зажгутся на уровнях 5, 10, 15 и 20. Для финала у катка нужны четверо с уровнем 20 или выше. Последний день — "+date+".","p");
    }
    const next=btn(paper,step===1?"Как помочь":"К заданию",()=>{
      if(step===1) return turn(2);
      done();dock.click();
    },"pp-primary");
    next.focus({preventScroll:true});
  }
  function season(m) {
    const hero = node(panel, "", "div", "bp-hero");
    const scene = node(hero, "", "div", "bp-scene");
    panorama(scene);
    playerArt(scene);
    const info = node(hero, "", "div", "bp-level");
    const {date,left:countdown}=seasonTime(m);
    const timer=node(info, "До "+date, "small", "trail-clock");
    icon(timer,"frost",15);
    node(info,"Огни аллеи","h2");
    node(info,(m.level>20?"Бонусный уровень ":"Уровень ")+m.level,"strong","season-number");
    passBar(info,m);
    node(info,m.level===25?"Билет получен":m.level>=20 ? m.activated+" / "+m.bonusDays[m.level-20]+" активных дней" : (m.xp % 50) + " / 50 XP","small");
    node(info,countdown,"small","winter-left");
    const tasks = node(hero, "", "div", "bp-missions");
    missions(tasks, m);
    const strip = node(panel, "", "div", "bp-strip");
    const head = node(strip, "", "div", "bp-head");
    node(head, "Награды", "h3");
    const claimed = (i) => i===25 ? m.wheelEarned : !!(m.claimed & (1 << (i - 1)));
    if (!focusTier) focusTier = Math.max(1, m.level);
    const rail = node(strip, "", "div", "bp-rail");
    const detail = node(strip, "", "div", "pp-detail");
    const cells = [];
    const label = (gift) =>
      gift==="ticket"?"Билет на колесо":typeof gift === "string"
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
      right.disabled = i >= cells.length;
      const gift = scope.track[i - 1],
        duplicate =
          typeof gift === "string" ? m.rooms.includes(gift) : gift < 0 && m.unlocked.includes(-gift);
      detail.replaceChildren();
      const d = node(detail, "");
      node(d, label(gift), "strong");
      node(
        d,
        claimed(i)
          ? i===25 ? "Билет выдан автоматически" : "Получено"
          : i>20
            ? m.level>=i ? "Бонус за "+m.bonusDays[i-21]+" активных дней" : "Нужно 1 000 XP и "+m.bonusDays[i-21]+" активных дней"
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
      } else if (claimed(i) && !(gift > 0) && i!==25)
        btn(detail, typeof gift === "string" ? "К обоям" : "Примерить", () => rewardRoom(gift), "on");
      detail.hidden=!animate;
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
    const right = btn(head, "›", () => select(Math.min(cells.length, focusTier + 1), true), "bp-arrow");
    left.ariaLabel = "Предыдущий уровень";
    right.ariaLabel = "Следующий уровень";
    scope.track.forEach((gift, k) => {
      const i = k + 1;
      const tile = btn(
        rail,
        "",
        () => select(i, true),
        "bp-tier " +
          (i>20?"extra ":"") + (m.level >= i ? "earned " : "") +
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
      node(prize,label(gift),"span");
      const state=node(prize, claimed(i) ? "Получено" : m.level >= i ? "Забрать" : "Закрыто", "i");
      if(m.level<i) icon(state,"lock",13);
      cells.push(tile);
    });
    rail.onkeydown = (e) => {
      const sign = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
      if (!sign) return;
      e.preventDefault();
      const next = Math.max(1, Math.min(cells.length, cells.indexOf(document.activeElement) + 1 + sign));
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
    const route=btn(panel,"",()=>layer(6,0,".trail-lamps"),"trail-lamps season-link");
    icon(route,"fire",25);
    const finalLabel=node(route,"");
    node(finalLabel,"Финал у катка","strong");
    node(finalLabel,m.auroraFinal?"Пройдено · Помочь друзьям":"Уровень 20 · Фонари "+Math.min(4,Math.floor(m.level/5))+"/4","small");
    const goal=btn(panel,"",()=>{wheelView=true;layer(0,0,".bp-goal")},"bp-goal season-link");
    const disc=canvas(goal,48,48);
    for(let k=0;k<8;k++){
      disc.beginPath();disc.moveTo(24,24);disc.arc(24,24,21,k*Math.PI/4,(k+1)*Math.PI/4);
      disc.fillStyle=["#ffbc51","#9050e0","#48c9c1","#39416e"][k%4];disc.fill();
    }
    disc.strokeStyle="#ffe38d";disc.lineWidth=3;disc.beginPath();disc.arc(24,24,21,0,Math.PI*2);disc.stroke();
    disc.fillStyle="#fff2b8";disc.fillRect(20,19,8,9);disc.fillRect(21,0,6,10);
    const wheelLabel=node(goal,"");
    node(wheelLabel,"Колесо фортуны","strong");
    node(wheelLabel,m.tickets?"Билет · "+m.tickets:m.wheelEarned?"Итог вращения":tooLateForTicket(m)?"Следующий шанс в новом сезоне":"Уровень 25 · Активных дней "+Math.min(m.activated,20)+"/20","small");
    for(const link of [route,goal]) icon(node(link,"","span"),"next",17);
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
    const bag = node(panel, "Мой инвентарь в комнате →", "a", "pi-home");
    bag.href = "/dino#inventory";
    const guide = node(panel, "", "details", "pp-pay bp-guide");
    node(guide, "Правила, состояние Дино и награды за игры", "summary");
    node(guide,"Первые две открытки недели дают по 40 XP. За 4-й, 8-й и 12-й снимки в сезоне получишь ещё по 50 XP. Каждый снимок добавляет 1 к доверию до 100. Новый адрес появится завтра.","p");
    node(guide,"За первые три разные игры в день получишь 10, 10 и 20 XP. Для билета подходят любые три разные игры.","p");
    node(
      guide,
      "Финал с Дедом Морозом открывается на уровне 20. Бонусные уровни 21–25 требуют 12, 14, 16, 18 и 20 активных дней за весь сезон. На уровне 25 выдаётся один билет. Остальные открытые призы выдадим автоматически в конце сезона.",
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
        " монет. В конце сезона огни и уровни сбрасываются. Вещи остаются в коллекции.",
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
  function rewardRoom(gift) {
    location.assign("/dino#" + (typeof gift === "string" ? "walls/" + gift : "inventory/" + -gift));
  }
  function parkBirds(m) {
    node(panel, "Птицы ярмарки", "h2");
    node(panel, "Позови одну птицу. Она будет летать рядом с Дино в парке.", "p");
    const tally = node(panel, "", "div", "pi-tally");
    node(tally, "Кубки · " + medalCount(), "strong");
    node(tally, "Перья · " + m.feathers, "strong");
    for (const [i, name] of birds.entries()) {
      const available = m.birds[i],
        active = m.bird === i;
      const b = btn(panel, "", () => wear("bird", active ? -1 : i), "pi-row");
      const preview = canvas(b, 48, 35).canvas;
      withInk(preview, () => littleBird(i, 24, 19, 0));
      const text = node(b, "");
      node(text, name, "strong");
      node(
        text,
        available
          ? active
            ? "Летит с тобой"
            : "Можно позвать"
          : ["1 кубок или 2 пера", "3 кубка или 6 перьев", "6 кубков или 12 перьев"][i],
        "small",
      );
      if (available) node(b, active ? "Отпустить" : "Позвать", "b");
      b.disabled = !available;
    }
    node(
      panel,
      "Победи в игре дня, чтобы получить перо. В режиме «Кубок» за первую победу в каждом виде игры получишь кубок.",
      "p",
    );
    btn(panel, "Игра дня · " + scope.gameNames[m.target] + " →", () => gameDay(m.target), "pp-primary");
  }
  function iceHouse(t) {
    const art = node(panel, "", "div", "pi-lake");
    panorama(art);
    const c = art.querySelector("canvas").getContext("2d");
    rink(c, 200, 103, 1.04);
    if (t.opened) c.drawImage(sprite(me), 182, 60, 38, 46);
    node(panel, t.opened ? "Каток открыт" : "Общий каток", "h2");
    invitation(panel);
    if (t.opened) {
      node(
        panel,
        "Команда открыла ледовый слалом. Собирай звёзды и уворачивайся от конусов. Три промаха — конец заезда.",
        "p",
      );
      btn(panel, "Начать заезд", () => layer(4,2,".pp-primary"), "pp-primary");
      btn(panel, "Примерить коньки в комнате", () => rewardRoom(-10), "pp-link");
      return;
    }
    node(
      panel,
      "Готовим ледовый слалом к зимней ярмарке. Когда команда выполнит три условия, на катке начнутся заезды и все получат коньки.",
      "p",
    );
    const goals = [
      ["Подготовить лёд", "Закончите 100 партий в парке.", t.games, 100],
      ["Поставить бортики", "Выиграйте 30 партий в режиме «Кубок».", t.cups, 30],
      [
        "Открыть прокат",
        "Закройте 15 основных заявок Grinvich с идеальным возвратом в срок.",
        t.orders,
        15,
      ],
    ];
    for (const [name, rule, n, total] of goals) {
      const line = node(panel, "", "div", "pi-line");
      const copy = node(line, "");
      node(copy, name, "strong");
      node(copy, rule, "small");
      node(line, n >= total ? "Готово" : n + " / " + total, "b");
      bar(panel, n, total);
    }
    node(
      panel,
      "Каток строит вся команда. Четыре фонаря у катка показывают твой личный прогресс в сезоне.",
      "p",
    );
    btn(
      panel,
      t.games < 100 || t.cups < 30 ? "Выбрать игру на ярмарке" : "Вернуться в парк",
      () => {
        close();
        if (t.games < 100 || t.cups < 30) fairGuide();
      },
      "pp-primary",
    );
  }
  function show(n = 0) {
    if (!scope.mine) return;
    help.hidden=true;
    if(n===6) {
      firstGuide=true;
      if(nearPilot()) visitedRink=true;
    }
    railObserver?.disconnect();
    dlg.classList.toggle("battle", n === 0);
    dlg.classList.toggle("collection", n === 1 || n === 2);
    dlg.classList.toggle("flight", n >= 5 && n <= 7);
    dlg.dataset.view=String(n);
    dlg.classList.toggle("is-wheel", n===0 && wheelView);
    dlg.classList.toggle("postal", n===7);
    const caption=n===0 ? wheelView?"Колесо фортуны":"Зимний сезон" : surfaces[n] || "Письмо Деда Мороза";
    dlg.setAttribute("aria-label",caption);
    view = n;
    round++;
    keys.clear();
    press = null;
    if (!dlg.open) dlg.showModal();
    panel.replaceChildren();
    panel.scrollTop = 0;
    tabbar.replaceChildren();
    if(n!==7 && n!==5) barTitle(caption,scope.mine);
    if(n===8) return options();
    if(n===9) {
      node(panel,"Здесь появятся снимки из парка. Начни с задания Деда Мороза или прогуляйся до новой локации.","p");
      btn(panel,"К заданию дня",()=>dock.click(),"dx-action dx-main");
      return;
    }
    if (n === 5) return flight(scope.mine);
    if (n === 6) return winterQuest();
    if (n === 7) return welcomeLetter(scope.mine,location.hash==="#season" && !scope.mine.welcomed ? 1 : 0);
    const mine = scope.mine,
      t = scope.team;
    if (n === 0) {
      if (wheelView) {
        wheel(mine);
        return;
      }
      season(mine);
    } else if (n === 1) {
      parkBirds(mine);
    } else if (n === 2) {
      iceHouse(t);
    } else if (n === 3) {
      const who = scope.profiles[selected] || scope.profiles[guestNo];
      const profile = node(panel, "", "div", "pp-profile");
      const portrait = pictures.get(who.number);
      if (portrait) canvas(profile, 80, 96).drawImage(portrait, 0, 0);
      const info = node(profile, "");
      node(info, who.name, "h2");
      node(info, "Ур. " + who.level + " · " + (who.title || "Участник ярмарки"), "strong");
      if (who.gear?.length)
        node(info, "Надето · " + who.gear.map(id => scope.medals[id][0]).join(", "), "small");
      const fav = Math.max(...who.plays);
      node(
        panel,
        fav ? "Любимая игра · " + scope.gameNames[who.plays.indexOf(fav)] : "Первая партия ещё впереди",
        "p",
      );
      if (who.unlocked.length) {
        node(panel, "Коллекция", "h3");
        const strip = node(panel, "", "div", "pp-list");
        for (const j of who.unlocked) {
          const entry = node(strip, "");
          badge(entry, j);
          node(entry, scope.medals[j][0], "small");
        }
      }
      if (Object.keys(who.records).length) node(panel, "Рекорды", "h3");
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

    for (let j = -32; j <= 32; j += 2) {
      let w = 96 - Math.max(0, Math.abs(j) - 20) * 2;
      r(-w, j + 5, w * 2, 2, "#413c71");
      r(-w, j, w * 2, 2, j < -27 || j > 27 ? "#efcb80" : t.games >= 100 ? "#8fddf6" : "#ccd7f3");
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
    if (t.cups >= 30)
      for (let j = -78; j <= 78; j += 13) {
        r(j, -40, 4, 17, "#82435b");
        r(j, -42, 5, 4, "#ffbc69");
      }
    if (t.orders >= 15)
      for (let j of [-63, 63]) {
        r(j, -46, 3, 23, "#493452");
        r(j - 3, -48, 9, 10, "#ffed9e");
      }
    if (t.opened) {
      for (let j = -60; j <= 60; j += 12) r(j, -32, 4, 4, j % 24 ? "#ff8860" : "#ffed80");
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
    previousLayer=null;
    if (!scope.mine.welcomed && openedMonth!==scope.mine.month) return show(7);
    focusTier = 0;
    weeklyTab = false;

    wheelView = false;
    show(0);
  };
  return {
    sync,
    atPhoto, atCamera, shootCard,
    photoFinished(){
      uploading=false;
      if (dlg.open && view===0 && !wheelView) {
        const tasks=panel.querySelector(".bp-missions");
        if(tasks) missions(tasks,scope.mine);
      }
    },
    receipt,
    load,
    status,
    sprite,
    warn,
    wear,
    aviary() {
      wheelView = false;
      show(1);
    },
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
    mailTask(kind) {
      const m = scope.mine;
      if (!m) return "";
      const stop = scope.mailRoute.find((s, i) => s.game === kind && m.level >= s.level && !(m.postmarks & (1 << i)));
      return stop ? "Марка «" + stop.name + "». " + stop.task : "";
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
    frostWorld,
    atPilot() {
      if (nearPilot()) show(6);
      else warn("Подойди к Деду Морозу у катка.");
    },
    hit(x, y) {
      if (!scope.mine) return false;
      if ((airPoint && Math.abs(airPoint.x-x)<80*airPoint.size && Math.abs(airPoint.y-y)<31) || Math.hypot(x-X+34,y-Y)<27) {
        show(6);
        return true;
      }
      for (const [id, , u, v] of peers)
        if (Math.hypot(x - u, y - v + 20) < 23) {
          selected = scope.visitors[id];
          show(3);
          return true;
        }
      if (Math.abs(x - X) < 96 && Math.abs(y - Y) < 44) {
        show(2);
        return true;
      }
      return false;
    },
    key(e) {
      if (!dlg.open) return false;
      if (view === 6) {
        const d = ["ArrowLeft","ArrowUp","ArrowDown","ArrowRight"].indexOf(e.key);
        if (d >= 0 && signals.mine?.pattern.length) {
          e.preventDefault();
          if (!e.repeat) pushArrow(d);
        }
      }
      if (view === 4 && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) scope.steer(e.key === "ArrowLeft" ? -1 : 1);
      }
      return true;
    },
    sign() {
      plaque(ctx, X - xoff, Y - yoff - 35);
      if (!scope.mine) return;
      const lit = Math.floor(scope.mine.level / 5);
      ctx.save();
      if (scope.mine.auroraFinal) {
        ctx.fillStyle = "#59365a";
        ctx.fillRect(X - xoff - 1, Y - yoff - 57, 3, scope.team?.opened ? 28 : 10);
        beacon(ctx, X - xoff, Y - yoff - 59);
      }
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
    ice() {
      if (scope.team) rink(ctx, X - xoff, Y - yoff, 1);
    },
  };
})();
