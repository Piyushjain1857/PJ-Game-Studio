/* ==========================================================================
   PJ Color Rush — High-DPI Canvas Renderer, Object-Pooled Particles & 24 Skins
   Features accessibility symbols on segments/ball, dynamic altitude zones,
   and original Neon Synth-Vector aesthetic.
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  const POOL_MAX = 160;
  const particles = [];
  const floatingTexts = [];
  const shockwaves = [];
  const stars = Array.from({ length: 56 }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: 0.25 + Math.random() * 0.75,
    twinkle: Math.random() * 6.28,
  }));

  function clearEffects() {
    particles.length = 0;
    floatingTexts.length = 0;
    shockwaves.length = 0;
  }

  function spawnBurst(x, y, count, color, speed, life, shape) {
    const s = PJ.Save.get();
    const cap = s.settings.low ? 55 : POOL_MAX;
    for (let i = 0; i < count && particles.length < cap; i++) {
      const a = Math.random() * PJ.CONST.TAU;
      const sp = speed * (0.3 + Math.random() * 0.85);
      const l = (life || 0.55) * (0.55 + Math.random() * 0.65);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: l,
        maxLife: l,
        color,
        r: 1.6 + Math.random() * 2.4,
        shape: shape || "sq",
      });
    }
  }

  function spawnShockwave(x, y, color, maxR) {
    if (shockwaves.length > 16) shockwaves.shift();
    shockwaves.push({
      x,
      y,
      r: 8,
      maxR: maxR || 58,
      life: 0.36,
      maxLife: 0.36,
      color,
    });
  }

  function spawnFloatingText(x, y, text, color, scale) {
    if (floatingTexts.length > 14) floatingTexts.shift();
    floatingTexts.push({
      x,
      y,
      vy: -56,
      life: 0.9,
      maxLife: 0.9,
      text,
      color: color || "#ffe600",
      scale: scale || 1,
    });
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 200 * dt;
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        shockwaves.splice(i, 1);
      } else {
        const p = 1 - sw.life / sw.maxLife;
        sw.r = 8 + (sw.maxR - 8) * (1 - Math.pow(1 - p, 2));
      }
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
      } else {
        ft.y += ft.vy * dt;
        ft.vy *= 0.95;
      }
    }
  }

  // Accessibility shape glyph drawn cleanly inside segments or ball
  function drawSymbol(ctx, colIdx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color || "#07060f";
    ctx.fillStyle = color || "#07060f";
    ctx.lineWidth = Math.max(1.4, size * 0.28);
    ctx.lineCap = "round";
    if (colIdx === 0) {
      // Circle
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.72, 0, PJ.CONST.TAU);
      ctx.stroke();
    } else if (colIdx === 1) {
      // Diamond
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size, 0);
      ctx.lineTo(0, size);
      ctx.lineTo(-size, 0);
      ctx.closePath();
      ctx.fill();
    } else if (colIdx === 2) {
      // Triangle
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.9);
      ctx.lineTo(size * 0.85, size * 0.75);
      ctx.lineTo(-size * 0.85, size * 0.75);
      ctx.closePath();
      ctx.fill();
    } else {
      // Cross / Plus
      const s = size * 0.85;
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.lineTo(s, 0);
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPoly(ctx, sides, r, rot, innerRatio) {
    const count = innerRatio ? sides * 2 : sides;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const a = rot + (i * PJ.CONST.TAU) / count;
      const rad = innerRatio && i % 2 ? r * innerRatio : r;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawRing(ctx, cx, cy, R, w, rot, low, showSymbols, mirror) {
    const TAU = PJ.CONST.TAU;
    const COLS = PJ.CONST.COLORS;
    const q = TAU / 4;
    for (let k = 0; k < 4; k++) {
      const a0 = mirror ? Math.PI - (rot + (k + 1) * q) : rot + k * q;
      const a1 = mirror ? Math.PI - (rot + k * q) : rot + (k + 1) * q;
      ctx.beginPath();
      ctx.arc(cx, cy, R, a0, a1);
      ctx.strokeStyle = COLS[k];
      if (!low) {
        ctx.lineWidth = w + 8;
        ctx.globalAlpha = 0.16;
        ctx.stroke();
      }
      ctx.lineWidth = w;
      ctx.globalAlpha = 1;
      ctx.stroke();

      if (showSymbols && w >= 10) {
        const mid = (a0 + a1) * 0.5;
        drawSymbol(
          ctx,
          k,
          cx + Math.cos(mid) * R,
          cy + Math.sin(mid) * R,
          w * 0.28,
          "rgba(7,6,15,0.72)",
        );
      }
    }
  }

  function drawBar(ctx, barY, w, sh, segW, minX, maxX, showSymbols) {
    const COLS = PJ.CONST.COLORS;
    const period = segW * 4;
    const normSh = ((sh % period) + period) % period;
    ctx.save();
    ctx.beginPath();
    ctx.rect(minX, barY - w / 2 - 4, maxX - minX, w + 8);
    ctx.clip();

    const startIdx = Math.floor((minX - normSh) / segW) - 1;
    const endIdx = Math.ceil((maxX - normSh) / segW) + 1;
    for (let i = startIdx; i <= endIdx; i++) {
      const colIdx = ((i % 4) + 4) % 4;
      const rx = normSh + i * segW;
      ctx.fillStyle = COLS[colIdx];
      ctx.fillRect(rx, barY - w / 2, segW + 0.6, w);
      if (showSymbols) {
        drawSymbol(
          ctx,
          colIdx,
          rx + segW * 0.5,
          barY,
          Math.min(4.2, w * 0.28),
          "rgba(7,6,15,0.72)",
        );
      }
    }
    ctx.restore();
  }

  function drawObstacle(ctx, o, t, low, showSymbols) {
    const TAU = PJ.CONST.TAU;
    const COLS = PJ.CONST.COLORS;
    if (o.type === "ring") {
      drawRing(
        ctx,
        180,
        o.y,
        o.R,
        o.w,
        o.off + o.s * t,
        low,
        showSymbols,
        false,
      );
      return;
    }
    if (o.type === "double_ring") {
      drawRing(
        ctx,
        180,
        o.y,
        o.R1,
        o.w,
        o.off + o.s1 * t,
        low,
        showSymbols,
        false,
      );
      drawRing(
        ctx,
        180,
        o.y,
        o.R2,
        o.w,
        o.off2 + o.s2 * t,
        low,
        showSymbols,
        false,
      );
      return;
    }
    if (o.type === "breathing_ring") {
      const liveR = PJ.Obstacles.currentBreathingR(o, t);
      drawRing(
        ctx,
        180,
        o.y,
        liveR,
        o.w,
        o.off + o.s * t,
        low,
        showSymbols,
        false,
      );
      return;
    }
    if (o.type === "diamond") {
      ctx.save();
      ctx.translate(180, o.y);
      const hh = o.h + o.w / 2;
      const hi = o.h - o.w / 2;
      for (let k = 0; k < 4; k++) {
        ctx.save();
        ctx.rotate(o.off + o.s * t + (k * TAU) / 4);
        ctx.fillStyle = COLS[k];
        ctx.beginPath();
        ctx.moveTo(hh, -hh);
        ctx.lineTo(hh, hh);
        ctx.lineTo(hi, hi);
        ctx.lineTo(hi, -hi);
        ctx.closePath();
        ctx.fill();
        if (showSymbols) {
          drawSymbol(ctx, k, o.h, 0, o.w * 0.28, "rgba(7,6,15,0.72)");
        }
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    if (o.type === "conveyor") {
      drawBar(
        ctx,
        o.y,
        o.w,
        o.off + o.s * t,
        o.segW,
        0,
        PJ.CONST.LW,
        showSymbols,
      );
      return;
    }
    if (o.type === "pendulum_gates") {
      const shift = o.amp * Math.sin(o.freq * t);
      drawBar(
        ctx,
        o.y + o.dy,
        o.w,
        o.off + shift,
        o.segW,
        0,
        PJ.CONST.LW,
        showSymbols,
      );
      drawBar(
        ctx,
        o.y - o.dy,
        o.w,
        o.off + 180 - shift,
        o.segW,
        0,
        PJ.CONST.LW,
        showSymbols,
      );
      return;
    }
    if (o.type === "shifter_chamber") {
      drawBar(
        ctx,
        o.y + o.dy,
        o.w,
        o.off + o.s1 * t,
        o.segW,
        0,
        PJ.CONST.LW,
        showSymbols,
      );
      drawBar(
        ctx,
        o.y - o.dy,
        o.w,
        o.off + 180 + o.s2 * t,
        o.segW,
        0,
        PJ.CONST.LW,
        showSymbols,
      );
      return;
    }
    if (o.type === "crosshair") {
      drawRing(
        ctx,
        180,
        o.y,
        o.R,
        o.w,
        o.off + o.s * t,
        low,
        showSymbols,
        false,
      );
      const span = o.R - o.w * 0.5 - 2;
      drawBar(
        ctx,
        o.y,
        o.barW,
        o.off + o.barS * t,
        o.segW,
        180 - span,
        180 + span,
        showSymbols,
      );
      return;
    }
    if (o.type === "twin_turbines") {
      const rot = o.off + o.s * t;
      const centers = [
        { cx: 108, mirror: false },
        { cx: 252, mirror: true },
      ];
      for (let c = 0; c < centers.length; c++) {
        const cx = centers[c].cx;
        const mirror = centers[c].mirror;
        ctx.save();
        ctx.translate(cx, o.y);
        for (let k = 0; k < 4; k++) {
          const ang = mirror
            ? Math.PI - (rot + (k * TAU) / 4)
            : rot + (k * TAU) / 4;
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = COLS[k];
          ctx.beginPath();
          ctx.roundRect
            ? ctx.roundRect(0, -o.w / 2, o.L, o.w, o.w / 2)
            : ctx.fillRect(0, -o.w / 2, o.L, o.w);
          ctx.fill();
          if (showSymbols) {
            drawSymbol(ctx, k, o.L * 0.62, 0, o.w * 0.25, "rgba(7,6,15,0.72)");
          }
          ctx.restore();
        }
        ctx.fillStyle = "#0f0d24";
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
      return;
    }
    if (o.type === "venn_portal") {
      const rot = o.off + o.s * t;
      drawRing(ctx, 180 - o.cxOff, o.y, o.R, o.w, rot, low, showSymbols, false);
      drawRing(ctx, 180 + o.cxOff, o.y, o.R, o.w, rot, low, showSymbols, true);
    }
  }

  // Distinct procedural rendering for all 24 unlockable ball skins
  function drawBall(ctx, x, y, r, colIdx, skinId, t, showSymbols) {
    const TAU = PJ.CONST.TAU;
    const COLS = PJ.CONST.COLORS;
    const col = COLS[colIdx] || COLS[0];

    ctx.save();
    ctx.translate(x, y);

    // Outer ambient glow
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.85, 0, TAU);
    ctx.fill();

    ctx.globalAlpha = skinId === "phantom" ? 0.62 : 1;
    ctx.fillStyle = col;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.8;

    switch (skinId) {
      case "diamond":
        drawPoly(ctx, 4, r * 1.38, Math.PI / 4);
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.stroke();
        break;
      case "hex":
        drawPoly(ctx, 6, r * 1.15, t * 1.6);
        ctx.stroke();
        break;
      case "star":
        drawPoly(ctx, 5, r * 1.45, -Math.PI / 2 + Math.sin(t * 2) * 0.15, 0.45);
        break;
      case "delta":
        drawPoly(ctx, 3, r * 1.36, -Math.PI / 2);
        ctx.stroke();
        break;
      case "lotus":
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate(t * 1.2 + (i * TAU) / 6);
          ctx.beginPath();
          ctx.ellipse(r * 0.45, 0, r * 0.62, r * 0.28, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
        break;
      case "fire":
        drawPoly(ctx, 7, r * 1.32, t * 4, 0.7);
        ctx.fillStyle = "#fff5b8";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, TAU);
        ctx.fill();
        break;
      case "ice":
        drawPoly(ctx, 6, r * 1.24, Math.PI / 6);
        ctx.strokeStyle = "#e8ffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const a = (i * TAU) / 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r);
          ctx.stroke();
        }
        break;
      case "rainbow": {
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.95, 0, TAU);
        ctx.fill();
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(
            0,
            0,
            r * 1.34,
            t * 3 + (i * TAU) / 4,
            t * 3 + ((i + 1) * TAU) / 4,
          );
          ctx.strokeStyle = COLS[i];
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
        break;
      }
      case "glitch": {
        const jx = Math.sin(t * 28) * 2.2;
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = "#00f0ff";
        ctx.fillRect(-r - jx, -r * 0.85, r * 2, r * 0.55);
        ctx.fillStyle = "#ff2d95";
        ctx.fillRect(-r + jx, r * 0.25, r * 2, r * 0.55);
        ctx.globalAlpha = 1;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();
        break;
      }
      case "cyber":
        drawPoly(ctx, 8, r * 1.15, Math.PI / 8);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = "#07060f";
        ctx.fillRect(-r * 0.72, -r * 0.22, r * 1.44, r * 0.44);
        ctx.fillStyle = col;
        ctx.fillRect(-r * 0.52, -r * 0.1, r * 1.04, r * 0.2);
        break;
      default:
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();
        break;
    }

    // Secondary skin embellishments
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = "#ffffff";
    ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 1.8;

    if (skinId === "neon" || skinId === "halo") {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.38, 0, TAU);
      ctx.stroke();
    } else if (skinId === "galaxy") {
      for (let i = 0; i < 2; i++) {
        const a = t * 4.5 + i * Math.PI;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 1.55, Math.sin(a) * r * 1.55, 2.4, 0, TAU);
        ctx.fill();
      }
    } else if (skinId === "electric") {
      ctx.strokeStyle = "#fff9a6";
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const a = t * 8 + (i * TAU) / 8;
        const rr = r * (i % 2 === 0 ? 1.45 : 1.05);
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (skinId === "golden") {
      const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 1, 0, 0, r);
      grad.addColorStop(0, "#fff7c2");
      grad.addColorStop(0.6, col);
      grad.addColorStop(1, "#b88200");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#ffe600";
      ctx.stroke();
    } else if (skinId === "eclipse") {
      ctx.fillStyle = "#07060f";
      ctx.beginPath();
      ctx.arc(r * 0.25, -r * 0.18, r * 0.68, 0, TAU);
      ctx.fill();
    } else if (skinId === "target") {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, TAU);
      ctx.fill();
    } else if (skinId === "comet") {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, 0);
      ctx.lineTo(0, r * 2.1);
      ctx.lineTo(r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
    } else if (skinId === "plasma") {
      for (let i = 0; i < 2; i++) {
        const a = t * 6 + i * Math.PI;
        ctx.fillStyle = i === 0 ? "#ffffff" : col;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 1.45, Math.sin(a) * r * 1.45, 3, 0, TAU);
        ctx.fill();
      }
    } else if (skinId === "vortex") {
      ctx.strokeStyle = "#07060f";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          r * 0.68,
          t * 6 + (i * TAU) / 3,
          t * 6 + (i * TAU) / 3 + 1.1,
        );
        ctx.stroke();
      }
    } else if (skinId === "aurora") {
      ctx.strokeStyle = "#2dff9a";
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.55, r * 0.6, Math.sin(t * 2) * 0.8, 0, TAU);
      ctx.stroke();
    } else if (skinId === "infinity") {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-r * 0.5, 0, r * 0.65, r * 0.42, 0, 0, TAU);
      ctx.ellipse(r * 0.5, 0, r * 0.65, r * 0.42, 0, 0, TAU);
      ctx.stroke();
    }

    // Crisp accessibility symbol inside the ball (when enabled & skin permits)
    if (showSymbols && skinId !== "cyber") {
      drawSymbol(
        ctx,
        colIdx,
        0,
        0,
        r * 0.44,
        skinId === "eclipse" ? "#ffffff" : "rgba(7,6,15,0.85)",
      );
    }

    ctx.restore();
  }

  function emitSkinTrail(skinId, x, y, colIdx) {
    const s = PJ.Save.get();
    if (s.settings.low || skinId === "classic") return;
    if (Math.random() > 0.52) return;
    const baseCol = PJ.CONST.COLORS[colIdx];
    if (skinId === "fire")
      spawnBurst(
        x,
        y + 8,
        1,
        Math.random() < 0.5 ? "#ff6a00" : "#ffe600",
        28,
        0.35,
      );
    else if (skinId === "ice") spawnBurst(x, y + 6, 1, "#c8f8ff", 22, 0.4);
    else if (
      skinId === "rainbow" ||
      skinId === "aurora" ||
      skinId === "infinity"
    ) {
      spawnBurst(
        x,
        y + 6,
        1,
        PJ.CONST.COLORS[Math.floor(Math.random() * 4)],
        25,
        0.38,
      );
    } else if (skinId === "golden")
      spawnBurst(x, y + 6, 1, "#ffe600", 22, 0.35);
    else if (skinId === "glitch")
      spawnBurst(
        x,
        y,
        1,
        Math.random() < 0.5 ? "#00f0ff" : "#ff2d95",
        40,
        0.24,
      );
    else spawnBurst(x, y + 5, 1, baseCol, 22, 0.32);
  }

  function getZoneForScore(score) {
    const zones = PJ.CONST.ZONES;
    let z = zones[0];
    for (let i = 0; i < zones.length; i++) {
      if (score >= zones[i].minScore) z = zones[i];
    }
    return z;
  }

  function renderFrame(ctx, view, game, state, bgT) {
    const { cw, ch, dpr, scale, ox, lh } = view;
    const s = PJ.Save.get();
    const low = s.settings.low;
    const showSymbols = s.settings.symbols;
    const inGame =
      state === "ready" ||
      state === "play" ||
      state === "paused" ||
      state === "dying" ||
      state === "over";
    const score = game ? game.score : 0;
    const zone = getZoneForScore(score);

    // Clear & Cosmic Gradient Background
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
    bgGrad.addColorStop(0, zone.top);
    bgGrad.addColorStop(1, zone.bot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cw, ch);

    // Parallax Starfield
    const cam = inGame ? game.cam : -bgT * 28;
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const alpha = st.z * (0.42 + 0.2 * Math.sin(bgT * 2 + st.twinkle));
      ctx.globalAlpha = Math.max(0.15, alpha);
      const sy = (((st.y * ch - cam * scale * 0.14 * st.z) % ch) + ch) % ch;
      const sz = 1 + st.z * 1.6;
      ctx.fillRect(st.x * cw, sy, sz, sz);
    }
    ctx.globalAlpha = 1;

    if (!inGame) {
      // Ambient rotating emblem behind menus
      const R = Math.min(cw, ch) * 0.34;
      ctx.globalAlpha = 0.36;
      drawRing(ctx, cw * 0.5, ch * 0.5, R, 15, bgT * 0.65, low, false, false);
      ctx.globalAlpha = 0.18;
      drawRing(
        ctx,
        cw * 0.5,
        ch * 0.5,
        R * 0.68,
        10,
        -bgT * 0.9,
        low,
        false,
        false,
      );
      ctx.globalAlpha = 1;
      return;
    }

    // World Space Transform
    ctx.setTransform(
      dpr * scale,
      0,
      0,
      dpr * scale,
      dpr * ox,
      -dpr * scale * game.cam,
    );
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, game.cam - 60, PJ.CONST.LW, lh + 120);
    ctx.clip();

    // Subtle Side Neon Energy Rails + Elevation Grid Lines
    ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
    ctx.fillRect(0, game.cam - 60, PJ.CONST.LW, lh + 120);
    ctx.strokeStyle = zone.accent;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, game.cam - 60);
    ctx.lineTo(2, game.cam + lh + 60);
    ctx.moveTo(PJ.CONST.LW - 2, game.cam - 60);
    ctx.lineTo(PJ.CONST.LW - 2, game.cam + lh + 60);
    ctx.stroke();

    if (!low) {
      ctx.globalAlpha = 0.07;
      ctx.lineWidth = 1;
      const gridStart = Math.floor((game.cam - 60) / 90) * 90;
      for (let gy = gridStart; gy < game.cam + lh + 60; gy += 90) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(PJ.CONST.LW, gy);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Shockwaves
    for (let i = 0; i < shockwaves.length; i++) {
      const sw = shockwaves[i];
      ctx.globalAlpha = Math.max(0, (sw.life / sw.maxLife) * 0.65);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, PJ.CONST.TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Obstacles
    for (let i = 0; i < game.obs.length; i++) {
      const o = game.obs[i];
      if (o.y + o.ext > game.cam - 30 && o.y - o.ext < game.cam + lh + 30) {
        drawObstacle(ctx, o, game.t, low, showSymbols);
      }
    }

    // Items (Color Switcher Prisms & Coins)
    for (let i = 0; i < game.items.length; i++) {
      const it = game.items[i];
      if (it.collected || it.y < game.cam - 35 || it.y > game.cam + lh + 35)
        continue;
      if (it.kind === "switcher") {
        for (let k = 0; k < 4; k++) {
          const a = game.t * 2.4 + (k * PJ.CONST.TAU) / 4;
          ctx.fillStyle = PJ.CONST.COLORS[k];
          ctx.beginPath();
          ctx.moveTo(it.x, it.y);
          ctx.arc(it.x, it.y, 12.5, a, a + PJ.CONST.TAU / 4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(it.x, it.y, 12.5, 0, PJ.CONST.TAU);
        ctx.stroke();
      } else {
        const rx = 8.5 * Math.abs(Math.cos(game.t * 4.2)) + 1.5;
        ctx.fillStyle = "#ffe600";
        ctx.beginPath();
        ctx.ellipse(it.x, it.y, rx, 8.5, 0, 0, PJ.CONST.TAU);
        ctx.fill();
        ctx.fillStyle = "#fff9c4";
        ctx.fillRect(it.x - 1, it.y - 4.5, 2, 9);
      }
    }

    // Player Ball
    if (state !== "dying") {
      const visible = game.inv <= 0 || ((game.t * 12) | 0) % 2 === 0;
      if (visible) {
        const by =
          state === "ready"
            ? game.ball.y + Math.sin(game.t * 4.2) * 4
            : game.ball.y;
        const activeSkin = game.activeSkin || s.skin;
        drawBall(
          ctx,
          game.ball.x,
          by,
          PJ.CONST.BALL_RADIUS,
          game.ball.c,
          activeSkin,
          game.t,
          showSymbols,
        );
        if (game.inv > 0) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.arc(game.ball.x, by, PJ.CONST.BALL_RADIUS + 5, 0, PJ.CONST.TAU);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    // Particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }

    // Floating Texts ("PERFECT!", "x3 COMBO!", "+1 COIN")
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < floatingTexts.length; i++) {
      const ft = floatingTexts[i];
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.font =
        "900 " + Math.round(14 * ft.scale) + "px system-ui, sans-serif";
      ctx.fillStyle = "#07060f";
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  PJ.Renderer = {
    drawBall,
    drawSymbol,
    clearEffects,
    spawnBurst,
    spawnShockwave,
    spawnFloatingText,
    emitSkinTrail,
    updateEffects,
    renderFrame,
    getZoneForScore,
  };
})(window);
