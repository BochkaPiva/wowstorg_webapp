// Shared by the fair server and its pixel renderer. No client-supplied scores or landing positions.
export function fairKey(kind, cup) {
  return kind + (kind === "rings" || kind === "bolas" ? "V2" : "") + (cup ? "Cup" : "");
}

// Each peg stores bottom then top. One interception per player, including in the cup.
export function ringField(cup, random = Math.random) {
  const values = [3, 1, 2, 1, 3, 2, 2, 1];
  if (cup)
    for (let i = 7; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
  return { values, pegs: values.map(() => []), steals: [1, 1] };
}
export function ringScores(field) {
  const frame = [0, 0];
  field.pegs.forEach((stack, i) => {
    const owner = stack.at(-1);
    if (owner !== undefined)
      frame[owner] += field.values[i] + (field.pegs[(i + 1) % 8].at(-1) === owner ? 2 : 0);
  });
  return frame;
}
export function placeRing(field, i, side) {
  if (!Number.isInteger(i) || i < 0 || i > 7) return null;
  const stack = field.pegs[i],
    steal = stack.length === 1 && stack[0] !== side;
  if (stack.length === 2 || (steal && !field.steals[side])) return null;
  const pegs = field.pegs.slice(),
    steals = field.steals.slice();
  pegs[i] = [...stack, side];
  if (steal) steals[side]--;
  return { values: field.values, pegs, steals };
}

// One time base for the moving sight and the authoritative landing. A costlier
// target is a narrower opening. Changing targets never resets the swing.
export function ringWindow(t, peg) {
  return (t.cup ? 0.46 : 0.59) - (t.field.values[peg] - 1) * 0.045;
}
export function ringSweep(t) {
  return t.cup ? 2.12 : 1.74;
}
export function ringDrift(t, at) {
  const phase = (at - t.lock) * ringSweep(t);
  return Math.cos(phase) * (t.step % 2 ? -1 : 1);
}
export function castRing(t, peg, at, side) {
  const next = placeRing(t.field, peg, side);
  if (!next || !Number.isFinite(at) || at < t.lock) return null;
  const drift = ringDrift(t, at);
  const hit = Math.abs(drift) <= ringWindow(t, peg);
  return { drift, hit, field: hit ? next : t.field };
}

// Vertical position of the ladder at contact, not at release.
export const flightTime = 0.68;
export function barY(t, rung, at) {
  return 58 + 45 * rung + (t.cup ? 10 * Math.sin((at - t.begin) * 2.6 + t.offset) : 0);
}
export function bolaLaunch(t, at) {
  const pair = Math.floor(t.step / 2);
  const phase = t.offset + pair * 2.4 + (at - t.lock) * (t.cup ? 2.35 + pair * 0.24 : 1.8 + pair * 0.13);
  return {
    phase,
    x: 81 + 10 * Math.sin(phase),
    y: 155 + 10 * Math.cos(phase),
    target: 103 - 73 * Math.sin(phase),
  };
}
export function bolaPose(shot, f) {
  const angle = shot.phase + Math.PI * (0.5 + 4 * f);
  return {
    x: shot.x + (218 - shot.x) * f,
    y: shot.y + (shot.target - shot.y) * f - 156 * f * (1 - f),
    dx: 16 * Math.cos(angle),
    dy: 16 * Math.sin(angle),
  };
}
export function castBola(t, at, side) {
  const shot = bolaLaunch(t, at),
    { dy } = bolaPose(shot, 1);
  const bar = Math.max(0, Math.min(2, Math.round((shot.target - barY(t, 0, at + flightTime)) / 45)));
  const gap = shot.target - barY(t, bar, at + flightTime);
  const hit = Math.abs(gap) <= Math.abs(dy) - 1;
  const perfect = hit && Math.abs(gap) <= 4;
  const prior = t.masks[side],
    mask = hit ? prior | (1 << bar) : prior;
  const set = mask === 7 && prior !== 7;
  return {
    ...shot,
    before: prior,
    bar: hit ? bar : -1,
    gap,
    mask,
    set,
    perfect,
    value: hit ? 3 - bar + Number(perfect) + (set ? 5 : 0) : 0,
  };
}
export function blockX(t, time) {
  const { min, max, round } = Math;
  let phase = max(0, time - t.lock) * (1.32 + min(1.28, 0.068 * t.blocks.length));
  if (t.blocks.length > 8) phase += 0.04 * Math.sin(phase * 2 + t.blocks.length * 0.6);
  if (t.cup) phase = phase * 1.11 + 0.05 * Math.sin(phase * 2 + t.blocks.length);
  // Reduce speed near the centre so a 30 Hz display samples the precision window.
  const u = Math.cos(phase);
  return (t.blocks.length % 2 ? -1 : 1) * round(68 * u * (0.75 + 0.25 * u * u));
}
// Each contact must support the centre of mass of all cubes above it.
export function unstableJoint(blocks) {
  const { max, min } = Math;
  let sum = 0,
    mass = 0;
  for (let index = blocks.length - 1; index > 0; index--) {
    const [x, size, weight = 1] = blocks[index];
    const [below, width] = blocks[index - 1];
    mass += weight;
    sum += x * weight;
    const centre = sum / mass;
    const left = max(x - size / 2, below - width / 2);
    const right = min(x + size / 2, below + width / 2);
    if (left >= right) return { index, dir: x < below ? -1 : 1, pivot: x, miss: true };
    if (centre <= left || centre >= right)
      return { index, dir: centre <= left ? -1 : 1, pivot: centre <= left ? left : right };
  }
  return null;
}
export function landingAt(t, time) {
  const x = blockX(t, time),
    centre = t.blocks.at(-1)[0],
    aim = x + (t.drift || 0);
  const perfect = Math.abs(aim - centre) <= (t.cup ? 3 : Math.max(3, 5 - t.blocks.length * 0.12));
  const landing = perfect ? centre : aim;
  const weight = t.cup && t.blocks.length % 4 === 0 ? 2 : 1;
  const candidate = [...t.blocks, [landing, 36, weight]];
  return { x, landing, perfect, candidate, slip: unstableJoint(candidate) };
}

// The client previews a move on an isolated copy. Only Fair commits it, rolls
// the next random conditions and records results. A server tick has 4 substeps.
export const tableRules = (() => {
  const { abs, hypot, round, min, max } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));
  function line(cells, at) {
    const x = at % 7,
      y = Math.floor(at / 7);
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ]) {
      const row = [at];
      for (const sign of [-1, 1])
        for (let k = 1; k <= 3; k++) {
          let i = x + sign * dx * k,
            j = y + sign * dy * k;
          if (i < 0 || i > 6 || j < 0 || j > 5 || cells[j * 7 + i] !== cells[at]) break;
          row.push(j * 7 + i);
        }
      if (row.length >= 4) return row;
    }
  }
  function slot(cells, x) {
    for (let j = x + 35; j >= 0; j -= 7) if (!cells[j]) return j;
    return -1;
  }
  function random(t) {
    if (!t.local) return Math.random();
    t.local.seed = (Math.imul(t.local.seed, 1664525) + 1013904223) >>> 0;
    return t.local.seed / 4294967296;
  }
  function newWind(t) {
    return (random(t) - 0.5) * (t.cup ? 0.75 : 0.42);
  }
  function opening(t, now) {
    return t.cup ? 144 + round(39 * Math.sin((now - t.begin) * 1.65)) : 144;
  }
  function settle(t, winner, message) {
    t.done = true;
    t.winner = winner;
    t.message = message;
  }
  function play(t, m, now, side, preview = false) {
    if (t.kind === "four") {
      if (!Number.isInteger(m.col) || m.col < 0 || m.col > 6) return;
      const k = slot(t.cells, m.col);
      if (k < 0) return;
      t.at = k;
      t.cells[k] = 1 + side;
      t.line = line(t.cells, k) || [];
      if (t.line.length) settle(t, t.players[side], "Четыре фишки в ряд!");
      else if (t.cells.every(Boolean)) settle(t, 0, "Ничья");
      t.lock = now + 0.45;
    } else if (t.kind === "rings") {
      if (t.over || m.release !== true || !Number.isFinite(m.seen)) return;
      const at = clamp(m.seen, max(t.lock, now - 0.22), now);
      const cast = castRing(t, m.peg, at, side);
      if (!cast) return;
      t.lastRing = { side, peg: m.peg, time: now, drift: cast.drift, hit: cast.hit };
      t.field = cast.field;
      t.frame = ringScores(t.field);
      t.lock = now + 1.08;
      if (t.step === 9) t.over = now + 1.55;
    } else if (t.kind === "bolas") {
      if (t.over || m.release !== true) return;
      const at = Number.isFinite(m.seen) ? clamp(m.seen, max(t.lock, now - 0.18), now) : now;
      const shot = castBola(t, at, side);
      t.shot = { ...shot, side, time: at };
      t.frame[side] += shot.value;
      t.masks[side] = shot.mask;
      t.lock = at + 1.38;
      if (t.step === 9) t.over = at + 1.9;
    } else if (t.kind === "bags") {
      if (t.over || !Number.isFinite(m.angle) || !Number.isFinite(m.power)) return;
      let x = 144 + clamp(m.angle, -1, 1) * 85 + t.wind * 85,
        y = 183 - clamp(m.power, 0, 1) * 169;
      let v =
        hypot((x - 144) / 14, (y - 57) / 9) <= 1
          ? 3
          : y >= 29 && y <= 130 && abs(x - 144) <= 43 + (y - 29) * 0.19
            ? 1
            : 0;
      let special = false;
      if (t.cup) {
        special =
          !t.bags.some((b) => b.side === side && b.special) && (m.double === true || t.throws >= 6);
        if (special) v *= 2;
      }
      t.frame[side] += v;
      t.bags.push({ x: round(x), y: round(y), v, side, time: now, special });
      if (!preview) t.wind = newWind(t);
      t.lock = now + 1.12;
      t.throws++;
      if (t.throws === 8) t.over = now + 1.95;
    } else if (t.kind === "stack") {
      // The client samples a buffered frame. Never silently move a delayed drop to another position.
      if (Number.isFinite(m.seen) && m.seen < now - 0.9) return;
      const at = Number.isFinite(m.seen) ? clamp(m.seen, t.lock, now) : now;
      const { x, landing, perfect, candidate, slip } = landingAt(t, at);
      t.drop = { x, landing, perfect, at: now, slip };
      if (slip) settle(t, 0, slip.index === t.blocks.length ? "Кубик не удержался" : "Башня перевесила");
      else {
        t.blocks = candidate;
        if (!t.builders.includes(t.players[side])) t.builders.push(t.players[side]);
        if (t.cup && !preview) t.drift = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.floor(Math.random() * 11));
        if (t.blocks.length === 13) t.message = "12 этажей! Продолжайте строить.";
      }
      t.lock = now + 0.61;
    } else {
      if (!Number.isInteger(m.index)) return;
      const p = t.pucks[m.index],
        sign = side === 0 ? 1 : -1;
      if (
        !p ||
        sign * (p.y - 110) < 1 ||
        !Number.isFinite(m.angle) ||
        !Number.isFinite(m.power) ||
        now < t.cool[side]
      )
        return;
      const slope = clamp(m.angle, -2.35, 2.35);
      // Keep diagonal shots from gaining unlimited speed.
      const speed = (235 + clamp(m.power, 0, 1) * 205) * Math.min(1, Math.SQRT2 / Math.hypot(slope, 1));
      p.dx = slope * speed;
      p.dy = -speed * sign;
      (t.shots ??= [0, 0])[side]++;
      // Keep the bot's original cadence. For a person only suppress duplicate
      // releases in the same server frame, not the next deliberate flick.
      t.cool[side] = now + (t.players[side] === -1 ? .22 : 1 / 30);
    }
    t.activity = now;
    t.step++;
    t.turn = (t.turn + 1) % t.players.length;
  }
  function slide(t, age, steps = 4) {
    const ps = t.pucks;
    for (let n = 0; n < steps; n++) {
      for (let p of ps) {
        let old = p.y;
        p.x += p.dx / 120;
        p.y += p.dy / 120;
        p.dx *= 0.982;
        p.dy *= 0.982;
        if (p.x < 16 || p.x > 272) {
          p.dx *= -0.78;
          p.x = clamp(p.x, 16, 272);
        }
        if (p.y < 16 || p.y > 204) {
          p.dy *= -0.78;
          p.y = clamp(p.y, 16, 204);
        }
        // Resolve the round puck against the two ends of the actual 42px gate.
        // A rectangular exclusion zone also blocked clean diagonal shots.
        const gate = opening(t, age);
        const dx = p.x < gate ? max(0, p.x - gate + 21) : min(0, p.x - gate - 21);
        const dy = p.y - clamp(p.y, 106, 114);
        const distance = hypot(dx, dy);
        if (distance < 7.5) {
          const nx = distance ? dx / distance : 0;
          const ny = distance ? dy / distance : old < 110 ? -1 : 1;
          p.x += nx * (7.5 - distance);
          p.y += ny * (7.5 - distance);
          const approach = p.dx * nx + p.dy * ny;
          if (approach < 0) {
            p.dx -= 1.75 * approach * nx;
            p.dy -= 1.75 * approach * ny;
          }
        }
      }
      for (let i = 0; i < ps.length; i++)
        for (let j = i + 1; j < ps.length; j++) {
          const p = ps[i],
            q = ps[j],
            d = hypot(q.x - p.x, q.y - p.y);
          if (!d || d >= 15) continue;
          const x = (q.x - p.x) / d,
            y = (q.y - p.y) / d,
            f = max(0, (p.dx - q.dx) * x + (p.dy - q.dy) * y) * 0.88;
          p.dx -= x * f;
          p.dy -= y * f;
          q.dx += x * f;
          q.dy += y * f;
          p.x -= (x * (15 - d)) / 2;
          p.y -= (y * (15 - d)) / 2;
          q.x += (x * (15 - d)) / 2;
          q.y += (y * (15 - d)) / 2;
        }
    }
    if (ps.every((p) => p.y < 110)) settle(t, t.players[0], "На нижнем поле пусто!");
    if (ps.every((p) => p.y > 110)) settle(t, t.players[1], "На верхнем поле пусто!");
  }
  return { line, slot, random, newWind, opening, settle, play, slide };
})();


