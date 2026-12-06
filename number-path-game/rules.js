/* ==========================================================================
   rules.js — Number Path Rule Engine & Validation
   ========================================================================== */
(function (global) {
  "use strict";

  const NumberPath = (global.NumberPath = global.NumberPath || {});

  const RULE_META = {
    SEQUENCE: {
      label: "SEQUENCE",
      badgeClass: "mode-sequence",
      description: "Collect every number in strict order (1 → 2 → 3 ...), then reach the Goal."
    },
    ASCENDING: {
      label: "ASCENDING",
      badgeClass: "mode-ascending",
      description: "Collect all numbered tiles so each number is strictly greater than the last."
    },
    TARGET_SUM: {
      label: "TARGET SUM",
      badgeClass: "mode-target_sum",
      description: "Pick up modifier tiles (+ / −) to hit the exact Target Sum, then enter the Goal."
    },
    PARITY: {
      label: "PARITY",
      badgeClass: "mode-parity",
      description: "Collect all numbered tiles by strictly alternating Odd and Even numbers."
    }
  };

  function getRuleMeta(mode) {
    return RULE_META[mode] || RULE_META.SEQUENCE;
  }

  function createRuleState(level) {
    const mode = level.rule.mode;
    return {
      mode,
      nextExpected: 1,
      lastValue: -Infinity,
      currentSum: level.rule.startSum || 0,
      target: level.rule.target !== undefined ? level.rule.target : 0,
      expectedParity: level.rule.startParity || "odd",
      collectedKeys: [],
      totalNumbers: level.numbers.length
    };
  }

  function cloneRuleState(state) {
    return {
      mode: state.mode,
      nextExpected: state.nextExpected,
      lastValue: state.lastValue,
      currentSum: state.currentSum,
      target: state.target,
      expectedParity: state.expectedParity,
      collectedKeys: state.collectedKeys.slice(),
      totalNumbers: state.totalNumbers
    };
  }

  function tileKey(r, c) {
    return r + "," + c;
  }

  function isCollected(ruleState, r, c) {
    return ruleState.collectedKeys.indexOf(tileKey(r, c)) !== -1;
  }

  function getParity(val) {
    return Math.abs(val) % 2 === 1 ? "odd" : "even";
  }

  function canStepOnNumber(ruleState, numberTile) {
    if (!numberTile || isCollected(ruleState, numberTile.r, numberTile.c)) {
      return { ok: true };
    }

    const val = numberTile.value;
    switch (ruleState.mode) {
      case "SEQUENCE":
        if (val !== ruleState.nextExpected) {
          return { ok: false, reason: "Collect " + ruleState.nextExpected + " next!" };
        }
        return { ok: true };

      case "ASCENDING":
        if (val <= ruleState.lastValue) {
          return { ok: false, reason: "Must be greater than " + ruleState.lastValue + "!" };
        }
        return { ok: true };

      case "TARGET_SUM":
        return { ok: true };

      case "PARITY": {
        const parity = getParity(val);
        if (parity !== ruleState.expectedParity) {
          const needed = ruleState.expectedParity === "odd" ? "Odd" : "Even";
          return { ok: false, reason: "Need an " + needed + " number next!" };
        }
        return { ok: true };
      }

      default:
        return { ok: true };
    }
  }

  function applyNumberTile(ruleState, numberTile) {
    if (!numberTile || isCollected(ruleState, numberTile.r, numberTile.c)) {
      return false;
    }

    ruleState.collectedKeys.push(tileKey(numberTile.r, numberTile.c));
    const val = numberTile.value;

    switch (ruleState.mode) {
      case "SEQUENCE":
        ruleState.nextExpected += 1;
        break;
      case "ASCENDING":
        ruleState.lastValue = val;
        break;
      case "TARGET_SUM":
        ruleState.currentSum += val;
        break;
      case "PARITY":
        ruleState.expectedParity = ruleState.expectedParity === "odd" ? "even" : "odd";
        break;
    }
    return true;
  }

  function isGoalUnlocked(ruleState) {
    if (ruleState.mode === "TARGET_SUM") {
      return ruleState.currentSum === ruleState.target;
    }
    return ruleState.collectedKeys.length >= ruleState.totalNumbers;
  }

  function getGoalBlockedReason(ruleState) {
    if (ruleState.mode === "TARGET_SUM") {
      return "Sum is " + ruleState.currentSum + " — need " + ruleState.target + "!";
    }
    return (
      "Collect all numbers first (" +
      ruleState.collectedKeys.length +
      "/" +
      ruleState.totalNumbers +
      ")!"
    );
  }

  function getProgressText(ruleState) {
    switch (ruleState.mode) {
      case "SEQUENCE":
        return isGoalUnlocked(ruleState)
          ? "All collected → Enter Goal!"
          : "Next: " + ruleState.nextExpected;
      case "ASCENDING":
        if (isGoalUnlocked(ruleState)) return "All collected → Enter Goal!";
        return ruleState.lastValue === -Infinity
          ? "Any starting number"
          : "Next: > " + ruleState.lastValue;
      case "TARGET_SUM":
        return "Sum: " + ruleState.currentSum + " / " + ruleState.target;
      case "PARITY":
        return isGoalUnlocked(ruleState)
          ? "All collected → Enter Goal!"
          : "Next: " + (ruleState.expectedParity === "odd" ? "Odd" : "Even");
      default:
        return "";
    }
  }

  function getCollectedSummary(ruleState) {
    if (ruleState.mode === "TARGET_SUM") {
      return ruleState.currentSum + " / " + ruleState.target;
    }
    return ruleState.collectedKeys.length + " / " + ruleState.totalNumbers;
  }

  function formatTileValue(mode, value) {
    if (mode === "TARGET_SUM") {
      return value >= 0 ? "+" + value : String(value);
    }
    return String(value);
  }

  NumberPath.Rules = {
    getRuleMeta,
    createRuleState,
    cloneRuleState,
    isCollected,
    canStepOnNumber,
    applyNumberTile,
    isGoalUnlocked,
    getGoalBlockedReason,
    getProgressText,
    getCollectedSummary,
    formatTileValue
  };
})(window);
