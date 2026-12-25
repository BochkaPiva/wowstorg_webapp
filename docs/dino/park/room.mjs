import { Records } from "./records.mjs";
import { fileURLToPath } from "node:url";
import { Park } from "./simulation.mjs";
export { Park } from "./simulation.mjs";
// One authoritative simulation for the whole process. Coordinates are park pixels.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
const dt = 1 / 30,
  { min } = Math;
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
          if (body.length > 512 && !(m.op === "turn" && Array.isArray(m.moves))) return end(413);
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