// Run the same bot, collisions and end conditions on both sides. The server
// owns the seed. A saved checkpoint contains the next random state and bot plan.
export const fairEngine = (() => {
  const { abs, max } = Math;
  const { line, slot, play, settle, opening, slide } = tableRules;
  const random = tableRules.random;
  function choose(cells, random) {
    // Prefer a winning drop, a mandatory block and then safe central lanes.
    const order = [3, 2, 4, 1, 5, 0, 6].filter((x) => slot(cells, x) >= 0);
    const win = (color, col) => {
      let k = slot(cells, col);
      if (k < 0) return false;
      cells[k] = color;
      let yes = line(cells, k);
      cells[k] = 0;
      return !!yes;
    };
    for (let c of [2, 1]) for (let i of order) if (win(c, i)) return i;
    let choice = order[0],
      best = -Infinity;
    for (let i of order) {
      const n = slot(cells, i);
      cells[n] = 2;
      const score =
        order.filter((x) => win(2, x)).length * 4 -
        (order.some((x) => win(1, x)) ? 50 : 0) -
        abs(i - 3) +
        random() * 2;
      cells[n] = 0;
      if (score > best) {
        choice = i;
        best = score;
      }
    }
    return choice;
  }
  // The difficult opponent searches alternating drops. Ice blocks are neutral.
  const lanes = [3, 2, 4, 1, 5, 0, 6];
  const windows = [];
  for (let i = 0; i < 42; i++)
    for (const d of [1, 7, 6, 8]) {
      if (i + d * 3 >= 42 || (d === 6 && i % 7 < 3) || ((d === 1 || d === 8) && i % 7 > 3)) continue;
      windows.push([i, i + d, i + 2 * d, i + 3 * d]);
    }
  function evaluate(cells) {
    let total = 0;
    for (const group of windows) {
      let us = 0,
        them = 0;
      for (const i of group) {
        if (cells[i] === 3) {
          us = them = 1;
          break;
        }
        if (cells[i] === 1) them++;
        if (cells[i] === 2) us++;
      }
      if (!them) total += [0, 1, 7, 32][us];
      if (!us) total -= [0, 1, 7, 32][them];
    }
    return total;
  }
  function cupMove(cells) {
    let chosen = -1;
    function search(depth, sign, alpha, beta) {
      if (!depth) return sign * evaluate(cells);
      let best = -Infinity;
      for (const col of lanes) {
        const at = slot(cells, col);
        if (at < 0) continue;
        cells[at] = sign === 1 ? 2 : 1;
        const value = line(cells, at) ? 10000 + depth : -search(depth - 1, -sign, -beta, -alpha);
        cells[at] = 0;
        if (value > best) {
          best = value;
          if (depth === 5) chosen = col;
        }
        alpha = max(alpha, best);
        if (alpha >= beta) break;
      }
      return best === -Infinity ? 0 : best;
    }
    search(5, 1, -Infinity, Infinity);
    return chosen;
  }
  function botThrow(t) {
    if (!t.cup)
      return {
        angle: -t.wind + (random(t) - 0.5) * 0.6,
        power: 0.72 + (random(t) - 0.5) * 0.42,
      };
    const y = 57;
    return {
      angle: -t.wind + (random(t) - 0.5) * 0.32,
      power: (183 - y) / 169 + (random(t) - 0.5) * 0.18,
      double: abs(t.wind) < 0.13,
    };
  }
  // Negamax prefers preserving the single steal until it can break a chain.
  function ringBot(t, random = Math.random) {
    function choices(field, side, depth, alpha, beta) {
      const scores = ringScores(field);
      if (!depth)
        return scores[side] - scores[1 - side] + 0.85 * (field.steals[side] - field.steals[1 - side]);
      for (let i = 0; i < 8; i++) {
        const next = placeRing(field, i, side);
        if (!next) continue;
        alpha = Math.max(alpha, -choices(next, 1 - side, depth - 1, -beta, -alpha));
        if (alpha >= beta) break;
      }
      return alpha;
    }
    let best = -Infinity,
      peg;
    for (let i = 0; i < 8; i++) {
      const next = placeRing(t.field, i, t.turn);
      if (!next) continue;
      const v =
        -choices(next, 1 - t.turn, Math.min(9 - t.step, t.cup ? 4 : 2), -Infinity, Infinity) +
        random() * (t.cup ? 2.2 : 4.5);
      if (v > best) {
        peg = i;
        best = v;
      }
    }
    return peg;
  }
  function botRing(t, now) {
    if (t.botPlan?.step !== t.step || t.botPlan.round !== t.round) {
      // Aim for the first pass through the centre with a small timing error.
      const at = t.lock + Math.PI / (2 * ringSweep(t));
      const error = (random(t) - 0.5) * (t.cup ? 0.48 : 0.88);
      t.botPlan = { step:t.step, round:t.round, at:at + error, peg:ringBot(t, () => random(t)) };
    }
    if (now >= t.botPlan.at)
      play(t, { peg:t.botPlan.peg, release:true, seen:now }, now, 1);
  }
  function botCast(t, now) {
    let plan = t.botPlan;
    if (!plan || plan.round !== t.round || plan.step !== t.step) {
      let best = -Infinity;
      plan = { step: t.step, round: t.round, at: now };
      for (let dt = 0; dt < 3.6; dt += 0.025) {
        const shot = castBola(t, now + dt, 1);
        const fresh = shot.bar >= 0 && !(t.masks[1] & (1 << shot.bar));
        const v = shot.value + (fresh ? 2.5 : 0) - dt * 0.31 + random(t) * 0.45;
        if (v > best) {
          best = v;
          plan.at = now + dt;
        }
      }
      plan.at += (random(t) - 0.5) * (t.cup ? 0.21 : 0.39);
      t.botPlan = plan;
    }
    if (now >= plan.at) play(t, { release: true }, now, 1);
  }
  function advance(t, age, steps = 4) {
    const kind = t.kind;
    if (kind === "pucks") {
      slide(t, age, steps);
      if (!t.done && age >= t.deadline) {
        const bottom = t.pucks.filter((p) => p.y > 110).length,
          top = t.pucks.filter((p) => p.y < 110).length;
        settle(
          t,
          bottom === top ? 0 : t.players[bottom < top ? 0 : 1],
          "Время вышло. Шайб внизу — " + bottom + ", вверху — " + top + ".",
        );
      }
    }
    if (t.over && age >= t.over) {
      const diff = t.frame[0] - t.frame[1];
      let win = diff >= 0 ? 0 : 1;
      t.points[win] += abs(diff);
      if (kind !== "bags" || t.points[win] >= 7)
        settle(t, diff ? t.players[win] : 0, "Партия окончена");
      else {
        t.message = "Раунд " + t.frame.join("– ");
        t.frame = [0, 0];
        t.bags = [];
        t.over = 0;
        t.throws = 0;
        t.turn = diff === 0 ? t.turn : win;
        t.lock = age + 0.5;
      }
    }
    if (t.done || !t.players.includes(-1) || age < t.lock + 0.58 || t.over) return;
    if (kind === "pucks") {
      if (age < t.cool[1] + (t.cup ? 0.82 : 1.25)) return;
      const options = t.pucks
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p.y < 109 && abs(p.dx) + abs(p.dy) < 50);
      if (t.cup) options.sort((a, b) => abs(a.p.x - opening(t, age)) - abs(b.p.x - opening(t, age)));
      const i = options[0]?.i ?? -1;
      if (i >= 0) {
        const p = t.pucks[i];
        play(
          t,
          {
            index: i,
            angle:
              (opening(t, age + (110 - p.y) / 330) - p.x) / (110 - p.y) + 0.19 * (random(t) - 0.5),
            power: 0.73,
          },
          age,
          1,
        );
      }
    } else if (t.turn === 1 && kind === "rings") botRing(t, age);
    else if (t.turn === 1 && kind === "bolas") botCast(t, age);
    else if (t.turn === 1)
      play(
        t,
        kind === "four" ? { col: t.cup ? cupMove(t.cells) : choose(t.cells, () => random(t)) } : botThrow(t),
        age,
        1,
      );
  }
  // One integer clock for both the rendered game and server replay.
  function run(t, tick) {
    while (!t.done && t.local.tick < tick) {
      t.now = t.begin + ++t.local.tick / 60;
      advance(t, t.now, 2);
    }
    if (t.kind === "pucks") t.gate = opening(t, t.now);
  }
  function act(t, input) {
    if (t.done || t.over || t.now < t.lock || (t.kind !== "pucks" && t.turn !== 0)) return false;
    const before = t.step;
    play(t, { ...input, seen:t.now }, t.now, 0);
    if (t.step === before) return false;
    t.local.seq++;
    return true;
  }
  return { advance, cupMove, ringBot, run, act };
})();

