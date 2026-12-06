/* ==========================================================================
   levels.js — 10 Verified Progressive Number Path Levels
   ========================================================================== */
(function (global) {
  "use strict";

  const NumberPath = (global.NumberPath = global.NumberPath || {});

  function mapNumbers(tuples) {
    return tuples.map((item) => ({ r: item[0], c: item[1], value: item[2] }));
  }

  const LEVELS = [
    {
      id: 1,
      name: "First Steps",
      rows: 5,
      cols: 5,
      par: 16,
      start: { r: 4, c: 0 },
      goal: { r: 0, c: 4 },
      rule: { mode: "SEQUENCE" },
      walls: [
        [1, 1], [2, 1], [3, 1],
        [1, 3], [2, 3], [3, 3]
      ],
      numbers: mapNumbers([
        [0, 0, 1],
        [2, 2, 2],
        [4, 4, 3]
      ]),
      hazards: {
        spikes: [],
        crumbles: [],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 2,
      name: "Glass Bridge",
      rows: 5,
      cols: 5,
      par: 18,
      start: { r: 2, c: 0 },
      goal: { r: 2, c: 4 },
      rule: { mode: "SEQUENCE" },
      walls: [
        [0, 2], [1, 2], [3, 2], [4, 2]
      ],
      numbers: mapNumbers([
        [0, 1, 1],
        [4, 1, 2],
        [2, 2, 3],
        [0, 4, 4]
      ]),
      hazards: {
        spikes: [],
        crumbles: [
          [1, 1], [3, 1], [2, 2], [1, 3], [1, 4]
        ],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 3,
      name: "Pulse Corridor",
      rows: 5,
      cols: 5,
      par: 16,
      start: { r: 4, c: 0 },
      goal: { r: 0, c: 4 },
      rule: { mode: "SEQUENCE" },
      walls: [
        [1, 0], [1, 1], [3, 3], [3, 4]
      ],
      numbers: mapNumbers([
        [4, 3, 1],
        [2, 2, 2],
        [0, 1, 3],
        [2, 4, 4]
      ]),
      hazards: {
        spikes: [
          { r: 4, c: 2, period: 2, armedOn: 1 },
          { r: 2, c: 1, period: 2, armedOn: 0 },
          { r: 1, c: 3, period: 2, armedOn: 1 }
        ],
        crumbles: [],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 4,
      name: "Rising Tide",
      rows: 6,
      cols: 6,
      par: 24,
      start: { r: 5, c: 0 },
      goal: { r: 0, c: 5 },
      rule: { mode: "ASCENDING" },
      walls: [
        [1, 1], [1, 2], [3, 3], [3, 4], [4, 1]
      ],
      numbers: mapNumbers([
        [5, 3, 2],
        [2, 0, 5],
        [0, 2, 9],
        [2, 4, 14],
        [4, 5, 21]
      ]),
      hazards: {
        spikes: [
          { r: 2, c: 2, period: 3, armedOn: 2 }
        ],
        crumbles: [
          [4, 2], [3, 1], [1, 3], [1, 5]
        ],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 5,
      name: "Exact Fifteen",
      rows: 5,
      cols: 5,
      par: 12,
      start: { r: 4, c: 2 },
      goal: { r: 0, c: 2 },
      rule: { mode: "TARGET_SUM", startSum: 0, target: 15 },
      walls: [
        [2, 1], [2, 3], [1, 2]
      ],
      numbers: mapNumbers([
        [3, 0, 4],
        [1, 0, 6],
        [3, 4, 7],
        [1, 4, 5],
        [2, 2, 3],
        [0, 0, -2],
        [0, 4, 2]
      ]),
      hazards: {
        spikes: [],
        crumbles: [
          [3, 2]
        ],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 6,
      name: "Laser Lock",
      rows: 6,
      cols: 6,
      par: 24,
      start: { r: 5, c: 0 },
      goal: { r: 0, c: 5 },
      rule: { mode: "SEQUENCE" },
      walls: [
        [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [3, 0]
      ],
      numbers: mapNumbers([
        [4, 0, 1],
        [5, 2, 2],
        [1, 1, 3],
        [4, 5, 4],
        [1, 5, 5]
      ]),
      hazards: {
        spikes: [
          { r: 2, c: 4, period: 2, armedOn: 1 }
        ],
        crumbles: [
          [2, 2], [3, 1], [3, 4]
        ],
        sentinels: [],
        switches: [
          { r: 0, c: 0, id: "A" }
        ],
        gates: [
          { r: 3, c: 3, id: "A", open: false }
        ]
      }
    },
    {
      id: 7,
      name: "Sentinel Watch",
      rows: 6,
      cols: 6,
      par: 26,
      start: { r: 5, c: 0 },
      goal: { r: 0, c: 5 },
      rule: { mode: "ASCENDING" },
      walls: [
        [1, 1], [1, 4], [4, 1], [4, 4]
      ],
      numbers: mapNumbers([
        [5, 3, 3],
        [3, 0, 7],
        [0, 1, 11],
        [2, 5, 16],
        [4, 5, 20]
      ]),
      hazards: {
        spikes: [],
        crumbles: [
          [2, 2], [3, 3]
        ],
        sentinels: [
          { path: [[2, 1], [2, 2], [2, 3], [2, 4]], index: 0, dir: 1 },
          { path: [[3, 4], [3, 3], [3, 2], [3, 1]], index: 0, dir: 1 }
        ],
        switches: [],
        gates: []
      }
    },
    {
      id: 8,
      name: "Odd & Even",
      rows: 6,
      cols: 6,
      par: 30,
      start: { r: 5, c: 2 },
      goal: { r: 0, c: 3 },
      rule: { mode: "PARITY", startParity: "odd" },
      walls: [
        [2, 0], [2, 1], [2, 4], [2, 5], [4, 2]
      ],
      numbers: mapNumbers([
        [5, 0, 1],
        [3, 1, 4],
        [4, 5, 7],
        [1, 4, 2],
        [0, 0, 9],
        [1, 2, 6]
      ]),
      hazards: {
        spikes: [
          { r: 3, c: 3, period: 2, armedOn: 1 },
          { r: 1, c: 3, period: 2, armedOn: 0 }
        ],
        crumbles: [
          [2, 2], [2, 3]
        ],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 9,
      name: "Vault Twelve",
      rows: 6,
      cols: 6,
      par: 14,
      start: { r: 5, c: 0 },
      goal: { r: 0, c: 5 },
      rule: { mode: "TARGET_SUM", startSum: 0, target: 12 },
      walls: [
        [0, 4], [1, 4], [2, 1], [3, 4], [4, 1], [4, 4], [5, 4]
      ],
      numbers: mapNumbers([
        [5, 2, 8],
        [3, 0, -3],
        [1, 1, 5],
        [2, 3, 4],
        [4, 3, -2],
        [1, 5, 6]
      ]),
      hazards: {
        spikes: [
          { r: 3, c: 2, period: 3, armedOn: 1 }
        ],
        crumbles: [
          [1, 3]
        ],
        sentinels: [
          { path: [[4, 2], [3, 2], [2, 2], [1, 2]], index: 0, dir: 1 }
        ],
        switches: [
          { r: 0, c: 0, id: "A" }
        ],
        gates: [
          { r: 2, c: 4, id: "A", open: false }
        ]
      }
    },
    {
      id: 10,
      name: "Grand Finale",
      rows: 7,
      cols: 7,
      par: 36,
      start: { r: 6, c: 0 },
      goal: { r: 0, c: 6 },
      rule: { mode: "SEQUENCE" },
      walls: [
        [1, 1], [1, 2], [1, 4], [1, 5],
        [3, 1], [3, 5],
        [5, 1], [5, 2], [5, 4], [5, 5]
      ],
      numbers: mapNumbers([
        [6, 3, 1],
        [4, 0, 2],
        [0, 0, 3],
        [3, 3, 4],
        [6, 6, 5],
        [0, 4, 6]
      ]),
      hazards: {
        spikes: [
          { r: 3, c: 2, period: 2, armedOn: 1 },
          { r: 3, c: 4, period: 2, armedOn: 0 }
        ],
        crumbles: [
          [4, 3], [2, 4], [0, 5]
        ],
        sentinels: [
          { path: [[2, 0], [2, 1], [2, 2], [2, 3]], index: 0, dir: 1 },
          { path: [[4, 6], [4, 5], [4, 4], [4, 3]], index: 0, dir: 1 }
        ],
        switches: [
          { r: 2, c: 3, id: "A" }
        ],
        gates: [
          { r: 1, c: 6, id: "A", open: false }
        ]
      }
    }
  ];

  NumberPath.LEVELS = LEVELS;
})(window);
