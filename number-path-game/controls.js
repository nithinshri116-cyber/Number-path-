/* ==========================================================================
   controls.js — Keyboard, Mouse Click, Touch Swipe & D-Pad Input Handling
   ========================================================================== */
(function (global) {
  "use strict";

  const NumberPath = (global.NumberPath = global.NumberPath || {});

  class InputController {
    constructor({ canvas, board, onMove, onUndo, onRestart, onToggleMute, onEscape, getPlayerPos }) {
      this.canvas = canvas;
      this.board = board;
      this.onMove = onMove;
      this.onUndo = onUndo;
      this.onRestart = onRestart;
      this.onToggleMute = onToggleMute;
      this.onEscape = onEscape;
      this.getPlayerPos = getPlayerPos;

      this.touchStart = null;
      this._bindEvents();
    }

    _bindEvents() {
      global.addEventListener("keydown", (e) => {
        if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
          return;
        }

        const key = e.key.toLowerCase();
        if (key === "arrowup" || key === "w") {
          e.preventDefault();
          this.onMove(-1, 0);
        } else if (key === "arrowdown" || key === "s") {
          e.preventDefault();
          this.onMove(1, 0);
        } else if (key === "arrowleft" || key === "a") {
          e.preventDefault();
          this.onMove(0, -1);
        } else if (key === "arrowright" || key === "d") {
          e.preventDefault();
          this.onMove(0, 1);
        } else if (key === "z" || key === "backspace") {
          e.preventDefault();
          this.onUndo();
        } else if (key === "r") {
          e.preventDefault();
          this.onRestart();
        } else if (key === "m") {
          e.preventDefault();
          this.onToggleMute();
        } else if (key === "escape") {
          this.onEscape();
        }
      });

      // Canvas hover highlight
      this.canvas.addEventListener("mousemove", (e) => {
        const cell = this.board.pixelToCell(e.clientX, e.clientY);
        this.board.setHoverCell(cell);
      });

      this.canvas.addEventListener("mouseleave", () => {
        this.board.setHoverCell(null);
      });

      // Click adjacent tile to step
      this.canvas.addEventListener("click", (e) => {
        const cell = this.board.pixelToCell(e.clientX, e.clientY);
        if (!cell) return;
        const playerPos = this.getPlayerPos();
        const dr = cell.r - playerPos.r;
        const dc = cell.c - playerPos.c;
        if (Math.abs(dr) + Math.abs(dc) === 1) {
          this.onMove(dr, dc);
        }
      });

      // Touch swipe support
      this.canvas.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length !== 1) return;
          const t = e.touches[0];
          this.touchStart = { x: t.clientX, y: t.clientY };
        },
        { passive: true }
      );

      this.canvas.addEventListener(
        "touchend",
        (e) => {
          if (!this.touchStart || e.changedTouches.length === 0) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - this.touchStart.x;
          const dy = t.clientY - this.touchStart.y;
          this.touchStart = null;

          const threshold = 24;
          if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) {
            return;
          }
          if (Math.abs(dx) > Math.abs(dy)) {
            this.onMove(0, dx > 0 ? 1 : -1);
          } else {
            this.onMove(dy > 0 ? 1 : -1, 0);
          }
        },
        { passive: true }
      );

      // D-pad buttons
      const dpadMap = [
        ["dpad-up", -1, 0],
        ["dpad-down", 1, 0],
        ["dpad-left", 0, -1],
        ["dpad-right", 0, 1]
      ];
      dpadMap.forEach(([id, dr, dc]) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener("click", () => this.onMove(dr, dc));
        }
      });
    }
  }

  NumberPath.Controls = InputController;
})(window);