// Bot games never mix predicted and streamed positions. The stream acknowledges
// a prefix of this input queue. Retries contain only the unconfirmed suffix.
export class BotRound {
  constructor(snapshot, wall) {
    this.state = structuredClone(snapshot);
    this.start = wall - snapshot.local.tick / 60;
    this.queue = [];
    this.sent = -Infinity;
    this.dirty = false;
  }
  matches(t) {
    return !!t?.local && t.id === this.state.id && t.round === this.state.round;
  }
  acknowledge(t) {
    if (!this.matches(t)) return;
    while (this.queue.length && this.queue[0].seq <= t.local.seq) this.queue.shift();
  }
  frame(wall) {
    const t = this.state;
    const done = t.done;
    fairEngine.run(t, Math.min(36000, Math.floor((wall - this.start) * 60)));
    if (!done && t.done) this.dirty = true;
    return t;
  }
  input(move) {
    const t = this.state;
    // Use the exact frame under the pointer, including the moving gate/sight.
    if (!fairEngine.act(t, move)) return false;
    this.queue.push({ ...move, tick:t.local.tick, seq:t.local.seq });
    this.dirty = true;
    return true;
  }
  packet(wall) {
    const t = this.state;
    const interval = this.dirty ? .06 : (t.done || this.queue.length) ? 1 : 4;
    if (wall - this.sent < interval || !t.local.tick) return;
    this.sent = wall;
    this.dirty = false;
    const moves = this.queue.slice(0, 48);
    const until = moves.length < this.queue.length ? moves.at(-1).tick : t.local.tick;
    return { op:"turn", kind:t.kind, id:t.id, round:t.round, moves, until };
  }
}

