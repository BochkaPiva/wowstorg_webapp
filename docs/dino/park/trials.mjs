// Same deterministic courses on the server and in the browser. Coordinates are canvas pixels.
export const trials = {
  rope: [1045, 1240],
  golf: [2082, 950],
  stage: [1536, 320],
};
export const holes = [
  [0, 2],
  [3, 2],
  [-2, 3],
  [2, 4],
  [-3, 5],
  [0, 5],
  [3, 6],
  [-1, 7],
  [1, 8],
  [-3, 9],
  [0, 10],
  [2, 10],
  [-2, 11],
  [3, 12],
  [-1, 13],
  [1, 13],
];
export function pull(a, d) {
  if (!Number.isInteger(d) || d < 0 || d > 3 || a.done) return;
  // Left and right raise one end of the cradle. Both together lift vertically.
  const x = a.x + [-1, 0, 1, 0][d],
    y = a.y + (d === 3 ? -1 : 1);
  if (Math.abs(x) > 3 || y < 0 || y > 14) return;
  a.x = x;
  a.y = y;
  if (holes.some(([u, v]) => x === u && y === v)) {
    a.falls++;
    a.reset = true;
  } else if (!x && y === 14) a.done = true;
  return true;
}
export const rails = [
  [84, 148, 67, 6],
  [138, 98, 66, 6],
];
// Mini golf, fixed substeps, rail contacts and a speed-sensitive cup.
export function stroke(a, dx, dy) {
  if (
    Math.abs(dx) > 64 ||
    Math.abs(dy) > 64 ||
    !Number.isFinite(dx) ||
    !Number.isFinite(dy) ||
    Math.hypot(dx, dy) < 2 ||
    a.done
  )
    return;
  const n = Math.max(1, Math.hypot(dx, dy) / 64);
  let vx = (dx / n) * 6,
    vy = (dy / n) * 6,
    frames = [];
  a.shots++;
  const segments = [
    [88, 46, 120, 20],
    [168, 20, 200, 46],
  ];
  for (let i = 0; i < 480; i++) {
    a.x += vx / 120;
    a.y += vy / 120;
    function rebound(x, y) {
      let u = a.x - x,
        v = a.y - y,
        len = Math.hypot(u, v);
      if (len >= 3.5 || !len) return;
      u /= len;
      v /= len;
      a.x = x + u * 3.5;
      a.y = y + v * 3.5;
      let dot = vx * u + vy * v;
      if (dot < 0) {
        vx -= 1.77 * dot * u;
        vy -= 1.77 * dot * v;
      }
    }
    for (let [x, y, w, h] of rails)
      rebound(Math.max(x, Math.min(x + w, a.x)), Math.max(y, Math.min(y + h, a.y)));
    for (let [x, y, X, Y] of segments) {
      let u = X - x,
        v = Y - y,
        q = Math.max(0, Math.min(1, ((a.x - x) * u + (a.y - y) * v) / (u * u + v * v)));
      rebound(x + q * u, y + q * v);
    }
    if (a.x < 88 || a.x > 200) {
      a.x = Math.max(88, Math.min(200, a.x));
      vx *= -0.8;
    }
    if (a.y < 20 || a.y > 201) {
      a.y = Math.max(20, Math.min(201, a.y));
      vy *= -0.8;
    }
    const dist = Math.hypot(a.x - 144, a.y - 37);
    if (dist < 7 && Math.hypot(vx, vy) < 185) {
      a.x = 144;
      a.y = 37;
      a.done = true;
    }
    frames.push([a.x, a.y]);
    if (a.done || Math.hypot(vx, vy) < 3) break;
    vx *= 0.984;
    vy *= 0.984;
  }
  return frames;
}
export function scoreSheet() {
  const notes = [];
  let time = 1800;
  // Four sixteen-beat phrases. Introduce offbeats, then two-note chords.
  const phrase = [
    [0, 1, 2, 3, 2, 1, 0, 2],
    [3, 1, 0, 2, 1, 2, 3, 0],
    [0, 2, 3, 1, 2, 0, 1, 3],
    [3, 2, 0, 1, 0, 3, 1, 2],
  ];
  for (let section = 0; section < 4; section++) {
    const beat = [590, 515, 465, 420][section];
    for (let j = 0; j < 16; j++) {
      const lane = phrase[section][j % 8] ^ (j >= 8 ? 3 : 0);
      notes.push({ lane, time, section, pulse: j });
      if (section >= 2 && j % 4 === 3) notes.push({ lane: lane ^ 2, time, section });
      if ((section > 0 && j % 4 === 1) || (section === 3 && j % 4 === 2))
        notes.push({ lane: lane ^ 1, time: time + Math.round(beat / 2), section });
      time += beat;
    }
  }
  return notes;
}
export function trialState(kind) {
  if (kind === "stage") return { notes: scoreSheet(), hits: 0, perfect: 0, combo: 0, best: 0, score: 0 };
  if (kind === "rope") return { x: 0, y: 0, falls: 0 };
  return { x: 144, y: 185, shots: 0 };
}
export function beat(a, ms, lane) {
  for (const n of a.notes)
    if (!n.result && ms > n.time + 130) {
      n.result = -1;
      a.combo = 0;
    }
  if (lane === undefined) return;
  const n = a.notes.find((n) => n.lane === lane && !n.result && Math.abs(ms - n.time) <= 130);
  if (!n) {
    a.combo = 0;
    a.score = Math.max(0, a.score - 90);
    return -1;
  }
  n.result = Math.abs(ms - n.time) <= 58 ? 2 : 1;
  a.hits++;
  if (n.result === 2) a.perfect++;
  a.best = Math.max(a.best, ++a.combo);
  a.score += (n.result === 2 ? 150 : 80) + Math.min(20, a.combo) * 3;
  return n.result;
}
