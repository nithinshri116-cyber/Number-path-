/* ==========================================================================
   player.js — Player State, Smooth Movement, Trail & Canvas Rendering
   ========================================================================== */
(function (global) {
  "use strict";

  const NumberPath = (global.NumberPath = global.NumberPath || {});

  class Player {
    constructor(startPos) {
      this.r = 0;
      this.c = 0;
      this.vr = 0;
      this.vc = 0;
      this.moves = 0;
      this.facing = { dr: -1, dc: 0 };
      this.trail = [];
      this.bumpOffset = { dr: 0, dc: 0, timer: 0 };
      if (startPos) {
        this.reset(startPos);
      }
    }

    reset(startPos) {
      this.r = startPos.r;
      this.c = startPos.c;
      this.vr = startPos.r;
      this.vc = startPos.c;
      this.moves = 0;
      this.facing = { dr: -1, dc: 0 };
      this.trail = [{ r: startPos.r, c: startPos.c }];
      this.bumpOffset = { dr: 0, dc: 0, timer: 0 };
    }

    moveTo(r, c) {
      this.facing = {
        dr: Math.sign(r - this.r),
        dc: Math.sign(c - this.c)
      };
      this.r = r;
      this.c = c;
      this.moves += 1;
      this.trail.push({ r, c });
    }

    triggerBump(dr, dc) {
      this.facing = { dr, dc };
      this.bumpOffset = { dr, dc, timer: 0.16 };
    }

    createSnapshot() {
      return {
        r: this.r,
        c: this.c,
        moves: this.moves,
        facing: { ...this.facing },
        trail: this.trail.map((p) => ({ r: p.r, c: p.c }))
      };
    }

    restoreSnapshot(snap) {
      this.r = snap.r;
      this.c = snap.c;
      this.moves = snap.moves;
      this.facing = { ...snap.facing };
      this.trail = snap.trail.map((p) => ({ r: p.r, c: p.c }));
      this.bumpOffset = { dr: 0, dc: 0, timer: 0 };
    }

    update(dt) {
      const lerpSpeed = Math.min(1, dt * 18);
      this.vr += (this.r - this.vr) * lerpSpeed;
      this.vc += (this.c - this.vc) * lerpSpeed;

      if (Math.abs(this.r - this.vr) < 0.002) this.vr = this.r;
      if (Math.abs(this.c - this.vc) < 0.002) this.vc = this.c;

      if (this.bumpOffset.timer > 0) {
        this.bumpOffset.timer = Math.max(0, this.bumpOffset.timer - dt);
      }
    }

    renderTrail(ctx, metrics) {
      if (this.trail.length < 2) return;

      ctx.save();
      ctx.beginPath();
      this.trail.forEach((pt, idx) => {
        const center = metrics.cellCenter(pt.r, pt.c);
        if (idx === 0) ctx.moveTo(center.x, center.y);
        else ctx.lineTo(center.x, center.y);
      });
      const current = metrics.cellCenter(this.vr, this.vc);
      ctx.lineTo(current.x, current.y);

      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = Math.max(4, metrics.cellSize * 0.14);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();

      ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
      ctx.lineWidth = Math.max(2, metrics.cellSize * 0.05);
      ctx.stroke();
      ctx.restore();
    }

    render(ctx, metrics, timeSec, status) {
      this.renderTrail(ctx, metrics);

      const center = metrics.cellCenter(this.vr, this.vc);
      let bumpX = 0;
      let bumpY = 0;
      if (this.bumpOffset.timer > 0) {
        const progress = this.bumpOffset.timer / 0.16;
        const mag = Math.sin(progress * Math.PI) * metrics.cellSize * 0.18;
        bumpX = this.bumpOffset.dc * mag;
        bumpY = this.bumpOffset.dr * mag;
      }

      const px = center.x + bumpX;
      const py = center.y + bumpY;
      const pulse = 1 + Math.sin(timeSec * 5) * 0.035;
      const radius = metrics.cellSize * 0.31 * pulse;

      ctx.save();

      // Outer neon aura
      const auraColor =
        status === "defeat"
          ? "rgba(251, 113, 133, 0.45)"
          : status === "victory"
          ? "rgba(52, 211, 153, 0.55)"
          : "rgba(56, 189, 248, 0.42)";

      const aura = ctx.createRadialGradient(px, py, radius * 0.2, px, py, radius * 1.9);
      aura.addColorStop(0, auraColor);
      aura.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(px, py, radius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Main runner sphere
      const bodyGrad = ctx.createRadialGradient(
        px - radius * 0.3,
        py - radius * 0.3,
        radius * 0.12,
        px,
        py,
        radius
      );
      if (status === "defeat") {
        bodyGrad.addColorStop(0, "#fecdd3");
        bodyGrad.addColorStop(0.55, "#fb7185");
        bodyGrad.addColorStop(1, "#be123c");
      } else if (status === "victory") {
        bodyGrad.addColorStop(0, "#d1fae5");
        bodyGrad.addColorStop(0.55, "#34d399");
        bodyGrad.addColorStop(1, "#059669");
      } else {
        bodyGrad.addColorStop(0, "#e0f2fe");
        bodyGrad.addColorStop(0.55, "#38bdf8");
        bodyGrad.addColorStop(1, "#0284c7");
      }

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
      ctx.stroke();

      // Directional visor / eyes
      const fx = this.facing.dc;
      const fy = this.facing.dr;
      const perpX = -fy;
      const perpY = fx;
      const eyeForward = radius * 0.28;
      const eyeSpread = radius * 0.26;
      const eyeRadius = Math.max(2.2, radius * 0.14);

      ctx.fillStyle = "#091020";
      [-1, 1].forEach((side) => {
        const ex = px + fx * eyeForward + perpX * eyeSpread * side;
        const ey = py + fy * eyeForward + perpY * eyeSpread * side;
        ctx.beginPath();
        ctx.arc(ex, ey, eyeRadius, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }
  }

  NumberPath.Player = Player;
})(window);
