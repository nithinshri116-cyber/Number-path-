/* ==========================================================================
   board.js — HTML5 Canvas Grid Renderer, Animations & Particle Effects
   ========================================================================== */
(function (global) {
  "use strict";

  const NumberPath = (global.NumberPath = global.NumberPath || {});

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  class Board {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.logicalSize = 600;
      this.dpr = 1;
      this.hoverCell = null;
      this.particles = [];
      this.floatingTexts = [];
      this.metrics = null;

      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const cssSize = Math.max(240, Math.floor(Math.min(rect.width || 600, rect.height || 600)));
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.logicalSize = cssSize;
      this.canvas.width = Math.floor(cssSize * this.dpr);
      this.canvas.height = Math.floor(cssSize * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    computeMetrics(level) {
      const pad = 16;
      const gap = Math.max(5, Math.floor(this.logicalSize * 0.012));
      const maxDim = Math.max(level.rows, level.cols);
      const usable = this.logicalSize - pad * 2 - gap * (maxDim - 1);
      const cellSize = Math.floor(usable / maxDim);

      const totalW = cellSize * level.cols + gap * (level.cols - 1);
      const totalH = cellSize * level.rows + gap * (level.rows - 1);
      const offsetX = Math.floor((this.logicalSize - totalW) / 2);
      const offsetY = Math.floor((this.logicalSize - totalH) / 2);

      this.metrics = {
        cellSize,
        gap,
        offsetX,
        offsetY,
        rows: level.rows,
        cols: level.cols,
        cellTopLeft(r, c) {
          return {
            x: offsetX + c * (cellSize + gap),
            y: offsetY + r * (cellSize + gap)
          };
        },
        cellCenter(r, c) {
          return {
            x: offsetX + c * (cellSize + gap) + cellSize / 2,
            y: offsetY + r * (cellSize + gap) + cellSize / 2
          };
        }
      };

      return this.metrics;
    }

    pixelToCell(clientX, clientY) {
      if (!this.metrics) return null;
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const { offsetX, offsetY, cellSize, gap, rows, cols } = this.metrics;
      const step = cellSize + gap;
      const c = Math.floor((x - offsetX) / step);
      const r = Math.floor((y - offsetY) / step);

      if (r < 0 || r >= rows || c < 0 || c >= cols) return null;

      const localX = (x - offsetX) - c * step;
      const localY = (y - offsetY) - r * step;
      if (localX > cellSize || localY > cellSize) return null;

      return { r, c };
    }

    setHoverCell(cell) {
      this.hoverCell = cell;
    }

    spawnBurst(r, c, color, count = 14) {
      if (!this.metrics) return;
      const center = this.metrics.cellCenter(r, c);
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 55 + Math.random() * 110;
        this.particles.push({
          x: center.x,
          y: center.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          size: 2.5 + Math.random() * 3,
          color
        });
      }
    }

    spawnFloatingText(r, c, text, color = "#34d399") {
      if (!this.metrics) return;
      const center = this.metrics.cellCenter(r, c);
      this.floatingTexts.push({
        x: center.x,
        y: center.y - 6,
        text,
        color,
        life: 0.75,
        maxLife: 0.75
      });
    }

    clearEffects() {
      this.particles = [];
      this.floatingTexts = [];
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
        const ft = this.floatingTexts[i];
        ft.y -= 34 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    render(state) {
      const { level, player, ruleState, hazardState, timeSec, status } = state;
      const ctx = this.ctx;
      const metrics = this.computeMetrics(level);
      const { cellSize } = metrics;
      const Hazards = NumberPath.Hazards;
      const Rules = NumberPath.Rules;

      ctx.clearRect(0, 0, this.logicalSize, this.logicalSize);

      // Subtle canvas backdrop glow
      const bgGrad = ctx.createRadialGradient(
        this.logicalSize * 0.5,
        this.logicalSize * 0.5,
        20,
        this.logicalSize * 0.5,
        this.logicalSize * 0.5,
        this.logicalSize * 0.72
      );
      bgGrad.addColorStop(0, "#111b33");
      bgGrad.addColorStop(1, "#090e1c");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.logicalSize, this.logicalSize);

      const wallSet = new Set(level.walls.map((w) => w[0] + "," + w[1]));
      const numberMap = new Map();
      level.numbers.forEach((n) => numberMap.set(n.r + "," + n.c, n));

      const goalUnlocked = Rules.isGoalUnlocked(ruleState);

      // Draw every grid tile
      for (let r = 0; r < level.rows; r += 1) {
        for (let c = 0; c < level.cols; c += 1) {
          const key = r + "," + c;
          const pos = metrics.cellTopLeft(r, c);
          const center = metrics.cellCenter(r, c);
          const isWall = wallSet.has(key);
          const crumble = Hazards.getCrumbleAt(hazardState, r, c);
          const spike = Hazards.getSpikeAt(hazardState, r, c);
          const gate = Hazards.getGateAt(hazardState, r, c);
          const sw = Hazards.getSwitchAt(hazardState, r, c);
          const isStart = level.start.r === r && level.start.c === c;
          const isGoal = level.goal.r === r && level.goal.c === c;
          const numTile = numberMap.get(key);

          const isAdjacentToPlayer =
            Math.abs(r - player.r) + Math.abs(c - player.c) === 1;
          const isHovered =
            this.hoverCell && this.hoverCell.r === r && this.hoverCell.c === c;

          // Base tile rendering
          ctx.save();
          drawRoundedRect(ctx, pos.x, pos.y, cellSize, cellSize, Math.max(8, cellSize * 0.16));

          if (isWall) {
            ctx.fillStyle = "#0b1120";
            ctx.fill();
            ctx.strokeStyle = "rgba(100, 116, 139, 0.22)";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Inner wall block bevel
            const inset = cellSize * 0.16;
            drawRoundedRect(
              ctx,
              pos.x + inset,
              pos.y + inset,
              cellSize - inset * 2,
              cellSize - inset * 2,
              5
            );
            ctx.fillStyle = "#1e293b";
            ctx.fill();
          } else if (crumble && crumble.broken) {
            // Broken void tile
            ctx.fillStyle = "rgba(4, 7, 15, 0.88)";
            ctx.fill();
            ctx.strokeStyle = "rgba(100, 116, 139, 0.14)";
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            // Normal / special passable floor
            ctx.fillStyle = crumble ? "#1c2b45" : "#152038";
            ctx.fill();

            ctx.strokeStyle =
              isHovered && isAdjacentToPlayer && status === "playing"
                ? "rgba(56, 189, 248, 0.85)"
                : "rgba(148, 163, 184, 0.16)";
            ctx.lineWidth = isHovered && isAdjacentToPlayer ? 2.2 : 1.2;
            ctx.stroke();

            if (isHovered && isAdjacentToPlayer && status === "playing") {
              ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
              ctx.fill();
            }
          }
          ctx.restore();

          if (isWall || (crumble && crumble.broken)) continue;

          // Crumble glass cracks
          if (crumble && !crumble.broken) {
            ctx.save();
            ctx.strokeStyle = "rgba(186, 230, 253, 0.45)";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(pos.x + cellSize * 0.2, pos.y + cellSize * 0.22);
            ctx.lineTo(center.x - 2, center.y + 3);
            ctx.lineTo(pos.x + cellSize * 0.78, pos.y + cellSize * 0.35);
            ctx.moveTo(center.x - 2, center.y + 3);
            ctx.lineTo(pos.x + cellSize * 0.34, pos.y + cellSize * 0.8);
            ctx.stroke();
            ctx.restore();
          }

          // Pulse Spikes
          if (spike) {
            const armed = Hazards.isSpikeArmed(spike, player.moves);
            const until = Hazards.turnsUntilSpikeArmed(spike, player.moves);
            ctx.save();
            if (armed) {
              drawRoundedRect(
                ctx,
                pos.x + 4,
                pos.y + 4,
                cellSize - 8,
                cellSize - 8,
                Math.max(6, cellSize * 0.12)
              );
              ctx.fillStyle = "rgba(251, 113, 133, 0.2)";
              ctx.fill();
              ctx.strokeStyle = "rgba(251, 113, 133, 0.8)";
              ctx.lineWidth = 1.6;
              ctx.stroke();

              // 4 spike triangles
              const sOff = cellSize * 0.18;
              const sRad = cellSize * 0.09;
              ctx.fillStyle = "#fb7185";
              [
                [-sOff, -sOff],
                [sOff, -sOff],
                [-sOff, sOff],
                [sOff, sOff]
              ].forEach(([dx, dy]) => {
                ctx.beginPath();
                ctx.moveTo(center.x + dx, center.y + dy - sRad);
                ctx.lineTo(center.x + dx - sRad * 0.8, center.y + dy + sRad * 0.8);
                ctx.lineTo(center.x + dx + sRad * 0.8, center.y + dy + sRad * 0.8);
                ctx.closePath();
                ctx.fill();
              });
            } else {
              // Safe retracted spike holes + countdown indicator
              ctx.fillStyle = "rgba(251, 113, 133, 0.32)";
              const sOff = cellSize * 0.18;
              [
                [-sOff, -sOff],
                [sOff, -sOff],
                [-sOff, sOff],
                [sOff, sOff]
              ].forEach(([dx, dy]) => {
                ctx.beginPath();
                ctx.arc(center.x + dx, center.y + dy, 3, 0, Math.PI * 2);
                ctx.fill();
              });

              ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
              ctx.font = "700 " + Math.max(10, Math.floor(cellSize * 0.18)) + "px sans-serif";
              ctx.textAlign = "right";
              ctx.textBaseline = "bottom";
              ctx.fillText(String(until), pos.x + cellSize - 6, pos.y + cellSize - 4);
            }
            ctx.restore();
          }

          // Laser Gates
          if (gate) {
            ctx.save();
            if (!gate.open) {
              drawRoundedRect(
                ctx,
                pos.x + 4,
                pos.y + 4,
                cellSize - 8,
                cellSize - 8,
                Math.max(6, cellSize * 0.12)
              );
              ctx.fillStyle = "rgba(251, 191, 36, 0.16)";
              ctx.fill();
              ctx.strokeStyle = "#fbbf24";
              ctx.lineWidth = 2;
              ctx.stroke();

              // Horizontal laser bars
              ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
              ctx.lineWidth = 2.5;
              [-0.18, 0, 0.18].forEach((offset) => {
                ctx.beginPath();
                ctx.moveTo(pos.x + 8, center.y + cellSize * offset);
                ctx.lineTo(pos.x + cellSize - 8, center.y + cellSize * offset);
                ctx.stroke();
              });
            } else {
              ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
              ctx.setLineDash([4, 4]);
              ctx.lineWidth = 1.5;
              drawRoundedRect(ctx, pos.x + 5, pos.y + 5, cellSize - 10, cellSize - 10, 6);
              ctx.stroke();
              ctx.setLineDash([]);
            }
            ctx.restore();
          }

          // Pressure Switch
          if (sw) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(center.x, center.y, cellSize * 0.26, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(251, 191, 36, 0.18)";
            ctx.fill();
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = "#fde68a";
            ctx.font = "700 " + Math.floor(cellSize * 0.28) + "px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("⚡", center.x, center.y + 1);
            ctx.restore();
          }

          // Start Label
          if (isStart) {
            ctx.save();
            ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
            ctx.font = "700 " + Math.max(10, Math.floor(cellSize * 0.18)) + "px sans-serif";
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            ctx.fillText("START", pos.x + 6, pos.y + 5);
            ctx.restore();
          }

          // Goal Portal
          if (isGoal) {
            ctx.save();
            const gPulse = 1 + Math.sin(timeSec * 4) * 0.08;
            const portalR = cellSize * 0.31 * gPulse;
            ctx.beginPath();
            ctx.arc(center.x, center.y, portalR, 0, Math.PI * 2);
            if (goalUnlocked) {
              ctx.fillStyle = "rgba(52, 211, 153, 0.26)";
              ctx.fill();
              ctx.strokeStyle = "#34d399";
              ctx.lineWidth = 3;
              ctx.stroke();

              ctx.fillStyle = "#d1fae5";
              ctx.font = "700 " + Math.floor(cellSize * 0.24) + "px sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText("GOAL", center.x, center.y);
            } else {
              ctx.fillStyle = "rgba(100, 116, 139, 0.16)";
              ctx.fill();
              ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
              ctx.lineWidth = 2;
              ctx.setLineDash([5, 4]);
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.fillStyle = "#94a3b8";
              ctx.font = "700 " + Math.floor(cellSize * 0.24) + "px sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText("🔒", center.x, center.y + 1);
            }
            ctx.restore();
          }

          // Number Tile
          if (numTile) {
            const collected = Rules.isCollected(ruleState, r, c);
            const label = Rules.formatTileValue(ruleState.mode, numTile.value);
            const isNextTarget =
              !collected &&
              ((ruleState.mode === "SEQUENCE" && numTile.value === ruleState.nextExpected) ||
                (ruleState.mode === "PARITY" &&
                  Rules.canStepOnNumber(ruleState, numTile).ok));

            ctx.save();
            if (collected) {
              ctx.fillStyle = "rgba(52, 211, 153, 0.12)";
              ctx.beginPath();
              ctx.arc(center.x, center.y, cellSize * 0.25, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = "rgba(110, 231, 183, 0.45)";
              ctx.font = "700 " + Math.floor(cellSize * 0.28) + "px sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(label, center.x, center.y + 1);
            } else {
              const badgeR = cellSize * 0.31;
              ctx.beginPath();
              ctx.arc(center.x, center.y, badgeR, 0, Math.PI * 2);

              if (ruleState.mode === "TARGET_SUM" && numTile.value < 0) {
                ctx.fillStyle = "rgba(251, 113, 133, 0.22)";
                ctx.strokeStyle = "#fb7185";
              } else if (ruleState.mode === "TARGET_SUM") {
                ctx.fillStyle = "rgba(251, 191, 36, 0.2)";
                ctx.strokeStyle = "#fbbf24";
              } else if (isNextTarget) {
                ctx.fillStyle = "rgba(56, 189, 248, 0.26)";
                ctx.strokeStyle = "#38bdf8";
              } else {
                ctx.fillStyle = "rgba(167, 139, 250, 0.18)";
                ctx.strokeStyle = "#a78bfa";
              }

              ctx.fill();
              ctx.lineWidth = isNextTarget ? 2.6 : 1.8;
              ctx.stroke();

              ctx.fillStyle = "#f8fafc";
              ctx.font = "700 " + Math.floor(cellSize * 0.34) + "px sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(label, center.x, center.y + 1);
            }
            ctx.restore();
          }
        }
      }

      // Draw Patrol Sentinels on top of floor
      hazardState.sentinels.forEach((sent) => {
        const curPos = sent.path[sent.index];
        const nextStep = Hazards.getNextSentinelStep(sent);
        const curCenter = metrics.cellCenter(curPos[0], curPos[1]);
        const nextCenter = metrics.cellCenter(nextStep.pos[0], nextStep.pos[1]);

        ctx.save();
        // Faint patrol path hint
        ctx.strokeStyle = "rgba(249, 115, 22, 0.18)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        sent.path.forEach((p, idx) => {
          const pc = metrics.cellCenter(p[0], p[1]);
          if (idx === 0) ctx.moveTo(pc.x, pc.y);
          else ctx.lineTo(pc.x, pc.y);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        // Next-move direction arrow
        const dx = nextCenter.x - curCenter.x;
        const dy = nextCenter.y - curCenter.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;
        const arrowX = curCenter.x + ux * cellSize * 0.38;
        const arrowY = curCenter.y + uy * cellSize * 0.38;
        ctx.fillStyle = "rgba(251, 146, 60, 0.9)";
        ctx.beginPath();
        ctx.arc(arrowX, arrowY, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Sentinel diamond body
        const sR = cellSize * 0.27;
        ctx.translate(curCenter.x, curCenter.y);
        ctx.rotate(timeSec * 1.4);
        ctx.fillStyle = "#f97316";
        ctx.strokeStyle = "#ffedd5";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -sR);
        ctx.lineTo(sR, 0);
        ctx.lineTo(0, sR);
        ctx.lineTo(-sR, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#090e1a";
        ctx.beginPath();
        ctx.arc(0, 0, sR * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Render Player Trail & Runner
      player.render(ctx, metrics, timeSec, status);

      // Render Particles
      this.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Render Floating Texts
      this.floatingTexts.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = ft.color;
        ctx.font = "700 15px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });
    }
  }

  NumberPath.Board = Board;
})(window);
