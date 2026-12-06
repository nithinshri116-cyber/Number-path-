/* ==========================================================================
   ui.js — HUD, Modals, Overlays, Toasts & LocalStorage Progress
   ========================================================================== */
(function (global) {
  "use strict";

  const NumberPath = (global.NumberPath = global.NumberPath || {});
  const PROGRESS_KEY = "numberPath_progress_v1";

  class UIController {
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.toastTimer = null;
      this.progress = this._loadProgress();

      this.els = {
        levelBadge: document.getElementById("hud-level-badge"),
        levelName: document.getElementById("hud-level-name"),
        btnPrevLevel: document.getElementById("btn-prev-level"),
        btnNextLevel: document.getElementById("btn-next-level"),
        btnLevels: document.getElementById("btn-levels"),
        btnHowTo: document.getElementById("btn-how-to"),
        btnMute: document.getElementById("btn-mute"),

        ruleBadge: document.getElementById("rule-badge"),
        ruleDescription: document.getElementById("rule-description"),
        ruleProgress: document.getElementById("rule-progress"),

        statMoves: document.getElementById("stat-moves"),
        statPar: document.getElementById("stat-par"),
        statBest: document.getElementById("stat-best"),
        statObjective: document.getElementById("stat-objective"),

        btnUndo: document.getElementById("btn-undo"),
        btnRestart: document.getElementById("btn-restart"),

        toast: document.getElementById("game-toast"),

        overlayVictory: document.getElementById("overlay-victory"),
        victoryStars: document.getElementById("victory-stars"),
        victorySubtitle: document.getElementById("victory-subtitle"),
        btnVictoryReplay: document.getElementById("btn-victory-replay"),
        btnVictoryNext: document.getElementById("btn-victory-next"),

        overlayDefeat: document.getElementById("overlay-defeat"),
        defeatReason: document.getElementById("defeat-reason"),
        btnDefeatUndo: document.getElementById("btn-defeat-undo"),
        btnDefeatRestart: document.getElementById("btn-defeat-restart"),

        modalLevels: document.getElementById("modal-levels"),
        levelsGrid: document.getElementById("levels-grid"),
        totalStarsLabel: document.getElementById("total-stars-label"),
        btnCloseLevels: document.getElementById("btn-close-levels"),
        btnResetProgress: document.getElementById("btn-reset-progress"),

        modalHowTo: document.getElementById("modal-howto"),
        btnCloseHowTo: document.getElementById("btn-close-howto")
      };

      this._bindButtons();
    }

    _loadProgress() {
      try {
        const raw = global.localStorage.getItem(PROGRESS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch (_) {
        return {};
      }
    }

    _saveProgress() {
      try {
        global.localStorage.setItem(PROGRESS_KEY, JSON.stringify(this.progress));
      } catch (_) {
        // Ignore storage errors
      }
    }

    calculateStars(moves, par) {
      if (moves <= par) return 3;
      if (moves <= par + 4) return 2;
      return 1;
    }

    recordWin(level, moves) {
      const stars = this.calculateStars(moves, level.par);
      const prev = this.progress[level.id];
      const bestMoves = prev ? Math.min(prev.bestMoves, moves) : moves;
      const bestStars = prev ? Math.max(prev.stars, stars) : stars;
      this.progress[level.id] = { bestMoves, stars: bestStars };
      this._saveProgress();
      return stars;
    }

    getLevelRecord(levelId) {
      return this.progress[levelId] || null;
    }

    _bindButtons() {
      this.els.btnPrevLevel.addEventListener("click", () => this.callbacks.onPrevLevel());
      this.els.btnNextLevel.addEventListener("click", () => this.callbacks.onNextLevel());
      this.els.btnUndo.addEventListener("click", () => this.callbacks.onUndo());
      this.els.btnRestart.addEventListener("click", () => this.callbacks.onRestart());
      this.els.btnMute.addEventListener("click", () => this.callbacks.onToggleMute());

      this.els.btnVictoryReplay.addEventListener("click", () => this.callbacks.onRestart());
      this.els.btnVictoryNext.addEventListener("click", () => this.callbacks.onNextLevel());

      this.els.btnDefeatUndo.addEventListener("click", () => this.callbacks.onUndo());
      this.els.btnDefeatRestart.addEventListener("click", () => this.callbacks.onRestart());

      this.els.btnLevels.addEventListener("click", () => this.openLevelsModal());
      this.els.btnCloseLevels.addEventListener("click", () => this.closeModals());
      this.els.btnResetProgress.addEventListener("click", () => {
        this.progress = {};
        this._saveProgress();
        this.callbacks.onProgressReset();
        this.openLevelsModal();
      });

      this.els.btnHowTo.addEventListener("click", () => this.openHowToModal());
      this.els.btnCloseHowTo.addEventListener("click", () => this.closeModals());

      [this.els.modalLevels, this.els.modalHowTo].forEach((backdrop) => {
        backdrop.addEventListener("click", (e) => {
          if (e.target === backdrop) this.closeModals();
        });
      });
    }

    updateMuteButton(isMuted) {
      this.els.btnMute.textContent = isMuted ? "🔇" : "🔊";
      this.els.btnMute.title = isMuted ? "Unmute Sound (M)" : "Mute Sound (M)";
    }

    updateHUD({ levelIndex, totalLevels, level, moves, ruleState, canUndo }) {
      const Rules = NumberPath.Rules;
      const meta = Rules.getRuleMeta(ruleState.mode);
      const record = this.getLevelRecord(level.id);

      this.els.levelBadge.textContent = "LEVEL " + (levelIndex + 1) + " / " + totalLevels;
      this.els.levelName.textContent = level.name;
      this.els.btnPrevLevel.disabled = levelIndex === 0;
      this.els.btnNextLevel.disabled = levelIndex >= totalLevels - 1;

      this.els.ruleBadge.textContent = meta.label;
      this.els.ruleBadge.className = "rule-badge " + meta.badgeClass;
      this.els.ruleDescription.textContent = meta.description;
      this.els.ruleProgress.textContent = Rules.getProgressText(ruleState);

      this.els.statMoves.textContent = String(moves);
      this.els.statPar.textContent = String(level.par);
      this.els.statBest.textContent = record ? String(record.bestMoves) : "—";
      this.els.statObjective.textContent = Rules.getCollectedSummary(ruleState);

      this.els.btnUndo.disabled = !canUndo;
    }

    showToast(message, variant = "warning") {
      const el = this.els.toast;
      el.textContent = message;
      el.className = "game-toast";
      if (variant === "success") el.classList.add("toast-success");
      else if (variant === "error") el.classList.add("toast-error");

      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        el.classList.add("hidden");
      }, 2100);
    }

    hideOverlays() {
      this.els.overlayVictory.classList.add("hidden");
      this.els.overlayDefeat.classList.add("hidden");
    }

    showVictory({ stars, moves, par, hasNext }) {
      const filled = "★".repeat(stars);
      const empty = "☆".repeat(3 - stars);
      this.els.victoryStars.textContent = filled + empty;
      this.els.victorySubtitle.textContent =
        "Solved in " + moves + " moves (Par " + par + ")";
      this.els.btnVictoryNext.textContent = hasNext ? "Next Level →" : "All Levels Clear!";
      this.els.btnVictoryNext.disabled = !hasNext;
      this.els.overlayVictory.classList.remove("hidden");
    }

    showDefeat(reason, canUndo) {
      this.els.defeatReason.textContent = reason;
      this.els.btnDefeatUndo.disabled = !canUndo;
      this.els.overlayDefeat.classList.remove("hidden");
    }

    openLevelsModal() {
      const levels = NumberPath.LEVELS;
      const currentIdx = this.callbacks.getCurrentLevelIndex();
      this.els.levelsGrid.innerHTML = "";

      let totalStars = 0;
      levels.forEach((lvl, idx) => {
        const rec = this.getLevelRecord(lvl.id);
        const stars = rec ? rec.stars : 0;
        totalStars += stars;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "level-tile" + (idx === currentIdx ? " current" : "");

        const starStr = "★".repeat(stars) + "☆".repeat(3 - stars);
        const ruleLabel = NumberPath.Rules.getRuleMeta(lvl.rule.mode).label;
        const bestLabel = rec ? "Best: " + rec.bestMoves : "Par: " + lvl.par;

        btn.innerHTML =
          '<div class="level-tile-top"><span>LVL ' +
          lvl.id +
          '</span><span class="level-tile-stars">' +
          starStr +
          '</span></div>' +
          '<div class="level-tile-name">' +
          lvl.name +
          '</div>' +
          '<div class="level-tile-meta">' +
          ruleLabel +
          " · " +
          bestLabel +
          "</div>";

        btn.addEventListener("click", () => {
          this.closeModals();
          this.callbacks.onSelectLevel(idx);
        });

        this.els.levelsGrid.appendChild(btn);
      });

      this.els.totalStarsLabel.textContent = "★ " + totalStars + " / " + levels.length * 3 + " Stars";
      this.els.modalLevels.classList.remove("hidden");
    }

    openHowToModal() {
      this.els.modalHowTo.classList.remove("hidden");
    }

    closeModals() {
      this.els.modalLevels.classList.add("hidden");
      this.els.modalHowTo.classList.add("hidden");
    }

    isModalOpen() {
      return (
        !this.els.modalLevels.classList.contains("hidden") ||
        !this.els.modalHowTo.classList.contains("hidden")
      );
    }
  }

  NumberPath.UI = UIController;
})(window);
