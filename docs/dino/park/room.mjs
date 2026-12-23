import { Records } from "./records.mjs";
import { fileURLToPath } from "node:url";
import { Fair } from "./fair.mjs";
// One authoritative simulation for the whole process. Coordinates are park pixels.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
const nav = new Uint8Array(768 * 576);
let offset = 0,
  value = 0;
for (const n of JSON.parse(readFileSync(new URL("ground.json", import.meta.url), "utf8"))) {
  nav.fill(value, offset, offset + n);
  offset += n;
  value = 1 - value;
}
if (offset !== nav.length) throw Error("Incomplete park geometry");
const { hypot, round, abs, min, max, sin, cos } = Math;
const key = (x, y) => round(y / 4) * 768 + round(x / 4);
const free = (x, y) => x > 0 && y > 0 && x < 3072 && y < 2304 && nav[key(x, y)];
const gap = (a, b) => hypot(a.x - b.x, a.y - b.y),
  dt = 1 / 30;
const arenas = [
  [1536, 970],
  [1536, 450],
  [2032, 1132],
];
const limit = 12;
function spot(x, y, occupied = [], valid = () => true) {
  for (let r = 0; r < 310; r += 6)
    for (let k = 0; k < 24; k++) {
      let p = { x: round(x + r * cos(k * 2.4)), y: round(y + r * sin(k * 2.4)) };
      if (valid(p.x, p.y) && free(p.x, p.y) && occupied.every((q) => gap(p, q) > 38)) return p;
    }
  return { x: 1536, y: 1856 };
}
function fighter(id, skin, play) {
  return {
    id,
    skin,
    ...play,
    dx: 0,
    dy: 0,
    score: 0,
    guard: 0,
    chill: 0,
    ready: 0,
    dashAt: 0,
    dash: 0,
    until: 0,
    heading: 1,
  };
}
export class Park {
  fair = new Fair();
  players = new Map();
  round = 0;
  game = null;
  last = null;
  serial = 0;
  age = 0;
  ducks = [0, 0];
  add() {
    const id = ++this.serial;
    const p = {
      id,
      skin: (id - 1) % 10,
      ...spot(
        1536,
        1856,
        [],
        (x, y) =>
          y >= 1840 &&
          Math.hypot(x - 1444, y - 1940) > 56 &&
          [...this.players.values()].every((q) => Math.abs(x - q.x) > 44 || Math.abs(y - q.y) > 65),
      ),
      face: 1,
      emote: 0,
    };
    this.players.set(id, p);
    return p;
  }
  remove(id) {
    this.fair.leave(id);
    this.leave(id);
    this.players.delete(id);
  }
  leave(id) {
    const a = this.game;
    if (!a) return;
    const i = a.team.findIndex((f) => f.id === id);
    if (i < 0) return;
    const [lost] = a.team.splice(i, 1);
    a.balls = a.balls.filter((b) => b.from !== id);
    if (a.king === id) {
      a.king = 0;
      a.crown = { x: lost.x, y: lost.y };
    }
    if (!a.team.some((f) => f.id > 0)) {
      this.game = null;
      return;
    }
    this.fill();
  }
  start(p) {
    if (!this.game) {
      const n = this.round++ % arenas.length,
        [x, y] = arenas[n];
      this.game = {
        x,
        y,
        n,
        t: -3,
        king: 0,
        crown: spot(x, y + 74),
        team: [],
        balls: [],
        flakes: [],
        id: this.round,
        seq: 0,
      };
      this.last = null;
      this.prev = null;
    }
    const a = this.game;
    if (a.team.some((f) => f.id === p.id)) return;
    let bot = a.team.findIndex((f) => f.id < 0 && f.id !== a.king);
    if (bot < 0 && a.team.length >= 4) bot = a.team.findIndex((f) => f.id < 0);
    if (bot >= 0) {
      const [gone] = a.team.splice(bot, 1);
      if (gone.id === a.king) {
        a.king = 0;
        a.crown = { x: gone.x, y: gone.y };
      }
      a.balls = a.balls.filter((b) => b.from !== gone.id);
    }
    const slots = Array.from({ length: 24 }, (_, i) => ({
      x: a.x + round(175 * sin((i * Math.PI) / 12)),
      y: a.y + round(121 * cos((i * Math.PI) / 12)),
    }));
    const quality = (p) => Math.min(170, ...a.team.map((q) => gap(p, q))) - 0.27 * gap(p, a.crown);
    const best =
      slots.filter((p) => free(p.x, p.y)).sort((u, v) => quality(v) - quality(u))[0] || slots[0];
    const u = spot(best.x, best.y, a.team, (x, y) => this.inside(x, y));
    a.team.push(fighter(p.id, p.skin, u));
    this.fill();
  }
  fill() {
    const a = this.game;
    for (let j = 1; a.team.length < 4; j++) {
      if (a.team.some((f) => f.id === -j)) continue;
      let [u, v] = [
        [-137, 56],
        [137, 56],
        [34, -111],
        [0, 119],
      ][j - 1];
      let skin = ((j * 3 + a.n) % 9) + 1;
      while (a.team.some((f) => f.skin === skin)) skin = 1 + (skin % 9);
      a.team.push(
        fighter(
          -j,
          skin,
          spot(a.x + u, a.y + v, a.team, (x, y) => this.inside(x, y)),
        ),
      );
    }
  }
  input(p, m) {
    if (!m || typeof m !== "object" || !this.players.has(p.id)) return;
    // Cosmetic only. The demo never accepts account balances or rewards.
    if (m.op === "companion") {
      if (Number.isInteger(m.bird) && m.bird >= -1 && m.bird <= 2) p.bird = m.bird;
      return;
    }
    if (m.op === "join") {
      this.fair.leave(p.id);
      this.start(p);
      return;
    }
    if (m.op === "leave") {
      this.leave(p.id);
      return;
    }
    const f = this.game?.team.find((q) => q.id === p.id);
    const axis = (n) => (Number.isFinite(n) ? max(-1, min(1, n)) : 0);
    if (f) {
      if (m.op !== "pad") return;
      f.dx = axis(m.x);
      f.dy = axis(m.y);
      f.until = this.age + 0.55;
      if (this.game.t < 0) return;
      if (m.dash === true) this.dash(f);
      if (m.fire === true) this.shoot(f, axis(m.ax), axis(m.ay));
      return;
    }
    if (["sit", "stand", "again", "turn"].includes(m.op)) {
      this.fair.input(p, m);
      return;
    }
    if (m.op === "walk" && Number.isFinite(m.x) && Number.isFinite(m.y) && free(m.x, m.y)) {
      p.x = round(m.x);
      p.y = round(m.y);
      p.face = m.face < 0 ? -1 : 1;
      if (m.wave === true) p.emote = this.age + 1.8;
      if (m.call === 3 && hypot(p.x - 624, p.y - 1776) < 163) this.ducks[0] = this.age + 4.7;
      if (m.call === 21 && hypot(p.x - 256, p.y - 1984) < 163) this.ducks[1] = this.age + 4.7;
    }
  }
  dash(f) {
    const t = this.game.t;
    if (f.dashAt > t || f.chill > t) return;
    f.dashAt = t + 2.7;
    f.dash = t + 0.19;
    f.guard = max(f.guard, t + 0.21);
    f.ux = f.dx || (!f.dy ? f.heading : 0);
    f.uy = f.dy;
  }
  shoot(f, x, y) {
    const a = this.game,
      t = a.t;
    if (f.ready > t || f.chill > t || f.dash > t) return;
    if (hypot(x, y) < 0.01) {
      let target =
        a.team.find((q) => q.id === a.king && q !== f) ??
        a.team.filter((q) => q !== f).sort((u, v) => gap(u, f) - gap(v, f))[0];
      if (!target) return;
      let lead = min(0.36, gap(target, f) / 410) * (f.id < 0 ? 0.45 : 0.8);
      x = target.x - f.x + target.dx * lead * 95;
      y = target.y - f.y + target.dy * lead * 95;
    }
    let d = hypot(x, y) || 1;
    f.ready = t + (f.id < 0 ? 1.55 : 0.66);
    f.heading = x < 0 ? -1 : 1;
    a.balls.push({
      id: ++a.seq,
      x: f.x,
      y: f.y,
      dx: (x / d) * 323,
      dy: (y / d) * 323,
      from: f.id,
      born: t,
    });
  }
  // A flood from the current target guides all pursuers around solid cover.
  flood(g) {
    let { x, y } = this.game,
      src = key(g.x, g.y);
    const prev = (this.prev ??= new Int32Array(nav.length)),
      q = (this.queue ??= new Int32Array(nav.length));
    prev.fill(0, key(x - 240, y - 175), key(x + 240, y + 175));
    prev[src] = src;
    q[0] = src;
    for (let i = 0, n = 1; i < n; i++) {
      let u = q[i];
      for (let delta of [1, -1, 768, -768]) {
        let j = u + delta;
        if (prev[j] || !nav[j] || abs((j % 768) * 4 - x) > 208 || abs(((j / 768) | 0) * 4 - y) > 145)
          continue;
        prev[j] = u;
        q[n++] = j;
      }
    }
  }
  brain(f, goal) {
    const a = this.game,
      t = a.t,
      holding = f.id === a.king,
      nearest = a.team.filter((q) => q !== f).sort((u, v) => gap(f, u) - gap(f, v))[0];
    if (holding) {
      let best = -Infinity;
      for (let k = 0; k < 12; k++) {
        let dx = cos(k * 0.5236),
          dy = sin(k * 0.5236),
          x = f.x + dx * 35,
          y = f.y + dy * 35;
        if (!this.inside(x, y) || !free(x, y) || !free(f.x + dx * 16, f.y + dy * 16)) continue;
        let score = gap({ x, y }, nearest) - 0.12 * gap({ x, y }, a) + 6 * (dx * f.dx + dy * f.dy);
        if (score > best) {
          best = score;
          f.dx = dx;
          f.dy = dy;
        }
      }
    } else {
      let i = key(f.x, f.y),
        v = i;
      for (let n = 0; n < 4; n++) {
        let w = this.prev[v];
        if (!w || w === v) break;
        v = w;
      }
      let x = (v % 768) * 4 - f.x,
        y = ((v / 768) | 0) * 4 - f.y,
        d = hypot(x, y) || 1;
      f.dx = x / d;
      f.dy = y / d;
      if (a.king && gap(f, goal) < 89) {
        let dx = f.dx;
        f.dx = f.dy;
        f.dy = -dx;
      }
    }
    if (a.king && t > f.ready && gap(f, holding ? nearest : goal) < 228) {
      let r = holding ? nearest : goal;
      this.shoot(f, r.x - f.x + sin(t * 5 + f.id) * 18, r.y - f.y + cos(t * 4) * 19);
    }
  }
  inside(x, y) {
    const a = this.game;
    return abs(x - a.x) <= 208 && abs(y - a.y) <= 145;
  }
  step() {
    this.age += dt;
    this.fair.step(this.age);
    let a = this.game;
    if (!a) return;
    a.t += dt;
    let t = a.t;
    if (t < 0) return;
    let goal = a.team.find((f) => f.id === a.king) ?? a.crown;
    const think = !this.prev || this.prevGoal !== a.king || Math.floor(t / dt) % 5 === 0;
    if (think && a.team.some((f) => f.id < 0)) {
      this.flood(goal);
      this.prevGoal = a.king;
    }
    for (let f of a.team) {
      if (f.id < 0) {
        if (think) this.brain(f, goal);
      } else if (f.until < this.age) {
        f.dx = f.dy = 0;
      }
      let fast = t < f.dash,
        speed = fast ? 282 : f.id < 0 ? 76 : 109;
      let x = fast ? f.ux : f.dx,
        y = fast ? f.uy : f.dy;
      let k = (dt * speed) / max(1, hypot(x, y));
      if (f.chill > t) k *= 0.24;
      if (x) f.heading = x < 0 ? -1 : 1;
      const ok = (x, y) =>
        this.inside(x, y) &&
        free(x, y) &&
        a.team.every((q) => q === f || hypot(x - q.x, 1.3 * (y - q.y)) > 24);
      for (let j = 0; j < 5; j++) {
        if (ok(f.x + (x * k) / 5, f.y)) f.x += (x * k) / 5;
        if (ok(f.x, f.y + (y * k) / 5)) f.y += (y * k) / 5;
      }
      if (!a.king && gap(f, a.crown) < 23) {
        a.king = f.id;
        f.guard = t + 1;
      }
    }
    a.flakes = a.flakes.filter((e) => t - e.born < 0.32);
    a.balls = a.balls.filter((b) => {
      for (let i = 0; i < 6; i++) {
        b.x += (b.dx * dt) / 6;
        b.y += (b.dy * dt) / 6;
        const hit = a.team.find((f) => f.id !== b.from && hypot(f.x - b.x, (f.y - b.y) * 1.15) < 17);
        if (!free(b.x, b.y) || !this.inside(b.x, b.y) || hit || t - b.born > 1.35) {
          a.flakes.push({ x: b.x, y: b.y, born: t });
          if (hit && hit.guard <= t) {
            hit.chill = t + 0.32;
            hit.guard = t + 0.55;
            const thief = a.team.find((f) => f.id === b.from);
            if (thief && hit.id === a.king) {
              a.king = thief.id;
              thief.guard = t + 1.05;
            }
          }
          return false;
        }
      }
      return true;
    });
    const king = a.team.find((f) => f.id === a.king);
    if (king) king.score += dt;
    if (king?.score >= limit - 1e-6 || t >= 65) {
      const best = max(...a.team.map((f) => f.score));
      const winners = a.team.filter((f) => best - f.score < 1e-6);
      this.last = {
        id: a.id,
        winner: winners.length === 1 ? winners[0].id : null,
        team: a.team
          .map(({ id, score, skin }) => ({ id, score: round(score * 10) / 10, skin }))
          .sort(
            (a, b) =>
              b.score - a.score || Number(b.id === winners[0].id) - Number(a.id === winners[0].id),
          ),
      };
      this.game = null;
    }
  }
  state() {
    const a = this.game,
      t = a?.t ?? 0;
    return {
      fair: this.fair.state(),
      festival: this.fair.festival(),
      players: [...this.players.values()].map((p) => [
        p.id,
        p.skin,
        p.x,
        p.y,
        p.face,
        p.emote > this.age,
        p.bird ?? -1,
      ]),
      ducks: this.ducks.map((x) => max(0, x - this.age)),
      last: this.last,
      match: a
        ? {
            id: a.id,
            n: a.n,
            x: a.x,
            y: a.y,
            t,
            king: a.king,
            crown: a.crown,
            team: a.team.map((f) => ({
              id: f.id,
              skin: f.skin,
              x: round(f.x),
              y: round(f.y),
              face: f.heading,
              score: round(f.score * 10) / 10,
              safe: f.guard > t,
              ice: f.chill > t,
              fast: f.dash > t,
              shot: max(0, f.ready - t),
              dash: max(0, f.dashAt - t),
            })),
            balls: a.balls.map((b) => [round(b.x), round(b.y), t - b.born]),
            flakes: a.flakes.map((b) => [round(b.x), round(b.y), t - b.born]),
          }
        : null,
    };
  }
}

