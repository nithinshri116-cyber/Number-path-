/* ==========================================================================
   hazards.js — Turn-Based Hazards, Red Tiles, Danger Zones & Warnings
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
      redTiles: (h.redTiles || []).map((pos) => ({
        r: pos[0],
        c: pos[1]
      })),
      dangerZones: (h.dangerZones || []).map((dz) => ({
        r: dz.r,
        c: dz.c,
        period: dz.period,
        warningOn: dz.warningOn,
        armedOn: dz.armedOn
      })),
      safeTiles: (h.safeTiles || []).map((pos) => ({
        r: pos[0],
        c: pos[1]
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
      redTiles: state.redTiles.map((rt) => ({ ...rt })),
      dangerZones: state.dangerZones.map((dz) => ({ ...dz })),
      safeTiles: state.safeTiles.map((st) => ({ ...st })),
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
    return (spike.armedOn - (turn % spike.period) + spike.period) % spike.period;
  }

  function isDangerZoneArmed(dz, turn) {
    return turn % dz.period === dz.armedOn;
  }

  function isDangerZoneWarning(dz, turn) {
    return turn % dz.period === dz.warningOn;
  }

  function turnsUntilDangerZoneArmed(dz, turn) {
    return (dz.armedOn - (turn % dz.period) + dz.period) % dz.period;
  }

  function getRedTileAt(hazardState, r, c) {
    return hazardState.redTiles.find((rt) => rt.r === r && rt.c === c) || null;
  }

  function getDangerZoneAt(hazardState, r, c) {
    return hazardState.dangerZones.find((dz) => dz.r === r && dz.c === c) || null;
  }

  function getSafeTileAt(hazardState, r, c) {
    return hazardState.safeTiles.find((st) => st.r === r && st.c === c) || null;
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

  /**
   * Non-mutating check: predicts whether stepping from fromPos -> toPos on nextTurn
   * will enter a dangerous tile (used for safe-path highlighting & warnings).
   */
  function isTileDangerousOnTurn(hazardState, fromPos, toPos, nextTurn) {
    if (getRedTileAt(hazardState, toPos.r, toPos.c)) {
      return { dangerous: true, reason: "Dangerous Red Tile" };
    }
    const dz = getDangerZoneAt(hazardState, toPos.r, toPos.c);
    if (dz && isDangerZoneArmed(dz, nextTurn)) {
      return { dangerous: true, reason: "Temporary Danger Zone" };
    }
    const spike = getSpikeAt(hazardState, toPos.r, toPos.c);
    if (spike && isSpikeArmed(spike, nextTurn)) {
      return { dangerous: true, reason: "Armed Pulse Spike" };
    }
    for (let i = 0; i < hazardState.sentinels.length; i += 1) {
      const sent = hazardState.sentinels[i];
      const oldPos = sent.path[sent.index];
      const nextStep = getNextSentinelStep(sent);
      const newPos = nextStep.pos;
      const landed = newPos[0] === toPos.r && newPos[1] === toPos.c;
      const swapped =
        fromPos &&
        newPos[0] === fromPos.r &&
        newPos[1] === fromPos.c &&
        oldPos[0] === toPos.r &&
        oldPos[1] === toPos.c;
      if (landed || swapped) {
        return { dangerous: true, reason: "Moving Hazard" };
      }
    }
    return { dangerous: false };
  }

  function advanceTurn(hazardState, fromPos, toPos, nextTurn) {
    // 1. Static Dangerous Red Tile
    if (getRedTileAt(hazardState, toPos.r, toPos.c)) {
      return { hit: true, reason: "Entered a Dangerous Red Tile!" };
    }

    // 2. Temporary Danger Zone on destination at nextTurn
    const dz = getDangerZoneAt(hazardState, toPos.r, toPos.c);
    if (dz && isDangerZoneArmed(dz, nextTurn)) {
      return { hit: true, reason: "Caught in a Temporary Danger Zone!" };
    }

    // 3. Spike hazard on destination at nextTurn
    const spike = getSpikeAt(hazardState, toPos.r, toPos.c);
    if (spike && isSpikeArmed(spike, nextTurn)) {
      return { hit: true, reason: "Stepped onto an armed Pulse Spike!" };
    }

    // 4. Advance sentinels and test collision (destination or head-on swap)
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
        return { hit: true, reason: "Hit by a Moving Hazard!" };
      }
    }

    // 5. Collapse crumble tile left behind
    let crumbled = false;
    const prevCrumble = getCrumbleAt(hazardState, fromPos.r, fromPos.c);
    if (prevCrumble && !prevCrumble.broken) {
      prevCrumble.broken = true;
      crumbled = true;
    }

    // 6. Trigger pressure switch if landed on one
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
    isDangerZoneArmed,
    isDangerZoneWarning,
    turnsUntilDangerZoneArmed,
    getRedTileAt,
    getDangerZoneAt,
    getSafeTileAt,
    getCrumbleAt,
    getGateAt,
    getSpikeAt,
    getSwitchAt,
    isTileBlocked,
    isTileDangerousOnTurn,
    getNextSentinelStep,
    advanceTurn
  };
})(window);
