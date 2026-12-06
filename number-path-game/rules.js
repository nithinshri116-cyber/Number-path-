/* ==========================================================================
   rules.js — Mathematical Rule Engine, Live Scoring & Mistake Penalties
   ========================================================================== */
(function (global) {
  "use strict";

  const NumberPath = (global.NumberPath = global.NumberPath || {});

  const DEFAULT_PENALTY_CONFIG = {
    scorePenalty: 50,
    movePenalty: 0,
    maxMistakes: 5,
    pointsPerValidNumber: 100,
    pointsPerSafeTile: 20,
    exitClearBonus: 500
  };

  function isPrime(n) {
    if (n < 2 || !Number.isInteger(n)) return false;
    for (let d = 2; d * d <= n; d += 1) {
      if (n % d === 0) return false;
    }
    return true;
  }

  function getPenaltyConfig(level) {
    return Object.assign({}, DEFAULT_PENALTY_CONFIG, (level && level.mistakePenalty) || {});
  }

  function getRuleMeta(rule) {
    const mode = typeof rule === "string" ? rule : rule.mode;
    const divisor = typeof rule === "object" && rule.divisor ? rule.divisor : 3;

    switch (mode) {
      case "EVEN_NUMBERS":
        return {
          label: "EVEN NUMBERS",
          badgeClass: "mode-sequence",
          description: "Walk only on even numbers (2, 4, 6, 8, 10...) to reach EXIT."
        };
      case "ODD_NUMBERS":
        return {
          label: "ODD NUMBERS",
          badgeClass: "mode-parity",
          description: "Walk only on odd numbers (1, 3, 5, 7, 9...) to reach EXIT."
        };
      case "MULTIPLES":
        return {
          label: "MULTIPLES OF " + divisor,
          badgeClass: "mode-target_sum",
          description:
            "Walk only on multiples of " +
            divisor +
            " (" +
            divisor +
            ", " +
            divisor * 2 +
            ", " +
            divisor * 3 +
            "...) to reach EXIT."
        };
      case "ASCENDING":
        return {
          label: "ASCENDING ORDER",
          badgeClass: "mode-ascending",
          description: "Each number you step on must be strictly greater than the previous number."
        };
      case "PRIME_NUMBERS":
        return {
          label: "PRIME NUMBERS",
          badgeClass: "mode-parity",
          description: "Walk only on prime numbers (2, 3, 5, 7, 11, 13...) to reach EXIT."
        };
      default:
        return {
          label: "NUMBER RULE",
          badgeClass: "mode-sequence",
          description: "Follow the mathematical rule to reach EXIT."
        };
    }
  }

  function createRuleState(level) {
    const rule = level.rule || {};
    const penalty = getPenaltyConfig(level);
    return {
      mode: rule.mode,
      divisor: rule.divisor || 3,
      lastValue: -Infinity,
      score: 0,
      mistakes: 0,
      penaltyConfig: penalty,
      collectedKeys: [],
      scoredKeys: [],
      discoveredInvalidKeys: []
    };
  }

  function cloneRuleState(state) {
    return {
      mode: state.mode,
      divisor: state.divisor,
      lastValue: state.lastValue,
      score: state.score,
      mistakes: state.mistakes,
      penaltyConfig: { ...state.penaltyConfig },
      collectedKeys: state.collectedKeys.slice(),
      scoredKeys: state.scoredKeys.slice(),
      discoveredInvalidKeys: state.discoveredInvalidKeys.slice()
    };
  }

  function tileKey(r, c) {
    return r + "," + c;
  }

  function isCollected(ruleState, r, c) {
    return ruleState.collectedKeys.indexOf(tileKey(r, c)) !== -1;
  }

  function isDiscoveredInvalid(ruleState, r, c) {
    return ruleState.discoveredInvalidKeys.indexOf(tileKey(r, c)) !== -1;
  }

  function canStepOnNumber(ruleState, numberTile) {
    if (!numberTile) return { ok: true };
    if (isCollected(ruleState, numberTile.r, numberTile.c)) {
      return { ok: true };
    }

    const val = numberTile.value;
    switch (ruleState.mode) {
      case "EVEN_NUMBERS":
        if (Math.abs(val) % 2 !== 0) {
          return { ok: false, reason: val + " is not an Even number!" };
        }
        return { ok: true };

      case "ODD_NUMBERS":
        if (Math.abs(val) % 2 !== 1) {
          return { ok: false, reason: val + " is not an Odd number!" };
        }
        return { ok: true };

      case "MULTIPLES":
        if (val % ruleState.divisor !== 0) {
          return { ok: false, reason: val + " is not a multiple of " + ruleState.divisor + "!" };
        }
        return { ok: true };

      case "ASCENDING":
        if (val <= ruleState.lastValue) {
          return { ok: false, reason: val + " must be greater than " + ruleState.lastValue + "!" };
        }
        return { ok: true };

      case "PRIME_NUMBERS":
        if (!isPrime(val)) {
          return { ok: false, reason: val + " is not a Prime number!" };
        }
        return { ok: true };

      default:
        return { ok: true };
    }
  }

  function applyNumberTile(ruleState, numberTile) {
    if (!numberTile) return { newlyCollected: false, pointsAwarded: 0 };
    const key = tileKey(numberTile.r, numberTile.c);
    if (ruleState.collectedKeys.indexOf(key) !== -1) {
      return { newlyCollected: false, pointsAwarded: 0 };
    }

    ruleState.collectedKeys.push(key);
    if (ruleState.mode === "ASCENDING") {
      ruleState.lastValue = numberTile.value;
    }

    let pointsAwarded = 0;
    if (ruleState.scoredKeys.indexOf(key) === -1) {
      ruleState.scoredKeys.push(key);
      pointsAwarded = ruleState.penaltyConfig.pointsPerValidNumber;
      ruleState.score += pointsAwarded;
    }

    return { newlyCollected: true, pointsAwarded };
  }

  function applySafeTileScore(ruleState, r, c) {
    const key = tileKey(r, c);
    if (ruleState.scoredKeys.indexOf(key) !== -1) return 0;
    ruleState.scoredKeys.push(key);
    const pts = ruleState.penaltyConfig.pointsPerSafeTile;
    ruleState.score += pts;
    return pts;
  }

  function applyMistakePenalty(ruleState, r, c) {
    const key = tileKey(r, c);
    if (r !== undefined && c !== undefined && ruleState.discoveredInvalidKeys.indexOf(key) === -1) {
      ruleState.discoveredInvalidKeys.push(key);
    }

    const penalty = ruleState.penaltyConfig;
    ruleState.mistakes += 1;
    ruleState.score = Math.max(0, ruleState.score - penalty.scorePenalty);

    const exceeded = penalty.maxMistakes > 0 && ruleState.mistakes >= penalty.maxMistakes;
    return {
      scorePenalty: penalty.scorePenalty,
      movePenalty: penalty.movePenalty,
      mistakes: ruleState.mistakes,
      maxMistakes: penalty.maxMistakes,
      exceeded
    };
  }

  function isGoalUnlocked() {
    return true;
  }

  function getProgressText(ruleState) {
    switch (ruleState.mode) {
      case "EVEN_NUMBERS":
        return "Valid: 2, 4, 6, 8, 10... → EXIT";
      case "ODD_NUMBERS":
        return "Valid: 1, 3, 5, 7, 9... → EXIT";
      case "MULTIPLES":
        return "Valid: Multiples of " + ruleState.divisor + " → EXIT";
      case "ASCENDING":
        return ruleState.lastValue === -Infinity
          ? "Pick any starting number → EXIT"
          : "Last: " + ruleState.lastValue + " (Next > " + ruleState.lastValue + ")";
      case "PRIME_NUMBERS":
        return "Valid: 2, 3, 5, 7, 11... → EXIT";
      default:
        return "Reach EXIT";
    }
  }

  function formatTileValue(_mode, value) {
    return String(value);
  }

  NumberPath.Rules = {
    DEFAULT_PENALTY_CONFIG,
    getPenaltyConfig,
    getRuleMeta,
    isPrime,
    createRuleState,
    cloneRuleState,
    isCollected,
    isDiscoveredInvalid,
    canStepOnNumber,
    applyNumberTile,
    applySafeTileScore,
    applyMistakePenalty,
    isGoalUnlocked,
    getProgressText,
    formatTileValue
  };
})(window);
