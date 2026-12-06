/* ==========================================================================
   rules.js — Reusable Mathematical Rules, Scoring & Mistake Penalties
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

  // ========================================================================
  // Reusable Mathematical Rule Functions (each returns boolean validity)
  // ========================================================================

  function isEven(n) {
    return Number.isInteger(n) && n % 2 === 0;
  }

  function isOdd(n) {
    return Number.isInteger(n) && Math.abs(n) % 2 === 1;
  }

  function isMultipleOf(n, divisor) {
    if (!Number.isInteger(n) || !Number.isInteger(divisor) || divisor === 0) return false;
    return n % divisor === 0;
  }

  function isMultipleOf2(n) {
    return isMultipleOf(n, 2);
  }

  function isMultipleOf3(n) {
    return isMultipleOf(n, 3);
  }

  function isMultipleOf5(n) {
    return isMultipleOf(n, 5);
  }

  function isPrime(n) {
    if (!Number.isInteger(n) || n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    for (let d = 3; d * d <= n; d += 2) {
      if (n % d === 0) return false;
    }
    return true;
  }

  function isPerfectSquare(x) {
    if (x < 0 || !Number.isInteger(x)) return false;
    const root = Math.round(Math.sqrt(x));
    return root * root === x;
  }

  function isFibonacci(n) {
    if (!Number.isInteger(n) || n < 0) return false;
    return isPerfectSquare(5 * n * n + 4) || isPerfectSquare(5 * n * n - 4);
  }

  function isAdditionValid(value, prevValue, step = 1) {
    if (!Number.isFinite(value)) return false;
    if (prevValue === -Infinity || prevValue === null || prevValue === undefined) return true;
    return value === prevValue + step;
  }

  function isSubtractionValid(value, prevValue, step = 1) {
    if (!Number.isFinite(value)) return false;
    if (prevValue === -Infinity || prevValue === null || prevValue === undefined) return true;
    return value === prevValue - step;
  }

  function isMultiplicationValid(value, prevValue, factor = 2) {
    if (!Number.isFinite(value)) return false;
    if (prevValue === -Infinity || prevValue === null || prevValue === undefined) return true;
    return value === prevValue * factor;
  }

  function isAscending(value, prevValue) {
    if (!Number.isFinite(value)) return false;
    if (prevValue === -Infinity || prevValue === null || prevValue === undefined) return true;
    return value > prevValue;
  }

  /**
   * Unified boolean rule evaluator for any rule descriptor and number value.
   */
  function isNumberValid(rule, value, context = {}) {
    const mode = typeof rule === "string" ? rule : rule.mode;
    const divisor = (typeof rule === "object" && rule.divisor) || context.divisor || 3;
    const step = (typeof rule === "object" && rule.step) || context.step || 2;
    const factor = (typeof rule === "object" && rule.factor) || context.factor || 2;
    const prevValue = context.lastValue !== undefined ? context.lastValue : -Infinity;

    switch (mode) {
      case "EVEN_NUMBERS":
        return isEven(value);
      case "ODD_NUMBERS":
        return isOdd(value);
      case "MULTIPLES_OF_2":
        return isMultipleOf2(value);
      case "MULTIPLES_OF_3":
        return isMultipleOf3(value);
      case "MULTIPLES_OF_5":
        return isMultipleOf5(value);
      case "MULTIPLES":
        return isMultipleOf(value, divisor);
      case "PRIME_NUMBERS":
        return isPrime(value);
      case "FIBONACCI":
        return isFibonacci(value);
      case "ADDITION":
        return isAdditionValid(value, prevValue, step);
      case "SUBTRACTION":
        return isSubtractionValid(value, prevValue, step);
      case "MULTIPLICATION":
        return isMultiplicationValid(value, prevValue, factor);
      case "ASCENDING":
        return isAscending(value, prevValue);
      default:
        return true;
    }
  }

  // ========================================================================
  // Rule Metadata & State Management
  // ========================================================================

  function getPenaltyConfig(level) {
    return Object.assign({}, DEFAULT_PENALTY_CONFIG, (level && level.mistakePenalty) || {});
  }

  function getRuleMeta(rule) {
    const mode = typeof rule === "string" ? rule : rule.mode;
    const divisor = (typeof rule === "object" && rule.divisor) || 3;
    const step = (typeof rule === "object" && rule.step) || 2;
    const factor = (typeof rule === "object" && rule.factor) || 2;

    switch (mode) {
      case "EVEN_NUMBERS":
        return {
          label: "EVEN NUMBERS",
          cue: "Walk only on 2, 4, 6, 8, 10...",
          badgeClass: "mode-sequence",
          explanation: "Even numbers divide evenly by 2 and end in 0, 2, 4, 6, or 8.",
          description: "Walk only on even numbers (2, 4, 6, 8, 10...) to reach EXIT."
        };
      case "ODD_NUMBERS":
        return {
          label: "ODD NUMBERS",
          cue: "Walk only on 1, 3, 5, 7, 9...",
          badgeClass: "mode-parity",
          explanation: "Odd numbers are not divisible by 2 and end in 1, 3, 5, 7, or 9.",
          description: "Walk only on odd numbers (1, 3, 5, 7, 9...) to reach EXIT."
        };
      case "MULTIPLES_OF_2":
        return {
          label: "MULTIPLES OF 2",
          cue: "Walk only on 2, 4, 6, 8, 10...",
          badgeClass: "mode-sequence",
          explanation: "Multiples of 2 are all numbers evenly divisible by 2.",
          description: "Walk only on multiples of 2 to reach EXIT."
        };
      case "MULTIPLES_OF_3":
        return {
          label: "MULTIPLES OF 3",
          cue: "Walk only on 3, 6, 9, 12, 15...",
          badgeClass: "mode-target_sum",
          explanation: "Multiples of 3 divide evenly by 3 (like 3, 6, 9, 12, 15...).",
          description: "Walk only on multiples of 3 (3, 6, 9, 12...) to reach EXIT."
        };
      case "MULTIPLES_OF_5":
        return {
          label: "MULTIPLES OF 5",
          cue: "Walk only on 5, 10, 15, 20, 25...",
          badgeClass: "mode-target_sum",
          explanation: "Multiples of 5 always end in 0 or 5.",
          description: "Walk only on multiples of 5 (5, 10, 15, 20...) to reach EXIT."
        };
      case "MULTIPLES":
        return {
          label: "MULTIPLES OF " + divisor,
          cue: "Walk only on " + divisor + ", " + divisor * 2 + ", " + divisor * 3 + "...",
          badgeClass: "mode-target_sum",
          explanation: "Multiples of " + divisor + " divide evenly by " + divisor + " with no remainder.",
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
      case "PRIME_NUMBERS":
        return {
          label: "PRIME NUMBERS",
          cue: "Walk only on 2, 3, 5, 7, 11, 13...",
          badgeClass: "mode-parity",
          explanation: "Prime numbers are greater than 1 and divisible only by 1 and themselves.",
          description: "Walk only on prime numbers (2, 3, 5, 7, 11, 13...) to reach EXIT."
        };
      case "FIBONACCI":
        return {
          label: "FIBONACCI NUMBERS",
          cue: "Walk only on 1, 2, 3, 5, 8, 13, 21...",
          badgeClass: "mode-ascending",
          explanation: "Each Fibonacci number is the sum of the two previous ones (1, 1, 2, 3, 5, 8...).",
          description: "Walk only on Fibonacci numbers (1, 2, 3, 5, 8, 13, 21...) to reach EXIT."
        };
      case "ADDITION":
        return {
          label: "ADD +" + step + " RULE",
          cue: "Each number must equal previous + " + step,
          badgeClass: "mode-sequence",
          explanation: "Add " + step + " to your previous number to find the next valid tile.",
          description: "Step on numbers increasing by +" + step + " at every numbered tile."
        };
      case "SUBTRACTION":
        return {
          label: "SUBTRACT −" + step + " RULE",
          cue: "Each number must equal previous − " + step,
          badgeClass: "mode-target_sum",
          explanation: "Subtract " + step + " from your previous number to find the next valid tile.",
          description: "Step on numbers decreasing by −" + step + " at every numbered tile."
        };
      case "MULTIPLICATION":
        return {
          label: "MULTIPLY ×" + factor + " RULE",
          cue: "Each number must equal previous × " + factor,
          badgeClass: "mode-ascending",
          explanation: "Multiply your previous number by " + factor + " to find the next valid tile.",
          description: "Step on numbers multiplied by ×" + factor + " at every numbered tile."
        };
      case "ASCENDING":
        return {
          label: "ASCENDING ORDER",
          cue: "Each number must be greater than the last",
          badgeClass: "mode-ascending",
          explanation: "Every new number you step on must be strictly larger than the previous one.",
          description: "Each number you step on must be strictly greater than the previous number."
        };
      default:
        return {
          label: "NUMBER RULE",
          cue: "Follow the active rule to EXIT",
          badgeClass: "mode-sequence",
          explanation: "Only step on tiles matching the current mathematical rule.",
          description: "Follow the mathematical rule to reach EXIT."
        };
    }
  }

  function normalizeStages(level) {
    if (Array.isArray(level.ruleStages) && level.ruleStages.length > 0) {
      return level.ruleStages.map((s) => ({
        atCount: s.atCount || 0,
        rule: { ...s.rule }
      }));
    }
    return [{ atCount: 0, rule: { ...(level.rule || { mode: "EVEN_NUMBERS" }) } }];
  }

  function _syncActiveRuleProps(state, rule) {
    state.mode = rule.mode;
    state.divisor = rule.divisor || 3;
    state.step = rule.step || 2;
    state.factor = rule.factor || 2;
  }

  function createRuleState(level) {
    const stages = normalizeStages(level);
    const firstRule = stages[0].rule;
    const penalty = getPenaltyConfig(level);
    const state = {
      stages,
      stageIndex: 0,
      mode: firstRule.mode,
      divisor: firstRule.divisor || 3,
      step: firstRule.step || 2,
      factor: firstRule.factor || 2,
      lastValue: -Infinity,
      score: 0,
      mistakes: 0,
      penaltyConfig: penalty,
      collectedKeys: [],
      scoredKeys: [],
      discoveredInvalidKeys: []
    };
    return state;
  }

  function cloneRuleState(state) {
    return {
      stages: state.stages.map((s) => ({ atCount: s.atCount, rule: { ...s.rule } })),
      stageIndex: state.stageIndex,
      mode: state.mode,
      divisor: state.divisor,
      step: state.step,
      factor: state.factor,
      lastValue: state.lastValue,
      score: state.score,
      mistakes: state.mistakes,
      penaltyConfig: { ...state.penaltyConfig },
      collectedKeys: state.collectedKeys.slice(),
      scoredKeys: state.scoredKeys.slice(),
      discoveredInvalidKeys: state.discoveredInvalidKeys.slice()
    };
  }

  function getActiveRule(ruleState) {
    return ruleState.stages[ruleState.stageIndex].rule;
  }

  function getStageInfo(ruleState) {
    const totalStages = ruleState.stages.length;
    const stageIndex = ruleState.stageIndex;
    const nextStage = stageIndex + 1 < totalStages ? ruleState.stages[stageIndex + 1] : null;
    const collectedCount = ruleState.collectedKeys.length;
    return {
      stageIndex,
      stageNumber: stageIndex + 1,
      totalStages,
      nextAtCount: nextStage ? nextStage.atCount : null,
      remainingToShift: nextStage ? Math.max(0, nextStage.atCount - collectedCount) : 0
    };
  }

  function getNewlyValidTiles(ruleState, level) {
    if (!level || !level.numbers) return [];
    return level.numbers
      .filter((n) => !isCollected(ruleState, n.r, n.c) && canStepOnNumber(ruleState, n).ok)
      .map((n) => ({ r: n.r, c: n.c, value: n.value }));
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

  function getInvalidReason(ruleState, val) {
    switch (ruleState.mode) {
      case "EVEN_NUMBERS":
        return val + " is not an Even number!";
      case "ODD_NUMBERS":
        return val + " is not an Odd number!";
      case "MULTIPLES_OF_2":
        return val + " is not a multiple of 2!";
      case "MULTIPLES_OF_3":
        return val + " is not a multiple of 3!";
      case "MULTIPLES_OF_5":
        return val + " is not a multiple of 5!";
      case "MULTIPLES":
        return val + " is not a multiple of " + ruleState.divisor + "!";
      case "PRIME_NUMBERS":
        return val + " is not a Prime number!";
      case "FIBONACCI":
        return val + " is not a Fibonacci number!";
      case "ADDITION":
        return "Need " + (ruleState.lastValue + ruleState.step) + " (+" + ruleState.step + ")!";
      case "SUBTRACTION":
        return "Need " + (ruleState.lastValue - ruleState.step) + " (−" + ruleState.step + ")!";
      case "MULTIPLICATION":
        return "Need " + (ruleState.lastValue * ruleState.factor) + " (×" + ruleState.factor + ")!";
      case "ASCENDING":
        return val + " must be greater than " + ruleState.lastValue + "!";
      default:
        return val + " violates the active rule!";
    }
  }

  function canStepOnNumber(ruleState, numberTile) {
    if (!numberTile) return { ok: true };
    if (isCollected(ruleState, numberTile.r, numberTile.c)) {
      return { ok: true };
    }

    const valid = isNumberValid(ruleState, numberTile.value, ruleState);
    if (!valid) {
      return { ok: false, reason: getInvalidReason(ruleState, numberTile.value) };
    }
    return { ok: true };
  }

  function applyNumberTile(ruleState, numberTile) {
    if (!numberTile) {
      return { newlyCollected: false, pointsAwarded: 0, ruleChanged: false };
    }
    const key = tileKey(numberTile.r, numberTile.c);
    if (ruleState.collectedKeys.indexOf(key) !== -1) {
      return { newlyCollected: false, pointsAwarded: 0, ruleChanged: false };
    }

    ruleState.collectedKeys.push(key);
    ruleState.lastValue = numberTile.value;

    let pointsAwarded = 0;
    if (ruleState.scoredKeys.indexOf(key) === -1) {
      ruleState.scoredKeys.push(key);
      pointsAwarded = ruleState.penaltyConfig.pointsPerValidNumber;
      ruleState.score += pointsAwarded;
    }

    // Check predefined checkpoint stage transitions
    let ruleChanged = false;
    let previousRule = null;
    let newRule = null;
    const collectedCount = ruleState.collectedKeys.length;
    let nextIdx = ruleState.stageIndex;
    for (let i = ruleState.stageIndex + 1; i < ruleState.stages.length; i += 1) {
      if (collectedCount >= ruleState.stages[i].atCount) {
        nextIdx = i;
      }
    }

    if (nextIdx !== ruleState.stageIndex) {
      previousRule = { ...getActiveRule(ruleState) };
      ruleState.stageIndex = nextIdx;
      newRule = { ...getActiveRule(ruleState) };
      _syncActiveRuleProps(ruleState, newRule);
      // Clear previous stage's invalid markings since validity changed
      ruleState.discoveredInvalidKeys = [];
      ruleChanged = true;
    }

    return {
      newlyCollected: true,
      pointsAwarded,
      ruleChanged,
      previousRule,
      newRule,
      stageNumber: ruleState.stageIndex + 1,
      totalStages: ruleState.stages.length
    };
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
      case "MULTIPLES_OF_2":
        return "Valid: Multiples of 2 → EXIT";
      case "MULTIPLES_OF_3":
        return "Valid: Multiples of 3 → EXIT";
      case "MULTIPLES_OF_5":
        return "Valid: Multiples of 5 → EXIT";
      case "MULTIPLES":
        return "Valid: Multiples of " + ruleState.divisor + " → EXIT";
      case "PRIME_NUMBERS":
        return "Valid: 2, 3, 5, 7, 11... → EXIT";
      case "FIBONACCI":
        return "Valid: 1, 2, 3, 5, 8, 13... → EXIT";
      case "ADDITION":
        return ruleState.lastValue === -Infinity
          ? "Pick start number (+" + ruleState.step + ")"
          : "Next: " + (ruleState.lastValue + ruleState.step);
      case "SUBTRACTION":
        return ruleState.lastValue === -Infinity
          ? "Pick start number (−" + ruleState.step + ")"
          : "Next: " + (ruleState.lastValue - ruleState.step);
      case "MULTIPLICATION":
        return ruleState.lastValue === -Infinity
          ? "Pick start number (×" + ruleState.factor + ")"
          : "Next: " + (ruleState.lastValue * ruleState.factor);
      case "ASCENDING":
        return ruleState.lastValue === -Infinity
          ? "Pick any starting number → EXIT"
          : "Last: " + ruleState.lastValue + " (Next > " + ruleState.lastValue + ")";
      default:
        return "Reach EXIT";
    }
  }

  function formatTileValue(_mode, value) {
    return String(value);
  }

  NumberPath.Rules = {
    DEFAULT_PENALTY_CONFIG,
    // Reusable mathematical rule functions
    isEven,
    isOdd,
    isMultipleOf,
    isMultipleOf2,
    isMultipleOf3,
    isMultipleOf5,
    isPrime,
    isFibonacci,
    isAdditionValid,
    isSubtractionValid,
    isMultiplicationValid,
    isAscending,
    isNumberValid,
    // Rule engine helpers
    getPenaltyConfig,
    getRuleMeta,
    getActiveRule,
    getStageInfo,
    getNewlyValidTiles,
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
