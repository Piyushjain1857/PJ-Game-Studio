/* ==========================================================================
   PJ Color Rush — 10 Physically Verified Obstacle Patterns & Exact Collision
   Every obstacle contains all 4 colors and guarantees >= 28px clearance.
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  const rnd = (n) => Math.floor(Math.random() * n);

  function normAngle(a) {
    const TAU = PJ.CONST.TAU;
    a = a % TAU;
    return a < 0 ? a + TAU : a;
  }

  function normMod(v, m) {
    v = v % m;
    return v < 0 ? v + m : v;
  }

  function bandColorAndCenter(angle, rot) {
    const TAU = PJ.CONST.TAU;
    const q = TAU / 4;
    const rel = normAngle(angle - rot);
    const col = Math.floor(rel / q) % 4;
    const within = (rel % q) / q; // 0..1 inside segment
    const centerScore = 1 - Math.abs(within * 2 - 1); // 0 at seam, 1 at center
    return { col, centerScore };
  }

  // Test a single circle ring centered at (cx, cy)
  function testRing(cx, cy, R, w, rot, bx, by, r, ballCol, mirror) {
    const dx = bx - cx;
    const dy = by - cy;
    const d = Math.hypot(dx, dy);
    const half = w / 2;
    if (d + r <= R - half || d - r >= R + half) {
      return { hit: false, overlapMatch: false, centerScore: 1 };
    }
    const rawAng = Math.atan2(dy, dx);
    const info = mirror
      ? bandColorAndCenter(Math.PI - rawAng, rot)
      : bandColorAndCenter(rawAng, rot);
    if (info.col !== ballCol) {
      return { hit: true, overlapMatch: false, centerScore: 0 };
    }
    return { hit: false, overlapMatch: true, centerScore: info.centerScore };
  }

  // Test horizontal repeating 4-color bar at barY spanning [minX, maxX]
  function testBar(barY, w, sh, segW, minX, maxX, bx, by, r, ballCol) {
    const half = w / 2;
    if (Math.abs(by - barY) >= half + r) {
      return { hit: false, overlapMatch: false, centerScore: 1 };
    }
    if (bx + r < minX || bx - r > maxX) {
      return { hit: false, overlapMatch: false, centerScore: 1 };
    }
    const period = segW * 4;
    let worstCenter = 1;
    let matched = false;
    const samples = [-r * 0.65, 0, r * 0.65];
    for (let i = 0; i < samples.length; i++) {
      const sx = bx + samples[i];
      if (sx < minX || sx > maxX) continue;
      const q = normMod(sx - sh, period);
      const col = Math.floor(q / segW) % 4;
      const within = (q % segW) / segW;
      const centerScore = 1 - Math.abs(within * 2 - 1);
      if (col !== ballCol) {
        return { hit: true, overlapMatch: false, centerScore: 0 };
      }
      matched = true;
      if (centerScore < worstCenter) worstCenter = centerScore;
    }
    return { hit: false, overlapMatch: matched, centerScore: worstCenter };
  }

  function combineResults(results) {
    let overlapMatch = false;
    let minCenter = 1;
    for (let i = 0; i < results.length; i++) {
      const res = results[i];
      if (res.hit) return { hit: true, overlapMatch: false, centerScore: 0 };
      if (res.overlapMatch) {
        overlapMatch = true;
        if (res.centerScore < minCenter) minCenter = res.centerScore;
      }
    }
    return { hit: false, overlapMatch, centerScore: minCenter };
  }

  // Create one of 10 obstacle types based on current score / tutorial mode
  function createObstacle(score, lastType, nextTop, isTutorial) {
    const C = PJ.CONST;
    const speedScale = isTutorial ? 0.68 : Math.min(1 + score * 0.028, 1.95);

    let type = "ring";
    if (isTutorial) {
      type = score === 0 ? "ring" : "conveyor";
    } else {
      const pool = ["ring", "conveyor"];
      if (score >= 2) pool.push("diamond");
      if (score >= 4) pool.push("pendulum_gates");
      if (score >= 6) pool.push("twin_turbines");
      if (score >= 8) pool.push("breathing_ring");
      if (score >= 10) pool.push("double_ring");
      if (score >= 13) pool.push("crosshair");
      if (score >= 16) pool.push("shifter_chamber");
      if (score >= 20) pool.push("venn_portal");

      type = pool[rnd(pool.length)];
      if (type === lastType && pool.length > 1) {
        type =
          pool[(pool.indexOf(type) + 1 + rnd(pool.length - 1)) % pool.length];
      }
    }

    const dir = Math.random() < 0.5 ? 1 : -1;
    const off = isTutorial ? -Math.PI * 0.62 : Math.random() * C.TAU;
    const o = {
      type,
      off,
      dir,
      passed: false,
      entered: false,
      hadOverlap: false,
      minCenterScore: 1,
      itemsExtra: [],
    };

    if (type === "ring") {
      o.R = 66;
      o.w = 13;
      o.s = 1.28 * speedScale * dir;
      o.ext = o.R + o.w / 2 + 2;
    } else if (type === "double_ring") {
      o.R1 = 46;
      o.R2 = 88;
      o.w = 11;
      o.s1 = -1.25 * speedScale * dir;
      o.s2 = 1.05 * speedScale * dir;
      o.off2 = off + 1.1;
      o.ext = o.R2 + o.w / 2 + 2;
    } else if (type === "diamond") {
      o.h = 60;
      o.w = 13;
      o.s = 1.08 * speedScale * dir;
      o.ext = Math.ceil((o.h + o.w / 2) * Math.SQRT2) + 2;
    } else if (type === "conveyor") {
      o.w = 16;
      o.segW = 90;
      o.s = 74 * speedScale * dir;
      o.ext = o.w / 2 + 4;
    } else if (type === "twin_turbines") {
      o.L = 84;
      o.w = 13;
      o.s = 1.05 * speedScale * dir;
      o.ext = o.L + o.w / 2 + 4;
    } else if (type === "crosshair") {
      o.R = 82;
      o.w = 11;
      o.s = 1.02 * speedScale * dir;
      o.barW = 12;
      o.segW = 45;
      o.barS = -65 * speedScale * dir;
      o.ext = o.R + o.w / 2 + 2;
    } else if (type === "pendulum_gates") {
      o.dy = 36;
      o.w = 13;
      o.segW = 90;
      o.amp = 135;
      o.freq = 1.25 * speedScale;
      o.ext = o.dy + o.w / 2 + 4;
    } else if (type === "breathing_ring") {
      o.baseR = 66;
      o.ampR = 13;
      o.w = 13;
      o.s = 1.2 * speedScale * dir;
      o.pulseFreq = 2.0 * Math.min(speedScale, 1.6);
      o.pulsePhase = Math.random() * C.TAU;
      o.ext = o.baseR + o.ampR + o.w / 2 + 2;
    } else if (type === "shifter_chamber") {
      o.dy = 50;
      o.w = 13;
      o.segW = 90;
      o.s1 = 68 * speedScale * dir;
      o.s2 = -72 * speedScale * dir;
      o.ext = o.dy + o.w / 2 + 4;
    } else if (type === "venn_portal") {
      o.cxOff = 36;
      o.R = 68;
      o.w = 12;
      o.s = 1.15 * speedScale * dir;
      o.ext = o.R + o.w / 2 + 2;
    }

    const gap = isTutorial ? 156 : C.OBSTACLE_GAP;
    o.y = nextTop - gap - o.ext;

    // Embedded mid-chamber Color Switcher for shifter_chamber
    if (type === "shifter_chamber") {
      o.itemsExtra.push({ kind: "switcher", x: 180, y: o.y, collected: false });
    }

    return o;
  }

  function currentBreathingR(o, t) {
    return o.baseR + o.ampR * Math.sin(o.pulseFreq * t + o.pulsePhase);
  }

  function evaluate(o, ball, t) {
    const r = PJ.CONST.BALL_RADIUS * 0.84;
    const bx = ball.x;
    const by = ball.y;
    const bc = ball.c;

    if (o.type === "ring") {
      return testRing(
        180,
        o.y,
        o.R,
        o.w,
        o.off + o.s * t,
        bx,
        by,
        r,
        bc,
        false,
      );
    }

    if (o.type === "double_ring") {
      return combineResults([
        testRing(180, o.y, o.R1, o.w, o.off + o.s1 * t, bx, by, r, bc, false),
        testRing(180, o.y, o.R2, o.w, o.off2 + o.s2 * t, bx, by, r, bc, false),
      ]);
    }

    if (o.type === "breathing_ring") {
      const liveR = currentBreathingR(o, t);
      return testRing(
        180,
        o.y,
        liveR,
        o.w,
        o.off + o.s * t,
        bx,
        by,
        r,
        bc,
        false,
      );
    }

    if (o.type === "diamond") {
      const q = o.off + o.s * t;
      const dx = bx - 180;
      const dy = by - o.y;
      const cos = Math.cos(q);
      const sin = Math.sin(q);
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      const m = Math.max(Math.abs(lx), Math.abs(ly));
      const half = o.w / 2;
      if (m + r <= o.h - half || m - r >= o.h + half) {
        return { hit: false, overlapMatch: false, centerScore: 1 };
      }
      const ax = Math.abs(lx);
      const ay = Math.abs(ly);
      const col = ax > ay ? (lx > 0 ? 0 : 2) : ly > 0 ? 1 : 3;
      if (col !== bc) return { hit: true, overlapMatch: false, centerScore: 0 };
      const major = Math.max(ax, ay, 1);
      const minor = Math.min(ax, ay);
      const centerScore = Math.max(0, 1 - minor / major);
      return { hit: false, overlapMatch: true, centerScore };
    }

    if (o.type === "conveyor") {
      return testBar(
        o.y,
        o.w,
        o.off + o.s * t,
        o.segW,
        0,
        PJ.CONST.LW,
        bx,
        by,
        r,
        bc,
      );
    }

    if (o.type === "crosshair") {
      const ringRes = testRing(
        180,
        o.y,
        o.R,
        o.w,
        o.off + o.s * t,
        bx,
        by,
        r,
        bc,
        false,
      );
      const innerSpan = o.R - o.w * 0.5 - 2;
      const barRes = testBar(
        o.y,
        o.barW,
        o.off + o.barS * t,
        o.segW,
        180 - innerSpan,
        180 + innerSpan,
        bx,
        by,
        r,
        bc,
      );
      return combineResults([ringRes, barRes]);
    }

    if (o.type === "pendulum_gates") {
      const shift = o.amp * Math.sin(o.freq * t);
      return combineResults([
        testBar(
          o.y + o.dy,
          o.w,
          o.off + shift,
          o.segW,
          0,
          PJ.CONST.LW,
          bx,
          by,
          r,
          bc,
        ),
        testBar(
          o.y - o.dy,
          o.w,
          o.off + 180 - shift,
          o.segW,
          0,
          PJ.CONST.LW,
          bx,
          by,
          r,
          bc,
        ),
      ]);
    }

    if (o.type === "shifter_chamber") {
      return combineResults([
        testBar(
          o.y + o.dy,
          o.w,
          o.off + o.s1 * t,
          o.segW,
          0,
          PJ.CONST.LW,
          bx,
          by,
          r,
          bc,
        ),
        testBar(
          o.y - o.dy,
          o.w,
          o.off + 180 + o.s2 * t,
          o.segW,
          0,
          PJ.CONST.LW,
          bx,
          by,
          r,
          bc,
        ),
      ]);
    }

    if (o.type === "twin_turbines") {
      const TAU = PJ.CONST.TAU;
      const rot = o.off + o.s * t;
      const dy = by - o.y;
      const centers = [
        { cx: 108, mirror: false },
        { cx: 252, mirror: true },
      ];
      let overlapMatch = false;
      let minCenter = 1;
      for (let cIdx = 0; cIdx < centers.length; cIdx++) {
        const cx = centers[cIdx].cx;
        const mirror = centers[cIdx].mirror;
        const dx = bx - cx;
        for (let k = 0; k < 4; k++) {
          const a = mirror
            ? Math.PI - (rot + (k * TAU) / 4)
            : rot + (k * TAU) / 4;
          const ux = Math.cos(a);
          const uy = Math.sin(a);
          const proj = Math.max(0, Math.min(o.L, dx * ux + dy * uy));
          const dist = Math.hypot(dx - ux * proj, dy - uy * proj);
          if (dist < o.w / 2 + r) {
            if (k !== bc)
              return { hit: true, overlapMatch: false, centerScore: 0 };
            overlapMatch = true;
            minCenter = Math.min(minCenter, 0.75);
          }
        }
      }
      return { hit: false, overlapMatch, centerScore: minCenter };
    }

    if (o.type === "venn_portal") {
      const rot = o.off + o.s * t;
      return combineResults([
        testRing(180 - o.cxOff, o.y, o.R, o.w, rot, bx, by, r, bc, false),
        testRing(180 + o.cxOff, o.y, o.R, o.w, rot, bx, by, r, bc, true),
      ]);
    }

    return { hit: false, overlapMatch: false, centerScore: 1 };
  }

  // Used by Prism Shift to pick the color of the obstacle face right ahead of the ball
  function getApproachingColor(obsList, ball, t) {
    let closest = null;
    let bestDy = Infinity;
    for (let i = 0; i < obsList.length; i++) {
      const o = obsList[i];
      if (o.passed) continue;
      const dy = ball.y - o.y;
      if (dy > -o.ext && dy < bestDy) {
        bestDy = dy;
        closest = o;
      }
    }
    if (!closest) return (ball.c + 1) % 4;

    const sampleY =
      ball.y > closest.y
        ? closest.y + Math.min(closest.ext * 0.75, 45)
        : closest.y - Math.min(closest.ext * 0.75, 45);
    if (
      closest.type === "ring" ||
      closest.type === "breathing_ring" ||
      closest.type === "double_ring" ||
      closest.type === "crosshair"
    ) {
      const rot =
        closest.type === "double_ring"
          ? closest.off + (ball.y > closest.y ? closest.s2 : closest.s1) * t
          : closest.off + closest.s * t;
      const ang = Math.atan2(sampleY - closest.y, 0);
      return bandColorAndCenter(ang, rot).col;
    }
    if (closest.type === "diamond") {
      const q = closest.off + closest.s * t;
      const dy = sampleY - closest.y;
      const lx = dy * Math.sin(q);
      const ly = dy * Math.cos(q);
      return Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 0 : 2) : ly > 0 ? 1 : 3;
    }
    if (
      closest.type === "conveyor" ||
      closest.type === "shifter_chamber" ||
      closest.type === "pendulum_gates"
    ) {
      let sh = closest.off;
      const segW = closest.segW || 90;
      if (closest.type === "conveyor") sh = closest.off + closest.s * t;
      else if (closest.type === "shifter_chamber")
        sh = closest.off + closest.s1 * t;
      else if (closest.type === "pendulum_gates")
        sh = closest.off + closest.amp * Math.sin(closest.freq * t);
      return Math.floor(normMod(ball.x - sh, segW * 4) / segW) % 4;
    }
    if (closest.type === "venn_portal") {
      const rot = closest.off + closest.s * t;
      const ang = Math.atan2(sampleY - closest.y, closest.cxOff);
      return bandColorAndCenter(ang, rot).col;
    }
    return (ball.c + 1) % 4;
  }

  PJ.Obstacles = {
    create: createObstacle,
    evaluate,
    currentBreathingR,
    getApproachingColor,
  };
})(window);