// This is a standalone preview, separate from the authenticated WowStorg service.
// No join codes, arbitrary room selectors, production credentials or external services.
export function serve(file) {
  const ranks = new Records(file);
  let version = 0;
  const park = new Park(),
    clients = new Map();
  park.fair.onScore = (t, age) => ranks.table(t, park.players, age);
  const html = readFileSync(new URL("tour.html", import.meta.url), "utf8").replace("/* TRIALS */", () =>
    ["trials", "duels"]
      .map((name) =>
        readFileSync(new URL("./" + name + ".mjs", import.meta.url), "utf8").replaceAll("export ", ""),
      )
      .join("\n"),
  );
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const end = (code = 204) => {
      res.writeHead(code);
      res.end();
    };
    if (req.method === "GET" && req.url === "/") {
      res.setHeader("Content-Type", "text/html;charset=utf-8");
      res.end(html);
      return;
    }
    if (req.headers["sec-fetch-site"] === "cross-site") return end(403);
    if (req.method === "GET" && req.url === "/events") {
      if (clients.size >= 32) return end(503);
      let token = randomUUID(),
        p = park.add();
      const [id, guest] = ranks.guest(req.headers.cookie);
      p.guest = guest;
      res.setHeader(
        "Set-Cookie",
        "parkGuest=" + id + "; HttpOnly; Max-Age=31536000; SameSite=Strict; Path=/",
      );
      res.writeHead(200, { "Content-Type": "text/event-stream", "X-Accel-Buffering": "no" });
      res.write(
        "retry: 1300\nevent: welcome\ndata: " +
          JSON.stringify({ token, guest, ranks: ranks.entries, id: p.id, ...park.state() }) +
          "\n\n",
      );
      clients.set(token, { res, p });
      res.once("close", () => {
        clients.delete(token);
        park.remove(p.id);
      });
      return;
    }
    if (req.url === "/play" && req.method === "POST") {
      if (
        req.headers.origin !== "http://" + req.headers.host &&
        req.headers.origin !== "https://" + req.headers.host
      )
        return end(403);
      let c = clients.get(req.headers["x-park-player"]);
      if (!c) return end(401);
      if (req.headers["content-type"] !== "application/json") return end(415);
      try {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 24000) return end(413);
        }
        const m = JSON.parse(body);
        if (m.op === "soloStart" || m.op === "soloFinish") ranks.trial(c.p, m);
        else {
          if (body.length > 512) return end(413);
          park.input(c.p, m);
        }
        return end();
      } catch {
        return end(400);
      }
    }
    end(404);
  });
  let tick = 0,
    previous = performance.now(),
    pending = 0;
  let timer = setInterval(() => {
    const now = performance.now(),
      elapsed = (now - previous) / 1000;
    previous = now;
    if (!clients.size) {
      pending = 0;
      return;
    }
    // Timer intervals drift on some hosts. Keep physics fixed at 30 Hz, and bound catch-up after sleep.
    pending += min(elapsed, 0.5);
    let publish = false;
    while (pending >= dt) {
      park.step();
      pending -= dt;
      tick++;
      if (tick % (park.game || park.fair.tables.size ? 2 : 3) === 0) publish = true;
    }
    if (!publish) return;
    const update = version === ranks.version ? {} : { ranks: ranks.entries };
    version = ranks.version;
    const event = "data: " + JSON.stringify({ ...park.state(), ...update }) + "\n\n";
    for (let { res } of clients.values()) {
      if (res.writableLength > 256 * 1024) res.destroy();
      else res.write(event);
    }
  }, 1000 / 30);
  server.once("close", () => {
    clearInterval(timer);
    ranks.flush();
  });
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] || 4176),
    host = process.argv.includes("--lan") ? "0.0.0.0" : "127.0.0.1";
  serve(fileURLToPath(new URL("records.json", import.meta.url))).listen(port, host, () =>
    console.log("Dino Park   http://127.0.0.1:" + port),
  );
}