// A render-only timeline per round. Never feed a preview to the score, turn
// controls or rewards. Timestamps here are seconds, including the local clock.
export class TableMotion {
  constructor(t, wall) {
    this.id = t.id;
    this.round = t.round;
    this.clock = t.now;
    this.wall = wall;
    this.pending = null;
  }
  matches(t) {
    return this.id === t.id && this.round === t.round;
  }
  waiting(t, wall) {
    const m = this.pending;
    return !!m && this.matches(t) && wall - m.start < 1.5 &&
      !t.done && (t.kind === "pucks" ? (t.shots?.[m.side] ?? 0) < m.shots : t.step < m.step);
  }
  preview(t, move, side, wall) {
    if (!this.matches(t) || t.done || side < 0) return;
    const puck = t.kind === "pucks";
    if (!puck && this.waiting(t, wall)) return;
    const at = Math.max(t.lock, this.clock, puck ? this.simAt ?? 0 : 0);
    const copy = structuredClone(puck && this.sim ? this.sim : t);
    const step = copy.step;
    tableRules.play(copy, move, at, side, true);
    if (step === copy.step) return;
    const job = { start:wall, at, side, step:copy.step, shots:copy.shots?.[side], copy };
    this.pending = job;
    if (puck) {
      this.sim = copy;
      this.simAt = at;
      this.lead = Math.max(0, at - this.clock);
    }
    return job;
  }
  cancel(job) {
    if (job && job === this.pending) {
      this.pending = null;
      this.snapshot = null;
    }
  }
  frame(t, wall) {
    const dt = Math.min(.1, Math.max(0, wall - this.wall));
    this.wall = wall;
    const fresh = this.snapshot !== t;
    if (fresh) {
      if (this.snapshot?.now !== t.now) this.receivedAt = wall;
      this.snapshot = t;
    }
    // Smooth packet jitter. A repeated or stalled snapshot cannot keep
    // advancing the game indefinitely. The server validates release times.
    const target = t.now + Math.min(.45, wall - this.receivedAt);
    const error = target - (this.clock + dt);
    const delta = dt * Math.max(.8, Math.min(1.2, 1 + error * 6));
    this.clock = Math.max(this.clock, error > .4 ? target : Math.min(t.now + .45, this.clock + delta));
    if (t.kind === "pucks") return this.puckFrame(t, wall, fresh, dt);
    const job = this.pending;
    if (!job) return t;
    const pending = this.waiting(t, wall);
    if (!pending && (job.step !== t.step || wall - job.start > 1.5)) {
      this.pending = null;
      return t;
    }
    // Retain the start of the throw across its acknowledgement. Reconcile
    // the actual landing from the server without playing the flight twice.
    const view = pending ? job.copy : t;
    const start = this.clock - (wall - job.start);
    switch (t.kind) {
      case "four": return { ...view, lock:start + .45 };
      case "stack": return { ...view, drop:{ ...view.drop, at:start } };
      case "rings": return { ...view, lastRing:{ ...view.lastRing, time:start } };
      case "bolas": return { ...view, shot:{ ...view.shot, time:start } };
      case "bags": {
        if (!view.bags.length) return view;
        const bags = view.bags.slice();
        bags[bags.length - 1] = { ...bags.at(-1), time:start };
        return { ...view, bags };
      }
    }
    return view;
  }
  puckFrame(t, wall, fresh, dt) {
    const pending = this.waiting(t, wall);
    if (!pending && this.pending) {
      const job = this.pending;
      if (t.shots?.[job.side] === job.shots) {
        // How far the local throw has travelled beyond its first echo.
        const serverElapsed = t.now - (t.cool[job.side] - 1 / 30);
        this.lead = Math.min(.32, Math.max(0, wall - job.start - serverElapsed));
      }
      this.pending = null;
      fresh = true;
    }
    const reconcile = !this.sim || (fresh && !pending);
    if (reconcile) {
      this.sim = { ...t, shots:t.shots.slice(), cool:t.cool.slice(),
        pucks:t.pucks.map(p => ({ dx:0, dy:0, ...p })) };
      this.simAt = t.now;
    }
    const sim = this.sim;
    const ahead = t.done ? 0 : (this.lead ?? 0);
    // A long drag can outlast the extrapolation budget of the last packet.
    // Advance an unconfirmed shot from release, even if that clock has stopped.
    const until = pending
      ? this.pending.at + (wall - this.pending.start)
      : Math.min(t.now + .55, this.clock + ahead);
    // Same 120 Hz contacts as the server, independent of the screen refresh rate.
    while (!sim.done && this.simAt + 1 / 120 <= until) {
      this.simAt += 1 / 120;
      tableRules.slide(sim, this.simAt, 1);
    }
    this.display ??= sim.pucks.map(p => ({ x:p.x, y:p.y, ex:0, ey:0 }));
    const decay = Math.exp(-dt * 26);
    sim.pucks.forEach((p, i) => {
      const d = this.display[i];
      if (reconcile) {
        d.ex = d.x - p.x;
        d.ey = d.y - p.y;
      }
      // Bound corrections when a very late packet changes a collision.
      const distance = Math.hypot(d.ex, d.ey);
      const factor = distance ? Math.max(decay, 1 - 360 * dt / distance) : 0;
      d.x = p.x + (d.ex *= factor);
      d.y = p.y + (d.ey *= factor);
    });
    return { ...t, pucks:this.display, gate:tableRules.opening(t, this.clock) };
  }
}

