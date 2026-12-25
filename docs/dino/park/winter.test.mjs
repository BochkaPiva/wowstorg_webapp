import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Run the inline renderer with no camera or player globals available.
const source = readFileSync(new URL("./tour.html", import.meta.url), "utf8");
const weather = source.slice(source.indexOf("function sleighAt("), source.indexOf('const map = $("mini")'));
const { snowField, sleighAt } = runInNewContext(weather + "\n({snowField, sleighAt})", {
  round: Math.round, W: 3072, sites: [{ x: 1536, y: 1928 }],
});

test("overlapping camera windows contain the same flakes at the same instant", () => {
  function sample(time, left, top, w, h) {
    const flakes = [];
    snowField({
      fillRect(x, y, size) {
        const u = left+x, v = top+y;
        if (u>=1400 && u<1550 && v>=1640 && v<1850)
          flakes.push([u,v,size,this.fillStyle]);
      },
    }, time, left, top, w, h);
    return flakes;
  }
  for (const time of [0, 9.15, 33, 1300.33]) {
    const area = sample(time, 1103, 1590, 640, 320);
    assert.ok(area.length > 4);
    assert.deepEqual(sample(time, 1400, 1640, 150, 210), area);
    assert.notDeepEqual(sample(time+1, 1400, 1640, 150, 210), area);
  }
});

test("the troika crosses the entrance and follows a continuous route in both directions", () => {
  assert.ok(Math.abs(sleighAt(9).x-1536)<10);
  assert.equal(sleighAt(9,6).x,1536);
  for (let i=0;i<4;i++) {
    let last = null;
    for (let f=0;f<45*60;f++) {
      const p = sleighAt(i*45+f/60);
      if (p && last) {
        assert.ok(Math.hypot(p.x-last.x,p.y-last.y)<4);
        assert.ok((p.x-last.x)*p.facing>=0);
      }
      last=p;
    }
  }
});
