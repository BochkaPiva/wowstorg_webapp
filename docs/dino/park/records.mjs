import { fairKey } from "./duels.mjs";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { randomUUID } from "node:crypto";
import {
  trials,
  trialState,
  pull,
  stroke,
  beat,
  courseKey,
  courseDay,
  courseSeed,
  ropeTime,
  golfHz,
} from "./trials.mjs";

export class Records {
  entries = {};
  guests = new Map();
  version = 0;
  constructor(file) {
    this.file = file;
    if (file)
      try {
        const raw = JSON.parse(readFileSync(file, "utf8"));
        this.entries = raw.entries;
        this.guests = new Map(raw.guests);
      } catch (err) {
        if (err.code !== "ENOENT") throw err;
      }
  }
  guest(cookie) {
    const id = cookie?.match(/(?:^|; *)parkGuest=([0-9a-f-]{36})(?:;|$)/)?.[1];
    if (this.guests.has(id)) return [id, this.guests.get(id)];
    const key = randomUUID(),
      num = this.guests.size + 1;
    this.guests.set(key, num);
    return [key, num];
  }
  save(kind, num, value) {
    if (!num || !Number.isSafeInteger(value) || value <= 0) return;
    const direction = /^(rope|golf|four|pucks)/.test(kind) ? 1 : -1;
    const list = (this.entries[kind] ??= []);
    const prev = list.find((e) => e[0] === num);
    if (prev && (prev[1] - value) * direction <= 0) return;
    if (prev) prev[1] = value;
    else list.push([num, value]);
    list.sort((a, b) => (a[1] - b[1]) * direction || a[0] - b[0]);
    this.version++;
    if (this.file && !this.pending) {
      this.pending = setTimeout(() => this.flush(), 300);
    }
  }
  flush() {
    if (!this.pending) return;
    clearTimeout(this.pending);
    this.pending = null;
    try {
      const tmp = this.file + ".tmp";
      writeFileSync(tmp, JSON.stringify({ entries: this.entries, guests: [...this.guests] }));
      renameSync(tmp, this.file);
    } catch (e) {
      console.warn("Рекорды только в памяти", e.message);
    }
  }
  table(t, players, age) {
    const kind = fairKey(t.kind, t.cup);
    const record = (id, v) => this.save(kind, players.get(id)?.guest, v);
    if (t.kind === "stack") {
      if (t.drop && !t.drop.slip && t.heightRecorded !== t.blocks.length) {
        t.heightRecorded = t.blocks.length;
        for (const id of t.players) if (t.builders.includes(id)) record(id, t.blocks.length - 1);
      }
      return;
    }
    if (!t.done || t.scored) return;
    t.scored = true;
    if (t.kind === "four" && t.winner > 0)
      record(t.winner, t.cells.filter((c) => c === 1 + t.players.indexOf(t.winner)).length);
    if (t.kind === "pucks" && t.winner > 0) record(t.winner, Math.round((age - t.begin) * 1000));
    if (t.frame) t.players.forEach((id, i) => record(id, t.frame[i]));
  }
  // Re-simulate input instead of accepting submitted scores. Wall time bounds the replay.
  trial(p, m, now = performance.now()) {
    if (typeof m.kind !== "string" || !Object.hasOwn(trials, m.kind)) return;
    const [x, y] = trials[m.kind];
    if (Math.hypot(x - p.x, y - p.y) > 167) return;
    if (m.op === "soloStart") {
      const day = m.day ?? 0,
        seed = m.seed ?? 0;
      if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isInteger(day)) return;
      if (day !== 0 && (day !== courseDay() || seed !== courseSeed(m.kind, day))) return;
      p.attempt = { kind: m.kind, start: now, seed, day };
      return;
    }
    if (m.op !== "soloFinish") return;
    const run = p.attempt;
    if (!run || run.kind !== m.kind) return;
    p.attempt = null;
    if (!Array.isArray(m.log) || !m.log.length || m.log.length > 1000) return;
    const a = trialState(m.kind, run.seed);
    let last = -1,
      ready = 0;
    for (const row of m.log) {
      if (!Array.isArray(row) || row.length !== (m.kind === "golf" ? 3 : 2) ||
          !row.every(Number.isSafeInteger) || a.done) return;
      const [ms, u, v] = row;
      if (ms === undefined || ms < last || ms < ready || ms > now - run.start + 600) return;
      last = ms;
      if (m.kind === "rope") {
        if (a.reset) {
          a.x = a.y = 0;
          a.reset = false;
        }
        if (!pull(a, u)) return;
        ready = ms + (a.reset ? 640 : 125);
      } else if (m.kind === "golf") {
        const frames = stroke(a, u, v);
        if (!frames) return;
        ready = ms + Math.floor((frames.length * 1000) / golfHz);
      } else {
        if (u < 0 || u > 3 || u === undefined) return;
        beat(a, ms, u);
      }
    }
    if (m.kind === "stage") {
      const end = a.notes.at(-1).time;
      if (now - run.start < end - 500 || last > end + 600 || a.hits < 3) return;
      this.save("stage", p.guest, a.score);
      return {
        score: a.score,
        win: a.hits >= 70 && a.score >= 8500,
        clean: a.hits === a.notes.length && m.log.length === a.notes.length,
        key: "stage",
      };
    } else if (a.done && ready <= now - run.start + 600) {
      const key = courseKey(m.kind, run.day),
        score = m.kind === "rope" ? ropeTime(a, last) : a.shots;
      this.save(key, p.guest, score);
      return { key, score, win: true, clean: a.falls === 0 };
    }
  }
}