// Replay recent local movement from the last acknowledged server position.
// The projection is display-only and bounded even if the stream disconnects.
export class ArenaMotion {
  constructor() {
    this.history = [];
    this.run = Math.floor(Math.random() * 1e9);
    this.seq = 0;
  }
  push(x, y, dash, wall, f) {
    if (dash && f && !f.ice && !f.dash && !(wall < this.nextDash)) {
      this.nextDash = wall + 2.7;
      this.boost = { until:wall + .19, x:x || (y ? 0 : f.face), y };
    }
    const id = ++this.seq;
    this.history.push({ id, x, y, wall, boost:this.boost });
    if (this.history.length > 96) this.history.shift();
    return id;
  }
  project(match, f, wall, free) {
    if (!this.history.length || match.t < 0) return f;
    const inputs = this.history;
    const ack = f.padRun === this.run ? inputs.findIndex(p => p.id === f.padNo) : -1;
    const start = ack < 0 ? inputs[0].wall : inputs[ack].wall + Math.max(0, match.t - f.padAt);
    let x = f.x, y = f.y, face = f.face;
    const open = (u, v) => Math.abs(u - match.x) <= 208 && Math.abs(v - match.y) <= 145 &&
      free(u, v) && match.team.every(q => q === f || Math.hypot(u-q.x, 1.3*(v-q.y)) > 24);
    for (let i = Math.max(0, ack); i < inputs.length; i++) {
      const p = inputs[i], end = Math.min(wall, inputs[i+1]?.wall ?? wall, p.wall + .55);
      let time = Math.max(start, p.wall, wall - .45);
      while (time < end) {
        const fast = time < p.boost?.until;
        const { x:dx, y:dy } = fast ? p.boost : p;
        const next = Math.min(end, time + 1/120);
        const k = (next - time) * (fast ? 282 : 109) * (f.ice ? .24 : 1) / Math.max(1, Math.hypot(dx,dy));
        if (dx) face = Math.sign(dx);
        if (dx && open(x+dx*k, y)) x += dx*k;
        if (dy && open(x, y+dy*k)) y += dy*k;
        time = next;
      }
    }
    return { ...f, x, y, face, fast:f.fast || wall < this.boost?.until };
  }
}
