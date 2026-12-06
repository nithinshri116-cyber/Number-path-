/* ==========================================================================
   levels.js — 5 Verified Mathematical Rule Levels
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
      name: "Even Trail",
      subtitle: "Step only on Even Numbers",
      rows: 5,
      cols: 5,
      par: 8,
      start: { r: 4, c: 0 },
      goal: { r: 0, c: 4 },
      rule: { mode: "EVEN_NUMBERS" },
      mistakePenalty: { scorePenalty: 50, movePenalty: 0, maxMistakes: 5 },
      walls: [
        [1, 1], [3, 3]
      ],
      numbers: mapNumbers([
        [4, 1, 2], [4, 3, 7], [4, 4, 9],
        [3, 0, 5], [3, 1, 4], [3, 2, 6], [3, 4, 11],
        [2, 0, 8], [2, 1, 3], [2, 2, 8], [2, 3, 10], [2, 4, 13],
        [1, 0, 15], [1, 2, 1], [1, 3, 12], [1, 4, 14],
        [0, 0, 6], [0, 2, 17], [0, 3, 5]
      ]),
      hazards: {
        spikes: [],
        crumbles: [[2, 2]],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 2,
      name: "Odd Bridge",
      subtitle: "Odd Numbers & Crumble Glass",
      rows: 5,
      cols: 5,
      par: 6,
      start: { r: 2, c: 0 },
      goal: { r: 2, c: 4 },
      rule: { mode: "ODD_NUMBERS" },
      mistakePenalty: { scorePenalty: 50, movePenalty: 0, maxMistakes: 5 },
      walls: [
        [0, 2], [4, 2]
      ],
      numbers: mapNumbers([
        [1, 0, 3], [0, 0, 5], [0, 1, 7], [1, 1, 9], [1, 2, 11],
        [3, 0, 6], [4, 1, 11], [3, 1, 14], [3, 2, 12],
        [2, 1, 2], [2, 2, 15], [2, 3, 10],
        [1, 3, 13], [0, 3, 15], [0, 4, 17], [1, 4, 19],
        [3, 3, 16], [4, 3, 23], [4, 4, 25]
      ]),
      hazards: {
        spikes: [],
        crumbles: [[1, 2], [2, 2], [1, 4]],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 3,
      name: "Three-Step",
      subtitle: "Multiples of 3 & Pulse Spikes",
      rows: 6,
      cols: 6,
      par: 10,
      start: { r: 5, c: 0 },
      goal: { r: 0, c: 5 },
      rule: { mode: "MULTIPLES", divisor: 3 },
      mistakePenalty: { scorePenalty: 60, movePenalty: 0, maxMistakes: 5 },
      walls: [
        [1, 1], [1, 2], [3, 3], [3, 4], [4, 1]
      ],
      numbers: mapNumbers([
        [5, 1, 3], [5, 2, 6], [5, 3, 10], [5, 4, 9], [5, 5, 14],
        [4, 0, 7], [4, 2, 9], [4, 3, 12], [4, 4, 15], [4, 5, 18],
        [3, 0, 9], [3, 1, 11], [3, 2, 16], [3, 5, 21],
        [2, 0, 12], [2, 1, 14], [2, 2, 18], [2, 3, 22], [2, 4, 24], [2, 5, 24],
        [1, 0, 15], [1, 3, 21], [1, 4, 26], [1, 5, 27],
        [0, 0, 18], [0, 1, 20], [0, 2, 24], [0, 3, 27], [0, 4, 31]
      ]),
      hazards: {
        spikes: [
          { r: 4, c: 3, period: 2, armedOn: 1 },
          { r: 2, c: 2, period: 3, armedOn: 2 }
        ],
        crumbles: [[4, 2], [1, 5]],
        sentinels: [],
        switches: [],
        gates: []
      }
    },
    {
      id: 4,
      name: "Rising Path",
      subtitle: "Ascending Order, Gates & Sentinel",
      rows: 6,
      cols: 6,
      par: 14,
      start: { r: 5, c: 0 },
      goal: { r: 0, c: 5 },
      rule: { mode: "ASCENDING" },
      mistakePenalty: { scorePenalty: 75, movePenalty: 0, maxMistakes: 5 },
      walls: [
        [0, 4], [1, 4], [2, 1], [3, 4], [4, 1], [4, 4], [5, 4]
      ],
      numbers: mapNumbers([
        [5, 1, 15], [5, 2, 20], [5, 3, 3],
        [4, 0, 2], [4, 2, 8], [4, 3, 6],
        [3, 0, 4], [3, 1, 11], [3, 2, 14], [3, 3, 9],
        [2, 0, 6], [2, 2, 12], [2, 3, 18], [2, 5, 22],
        [1, 0, 8], [1, 1, 5], [1, 2, 15], [1, 3, 16], [1, 5, 26],
        [0, 1, 10], [0, 2, 12], [0, 3, 14]
      ]),
      hazards: {
        spikes: [
          { r: 3, c: 2, period: 3, armedOn: 1 }
        ],
        crumbles: [[1, 3]],
        sentinels: [
          { path: [[4, 2], [3, 2], [2, 2], [1, 2]], index: 0, dir: 1 }
        ],
        switches: [{ r: 0, c: 0, id: "A" }],
        gates: [{ r: 2, c: 4, id: "A", open: false }]
      }
    },
    {
      id: 5,
      name: "Prime Vault",
      subtitle: "Prime Numbers & Full Hazards",
      rows: 7,
      cols: 7,
      par: 12,
      start: { r: 6, c: 0 },
      goal: { r: 0, c: 6 },
      rule: { mode: "PRIME_NUMBERS" },
      mistakePenalty: { scorePenalty: 100, movePenalty: 0, maxMistakes: 5 },
      walls: [
        [1, 1], [1, 2], [1, 4], [1, 5],
        [3, 1], [3, 5],
        [5, 1], [5, 2], [5, 4], [5, 5]
      ],
      numbers: mapNumbers([
        [6, 1, 2], [6, 2, 3], [6, 3, 5], [6, 4, 9], [6, 5, 12], [6, 6, 7],
        [5, 0, 4], [5, 3, 7], [5, 6, 11],
        [4, 0, 7], [4, 1, 6], [4, 2, 11], [4, 3, 11], [4, 4, 15], [4, 5, 17], [4, 6, 19],
        [3, 0, 8], [3, 2, 17], [3, 3, 13], [3, 4, 21], [3, 6, 23],
        [2, 0, 13], [2, 1, 17], [2, 2, 19], [2, 4, 17], [2, 5, 19], [2, 6, 23],
        [1, 0, 23], [1, 3, 37],
        [0, 0, 29], [0, 1, 31], [0, 2, 33], [0, 3, 41], [0, 4, 43], [0, 5, 47]
      ]),
      hazards: {
        spikes: [
          { r: 3, c: 2, period: 2, armedOn: 1 },
          { r: 3, c: 4, period: 2, armedOn: 0 }
        ],
        crumbles: [[4, 3], [2, 4], [0, 5]],
        sentinels: [
          { path: [[2, 0], [2, 1], [2, 2], [2, 3]], index: 0, dir: 1 },
          { path: [[4, 6], [4, 5], [4, 4], [4, 3]], index: 0, dir: 1 }
        ],
        switches: [{ r: 2, c: 3, id: "A" }],
        gates: [{ r: 1, c: 6, id: "A", open: false }]
      }
    }
  ];

  NumberPath.LEVELS = LEVELS;
})(window);
