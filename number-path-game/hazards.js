/* ==========================================================================
   hazards.js — Turn-Based Hazard State & Resolution
   ========================================================================== */
(function (global) {
  "use strict";

  const NumberPath = (global.NumberPath = global.NumberPath || {});

  function createHazardState(level) {
    const h = level.hazards || {};
    return {
      spikes: (h.spikes || []).map((s) => ({
        r: s.r,
        c: s.c,
        period: s.period,
        armedOn: s.armedOn
      })),
      crumbles: (h.crumbles || []).map((pos) => ({
        r: pos[0],
        c: pos[1],
        broken: false
      })),
      sentinels: (h.sentinels || []).map((s) => ({
        path: s.path.map((p) => [p[0], p[1]]),
        index: s.index || 0,
        dir: s.dir || 1
      })),
      switches: (h.switches || []).map((sw) => ({
        r: sw.r,
        c: sw.c,
        id: sw.id
      })),
      gates: (h.gates || []).map((g) => ({
        r: g.r,
        c: g.c,
        id: g.id,
        open: Boolean(g.open)
      }))
    };
  }

  function cloneHazardState(state) {
    return {
      spikes: state.spikes.map((s) => ({ ...s })),
      crumbles: state.crumbles.map((c) => ({ ...c })),
      sentinels: state.sentinels.map((s) => ({
        path: s.path.map((p) => [p[0], p[1]]),
        index: s.index,
        dir: s.dir
      })),
      switches: state.switches.map((sw) => ({ ...sw })),
      gates: state.gates.map((g) => ({ ...g }))
    };
  }

  function isSpikeArmed(spike, turn) {
    return turn % spike.period === spike.armedOn;
  }

  function turnsUntilSpikeArmed(spike, turn) {
    const diff = (spike.armedOn - (turn % spike.period) + spike.period) % spike.period;
    return diff;
  }

  function getCrumbleAt(hazardState, r, c) {
    return hazardState.crumbles.find((cr) => cr.r === r && cr.c === c) || null;
  }

  function getGateAt(hazardState, r, c) {
    return hazardState.gates.find((g) => g.r === r && g.c === c) || null;
  }

  function getSpikeAt(hazardState, r, c) {
    return hazardState.spikes.find((s) => s.r === r && s.c === c) || null;
  }

  function getSwitchAt(hazardState, r, c) {
    return hazardState.switches.find((sw) => sw.r === r && sw.c === c) || null;
  }

  function isTileBlocked(hazardState, r, c) {
    const crumble = getCrumbleAt(hazardState, r, c);
    if (crumble && crumble.broken) {
      return { blocked: true, reason: "That glass tile already collapsed!" };
    }
    const gate = getGateAt(hazardState, r, c);
    if (gate && !gate.open) {
      return { blocked: true, reason: "Laser Gate " + gate.id + " is locked! Find its Switch." };
    }
    return { blocked: false };
  }

  function getNextSentinelStep(sentinel) {
    const len = sentinel.path.length;
    if (len <= 1) {
      return { index: sentinel.index, dir: sentinel.dir, pos: sentinel.path[0] };
    }
    let dir = sentinel.dir;
    let nextIdx = sentinel.index + dir;
    if (nextIdx >= len || nextIdx < 0) {
      dir = -dir;
      nextIdx = sentinel.index + dir;
    }
    return {
      index: nextIdx,
      dir,
      pos: sentinel.path[nextIdx]
    };
  }

  function advanceTurn(hazardState, fromPos, toPos, nextTurn) {
    // 1. Check spike hazard on destination at nextTurn
    const spike = getSpikeAt(hazardState, toPos.r, toPos.c);
    if (spike && isSpikeArmed(spike, nextTurn)) {
      return { hit: true, reason: "Stepped onto an armed Pulse Spike!" };
    }

    // 2. Advance sentinels and test collision (destination or head-on swap)
    for (let i = 0; i < hazardState.sentinels.length; i += 1) {
      const sent = hazardState.sentinels[i];
      const oldPos = sent.path[sent.index];
      const nextStep = getNextSentinelStep(sent);
      sent.index = nextStep.index;
      sent.dir = nextStep.dir;
      const newPos = nextStep.pos;

      const landedOnPlayer = newPos[0] === toPos.r && newPos[1] === toPos.c;
      const swappedWithPlayer =
        newPos[0] === fromPos.r &&
        newPos[1] === fromPos.c &&
        oldPos[0] === toPos.r &&
        oldPos[1] === toPos.c;

      if (landedOnPlayer || swappedWithPlayer) {
        return { hit: true, reason: "Intercepted by a Patrol Sentinel!" };
      }
    }

    // 3. Collapse crumble tile left behind
    let crumbled = false;
    const prevCrumble = getCrumbleAt(hazardState, fromPos.r, fromPos.c);
    if (prevCrumble && !prevCrumble.broken) {
      prevCrumble.broken = true;
      crumbled = true;
    }

    // 4. Trigger pressure switch if landed on one
    let switchToggled = false;
    const sw = getSwitchAt(hazardState, toPos.r, toPos.c);
    if (sw) {
      hazardState.gates.forEach((gate) => {
        if (gate.id === sw.id) {
          gate.open = !gate.open;
        }
      });
      switchToggled = true;
    }

    return { hit: false, crumbled, switchToggled };
  }

  NumberPath.Hazards = {
    createHazardState,
    cloneHazardState,
    isSpikeArmed,
    turnsUntilSpikeArmed,
    getCrumbleAt,
    getGateAt,
    getSpikeAt,
    getSwitchAt,
    isTileBlocked,
    getNextSentinelStep,
    advanceTurn
  };
})(window);
