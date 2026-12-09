"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // assets/configs/trinkets.json
  var trinkets_default = [
    {
      id: "coffee_cup",
      name: "\u7EA2\u74F7\u676F",
      note: "\u676F\u5E95\u6709\u5708\u5496\u5561\u6E0D\uFF0C\u6D17\u4E0D\u6389\u4E86\u3002",
      atlasIndex: 0,
      accentHex: "#D9534F",
      foleyCue: "land_ceramic",
      defaultPos: { xRatio: 0.24, yRatio: 0.66 }
    },
    {
      id: "rubber_duck",
      name: "\u5706\u6846\u9EC4\u9E2D",
      note: "\u4EE3\u7801\u8DD1\u4E0D\u901A\u7684\u65F6\u5019\uFF0C\u76EF\u7740\u5B83\u770B\u3002",
      atlasIndex: 1,
      accentHex: "#EAB63E",
      foleyCue: "land_soft",
      defaultPos: { xRatio: 0.41, yRatio: 0.64 }
    },
    {
      id: "keycap",
      name: "\u4E91\u6735\u952E\u5E3D",
      note: "\u6309\u8D77\u6765\u6709\u70B9\u5435\uFF0C\u9694\u58C1\u8FD8\u6CA1\u6295\u8BC9\u3002",
      atlasIndex: 2,
      accentHex: "#5B9BD5",
      foleyCue: "land_click",
      defaultPos: { xRatio: 0.33, yRatio: 0.74 }
    },
    {
      id: "desk_cactus",
      name: "\u5C0F\u4ED9\u4EBA\u7403",
      note: "\u5FD8\u6D47\u6C34\u4E24\u4E2A\u6708\uFF0C\u5C45\u7136\u5F00\u82B1\u4E86\u3002",
      atlasIndex: 3,
      accentHex: "#5BA86B",
      foleyCue: "land_ceramic",
      defaultPos: { xRatio: 0.78, yRatio: 0.62 }
    },
    {
      id: "earbuds",
      name: "\u65E7\u8033\u673A",
      note: "\u6234\u4E0A\u5B83\uFF0C\u7B49\u4E8E\u6302\u4E86\u514D\u6253\u6270\u724C\u3002",
      atlasIndex: 4,
      accentHex: "#9673C9",
      foleyCue: "land_soft",
      defaultPos: { xRatio: 0.18, yRatio: 0.76 }
    },
    {
      id: "sticky_note",
      name: "\u9EC4\u4FBF\u5229\u8D34",
      note: "\u5199\u7740\u5468\u4E94\u524D\u5F04\u5B8C\uFF0C\u6CA1\u5199\u54EA\u4E00\u5468\u3002",
      atlasIndex: 5,
      accentHex: "#EB9C52",
      foleyCue: "land_soft",
      defaultPos: { xRatio: 0.52, yRatio: 0.75 }
    },
    {
      id: "wireless_mouse",
      name: "\u8584\u8377\u9F20\u6807",
      note: "\u7535\u6C60\u76D6\u677E\u4E86\uFF0C\u57AB\u4E86\u4E00\u5C0F\u5757\u7EB8\u3002",
      atlasIndex: 6,
      accentHex: "#64B6A4",
      foleyCue: "land_click",
      defaultPos: { xRatio: 0.66, yRatio: 0.73 }
    },
    {
      id: "stapler",
      name: "\u7C89\u8BA2\u4E66\u673A",
      note: "\u884C\u653F\u53D1\u9519\u7684\u989C\u8272\uFF0C\u61D2\u5F97\u53BB\u6362\u3002",
      atlasIndex: 7,
      accentHex: "#E38298",
      foleyCue: "land_click",
      defaultPos: { xRatio: 0.82, yRatio: 0.74 }
    },
    {
      id: "tape_roll",
      name: "\u7EB8\u80F6\u5E26",
      note: "\u672C\u6765\u4E70\u6765\u8D34\u7EBF\u7684\uFF0C\u5168\u8D34\u672C\u5B50\u4E86\u3002",
      atlasIndex: 8,
      accentHex: "#D49653",
      foleyCue: "land_tin",
      defaultPos: { xRatio: 0.47, yRatio: 0.68 }
    },
    {
      id: "soda_can",
      name: "\u9752\u67E0\u6C7D\u6C34",
      note: "\u4E0B\u5348\u4E09\u70B9\u534A\uFF0C\u5168\u9760\u8FD9\u4E00\u7F50\u7EED\u7740\u3002",
      atlasIndex: 9,
      accentHex: "#7BB84C",
      foleyCue: "land_tin",
      defaultPos: { xRatio: 0.15, yRatio: 0.63 }
    },
    {
      id: "clip_tin",
      name: "\u56DE\u5F62\u9488\u76D2",
      note: "\u63B0\u76F4\u8FC7\u4E24\u6839\uFF0C\u7528\u6765\u6345\u5361\u9488\u5B54\u3002",
      atlasIndex: 10,
      accentHex: "#526996",
      foleyCue: "land_tin",
      defaultPos: { xRatio: 0.61, yRatio: 0.63 }
    },
    {
      id: "lucky_cat",
      name: "\u5C0F\u62DB\u8D22\u732B",
      note: "\u5165\u804C\u90A3\u5929\u6446\u4E0A\u7684\uFF0C\u722A\u5B50\u8FD8\u6CA1\u505C\u3002",
      atlasIndex: 11,
      accentHex: "#D65A47",
      foleyCue: "land_ceramic",
      defaultPos: { xRatio: 0.72, yRatio: 0.67 }
    }
  ];

  // assets/copy/zh-CN.json
  var zh_CN_default = {
    gameTitle: "\u5DE5\u4F4D\u6E05\u4E2A\u7A7A",
    startWork: "\u5F00\u5DE5",
    dailyDesk: "\u6BCF\u65E5\u4E00\u684C",
    clockOutTitle: "18:00\uFF0C\u4E0B\u73ED\u3002",
    pickTrinketPrompt: "\u987A\u624B\u5E26\u4EF6\u5C0F\u4E1C\u897F\u6446\u684C\u4E0A",
    boxFullTitle: "\u585E\u4E0D\u4E0B\u4E86",
    rewindThree: "\u5012\u56DE\u4E09\u6B65",
    restartNow: "\u91CD\u6765",
    undoLabel: "\u64A4\u56DE",
    trayFullLessonHint: "\u51D1\u4E09\u4E2A\uFF0C\u5C31\u817E\u5730\u65B9",
    pauseTitle: "\u6B47\u4F1A\u513F",
    resumeWork: "\u7EE7\u7EED",
    howToPlay: "\u600E\u4E48\u73A9",
    backToDesk: "\u56DE\u5DE5\u4F4D",
    soundToggle: "\u58F0\u97F3",
    vibrationToggle: "\u9707\u52A8",
    reducedMotionToggle: "\u5C11\u52A8\u6548",
    stateOn: "\u5F00",
    stateOff: "\u5173",
    cheatCard1: "\u70B9\u4E00\u4E0B\uFF0C\u5B83\u5C31\u8D70",
    cheatCard2: "\u524D\u9762\u6321\u7740\uFF0C\u63A8\u4E0D\u52A8",
    cheatCard3: "\u4E09\u4E2A\u4E00\u6837\uFF0C\u5C31\u6536\u8D70",
    cheatDone: "\u4F1A\u4E86",
    dailyStepsLabel: "\u4ECA\u65E5\u6B65\u6570",
    dailyOptimalLabel: "\u53C2\u8003\u6B65\u6570",
    allDoneBanner: "\u8FD9\u5468\u7684\u6D3B\u5E72\u5B8C\u4E86",
    shareTemplate: "\u6211{day}{clock}\u5C31\u6536\u62FE\u5B8C\u4E86\uFF0C\u4F60\u51E0\u70B9\uFF1F",
    adFallbackExhausted: "\u4ECA\u65E5\u6B21\u6570\u7528\u5B8C\u4E86"
  };

  // assets/levels/mon.json
  var mon_default = [
    {
      id: "mon-0900",
      index: 0,
      day: "mon",
      clock: "09:00",
      title: "\u6253\u5361",
      adProtected: true,
      tutorialMode: "first_match",
      cols: 3,
      rows: 3,
      layout: [
        ". . .",
        "Av Av Av",
        ". . ."
      ],
      legend: {
        A: "coffee_cup"
      },
      difficultyBand: {
        minBotWinRate: 0.99,
        maxBotWinRate: 1
      }
    },
    {
      id: "mon-1000",
      index: 1,
      day: "mon",
      clock: "10:00",
      title: "\u6321\u8DEF",
      adProtected: true,
      tutorialMode: "blocker_lesson",
      cols: 4,
      rows: 3,
      layout: [
        "Av . . Bv",
        ". A> Bv .",
        ". Bv A< ."
      ],
      legend: {
        A: "coffee_cup",
        B: "wireless_mouse"
      },
      difficultyBand: {
        minBotWinRate: 0.98,
        maxBotWinRate: 1
      }
    },
    {
      id: "mon-1100",
      index: 2,
      day: "mon",
      clock: "11:00",
      title: "\u522B\u585E\u6EE1",
      adProtected: true,
      cols: 4,
      rows: 4,
      layout: [
        "A< C< . D<",
        "D> B> Cv Av",
        ". Bv C> A>",
        "D< Bv . ."
      ],
      legend: {
        A: "earbuds",
        B: "sticky_note",
        C: "lucky_cat",
        D: "stapler"
      },
      difficultyBand: {
        minBotWinRate: 0.913,
        maxBotWinRate: 1
      },
      tutorialMode: "tray_pressure"
    },
    {
      id: "mon-1200",
      index: 3,
      day: "mon",
      clock: "12:00",
      title: "\u5348\u996D",
      adProtected: true,
      cols: 4,
      rows: 4,
      layout: [
        "C^ D^ C< D<",
        "Ev E^ Bv A^",
        "Cv . E< B^",
        "D< A< A< B^"
      ],
      legend: {
        A: "soda_can",
        B: "tape_roll",
        C: "clip_tin",
        D: "sticky_note",
        E: "desk_cactus"
      },
      difficultyBand: {
        minBotWinRate: 0.825,
        maxBotWinRate: 0.925
      },
      tutorialMode: "undo_intro"
    },
    {
      id: "mon-1300",
      index: 4,
      day: "mon",
      clock: "13:00",
      title: "\u56F0\u610F",
      adProtected: false,
      cols: 4,
      rows: 5,
      layout: [
        "E^ D> F> C^",
        "D> B> F^ C^",
        "A> B^ A^ .",
        "A> . Bv Cv",
        "E> E^ D> Fv"
      ],
      legend: {
        A: "earbuds",
        B: "wireless_mouse",
        C: "rubber_duck",
        D: "desk_cactus",
        E: "lucky_cat",
        F: "sticky_note"
      },
      difficultyBand: {
        minBotWinRate: 0.745,
        maxBotWinRate: 0.845
      }
    },
    {
      id: "mon-1400",
      index: 5,
      day: "mon",
      clock: "14:00",
      title: "\u5468\u4F1A",
      adProtected: false,
      cols: 5,
      rows: 5,
      layout: [
        "F< . F^ # Fv",
        "F^ D< B^ Fv F<",
        "D^ A< B^ C< C<",
        "A^ D> B^ . .",
        "E^ E^ A^ C< E>"
      ],
      legend: {
        A: "wireless_mouse",
        B: "stapler",
        C: "tape_roll",
        D: "coffee_cup",
        E: "clip_tin",
        F: "soda_can"
      },
      difficultyBand: {
        minBotWinRate: 0.69,
        maxBotWinRate: 0.79
      }
    },
    {
      id: "mon-1500",
      index: 6,
      day: "mon",
      clock: "15:00",
      title: "\u6539\u7A3F",
      adProtected: false,
      cols: 5,
      rows: 5,
      layout: [
        "F< B< . G< Dv",
        "G^ Ev B> B> Av",
        "C< F< F< E> Dv",
        "G^ Av E> A> Dv",
        ". . # C> Cv"
      ],
      legend: {
        A: "wireless_mouse",
        B: "keycap",
        C: "clip_tin",
        D: "coffee_cup",
        E: "sticky_note",
        F: "soda_can",
        G: "earbuds"
      },
      difficultyBand: {
        minBotWinRate: 0.625,
        maxBotWinRate: 0.725
      }
    },
    {
      id: "mon-1600",
      index: 7,
      day: "mon",
      clock: "16:00",
      title: "\u50AC\u5355",
      adProtected: false,
      cols: 5,
      rows: 6,
      layout: [
        "B^ A< A< G^ E>",
        "# G^ F> G^ E^",
        "Fv E< F< A^ F>",
        ". D< Fv C< .",
        "Bv . . B< @",
        "Dv D< Fv Cv C<"
      ],
      legend: {
        A: "clip_tin",
        B: "wireless_mouse",
        C: "keycap",
        D: "rubber_duck",
        E: "stapler",
        F: "desk_cactus",
        G: "tape_roll"
      },
      difficultyBand: {
        minBotWinRate: 0.518,
        maxBotWinRate: 0.618
      }
    },
    {
      id: "mon-1700",
      index: 8,
      day: "mon",
      clock: "17:00",
      title: "\u6536\u5C3E",
      adProtected: false,
      cols: 5,
      rows: 6,
      layout: [
        "Ev @ Fv E> Gv",
        "B< . . A< Bv",
        "F> E> Gv B> Dv",
        "D< C< Av G> Dv",
        ". . Cv A< Hv",
        "F< # H> C> H>"
      ],
      legend: {
        A: "clip_tin",
        B: "keycap",
        C: "coffee_cup",
        D: "earbuds",
        E: "wireless_mouse",
        F: "desk_cactus",
        G: "tape_roll",
        H: "stapler"
      },
      difficultyBand: {
        minBotWinRate: 0.46,
        maxBotWinRate: 0.56
      }
    }
  ];

  // assets/levels/tue.json
  var tue_default = [
    {
      id: "tue-0900",
      index: 9,
      day: "tue",
      clock: "09:00",
      title: "\u4FBF\u7B7E",
      adProtected: false,
      cols: 5,
      rows: 6,
      layout: [
        "F>? H^ H^ Ev? .",
        "C< B^ D^ B< A>",
        "F>? D^ G^ Fv .",
        "A< C< H< A< C<",
        "@ G^ D^ Ev .",
        "E> . . G> B^"
      ],
      legend: {
        A: "tape_roll",
        B: "rubber_duck",
        C: "desk_cactus",
        D: "earbuds",
        E: "soda_can",
        F: "keycap",
        G: "sticky_note",
        H: "wireless_mouse"
      },
      difficultyBand: {
        minBotWinRate: 0.4,
        maxBotWinRate: 0.5
      }
    },
    {
      id: "tue-1000",
      index: 10,
      day: "tue",
      clock: "10:00",
      title: "\u5F85\u529E",
      adProtected: false,
      cols: 5,
      rows: 6,
      layout: [
        "Dv D>? E>? A^ Dv?",
        "C< F< F>? F^ Ev",
        "Av E< Hv Hv .",
        "Gv # Gv Hv Av",
        "Bv D< D< G< C<",
        "Dv . B< B< C<"
      ],
      legend: {
        A: "sticky_note",
        B: "coffee_cup",
        C: "wireless_mouse",
        D: "lucky_cat",
        E: "stapler",
        F: "rubber_duck",
        G: "keycap",
        H: "desk_cactus"
      },
      difficultyBand: {
        minBotWinRate: 0.35,
        maxBotWinRate: 0.45
      }
    },
    {
      id: "tue-1100",
      index: 11,
      day: "tue",
      clock: "11:00",
      title: "\u5BF9\u9F50",
      adProtected: false,
      cols: 5,
      rows: 6,
      layout: [
        ". A^ Bv? Hv Bv?",
        "# Av? Gv? Jv Gv?",
        "Cv . Av Hv E>",
        "Ev Gv B> Fv Dv",
        "Jv C< Dv Jv D<",
        "Fv F< E< Hv C<"
      ],
      legend: {
        A: "stapler",
        B: "lucky_cat",
        C: "wireless_mouse",
        D: "sticky_note",
        E: "keycap",
        F: "clip_tin",
        G: "tape_roll",
        H: "rubber_duck",
        J: "coffee_cup"
      },
      difficultyBand: {
        minBotWinRate: 0.305,
        maxBotWinRate: 0.405
      }
    },
    {
      id: "tue-1200",
      index: 12,
      day: "tue",
      clock: "12:00",
      title: "\u5348\u4F11\u732B",
      adProtected: false,
      cols: 5,
      rows: 6,
      layout: [
        "Z2 J> A> D> C^",
        ". E>? Fv? J> A^",
        "H>? . Ev B> G^",
        "H>? F> Ev J^ G^",
        "D> C> A> D> C>",
        "Bv H< F> B^ G^"
      ],
      legend: {
        A: "earbuds",
        B: "wireless_mouse",
        C: "stapler",
        D: "rubber_duck",
        E: "desk_cactus",
        F: "lucky_cat",
        G: "keycap",
        H: "soda_can",
        J: "tape_roll"
      },
      difficultyBand: {
        minBotWinRate: 0.248,
        maxBotWinRate: 0.348
      }
    },
    {
      id: "tue-1300",
      index: 13,
      day: "tue",
      clock: "13:00",
      title: "\u72AF\u56F0",
      adProtected: false,
      cols: 5,
      rows: 6,
      layout: [
        "Bv? Cv? Bv K<? .",
        ". Cv Cv Bv? Gv",
        "D> J> G> Jv Gv",
        "H< A< F< H< F<",
        "Z3 A> F> H> A>",
        "K>? K> D> D> Jv"
      ],
      legend: {
        A: "lucky_cat",
        B: "rubber_duck",
        C: "clip_tin",
        D: "stapler",
        E: "wireless_mouse",
        F: "soda_can",
        G: "keycap",
        H: "coffee_cup",
        J: "tape_roll",
        K: "earbuds"
      },
      difficultyBand: {
        minBotWinRate: 0.208,
        maxBotWinRate: 0.308
      }
    },
    {
      id: "tue-1400",
      index: 14,
      day: "tue",
      clock: "14:00",
      title: "\u52A0\u6025",
      adProtected: false,
      cols: 5,
      rows: 7,
      layout: [
        "K>? Fv Z3 K>? Av",
        "J> E> C> H> B>",
        "Av? Dv C^ D>? F>",
        "Dv Fv E^ K^? .",
        "B< G< H< # Jv",
        "G> . H> Bv .",
        "A> E> C^ Gv J>"
      ],
      legend: {
        A: "soda_can",
        B: "lucky_cat",
        C: "rubber_duck",
        D: "clip_tin",
        E: "sticky_note",
        F: "keycap",
        G: "desk_cactus",
        H: "coffee_cup",
        J: "earbuds",
        K: "tape_roll"
      },
      difficultyBand: {
        minBotWinRate: 0.115,
        maxBotWinRate: 0.215
      }
    },
    {
      id: "tue-1500",
      index: 15,
      day: "tue",
      clock: "15:00",
      title: "\u8054\u8C03",
      adProtected: false,
      cols: 5,
      rows: 7,
      layout: [
        "K>? . E^ A>? Cv?",
        "Kv? # D^ Cv .",
        "K>? A>? E^ . Cv",
        "L> Lv G^ Lv Av",
        "Jv Fv D^ J> B>",
        "J> Z3 G> D> E>",
        "B> Fv G^ B> F>"
      ],
      legend: {
        A: "earbuds",
        B: "coffee_cup",
        C: "soda_can",
        D: "desk_cactus",
        E: "tape_roll",
        F: "sticky_note",
        G: "stapler",
        H: "clip_tin",
        J: "rubber_duck",
        K: "wireless_mouse",
        L: "keycap"
      },
      difficultyBand: {
        minBotWinRate: 0.09,
        maxBotWinRate: 0.19
      }
    },
    {
      id: "tue-1600",
      index: 16,
      day: "tue",
      clock: "16:00",
      title: "\u538B\u6D4B",
      adProtected: false,
      cols: 5,
      rows: 7,
      layout: [
        ". Bv? Dv? Jv B<?",
        "H^ J< C< Lv Z4",
        "K^ F< K< Hv C<",
        "C^ E< A< Lv G<",
        "F^ K< A> Jv F>",
        "G^ A< E<? Hv B<?",
        "E^ G< D<? Lv D^?"
      ],
      legend: {
        A: "clip_tin",
        B: "soda_can",
        C: "lucky_cat",
        D: "earbuds",
        E: "coffee_cup",
        F: "sticky_note",
        G: "keycap",
        H: "stapler",
        J: "rubber_duck",
        K: "wireless_mouse",
        L: "desk_cactus"
      },
      difficultyBand: {
        minBotWinRate: 0.033,
        maxBotWinRate: 0.133
      }
    },
    {
      id: "tue-1700",
      index: 17,
      day: "tue",
      clock: "17:00",
      title: "\u51C6\u70B9\u4E0B\u73ED",
      adProtected: false,
      cols: 5,
      rows: 7,
      layout: [
        "# Kv Bv? Z4 Gv?",
        "M< A< D< A< C<",
        "M< D< A< M< D<",
        "Bv? Ev Gv? L^ Bv?",
        "C> J> C> L> J>",
        "Fv? Kv K<? J^ Gv?",
        "Ev F< F< L^ E<"
      ],
      legend: {
        A: "tape_roll",
        B: "coffee_cup",
        C: "desk_cactus",
        D: "clip_tin",
        E: "sticky_note",
        F: "rubber_duck",
        G: "lucky_cat",
        H: "wireless_mouse",
        J: "keycap",
        K: "stapler",
        L: "soda_can",
        M: "earbuds"
      },
      difficultyBand: {
        minBotWinRate: 5e-3,
        maxBotWinRate: 0.095
      }
    }
  ];

  // src/configs/types.ts
  var ALL_ITEM_IDS = [
    "coffee_cup",
    "rubber_duck",
    "keycap",
    "desk_cactus",
    "earbuds",
    "sticky_note",
    "wireless_mouse",
    "stapler",
    "tape_roll",
    "soda_can",
    "clip_tin",
    "lucky_cat"
  ];

  // src/core/save.ts
  var SAVE_SLOT_A_KEY = "wco_save_v2_a";
  var SAVE_SLOT_B_KEY = "wco_save_v2_b";
  var LEGACY_V1_SAVE_KEY = "wco_save_v1";
  var VALID_ITEM_SET = new Set(ALL_ITEM_IDS);
  function createDefaultSaveV2() {
    return {
      schemaVersion: 2,
      unlockedLevelIndex: 0,
      completedLevelIds: [],
      tutorialCompleted: false,
      placedTrinkets: [{ id: "coffee_cup", xRatio: 0.24, yRatio: 0.66 }],
      pendingTrinketChoices: [],
      dailyBestStepsByDate: {},
      lastFreeFallbackDate: "",
      freeFallbackUsedCount: 0,
      cumulativeActiveMs: 0,
      soundEnabled: true,
      vibrationEnabled: true,
      reducedMotion: false,
      activeSession: null
    };
  }
  function computeChecksum(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }
  function wrapSaveEnvelope(save, seq) {
    const payloadJson = JSON.stringify(save);
    const envelope = {
      seq,
      checksum: computeChecksum(payloadJson),
      payloadJson
    };
    return JSON.stringify(envelope);
  }
  function sanitizePlacedTrinkets(raw) {
    if (!Array.isArray(raw)) {
      return createDefaultSaveV2().placedTrinkets;
    }
    const clean = [];
    for (const item of raw) {
      if (typeof item !== "object" || item === null) continue;
      const rec = item;
      const id = rec.id;
      const xRatio = rec.xRatio;
      const yRatio = rec.yRatio;
      if (typeof id === "string" && VALID_ITEM_SET.has(id) && typeof xRatio === "number" && typeof yRatio === "number") {
        clean.push({ id, xRatio, yRatio });
      }
    }
    return clean;
  }
  function parseBoundedIndex(raw, fallback) {
    if (typeof raw === "number" && Number.isFinite(raw)) {
      return Math.max(0, Math.min(18, Math.trunc(raw)));
    }
    return fallback;
  }
  function parseBoolOr(raw, fallback) {
    return typeof raw === "boolean" ? raw : fallback;
  }
  function parseNonNegNumber(raw) {
    return typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, raw) : 0;
  }
  function sanitizeSaveObject(parsed) {
    const base = createDefaultSaveV2();
    const unlocked = parseBoundedIndex(parsed.unlockedLevelIndex, base.unlockedLevelIndex);
    const completed = Array.isArray(parsed.completedLevelIds) ? parsed.completedLevelIds.filter((x) => typeof x === "string") : base.completedLevelIds;
    const pending = Array.isArray(parsed.pendingTrinketChoices) ? parsed.pendingTrinketChoices.filter(
      (x) => typeof x === "string" && VALID_ITEM_SET.has(x)
    ) : [];
    return {
      schemaVersion: 2,
      unlockedLevelIndex: unlocked,
      completedLevelIds: completed,
      tutorialCompleted: parseBoolOr(parsed.tutorialCompleted, unlocked >= 4),
      placedTrinkets: sanitizePlacedTrinkets(parsed.placedTrinkets),
      pendingTrinketChoices: pending,
      dailyBestStepsByDate: sanitizeDailyRecord(parsed.dailyBestStepsByDate),
      lastFreeFallbackDate: typeof parsed.lastFreeFallbackDate === "string" ? parsed.lastFreeFallbackDate : "",
      freeFallbackUsedCount: Math.trunc(parseNonNegNumber(parsed.freeFallbackUsedCount)),
      cumulativeActiveMs: parseNonNegNumber(parsed.cumulativeActiveMs),
      soundEnabled: parseBoolOr(parsed.soundEnabled, true),
      vibrationEnabled: parseBoolOr(parsed.vibrationEnabled, true),
      reducedMotion: parseBoolOr(parsed.reducedMotion, false),
      activeSession: sanitizeActiveSession(parsed.activeSession)
    };
  }
  function sanitizeDailyRecord(raw) {
    if (typeof raw !== "object" || raw === null) return {};
    const result = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === "number" && Number.isFinite(v) && v > 0) {
        result[k] = Math.trunc(v);
      }
    }
    return result;
  }
  function sanitizeActiveSession(raw) {
    if (typeof raw !== "object" || raw === null) return null;
    const rec = raw;
    if (typeof rec.levelId !== "string" || !Array.isArray(rec.actionLog)) {
      return null;
    }
    return {
      levelId: rec.levelId,
      dailyDate: typeof rec.dailyDate === "string" ? rec.dailyDate : null,
      actionLog: rec.actionLog.filter((x) => typeof x === "string")
    };
  }
  function parseEnvelope(raw) {
    if (!raw) return null;
    try {
      const env = JSON.parse(raw);
      if (typeof env.seq !== "number" || typeof env.checksum !== "number" || typeof env.payloadJson !== "string") {
        return null;
      }
      if (computeChecksum(env.payloadJson) !== env.checksum) {
        return null;
      }
      const obj = JSON.parse(env.payloadJson);
      if (obj.schemaVersion !== 2) return null;
      return { seq: env.seq, save: sanitizeSaveObject(obj) };
    } catch {
      return null;
    }
  }
  function migrateLegacyV1Save(rawV1) {
    if (!rawV1) return null;
    try {
      const v1 = JSON.parse(rawV1);
      const base = createDefaultSaveV2();
      const oldHighest = typeof v1.highestUnlockedLevel === "number" ? Math.max(1, Math.trunc(v1.highestUnlockedLevel)) : 1;
      const migratedIndex = Math.min(18, Math.max(0, oldHighest - 1));
      return {
        ...base,
        unlockedLevelIndex: migratedIndex,
        tutorialCompleted: migratedIndex >= 3,
        lastFreeFallbackDate: typeof v1.lastFreeFallbackDate === "string" ? v1.lastFreeFallbackDate : "",
        freeFallbackUsedCount: typeof v1.freeFallbackUsedCount === "number" ? Math.max(0, Math.trunc(v1.freeFallbackUsedCount)) : 0,
        cumulativeActiveMs: typeof v1.cumulativeActiveMs === "number" ? Math.max(0, v1.cumulativeActiveMs) : 0,
        soundEnabled: typeof v1.soundEnabled === "boolean" ? v1.soundEnabled : true,
        vibrationEnabled: typeof v1.vibrationEnabled === "boolean" ? v1.vibrationEnabled : true
      };
    } catch {
      return null;
    }
  }
  function resolveDualSlotLoad(rawSlotA, rawSlotB, rawLegacyV1) {
    const slotA = parseEnvelope(rawSlotA);
    const slotB = parseEnvelope(rawSlotB);
    if (slotA && slotB) {
      return slotA.seq >= slotB.seq ? slotA : slotB;
    }
    if (slotA) return slotA;
    if (slotB) return slotB;
    const migrated = migrateLegacyV1Save(rawLegacyV1);
    if (migrated) {
      return { seq: 1, save: migrated };
    }
    return { seq: 0, save: createDefaultSaveV2() };
  }

  // src/infra/audio/foley-synth.ts
  function playToneGlide(ctx, startHz, endHz, startAt, durSec, peakGain, wave) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(startHz, startAt);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endHz), startAt + durSec);
    gain.gain.setValueAtTime(1e-4, startAt);
    gain.gain.exponentialRampToValueAtTime(peakGain, startAt + Math.min(0.012, durSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(1e-4, startAt + durSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + durSec + 0.01);
  }
  function playFilteredNoise(ctx, startAt, durSec, centerHz, peakGain) {
    if (!ctx.createBuffer || !ctx.createBufferSource) {
      playToneGlide(ctx, centerHz, centerHz * 0.7, startAt, durSec, peakGain * 0.5, "triangle");
      return;
    }
    const sr = ctx.sampleRate || 44100;
    const len = Math.max(64, Math.floor(sr * durSec));
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let seed = 1337;
    for (let i = 0; i < len; i += 1) {
      seed = seed * 16807 % 2147483647;
      ch[i] = (seed / 10737418235e-1 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startAt);
    gain.gain.exponentialRampToValueAtTime(1e-4, startAt + durSec);
    if (ctx.createBiquadFilter) {
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(centerHz, startAt);
      src.connect(filter);
      filter.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(ctx.destination);
    src.start(startAt);
    src.stop(startAt + durSec + 0.01);
  }
  function playLandingFoley(ctx, cueId, now) {
    switch (cueId) {
      case "land_ceramic":
        playToneGlide(ctx, 1080, 790, now, 0.075, 0.11, "sine");
        playToneGlide(ctx, 290, 180, now, 0.055, 0.07, "triangle");
        return;
      case "land_soft":
        playToneGlide(ctx, 520, 660, now, 0.055, 0.08, "sine");
        playFilteredNoise(ctx, now, 0.05, 900, 0.05);
        return;
      case "land_click":
        playFilteredNoise(ctx, now, 0.024, 2400, 0.11);
        playToneGlide(ctx, 760, 410, now + 6e-3, 0.042, 0.09, "triangle");
        return;
      case "land_tin":
        playToneGlide(ctx, 910, 620, now, 0.06, 0.09, "triangle");
        playToneGlide(ctx, 1420, 1180, now + 8e-3, 0.045, 0.05, "sine");
        return;
    }
  }
  function synthesizeFoleyCue(ctx, cueId, comboStep = 0) {
    if (ctx.state === "suspended" && ctx.resume) {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const pitch = 1 + Math.min(6, Math.max(0, comboStep)) * 0.065;
    if (cueId === "land_ceramic" || cueId === "land_soft" || cueId === "land_click" || cueId === "land_tin") {
      playLandingFoley(ctx, cueId, now);
      return;
    }
    playEventFoley(ctx, cueId, now, pitch);
  }
  function playEventFoley(ctx, cueId, now, pitch) {
    switch (cueId) {
      case "tap_float":
        playToneGlide(ctx, 480, 610, now, 0.045, 0.07, "sine");
        return;
      case "blocked_wood":
        playToneGlide(ctx, 155, 86, now, 0.09, 0.15, "triangle");
        playToneGlide(ctx, 108, 68, now + 0.032, 0.085, 0.11, "sine");
        return;
      case "slide_cloth":
        playFilteredNoise(ctx, now, 0.095, 1350, 0.06);
        return;
      case "match_drawer":
        playFilteredNoise(ctx, now, 0.055, 820, 0.08);
        playToneGlide(ctx, 440 * pitch, 554.37 * pitch, now + 0.02, 0.12, 0.11, "triangle");
        playToneGlide(ctx, 659.25 * pitch, 880 * pitch, now + 0.075, 0.17, 0.12, "sine");
        return;
      case "sticky_peel":
        playFilteredNoise(ctx, now, 0.085, 2900, 0.085);
        return;
      case "cat_pat":
        playToneGlide(ctx, 620, 840, now, 0.07, 0.08, "sine");
        playFilteredNoise(ctx, now + 0.02, 0.04, 1200, 0.05);
        return;
      case "cat_purr":
        playToneGlide(ctx, 390, 580, now, 0.16, 0.09, "sine");
        playToneGlide(ctx, 580, 740, now + 0.11, 0.16, 0.08, "sine");
        return;
      case "box_warn":
        playToneGlide(ctx, 165, 120, now, 0.08, 0.11, "sine");
        playToneGlide(ctx, 155, 110, now + 0.13, 0.09, 0.09, "sine");
        return;
      case "clock_tick":
        playFilteredNoise(ctx, now, 0.03, 1850, 0.09);
        playToneGlide(ctx, 523.25, 659.25, now + 0.03, 0.14, 0.09, "triangle");
        return;
      case "clock_out": {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((hz, idx) => {
          playToneGlide(ctx, hz, hz * 1.01, now + idx * 0.085, 0.28, 0.11, "sine");
        });
        return;
      }
    }
  }

  // src/infra/wechat/wechat-platform-adapter.ts
  var VIBRATE_COOLDOWN_MS = 80;
  var AD_TIMEOUT_MS = 8e3;
  var WeChatPlatformAdapter = class {
    constructor(config) {
      __publicField(this, "config");
      __publicField(this, "rewardedAdSingleton", null);
      __publicField(this, "audioCtx", null);
      __publicField(this, "cachedSave", null);
      __publicField(this, "lastVibrateMs", -1e3);
      __publicField(this, "currentSeq", 0);
      this.config = config;
    }
    readRawKey(key) {
      if (typeof wx === "undefined") return "";
      try {
        const val = wx.getStorageSync(key);
        return typeof val === "string" ? val : "";
      } catch {
        return "";
      }
    }
    loadSave() {
      if (this.cachedSave) {
        return this.cachedSave;
      }
      const resolved = resolveDualSlotLoad(
        this.readRawKey(SAVE_SLOT_A_KEY),
        this.readRawKey(SAVE_SLOT_B_KEY),
        this.readRawKey(LEGACY_V1_SAVE_KEY)
      );
      this.currentSeq = resolved.seq;
      this.cachedSave = resolved.save;
      return resolved.save;
    }
    writeSave(save) {
      this.cachedSave = save;
      if (typeof wx === "undefined") return false;
      this.currentSeq += 1;
      const targetKey = this.currentSeq % 2 === 1 ? SAVE_SLOT_A_KEY : SAVE_SLOT_B_KEY;
      try {
        wx.setStorageSync(targetKey, wrapSaveEnvelope(save, this.currentSeq));
        return true;
      } catch {
        return false;
      }
    }
    getWindowMetrics() {
      if (typeof wx === "undefined") {
        return createFallbackMetrics();
      }
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync?.();
      const winW = Math.max(320, info?.windowWidth ?? 390);
      const winH = Math.max(568, info?.windowHeight ?? 844);
      const dpr = Math.min(3, Math.max(1, info?.pixelRatio ?? 2));
      const safeArea = info?.safeArea ?? {
        left: 0,
        top: 44,
        width: winW,
        height: winH - 68,
        right: winW,
        bottom: winH - 24
      };
      const capsule = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : {
        left: winW - 97,
        top: 48,
        width: 87,
        height: 32,
        right: winW - 10,
        bottom: 80
      };
      return {
        windowWidth: winW,
        windowHeight: winH,
        pixelRatio: dpr,
        safeArea,
        capsuleRect: capsule,
        isDesktopWide: winW / winH > 9 / 16 + 0.06
      };
    }
    prefersReducedMotion() {
      return this.loadSave().reducedMotion;
    }
    vibrateLight(nowMs) {
      if (typeof wx === "undefined" || nowMs - this.lastVibrateMs < VIBRATE_COOLDOWN_MS) {
        return false;
      }
      if (!this.loadSave().vibrationEnabled) return false;
      this.lastVibrateMs = nowMs;
      try {
        wx.vibrateShort({ type: "light" });
        return true;
      } catch {
        return false;
      }
    }
    playCue(cueId, comboStep = 0) {
      if (typeof wx === "undefined" || !this.loadSave().soundEnabled) return;
      try {
        if (!this.audioCtx && wx.createWebAudioContext) {
          this.audioCtx = wx.createWebAudioContext();
        }
        if (this.audioCtx) {
          synthesizeFoleyCue(this.audioCtx, cueId, comboStep);
        }
      } catch {
      }
    }
    async requestRewardedAd(todayIsoDate) {
      if (typeof wx === "undefined" || !this.config.rewardedAdUnitId || !wx.createRewardedVideoAd) {
        return this.consumeDailyFreeFallback(todayIsoDate);
      }
      if (!this.rewardedAdSingleton) {
        this.rewardedAdSingleton = wx.createRewardedVideoAd({
          adUnitId: this.config.rewardedAdUnitId
        });
      }
      return this.presentAdWithTimeout(this.rewardedAdSingleton, todayIsoDate);
    }
    presentAdWithTimeout(ad, todayIsoDate) {
      return new Promise((resolve) => {
        let settled = false;
        const timer = setTimeout(() => {
          finish(this.consumeDailyFreeFallback(todayIsoDate));
        }, AD_TIMEOUT_MS);
        const finish = (res) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          ad.offClose(handleClose);
          ad.offError(handleError);
          resolve(res);
        };
        const handleClose = (res) => {
          finish(
            res?.isEnded ? { granted: true, source: "COMPLETED" } : { granted: false, reason: "USER_CLOSED_EARLY" }
          );
        };
        const handleError = () => {
          finish(this.consumeDailyFreeFallback(todayIsoDate));
        };
        ad.onClose(handleClose);
        ad.onError(handleError);
        ad.show().catch(() => {
          ad.load().then(() => ad.show()).catch(() => handleError());
        });
      });
    }
    consumeDailyFreeFallback(todayIsoDate) {
      const save = this.loadSave();
      const usedToday = save.lastFreeFallbackDate === todayIsoDate ? save.freeFallbackUsedCount : 0;
      if (usedToday >= 1) {
        return { granted: false, reason: "QUOTA_EXHAUSTED" };
      }
      this.writeSave({
        ...save,
        lastFreeFallbackDate: todayIsoDate,
        freeFallbackUsedCount: usedToday + 1
      });
      return { granted: true, source: "NO_FILL_FREE_FALLBACK" };
    }
    shareProgress(title) {
      if (typeof wx !== "undefined" && wx.shareAppMessage) {
        wx.shareAppMessage({ title });
      }
    }
    reportEvent(eventName, payload) {
      if (typeof wx !== "undefined" && wx.reportEvent) {
        try {
          wx.reportEvent(eventName, payload ? { ...payload } : {});
        } catch {
        }
      }
    }
    log(level, event, payload) {
      if (this.config.isProductionBuild && level === "debug") return;
      this.reportEvent(`log_${level}_${event}`, payload);
    }
  };
  function createFallbackMetrics() {
    return {
      windowWidth: 390,
      windowHeight: 844,
      pixelRatio: 2,
      safeArea: { left: 0, top: 47, width: 390, height: 763, right: 390, bottom: 810 },
      capsuleRect: { left: 293, top: 51, width: 87, height: 32, right: 380, bottom: 83 },
      isDesktopWide: false
    };
  }

  // src/render/assets.ts
  var ITEM_INDEX_MAP = new Map(
    ALL_ITEM_IDS.map((id, idx) => [id, idx])
  );
  var CAT_POSE_INDEX = {
    paw: 0,
    sleeping: 1,
    curious: 2,
    happy: 3
  };
  function getItemSpriteRect(itemId, atlasWidth = 640, atlasHeight = 480) {
    const index = ITEM_INDEX_MAP.get(itemId) ?? 0;
    const col = index % 4;
    const row = Math.trunc(index / 4);
    const sw = Math.floor(atlasWidth / 4);
    const sh = Math.floor(atlasHeight / 3);
    return { sx: col * sw, sy: row * sh, sw, sh };
  }
  function getCatSpriteRect(pose, atlasWidth = 440, atlasHeight = 440) {
    const index = CAT_POSE_INDEX[pose];
    const col = index % 2;
    const row = Math.trunc(index / 2);
    const sw = Math.floor(atlasWidth / 2);
    const sh = Math.floor(atlasHeight / 2);
    return { sx: col * sw, sy: row * sh, sw, sh };
  }
  function loadArtRegistry(imageFactory, basePath = "images") {
    let deskReady = false;
    let homeReady = false;
    let itemsReady = false;
    let catReady = false;
    const loadOne = (file, onDone) => {
      const img = imageFactory();
      img.onload = onDone;
      img.onerror = () => {
      };
      img.src = `${basePath}/${file}`;
      return img;
    };
    const deskBg = loadOne("desk_bg.jpg", () => {
      deskReady = true;
    });
    const homeBg = loadOne("home_bg.jpg", () => {
      homeReady = true;
    });
    const itemsAtlas = loadOne("items_atlas.png", () => {
      itemsReady = true;
    });
    const catAtlas = loadOne("cat_atlas.png", () => {
      catReady = true;
    });
    return {
      deskBg,
      homeBg,
      itemsAtlas,
      catAtlas,
      isDeskBgReady: () => deskReady && deskBg.width > 0,
      isHomeBgReady: () => homeReady && homeBg.width > 0,
      isItemsReady: () => itemsReady && itemsAtlas.width > 0,
      isCatReady: () => catReady && catAtlas.width > 0
    };
  }

  // src/core/prng/seeded-prng.ts
  var SeededPRNG = class _SeededPRNG {
    constructor(seed) {
      __publicField(this, "state");
      const normalized = seed >>> 0;
      this.state = normalized === 0 ? 1831565813 : normalized;
    }
    getState() {
      return this.state >>> 0;
    }
    nextFloat() {
      this.state = this.state + 1831565813 >>> 0;
      let t = Math.imul(this.state ^ this.state >>> 15, 1 | this.state);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    nextInt(minInclusive, maxInclusive) {
      if (maxInclusive <= minInclusive) {
        return Math.trunc(minInclusive);
      }
      const span = Math.trunc(maxInclusive) - Math.trunc(minInclusive) + 1;
      return Math.trunc(minInclusive) + Math.floor(this.nextFloat() * span);
    }
    pick(items) {
      if (items.length === 0) {
        throw new Error("SeededPRNG.pick forbids empty array");
      }
      const idx = this.nextInt(0, items.length - 1);
      const chosen = items[idx];
      if (chosen === void 0) {
        throw new Error("SeededPRNG.pick index out of bounds");
      }
      return chosen;
    }
    shuffle(items) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = this.nextInt(0, i);
        const left = copy[i];
        const right = copy[j];
        if (left !== void 0 && right !== void 0) {
          copy[i] = right;
          copy[j] = left;
        }
      }
      return copy;
    }
    fork(salt) {
      const mixed = (this.state ^ Math.imul(salt >>> 0, 2654435761)) >>> 0;
      return new _SeededPRNG(mixed);
    }
  };

  // src/core/constructive-builder.ts
  var KEYS = ["A", "B", "C", "D", "E", "F", "G", "H", "J", "K", "L", "M"];
  var DIR_VECTORS = [
    { dir: "UP", ch: "^", dc: 0, dr: -1 },
    { dir: "DOWN", ch: "v", dc: 0, dr: 1 },
    { dir: "LEFT", ch: "<", dc: -1, dr: 0 },
    { dir: "RIGHT", ch: ">", dc: 1, dr: 0 }
  ];
  function scanRay(col, row, dc, dr, cols, rows, targetSet) {
    let c = col + dc;
    let r = row + dr;
    while (c >= 0 && c < cols && r >= 0 && r < rows) {
      if (targetSet.has(`${c},${r}`)) return true;
      c += dc;
      r += dr;
    }
    return false;
  }
  function buildOccupiedForStep(remaining, fixedWalls, catWalls, stepIdx) {
    const occupied = new Set(fixedWalls);
    for (const cat of catWalls) {
      if (stepIdx < cat.wakeStep) occupied.add(cat.key);
    }
    for (const pt of remaining) {
      occupied.add(`${pt.col},${pt.row}`);
    }
    return occupied;
  }
  function collectClearCandidates(remaining, occupied, peeledSet, cols, rows) {
    const candidates = [];
    for (let i = 0; i < remaining.length; i += 1) {
      const pt = remaining[i];
      if (!pt) continue;
      for (const dv of DIR_VECTORS) {
        if (!scanRay(pt.col, pt.row, dv.dc, dv.dr, cols, rows, occupied)) {
          candidates.push({
            idx: i,
            slot: {
              col: pt.col,
              row: pt.row,
              dirChar: dv.ch,
              blockedPreviouslyPeeled: scanRay(pt.col, pt.row, dv.dc, dv.dr, cols, rows, peeledSet)
            }
          });
        }
      }
    }
    return candidates;
  }
  function partitionObstacleWalls(obstacleEntries) {
    const fixedWalls = /* @__PURE__ */ new Set();
    const catWalls = [];
    for (const obs of obstacleEntries) {
      const key = `${obs.pt.col},${obs.pt.row}`;
      if (obs.token.startsWith("Z")) {
        catWalls.push({ key, wakeStep: Number.parseInt(obs.token.slice(1), 10) * 3 + 3 });
      } else {
        fixedWalls.add(key);
      }
    }
    return { fixedWalls, catWalls };
  }
  function extractGuaranteedPeelSlots(itemCoords, obstacleEntries, cols, rows, chainDepthBias, prng) {
    const remaining = [...itemCoords];
    const { fixedWalls, catWalls } = partitionObstacleWalls(obstacleEntries);
    const peeledSet = /* @__PURE__ */ new Set();
    const result = [];
    while (remaining.length > 0) {
      const occupied = buildOccupiedForStep(remaining, fixedWalls, catWalls, result.length);
      const candidates = collectClearCandidates(remaining, occupied, peeledSet, cols, rows);
      if (candidates.length === 0) return null;
      const chained = candidates.filter((c) => c.slot.blockedPreviouslyPeeled);
      const chosen = chained.length > 0 && prng.nextFloat() < chainDepthBias ? prng.pick(chained) : prng.pick(candidates);
      result.push(chosen.slot);
      peeledSet.add(`${chosen.slot.col},${chosen.slot.row}`);
      remaining.splice(chosen.idx, 1);
    }
    return result;
  }
  function interleaveTwoKeys(a, b, prng) {
    return a === b ? [a, a, a, b, b, b] : prng.shuffle([a, a, b, b]).concat([a, b]);
  }
  function interleaveThreeKeys(a, b, c) {
    const hasDup = a === b || b === c || a === c;
    return hasDup ? [a, a, a, b, b, b, c, c, c] : [a, b, c, a, b, a, c, b, c];
  }
  function interleaveChunkKeys(chunk, prng) {
    const a = chunk[0] ?? "A";
    if (chunk.length === 1) return [a, a, a];
    const b = chunk[1] ?? "B";
    if (chunk.length === 2) return interleaveTwoKeys(a, b, prng);
    return interleaveThreeKeys(a, b, chunk[2] ?? "C");
  }
  function scheduleSafeTripletKeys(triplets, typeCount, interleaveWidth, prng) {
    const shuffledTypes = prng.shuffle(
      Array.from({ length: typeCount }, (_, idx) => KEYS[idx] ?? "A")
    );
    const groupKeys = Array.from(
      { length: triplets },
      (_, t) => shuffledTypes[t % shuffledTypes.length] ?? "A"
    );
    const width = Math.max(1, Math.min(3, interleaveWidth));
    const sequence = [];
    for (let g = 0; g < groupKeys.length; g += width) {
      sequence.push(...interleaveChunkKeys(groupKeys.slice(g, g + width), prng));
    }
    return sequence;
  }
  function setCellToken(grid, col, row, token) {
    const rowArr = grid[row];
    if (rowArr) rowArr[col] = token;
  }
  function populateAsciiGrid(cols, rows, obstacleEntries, peelSlots, keysSeq, stickyBudget) {
    const grid = Array.from(
      { length: rows },
      () => Array.from({ length: cols }, () => ".")
    );
    for (const obs of obstacleEntries) {
      setCellToken(grid, obs.pt.col, obs.pt.row, obs.token);
    }
    let stickiesLeft = stickyBudget;
    for (let i = peelSlots.length - 1; i >= 0; i -= 1) {
      const slot = peelSlots[i];
      if (!slot) continue;
      const addSticky = slot.blockedPreviouslyPeeled && stickiesLeft > 0;
      if (addSticky) stickiesLeft -= 1;
      const suffix = addSticky ? "?" : "";
      setCellToken(grid, slot.col, slot.row, `${keysSeq[i] ?? "A"}${slot.dirChar}${suffix}`);
    }
    return grid.map((r) => r.join(" "));
  }
  function buildConstructiveLevel(spec) {
    const totalNeeded = spec.obstacles.length + spec.triplets * 3;
    if (totalNeeded > spec.cols * spec.rows) return null;
    const prng = new SeededPRNG(spec.seed);
    const allCells = [];
    for (let r = 0; r < spec.rows; r += 1) {
      for (let c = 0; c < spec.cols; c += 1) {
        allCells.push({ col: c, row: r });
      }
    }
    const shuffledCells = prng.shuffle(allCells);
    const obstacleEntries = spec.obstacles.map((token, idx) => ({
      token,
      pt: shuffledCells[idx] ?? { col: 0, row: 0 }
    }));
    const peelSlots = extractGuaranteedPeelSlots(
      shuffledCells.slice(spec.obstacles.length, totalNeeded),
      obstacleEntries,
      spec.cols,
      spec.rows,
      spec.chainDepthBias,
      prng
    );
    if (!peelSlots) return null;
    const itemPool = prng.shuffle([...ALL_ITEM_IDS]).slice(0, spec.typeCount);
    const legend = {};
    itemPool.forEach((itemId, idx) => {
      legend[KEYS[idx] ?? "A"] = itemId;
    });
    const keysSeq = scheduleSafeTripletKeys(
      spec.triplets,
      itemPool.length,
      spec.interleaveWidth,
      prng
    );
    return {
      id: spec.id,
      index: spec.index,
      day: spec.day,
      clock: spec.clock,
      title: spec.title,
      adProtected: spec.adProtected,
      cols: spec.cols,
      rows: spec.rows,
      layout: populateAsciiGrid(
        spec.cols,
        spec.rows,
        obstacleEntries,
        peelSlots,
        keysSeq,
        spec.stickyCount
      ),
      legend,
      difficultyBand: { minBotWinRate: 0.01, maxBotWinRate: 1 }
    };
  }

  // src/core/daily.ts
  function hashDateSeed(isoDate) {
    let hash = 2166136261;
    for (let i = 0; i < isoDate.length; i += 1) {
      hash ^= isoDate.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }
  function generateDailyDesk(isoDate) {
    const baseSeed = hashDateSeed(isoDate);
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const built = buildConstructiveLevel({
        id: `daily-${isoDate}`,
        index: -1,
        day: "daily",
        clock: isoDate.slice(5),
        title: "\u6BCF\u65E5\u4E00\u684C",
        adProtected: false,
        cols: 5,
        rows: 6,
        triplets: 9,
        typeCount: 8,
        obstacles: ["#", "Z2"],
        stickyCount: 4,
        interleaveWidth: 3,
        chainDepthBias: 0.85,
        seed: baseSeed + attempt * 7919 >>> 0
      });
      if (built) {
        return { config: built, optimalSteps: 27 };
      }
    }
    throw new Error(`Unable to construct daily desk for ${isoDate}`);
  }

  // src/core/meta.ts
  function getClockDisplayForIndex(levels, unlockedIndex) {
    if (levels.length === 0) {
      return {
        dayLabel: "\u5468\u4E00",
        clockText: "09:00",
        completedToday: 0,
        totalToday: 9,
        allCampaignFinished: false
      };
    }
    if (unlockedIndex >= levels.length) {
      return {
        dayLabel: "\u5468\u4E8C",
        clockText: "18:00",
        completedToday: 9,
        totalToday: 9,
        allCampaignFinished: true
      };
    }
    const current = levels[Math.max(0, unlockedIndex)] ?? levels[0];
    const day = current?.day ?? "mon";
    const dayLabel = day === "tue" ? "\u5468\u4E8C" : "\u5468\u4E00";
    const sameDayLevels = levels.filter((lvl) => lvl.day === day);
    const posInDay = sameDayLevels.findIndex((lvl) => lvl.id === current?.id);
    return {
      dayLabel,
      clockText: current?.clock ?? "09:00",
      completedToday: Math.max(0, posInDay),
      totalToday: sameDayLevels.length,
      allCampaignFinished: false
    };
  }
  function rollTrinketChoices(allTrinkets, alreadyOwned, seedSalt) {
    const ownedIds = new Set(alreadyOwned.map((entry) => entry.id));
    const available = allTrinkets.filter((t) => !ownedIds.has(t.id));
    if (available.length === 0) {
      return [];
    }
    const prng = new SeededPRNG(seedSalt * 2654435761 + 1013904223 >>> 0);
    return prng.shuffle(available).slice(0, 3).map((t) => t.id);
  }
  function applyLevelVictoryToSave(save, clearedLevel, allCampaignLevels, allTrinkets, dailyDate, stepsUsed) {
    if (dailyDate !== null) {
      const prevBest = save.dailyBestStepsByDate[dailyDate];
      const best = prevBest === void 0 ? stepsUsed : Math.min(prevBest, stepsUsed);
      return {
        nextSave: {
          ...save,
          dailyBestStepsByDate: {
            ...save.dailyBestStepsByDate,
            [dailyDate]: best
          },
          activeSession: null
        },
        triggeredClockOut: false
      };
    }
    const completedSet = new Set(save.completedLevelIds);
    completedSet.add(clearedLevel.id);
    const nextIndex = Math.max(
      save.unlockedLevelIndex,
      Math.min(allCampaignLevels.length, clearedLevel.index + 1)
    );
    const tutorialDone = save.tutorialCompleted || clearedLevel.clock === "12:00" || nextIndex >= 4;
    const isEndOfDay = clearedLevel.clock === "17:00";
    const choices = isEndOfDay ? rollTrinketChoices(
      allTrinkets,
      save.placedTrinkets,
      clearedLevel.index + save.placedTrinkets.length * 13 + 7
    ) : save.pendingTrinketChoices;
    return {
      nextSave: {
        ...save,
        unlockedLevelIndex: nextIndex,
        completedLevelIds: [...completedSet],
        tutorialCompleted: tutorialDone,
        pendingTrinketChoices: choices,
        activeSession: null
      },
      triggeredClockOut: isEndOfDay
    };
  }
  function claimTrinketChoice(save, chosenId, allTrinkets) {
    const cfg = allTrinkets.find((t) => t.id === chosenId);
    const alreadyHas = save.placedTrinkets.some((t) => t.id === chosenId);
    const nextPlaced = alreadyHas ? save.placedTrinkets : [
      ...save.placedTrinkets,
      {
        id: chosenId,
        xRatio: cfg?.defaultPos.xRatio ?? 0.5,
        yRatio: cfg?.defaultPos.yRatio ?? 0.68
      }
    ];
    return {
      ...save,
      placedTrinkets: nextPlaced,
      pendingTrinketChoices: []
    };
  }
  function movePlacedTrinket(save, trinketId, xRatio, yRatio) {
    const clampedX = Math.max(0.12, Math.min(0.88, Math.round(xRatio * 1e3) / 1e3));
    const clampedY = Math.max(0.54, Math.min(0.82, Math.round(yRatio * 1e3) / 1e3));
    return {
      ...save,
      placedTrinkets: save.placedTrinkets.map(
        (entry) => entry.id === trinketId ? { ...entry, xRatio: clampedX, yRatio: clampedY } : entry
      )
    };
  }

  // src/core/level-parser.ts
  var DIR_BY_CHAR = {
    "^": "UP",
    v: "DOWN",
    "<": "LEFT",
    ">": "RIGHT"
  };
  function computeCellJitter(col, row, salt) {
    const h1 = (col * 73856093 ^ row * 19349663 ^ salt * 83492791) >>> 0;
    const h2 = (h1 * 1664525 + 1013904223 >>> 0) % 1e3;
    const h3 = (h2 * 22695477 + 1 >>> 0) % 1e3;
    const angleDeg = (h1 % 1e3 / 500 - 1) * 2.4;
    const dx = (h2 / 500 - 1) * 1.6;
    const dy = (h3 / 500 - 1) * 1.6;
    return {
      angleDeg: Math.round(angleDeg * 100) / 100,
      dx: Math.round(dx * 100) / 100,
      dy: Math.round(dy * 100) / 100
    };
  }
  function parseObstacleToken(token, col, row) {
    if (token === "#") {
      return { id: `obs_${col}_${row}`, kind: "monitor", col, row, remainingZzz: 0 };
    }
    if (token === "@") {
      return { id: `obs_${col}_${row}`, kind: "coaster", col, row, remainingZzz: 0 };
    }
    if (token.startsWith("Z") && token.length === 2) {
      const zzz = Number.parseInt(token.slice(1), 10);
      if (Number.isFinite(zzz) && zzz >= 1 && zzz <= 9) {
        return { id: `cat_${col}_${row}`, kind: "sleeping_cat", col, row, remainingZzz: zzz };
      }
    }
    return null;
  }
  function parseItemToken(token, col, row, legend, salt) {
    const stickyCovered = token.endsWith("?");
    const core = stickyCovered ? token.slice(0, -1) : token;
    const key = core.slice(0, 1);
    const dirChar = core.slice(1);
    const itemType = legend[key];
    const direction = DIR_BY_CHAR[dirChar];
    if (!itemType || !direction) {
      throw new Error(`Invalid level token "${token}" at (${col}, ${row})`);
    }
    const jitter = computeCellJitter(col, row, salt);
    return {
      id: `item_${col}_${row}`,
      itemType,
      col,
      row,
      direction,
      stickyCovered,
      jitterAngleDeg: jitter.angleDeg,
      jitterX: jitter.dx,
      jitterY: jitter.dy
    };
  }
  function parseAsciiLevel(config) {
    if (config.layout.length !== config.rows) {
      throw new Error(
        `Level ${config.id}: expected ${config.rows} rows, got ${config.layout.length}`
      );
    }
    const items = [];
    const obstacles = [];
    const salt = config.index >= 0 ? config.index + 17 : 91;
    for (let row = 0; row < config.rows; row += 1) {
      const line = config.layout[row];
      const tokens = (line ?? "").trim().split(/\s+/).filter(Boolean);
      if (tokens.length !== config.cols) {
        throw new Error(
          `Level ${config.id} row ${row}: expected ${config.cols} cols, got ${tokens.length}`
        );
      }
      parseRowTokens(tokens, row, config.legend, salt, items, obstacles);
    }
    validateItemTriplets(config.id, items);
    return { cols: config.cols, rows: config.rows, items, obstacles };
  }
  function parseRowTokens(tokens, row, legend, salt, items, obstacles) {
    for (let col = 0; col < tokens.length; col += 1) {
      const token = tokens[col] ?? ".";
      if (token === ".") continue;
      const obs = parseObstacleToken(token, col, row);
      if (obs) {
        obstacles.push(obs);
        continue;
      }
      items.push(parseItemToken(token, col, row, legend, salt));
    }
  }
  function validateItemTriplets(levelId, items) {
    if (items.length === 0 || items.length % 3 !== 0) {
      throw new Error(
        `Level ${levelId}: item count ${items.length} must be a positive multiple of 3`
      );
    }
    const counts = /* @__PURE__ */ new Map();
    for (const item of items) {
      counts.set(item.itemType, (counts.get(item.itemType) ?? 0) + 1);
    }
    for (const [itemType, count] of counts.entries()) {
      if (count % 3 !== 0) {
        throw new Error(`Level ${levelId}: item "${itemType}" count ${count} is not a multiple of 3`);
      }
    }
  }

  // src/core/rules.ts
  var DIR_DELTA = {
    UP: { col: 0, row: -1 },
    DOWN: { col: 0, row: 1 },
    LEFT: { col: -1, row: 0 },
    RIGHT: { col: 1, row: 0 }
  };
  function isObstacleBlocking(obstacle) {
    if (obstacle.kind === "sleeping_cat") {
      return obstacle.remainingZzz > 0;
    }
    return true;
  }
  function findOccupantAt(desk, col, row) {
    for (const item of desk.items) {
      if (item.col === col && item.row === row) {
        return { itemId: item.id, obstacleId: null };
      }
    }
    for (const obs of desk.obstacles) {
      if (obs.col === col && obs.row === row && isObstacleBlocking(obs)) {
        return { itemId: null, obstacleId: obs.id };
      }
    }
    return null;
  }
  function evaluateItemSlide(desk, itemId) {
    const target = desk.items.find((item) => item.id === itemId);
    if (!target) {
      return {
        canSlide: false,
        rayCells: [],
        freeSteps: 0,
        blockerItemId: null,
        blockerObstacleId: null,
        blockerCell: null
      };
    }
    const delta = DIR_DELTA[target.direction];
    const rayCells = [];
    let col = target.col + delta.col;
    let row = target.row + delta.row;
    while (col >= 0 && col < desk.cols && row >= 0 && row < desk.rows) {
      const occupant = findOccupantAt(desk, col, row);
      if (occupant) {
        return {
          canSlide: false,
          rayCells,
          freeSteps: rayCells.length,
          blockerItemId: occupant.itemId,
          blockerObstacleId: occupant.obstacleId,
          blockerCell: { col, row }
        };
      }
      rayCells.push({ col, row });
      col += delta.col;
      row += delta.row;
    }
    return {
      canSlide: true,
      rayCells,
      freeSteps: rayCells.length + 1,
      blockerItemId: null,
      blockerObstacleId: null,
      blockerCell: null
    };
  }
  function listFloatingItemIds(desk) {
    const floating = [];
    for (const item of desk.items) {
      if (evaluateItemSlide(desk, item.id).canSlide) {
        floating.push(item.id);
      }
    }
    return floating;
  }
  function revealFloatingStickyNotes(desk) {
    const floatingSet = new Set(listFloatingItemIds(desk));
    const peeledItemIds = [];
    for (const item of desk.items) {
      if (item.stickyCovered && floatingSet.has(item.id)) {
        peeledItemIds.push(item.id);
      }
    }
    if (peeledItemIds.length === 0) {
      return { desk, peeledItemIds: [] };
    }
    const peeledSet = new Set(peeledItemIds);
    const nextItems = desk.items.map(
      (item) => peeledSet.has(item.id) ? { ...item, stickyCovered: false } : item
    );
    return {
      desk: { ...desk, items: nextItems },
      peeledItemIds
    };
  }
  function decrementSleepingCats(desk) {
    const wokenCatIds = [];
    let changed = false;
    const nextObstacles = desk.obstacles.map((obs) => {
      if (obs.kind !== "sleeping_cat" || obs.remainingZzz <= 0) {
        return obs;
      }
      changed = true;
      const nextZzz = obs.remainingZzz - 1;
      if (nextZzz === 0) {
        wokenCatIds.push(obs.id);
      }
      return { ...obs, remainingZzz: nextZzz };
    });
    if (!changed) {
      return { desk, wokenCatIds: [] };
    }
    return {
      desk: { ...desk, obstacles: nextObstacles },
      wokenCatIds
    };
  }

  // src/core/tray/tray-machine.ts
  var TRAY_CAPACITY = 7;
  var MATCH_TRIPLET_SIZE = 3;
  var DANGER_SLOT_THRESHOLD = 5;
  function findGroupedInsertIndex(slots, itemType) {
    for (let i = slots.length - 1; i >= 0; i -= 1) {
      const slot = slots[i];
      if (slot && slot.itemType === itemType) {
        return i + 1;
      }
    }
    return slots.length;
  }
  function extractMatchingTriplet(slots) {
    const grouped = /* @__PURE__ */ new Map();
    for (const slot of slots) {
      const bucket = grouped.get(slot.itemType) ?? [];
      bucket.push(slot.itemId);
      if (bucket.length === MATCH_TRIPLET_SIZE) {
        return { itemType: slot.itemType, matchedIds: bucket };
      }
      grouped.set(slot.itemType, bucket);
    }
    return null;
  }
  function insertIntoTray(currentSlots, entry) {
    const insertedAtIndex = findGroupedInsertIndex(currentSlots, entry.itemType);
    const afterInsert = [
      ...currentSlots.slice(0, insertedAtIndex),
      entry,
      ...currentSlots.slice(insertedAtIndex)
    ];
    const triplet = extractMatchingTriplet(afterInsert);
    if (triplet) {
      const clearSet = new Set(triplet.matchedIds);
      const remaining = afterInsert.filter((slot) => !clearSet.has(slot.itemId));
      return {
        slots: remaining,
        insertedAtIndex,
        clearedItemType: triplet.itemType,
        clearedItemIds: triplet.matchedIds,
        isDangerZone: remaining.length >= DANGER_SLOT_THRESHOLD,
        isFullDeadlock: false
      };
    }
    return {
      slots: afterInsert,
      insertedAtIndex,
      clearedItemType: null,
      clearedItemIds: [],
      isDangerZone: afterInsert.length >= DANGER_SLOT_THRESHOLD,
      isFullDeadlock: afterInsert.length >= TRAY_CAPACITY
    };
  }

  // src/core/session-reducer.ts
  var INITIAL_FREE_UNDOS = 2;
  function createInitialSession(config, priorCumulativeMs = 0) {
    const parsed = parseAsciiLevel(config);
    const revealed = revealFloatingStickyNotes(parsed);
    const floatingIds = new Set(listFloatingItemIds(revealed.desk));
    return {
      config,
      desk: revealed.desk,
      floatingIds,
      tray: [],
      phase: "PLAYING",
      totalItems: revealed.desk.items.length,
      clearedTriplets: 0,
      stepCount: 0,
      comboStreak: 0,
      freeUndosRemaining: INITIAL_FREE_UNDOS,
      elapsedMs: 0,
      priorCumulativeMs,
      firstCrisisRatio: null,
      rewardedAdStatus: "NONE",
      history: [],
      actionLog: []
    };
  }
  function findNewlyRestoredItems(beforeDesk, afterDesk) {
    const beforeIds = new Set(beforeDesk.items.map((item) => item.id));
    return afterDesk.items.filter((item) => !beforeIds.has(item.id));
  }
  function handleTapItem(state, itemId, swipedByCat) {
    if (state.phase !== "PLAYING") {
      return { state, events: [] };
    }
    const item = state.desk.items.find((entry) => entry.id === itemId);
    if (!item) {
      return { state, events: [] };
    }
    const evaluation = evaluateItemSlide(state.desk, itemId);
    if (!evaluation.canSlide) {
      return {
        state,
        events: [{ type: "ITEM_BLOCKED", item, evaluation }]
      };
    }
    return commitValidSlide(state, item, evaluation, swipedByCat);
  }
  function resolveNextPhase(remainingDeskCount, trayCount, isFullDeadlock, events) {
    if (remainingDeskCount === 0 && trayCount === 0) {
      events.push({ type: "DESK_CLEARED" });
      return "CLEARED";
    }
    if (isFullDeadlock) {
      events.push({ type: "BOX_FULL" });
      return "BOX_FULL";
    }
    return "PLAYING";
  }
  function applyPostSlideBoardUpdates(deskAfterRemove, hadTripletClear, events) {
    let nextDesk = deskAfterRemove;
    if (hadTripletClear) {
      const catUpdate = decrementSleepingCats(nextDesk);
      nextDesk = catUpdate.desk;
      if (catUpdate.wokenCatIds.length > 0) {
        events.push({ type: "CAT_WOKE", catIds: catUpdate.wokenCatIds });
      }
    }
    const stickyUpdate = revealFloatingStickyNotes(nextDesk);
    if (stickyUpdate.peeledItemIds.length > 0) {
      events.push({ type: "STICKY_PEELED", itemIds: stickyUpdate.peeledItemIds });
    }
    return stickyUpdate.desk;
  }
  function commitValidSlide(state, item, evaluation, swipedByCat) {
    const snapshot = {
      desk: state.desk,
      tray: state.tray,
      clearedTriplets: state.clearedTriplets,
      stepCount: state.stepCount,
      comboStreak: state.comboStreak
    };
    const events = [];
    const removedDesk = {
      ...state.desk,
      items: state.desk.items.filter((entry) => entry.id !== item.id)
    };
    const trayRes = insertIntoTray(state.tray, {
      itemId: item.id,
      itemType: item.itemType
    });
    events.push({
      type: "ITEM_SLID",
      item,
      evaluation,
      targetSlotIndex: trayRes.insertedAtIndex,
      swipedByCat
    });
    const hadMatch = trayRes.clearedItemType !== null;
    const nextCleared = hadMatch ? state.clearedTriplets + 1 : state.clearedTriplets;
    const nextCombo = hadMatch ? state.comboStreak + 1 : 0;
    if (trayRes.clearedItemType !== null) {
      events.push({
        type: "TRIPLET_CLEARED",
        itemType: trayRes.clearedItemType,
        clearedItemIds: trayRes.clearedItemIds,
        comboStreak: nextCombo
      });
    }
    const nextDesk = applyPostSlideBoardUpdates(removedDesk, hadMatch, events);
    const progressRatio = nextCleared * 3 / Math.max(1, state.totalItems);
    const firstCrisisRatio = state.firstCrisisRatio === null && trayRes.isDangerZone ? progressRatio : state.firstCrisisRatio;
    const nextPhase = resolveNextPhase(
      nextDesk.items.length,
      trayRes.slots.length,
      trayRes.isFullDeadlock,
      events
    );
    return {
      state: {
        ...state,
        desk: nextDesk,
        floatingIds: new Set(listFloatingItemIds(nextDesk)),
        tray: trayRes.slots,
        phase: nextPhase,
        clearedTriplets: nextCleared,
        stepCount: state.stepCount + 1,
        comboStreak: nextCombo,
        firstCrisisRatio,
        history: [...state.history, snapshot],
        actionLog: [...state.actionLog, `TAP:${item.id}`]
      },
      events
    };
  }
  function handleUndo(state, useFreeQuota) {
    if (state.phase !== "PLAYING" || state.history.length === 0) {
      return { state, events: [] };
    }
    if (useFreeQuota && !state.config.adProtected && state.freeUndosRemaining <= 0) {
      return { state, events: [] };
    }
    const targetSnap = state.history[state.history.length - 1];
    if (!targetSnap) {
      return { state, events: [] };
    }
    const restored = findNewlyRestoredItems(state.desk, targetSnap.desk);
    const nextFree = useFreeQuota && !state.config.adProtected ? Math.max(0, state.freeUndosRemaining - 1) : state.freeUndosRemaining;
    return {
      state: {
        ...state,
        desk: targetSnap.desk,
        floatingIds: new Set(listFloatingItemIds(targetSnap.desk)),
        tray: targetSnap.tray,
        clearedTriplets: targetSnap.clearedTriplets,
        stepCount: targetSnap.stepCount,
        comboStreak: targetSnap.comboStreak,
        freeUndosRemaining: nextFree,
        history: state.history.slice(0, -1),
        actionLog: [...state.actionLog, "UNDO"]
      },
      events: [{ type: "UNDO_APPLIED", restoredItem: restored[0] ?? null }]
    };
  }
  function handleRewindThree(state, source) {
    if (state.history.length === 0) {
      return { state, events: [] };
    }
    const rewindSteps = Math.min(3, state.history.length);
    const targetIndex = state.history.length - rewindSteps;
    const targetSnap = state.history[targetIndex];
    if (!targetSnap) {
      return { state, events: [] };
    }
    const restoredItems = findNewlyRestoredItems(state.desk, targetSnap.desk);
    return {
      state: {
        ...state,
        desk: targetSnap.desk,
        floatingIds: new Set(listFloatingItemIds(targetSnap.desk)),
        tray: targetSnap.tray,
        phase: "PLAYING",
        clearedTriplets: targetSnap.clearedTriplets,
        stepCount: targetSnap.stepCount,
        comboStreak: targetSnap.comboStreak,
        rewardedAdStatus: source,
        history: state.history.slice(0, targetIndex),
        actionLog: [...state.actionLog, "REWIND3"]
      },
      events: [{ type: "REWIND_APPLIED", restoredItems }]
    };
  }
  function reduceSession(state, action) {
    switch (action.type) {
      case "TAP_ITEM":
        return handleTapItem(state, action.itemId, action.swipedByCat === true);
      case "UNDO":
        return handleUndo(state, action.useFreeQuota);
      case "GRANT_AD_UNDOS":
        return {
          state: {
            ...state,
            freeUndosRemaining: state.freeUndosRemaining + 2,
            rewardedAdStatus: action.source,
            actionLog: [...state.actionLog, "AD_UNDO"]
          },
          events: []
        };
      case "REWIND_THREE":
        return handleRewindThree(state, action.source);
      case "TICK_ELAPSED":
        return {
          state: {
            ...state,
            elapsedMs: state.elapsedMs + Math.max(0, action.deltaMs)
          },
          events: []
        };
      case "RESTART":
        return {
          state: createInitialSession(state.config, state.priorCumulativeMs + state.elapsedMs),
          events: []
        };
    }
  }
  function findAutoCatSwipeCandidate(state) {
    if (state.phase !== "PLAYING" || state.desk.items.length !== 1) {
      return null;
    }
    const lastItem = state.desk.items[0];
    if (!lastItem || !state.floatingIds.has(lastItem.id)) {
      return null;
    }
    const matchingInTray = state.tray.filter((slot) => slot.itemType === lastItem.itemType).length;
    return matchingInTray === 2 ? lastItem : null;
  }
  function replayActionLog(config, actionLog, priorCumulativeMs = 0) {
    let state = createInitialSession(config, priorCumulativeMs);
    for (const entry of actionLog) {
      if (entry.startsWith("TAP:")) {
        state = reduceSession(state, {
          type: "TAP_ITEM",
          itemId: entry.slice(4)
        }).state;
      } else if (entry === "UNDO") {
        state = reduceSession(state, { type: "UNDO", useFreeQuota: true }).state;
      } else if (entry === "AD_UNDO") {
        state = reduceSession(state, {
          type: "GRANT_AD_UNDOS",
          source: "COMPLETED"
        }).state;
      } else if (entry === "REWIND3") {
        state = reduceSession(state, {
          type: "REWIND_THREE",
          source: "COMPLETED"
        }).state;
      }
    }
    return state;
  }

  // src/render/layout.ts
  function computeStageLayout(metrics, gridCols = 5, gridRows = 6) {
    const winW = metrics.windowWidth;
    const winH = metrics.windowHeight;
    const dpr = Math.min(2.5, Math.max(1, metrics.pixelRatio));
    const stageW = metrics.isDesktopWide ? Math.min(winW, Math.round(winH * (9 / 16))) : winW;
    const stageLeft = Math.round((winW - stageW) / 2);
    const topY = Math.max(metrics.safeArea.top + 4, metrics.capsuleRect.top);
    const topH = Math.max(40, metrics.capsuleRect.height);
    const topMaxRightX = metrics.isDesktopWide ? stageLeft + stageW - 14 : Math.min(stageLeft + stageW - 14, metrics.capsuleRect.left - 10);
    const safeBottom = Math.min(winH - 10, metrics.safeArea.bottom);
    const undoH = 48;
    const undoW = 122;
    const undoY = safeBottom - undoH - 4;
    const undoX = stageLeft + stageW - 16 - undoW;
    const trayH = 74;
    const trayW = stageW - 28;
    const trayX = stageLeft + 14;
    const trayY = undoY - 12 - trayH;
    const slotGap = 5;
    const slotSize = Math.min(
      48,
      Math.floor((trayW - 22 - slotGap * (TRAY_CAPACITY - 1)) / TRAY_CAPACITY)
    );
    const deskAreaTop = topY + topH + 14;
    const deskAreaBottom = trayY - 16;
    const availW = stageW - 32;
    const availH = Math.max(200, deskAreaBottom - deskAreaTop);
    const maxCellW = Math.floor(availW / Math.max(3, gridCols));
    const maxCellH = Math.floor(availH / Math.max(3, gridRows));
    const deskCellSize = Math.max(48, Math.min(76, maxCellW, maxCellH));
    const gridPixelW = deskCellSize * gridCols;
    const gridPixelH = deskCellSize * gridRows;
    const deskOriginX = Math.round(stageLeft + (stageW - gridPixelW) / 2);
    const deskOriginY = Math.round(deskAreaTop + (availH - gridPixelH) / 2);
    return {
      winW,
      winH,
      dpr,
      stageLeft,
      stageW,
      topY,
      topH,
      topMaxRightX,
      deskAreaTop,
      deskAreaBottom,
      deskCellSize,
      deskOriginX,
      deskOriginY,
      trayX,
      trayY,
      trayW,
      trayH,
      slotSize,
      slotGap,
      undoX,
      undoY,
      undoW,
      undoH
    };
  }
  function getGridCellCenter(layout, col, row) {
    return {
      x: layout.deskOriginX + (col + 0.5) * layout.deskCellSize,
      y: layout.deskOriginY + (row + 0.5) * layout.deskCellSize
    };
  }
  function getTraySlotCenter(layout, slotIndex) {
    const totalSlotsW = TRAY_CAPACITY * layout.slotSize + (TRAY_CAPACITY - 1) * layout.slotGap;
    const startX = layout.trayX + (layout.trayW - totalSlotsW) / 2;
    return {
      x: startX + slotIndex * (layout.slotSize + layout.slotGap) + layout.slotSize / 2,
      y: layout.trayY + layout.trayH / 2 + 2
    };
  }

  // src/render/tween.ts
  function easeOutCubic(t) {
    const clamped = Math.max(0, Math.min(1, t));
    return 1 - (1 - clamped) ** 3;
  }
  function sampleFlyingItem(tween, nowMs, reducedMotion) {
    const rawT = (nowMs - tween.startMs) / Math.max(1, tween.durationMs);
    if (rawT >= 1 || reducedMotion) {
      return { x: tween.toX, y: tween.toY, scaleX: 1, scaleY: 1, done: rawT >= 1 };
    }
    if (rawT < 0.36) {
      const p2 = easeOutCubic(rawT / 0.36);
      return {
        x: tween.fromX + (tween.exitX - tween.fromX) * p2,
        y: tween.fromY + (tween.exitY - tween.fromY) * p2,
        scaleX: 1.04,
        scaleY: 0.96,
        done: false
      };
    }
    const p = easeOutCubic((rawT - 0.36) / 0.64);
    const arcLift = Math.sin(p * Math.PI) * 18;
    const landSquash = p > 0.84 ? Math.sin((p - 0.84) / 0.16 * Math.PI) * 0.11 : 0;
    return {
      x: tween.exitX + (tween.toX - tween.exitX) * p,
      y: tween.exitY + (tween.toY - tween.exitY) * p - arcLift,
      scaleX: 1 + landSquash,
      scaleY: 1 - landSquash * 0.85,
      done: false
    };
  }
  function sampleBumpOffset(direction, progress, reducedMotion) {
    if (reducedMotion || progress >= 1) return { dx: 0, dy: 0 };
    const amp = Math.sin(progress * Math.PI) * (1 - progress * 0.4) * 8;
    switch (direction) {
      case "UP":
        return { dx: 0, dy: -amp };
      case "DOWN":
        return { dx: 0, dy: amp };
      case "LEFT":
        return { dx: -amp, dy: 0 };
      case "RIGHT":
        return { dx: amp, dy: 0 };
    }
  }

  // src/render/typography.ts
  var SOFT_ROUNDED_FONT_STACK = '"Hiragino Maru Gothic ProN", "Yuanti SC", "STYuanti-SC-Regular", "YouYuan", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", system-ui, -apple-system, sans-serif';
  var ANIME_PALETTE = {
    inkDark: "#463126",
    inkSoft: "#6E5243",
    inkMuted: "#967B6A",
    creamLight: "#FFFDF7",
    creamWarm: "#FBF3E4",
    creamCard: "#F5E9D4",
    paperBlocked: "#EDE0CC",
    lineBrown: "#5C4033",
    lineMuted: "#A38B78",
    stickyYellow: "#FCE38A",
    stickyFold: "#EBC55B",
    stickyApricot: "#FAD284",
    kraftOuter: "#D6AE7E",
    kraftInner: "#EFE2CE",
    kraftDivider: "#B88E60",
    tapeCream: "#F7E9C8",
    tapeAmber: "#F29E4C",
    tapeDanger: "#E26D5C",
    ctaGreen: "#6BAE75",
    ctaGreenDark: "#4E8B57",
    ctaCoral: "#E57A64",
    ctaCoralDark: "#C25B47",
    shadowWarm: "rgba(68, 43, 25, 0.22)",
    shadowContact: "rgba(68, 43, 25, 0.14)",
    haloCream: "rgba(255, 252, 244, 0.9)"
  };
  var FONT_SIZES = {
    hero: 30,
    title: 24,
    cta: 22,
    clock: 20,
    button: 19,
    body: 17,
    caption: 15
  };
  function buildSoftFont(sizePx, weight = "600") {
    return `${weight} ${Math.round(sizePx)}px ${SOFT_ROUNDED_FONT_STACK}`;
  }
  function drawSoftText(ctx, text, x, y, opts) {
    ctx.save();
    ctx.font = buildSoftFont(opts.size, opts.weight ?? "600");
    ctx.textAlign = opts.align ?? "center";
    ctx.textBaseline = opts.baseline ?? "middle";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.miterLimit = 2;
    const haloW = opts.haloWidth ?? (opts.size >= 22 ? 4 : 3);
    if (haloW > 0) {
      ctx.strokeStyle = opts.haloColor ?? ANIME_PALETTE.haloCream;
      ctx.lineWidth = haloW;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = opts.color ?? ANIME_PALETTE.inkDark;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
  function drawRoundedRect(ctx, x, y, w, h, radius) {
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  var BUTTON_STYLE_TABLE = {
    green: { lip: ANIME_PALETTE.ctaGreenDark, fill: ANIME_PALETTE.ctaGreen, light: false },
    coral: { lip: ANIME_PALETTE.ctaCoralDark, fill: ANIME_PALETTE.ctaCoral, light: false },
    sticky: { lip: "rgba(92, 64, 51, 0.24)", fill: ANIME_PALETTE.stickyYellow, light: true },
    cream: { lip: "rgba(92, 64, 51, 0.24)", fill: ANIME_PALETTE.creamLight, light: true }
  };
  function drawPaperButton(ctx, x, y, w, h, label, variant, pressed = false, fontSize = FONT_SIZES.button) {
    const dy = pressed ? 2 : 0;
    const spec = BUTTON_STYLE_TABLE[variant];
    ctx.save();
    drawRoundedRect(ctx, x, y + 4, w, h, 16);
    ctx.fillStyle = spec.lip;
    ctx.fill();
    drawRoundedRect(ctx, x, y + dy, w, h, 16);
    ctx.fillStyle = spec.fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, label, x + w / 2, y + dy + h / 2 + 0.5, {
      size: fontSize,
      weight: "700",
      color: spec.light ? ANIME_PALETTE.inkDark : ANIME_PALETTE.creamLight,
      haloColor: spec.light ? ANIME_PALETTE.haloCream : "rgba(62, 40, 28, 0.45)",
      haloWidth: spec.light ? 3 : 2.5
    });
    ctx.restore();
  }

  // src/render/desk-painter.ts
  function drawCoverImage(ctx, img, imgW, imgH, destX, destY, destW, destH) {
    const scale = Math.max(destW / Math.max(1, imgW), destH / Math.max(1, imgH));
    const sw = destW / scale;
    const sh = destH / scale;
    const sx = Math.max(0, (imgW - sw) / 2);
    const sy = Math.max(0, (imgH - sh) / 2);
    ctx.drawImage(img, sx, sy, sw, sh, destX, destY, destW, destH);
  }
  function drawDeskStageBackground(ctx, art, layout) {
    ctx.fillStyle = "#3B281E";
    ctx.fillRect(0, 0, layout.winW, layout.winH);
    ctx.fillStyle = "#DFC5A2";
    ctx.fillRect(layout.stageLeft, 0, layout.stageW, layout.winH);
    if (art.isDeskBgReady() && art.deskBg) {
      drawCoverImage(
        ctx,
        art.deskBg,
        art.deskBg.width,
        art.deskBg.height,
        layout.stageLeft,
        0,
        layout.stageW,
        layout.winH
      );
    }
  }
  function drawTopClockHud(ctx, layout, clockInfo, isDaily, dailySteps, hitRegions) {
    const pauseSize = 42;
    const pauseX = layout.stageLeft + 14;
    const pauseY = layout.topY + (layout.topH - pauseSize) / 2;
    ctx.save();
    drawRoundedRect(ctx, pauseX, pauseY + 3, pauseSize, pauseSize, 14);
    ctx.fillStyle = ANIME_PALETTE.shadowContact;
    ctx.fill();
    drawRoundedRect(ctx, pauseX, pauseY, pauseSize, pauseSize, 14);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    ctx.fillStyle = ANIME_PALETTE.inkDark;
    drawRoundedRect(ctx, pauseX + 14, pauseY + 13, 4.5, 16, 2);
    ctx.fill();
    drawRoundedRect(ctx, pauseX + 23.5, pauseY + 13, 4.5, 16, 2);
    ctx.fill();
    ctx.restore();
    hitRegions.push({
      id: "OPEN_PAUSE",
      x: pauseX - 4,
      y: pauseY - 4,
      w: pauseSize + 8,
      h: pauseSize + 8
    });
    const pillX = pauseX + pauseSize + 10;
    const maxPillW = Math.max(136, layout.topMaxRightX - pillX);
    const pillW = Math.min(216, maxPillW);
    const pillY = pauseY;
    ctx.save();
    drawRoundedRect(ctx, pillX, pillY + 3, pillW, pauseSize, 15);
    ctx.fillStyle = ANIME_PALETTE.shadowContact;
    ctx.fill();
    drawRoundedRect(ctx, pillX, pillY, pillW, pauseSize, 15);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    if (isDaily) {
      drawSoftText(ctx, `\u6BCF\u65E5 \xB7 ${dailySteps} \u6B65`, pillX + pillW / 2, pillY + pauseSize / 2 + 0.5, {
        size: FONT_SIZES.button,
        weight: "700"
      });
    } else {
      drawSoftText(
        ctx,
        `${clockInfo.dayLabel} ${clockInfo.clockText}`,
        pillX + pillW / 2,
        pillY + 15,
        { size: FONT_SIZES.clock - 1, weight: "700" }
      );
      drawHourProgressDots(
        ctx,
        pillX + pillW / 2,
        pillY + 32,
        clockInfo.completedToday,
        clockInfo.totalToday
      );
    }
    ctx.restore();
  }
  function drawHourProgressDots(ctx, centerX, y, completed, total) {
    const count = Math.max(1, total);
    const gap = 12;
    const startX = centerX - (count - 1) * gap / 2;
    for (let i = 0; i < count; i += 1) {
      const cx = startX + i * gap;
      ctx.beginPath();
      ctx.arc(cx, y, i === completed ? 4.2 : 3.4, 0, Math.PI * 2);
      if (i < completed) {
        ctx.fillStyle = ANIME_PALETTE.ctaGreen;
        ctx.fill();
      } else if (i === completed) {
        ctx.fillStyle = ANIME_PALETTE.tapeAmber;
        ctx.fill();
      } else {
        ctx.fillStyle = "#DECDB8";
        ctx.fill();
      }
    }
  }
  function drawItemSpriteFromAtlas(ctx, art, itemType, cx, cy, size, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (art.isItemsReady() && art.itemsAtlas) {
      const rect = getItemSpriteRect(itemType, art.itemsAtlas.width, art.itemsAtlas.height);
      ctx.drawImage(
        art.itemsAtlas,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        cx - size / 2,
        cy - size / 2,
        size,
        size
      );
    } else {
      drawRoundedRect(ctx, cx - size * 0.36, cy - size * 0.36, size * 0.72, size * 0.72, 12);
      ctx.fillStyle = ANIME_PALETTE.tapeAmber;
      ctx.fill();
    }
    ctx.restore();
  }
  function drawDeskObstacle(ctx, art, layout, obstacle, isShaking, nowMs, reducedMotion) {
    if (obstacle.kind === "sleeping_cat" && obstacle.remainingZzz <= 0) {
      return;
    }
    const center = getGridCellCenter(layout, obstacle.col, obstacle.row);
    const shakeX = isShaking && !reducedMotion ? Math.sin(nowMs * 0.055) * 3.5 : 0;
    const cx = center.x + shakeX;
    const cy = center.y;
    const size = layout.deskCellSize - 6;
    if (obstacle.kind === "sleeping_cat") {
      drawSleepingCatObstacle(ctx, art, cx, cy, size, obstacle.remainingZzz, nowMs, reducedMotion);
      return;
    }
    ctx.save();
    drawRoundedRect(ctx, cx - size / 2, cy - size / 2 + 3, size, size, 15);
    ctx.fillStyle = ANIME_PALETTE.shadowContact;
    ctx.fill();
    if (obstacle.kind === "monitor") {
      drawDeskCalendarObstacle(ctx, cx, cy, size);
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = "#C99A6B";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = ANIME_PALETTE.lineBrown;
      ctx.stroke();
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.arc(cx, cy, size * 0.33, 0, Math.PI * 2);
      ctx.strokeStyle = "#F5E6CE";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawDeskCalendarObstacle(ctx, cx, cy, size) {
    const w = size * 0.86;
    const h = size * 0.84;
    drawRoundedRect(ctx, cx - w / 2, cy - h / 2, w, h, 11);
    ctx.fillStyle = "#F7EFE0";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawRoundedRect(ctx, cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h * 0.3, 8);
    ctx.fillStyle = ANIME_PALETTE.ctaCoral;
    ctx.fill();
    for (const dx of [-w * 0.22, w * 0.22]) {
      drawRoundedRect(ctx, cx + dx - 2.5, cy - h / 2 - 4, 5, 9, 2.5);
      ctx.fillStyle = ANIME_PALETTE.creamLight;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = ANIME_PALETTE.lineBrown;
      ctx.stroke();
    }
    drawSoftText(ctx, "18", cx, cy + h * 0.15, {
      size: FONT_SIZES.body,
      weight: "700",
      color: ANIME_PALETTE.inkSoft,
      haloWidth: 0
    });
  }
  function drawSleepingCatObstacle(ctx, art, cx, cy, size, _remainingZzz, nowMs, reducedMotion) {
    const breath = reducedMotion ? 1 : 1 + Math.sin(nowMs * 32e-4) * 0.025;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(breath, 2 - breath);
    ctx.beginPath();
    ctx.ellipse(0, 4, size * 0.46, size * 0.38, 0, 0, Math.PI * 2);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    if (art.isCatReady() && art.catAtlas) {
      const rect = getCatSpriteRect("sleeping", art.catAtlas.width, art.catAtlas.height);
      const drawS = size * 1.1;
      ctx.drawImage(
        art.catAtlas,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        -drawS / 2,
        -drawS / 2,
        drawS,
        drawS
      );
    }
    ctx.restore();
  }
  function drawSleepingCatBadges(ctx, layout, obstacles) {
    const size = layout.deskCellSize - 6;
    for (const obs of obstacles) {
      if (obs.kind !== "sleeping_cat" || obs.remainingZzz <= 0) continue;
      const center = getGridCellCenter(layout, obs.col, obs.row);
      const pillW = 42;
      const pillH = 21;
      const px = center.x + size * 0.2;
      const py = center.y - size * 0.33;
      ctx.save();
      drawRoundedRect(ctx, px - pillW / 2, py - pillH / 2, pillW, pillH, 10);
      ctx.fillStyle = ANIME_PALETTE.creamLight;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = ANIME_PALETTE.lineBrown;
      ctx.stroke();
      drawSoftText(ctx, `Z\xD7${obs.remainingZzz}`, px, py + 0.5, {
        size: FONT_SIZES.caption,
        weight: "700",
        color: ANIME_PALETTE.inkDark,
        haloWidth: 0
      });
      ctx.restore();
    }
  }
  function computeTilePose(layout, item, opts) {
    const base = getGridCellCenter(layout, item.col, item.row);
    const bumpProgress = opts.bump && opts.bump.itemId === item.id ? Math.min(1, (opts.nowMs - opts.bump.startMs) / opts.bump.durationMs) : 1;
    const bumpOff = sampleBumpOffset(item.direction, bumpProgress, opts.reducedMotion);
    const blockerShake = opts.isShakingBlocker && !opts.reducedMotion ? Math.sin(opts.nowMs * 0.06) * 3.5 : 0;
    const bob = opts.isFloating && !opts.reducedMotion ? Math.sin(opts.nowMs * 4e-3 + item.col * 0.9 + item.row * 1.3) * 1.3 : 0;
    const lift = opts.isFloating ? 4.5 + bob : 0;
    const scale = opts.isPressed ? 1.08 : opts.isFloating ? 1.02 : 0.96;
    return {
      cx: base.x + item.jitterX + bumpOff.dx + blockerShake,
      cy: base.y + item.jitterY + bumpOff.dy - lift,
      scale
    };
  }
  function drawTileCardBacking(ctx, cardSize, isFloating) {
    const shadowOffX = isFloating ? 3.5 : 1.5;
    const shadowOffY = isFloating ? 6.5 : 2.2;
    drawRoundedRect(
      ctx,
      -cardSize / 2 + shadowOffX,
      -cardSize / 2 + shadowOffY,
      cardSize,
      cardSize,
      15
    );
    ctx.fillStyle = isFloating ? ANIME_PALETTE.shadowWarm : ANIME_PALETTE.shadowContact;
    ctx.fill();
    drawRoundedRect(ctx, -cardSize / 2, -cardSize / 2, cardSize, cardSize, 15);
    ctx.fillStyle = isFloating ? ANIME_PALETTE.creamLight : ANIME_PALETTE.paperBlocked;
    ctx.fill();
    ctx.lineWidth = isFloating ? 2.1 : 1.4;
    ctx.strokeStyle = isFloating ? ANIME_PALETTE.lineBrown : ANIME_PALETTE.lineMuted;
    ctx.stroke();
  }
  function drawDeskItemTile(ctx, art, layout, item, opts) {
    const pose = computeTilePose(layout, item, opts);
    const cardSize = layout.deskCellSize - 7;
    ctx.save();
    ctx.translate(pose.cx, pose.cy);
    ctx.rotate(item.jitterAngleDeg * Math.PI / 180);
    ctx.scale(pose.scale, pose.scale);
    drawTileCardBacking(ctx, cardSize, opts.isFloating);
    if (item.stickyCovered) {
      drawStickyCoverOnCard(ctx, cardSize);
    } else {
      drawItemSpriteFromAtlas(
        ctx,
        art,
        item.itemType,
        0,
        1,
        cardSize * 0.82,
        opts.isFloating ? 1 : 0.82
      );
    }
    drawDirectionBadge(
      ctx,
      item.direction,
      cardSize,
      opts.isFloating,
      opts.nowMs,
      opts.reducedMotion
    );
    ctx.restore();
  }
  function drawStickyCoverOnCard(ctx, cardSize) {
    const s = cardSize * 0.84;
    ctx.save();
    drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 8);
    ctx.fillStyle = ANIME_PALETTE.stickyYellow;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    ctx.fillStyle = ANIME_PALETTE.stickyFold;
    ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, 8);
    drawSoftText(ctx, "?", 0, 3, {
      size: FONT_SIZES.cta,
      weight: "700",
      color: ANIME_PALETTE.inkSoft,
      haloWidth: 2
    });
    ctx.restore();
  }
  var BADGE_POSE = {
    UP: { ax: 0, ay: -1, rot: -Math.PI / 2 },
    DOWN: { ax: 0, ay: 1, rot: Math.PI / 2 },
    LEFT: { ax: -1, ay: 0, rot: Math.PI },
    RIGHT: { ax: 1, ay: 0, rot: 0 }
  };
  function drawDirectionBadge(ctx, dir, cardSize, isFloating, nowMs, reducedMotion) {
    const nudge = isFloating && !reducedMotion ? Math.sin(nowMs * 6e-3) * 1.4 : 0;
    const dist = cardSize / 2 - 3 + nudge;
    const spec = BADGE_POSE[dir];
    ctx.save();
    ctx.translate(spec.ax * dist, spec.ay * dist);
    ctx.rotate(spec.rot);
    ctx.beginPath();
    ctx.arc(0, 0, isFloating ? 9.5 : 7, 0, Math.PI * 2);
    ctx.fillStyle = isFloating ? ANIME_PALETTE.ctaCoral : "rgba(150, 123, 106, 0.55)";
    ctx.fill();
    if (isFloating) {
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = ANIME_PALETTE.creamLight;
      ctx.stroke();
    }
    const a = isFloating ? 3.6 : 2.6;
    ctx.beginPath();
    ctx.moveTo(-a * 0.6, -a);
    ctx.lineTo(a * 0.8, 0);
    ctx.lineTo(-a * 0.6, a);
    ctx.strokeStyle = ANIME_PALETTE.creamLight;
    ctx.lineWidth = isFloating ? 2.2 : 1.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }
  function drawBlockedRayOverlay(ctx, layout, bump, startCol, startRow, nowMs) {
    if (!bump || !bump.blockerCell) return;
    const progress = (nowMs - bump.startMs) / bump.durationMs;
    if (progress < 0 || progress >= 1) return;
    const alpha = (1 - progress) * 0.85;
    const from = getGridCellCenter(layout, startCol, startRow);
    const to = getGridCellCenter(layout, bump.blockerCell.col, bump.blockerCell.row);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.setLineDash([6, 5]);
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.strokeStyle = ANIME_PALETTE.ctaCoral;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.setLineDash([]);
    const r = layout.deskCellSize * 0.44;
    drawRoundedRect(ctx, to.x - r, to.y - r, r * 2, r * 2, 16);
    ctx.strokeStyle = ANIME_PALETTE.ctaCoral;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // src/render/home-and-overlay-painter.ts
  function drawWorkstationHomeScene(ctx, art, layout, view, hitRegions) {
    ctx.fillStyle = "#3B281E";
    ctx.fillRect(0, 0, layout.winW, layout.winH);
    if (art.isHomeBgReady() && art.homeBg) {
      drawCoverImage(
        ctx,
        art.homeBg,
        art.homeBg.width,
        art.homeBg.height,
        layout.stageLeft,
        0,
        layout.stageW,
        layout.winH
      );
    } else {
      ctx.fillStyle = "#E4C9A4";
      ctx.fillRect(layout.stageLeft, 0, layout.stageW, layout.winH);
    }
    drawHomeHeaderWallClock(ctx, layout, view, hitRegions);
    drawMonitorDailySticky(ctx, layout, view, hitRegions);
    drawHomeDeskCompanionAndTrinkets(ctx, art, layout, view, hitRegions);
    drawSelectedTrinketNoteBubble(ctx, layout, view);
    drawHomeStartButton(ctx, layout, view, hitRegions);
  }
  function drawHomeHeaderWallClock(ctx, layout, view, hitRegions) {
    const gearSize = 42;
    const gearX = layout.stageLeft + 16;
    const gearY = layout.topY;
    ctx.save();
    drawRoundedRect(ctx, gearX, gearY + 3, gearSize, gearSize, 14);
    ctx.fillStyle = ANIME_PALETTE.shadowContact;
    ctx.fill();
    drawRoundedRect(ctx, gearX, gearY, gearSize, gearSize, 14);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, "\u2261", gearX + gearSize / 2, gearY + gearSize / 2 + 1, {
      size: FONT_SIZES.title,
      weight: "700"
    });
    ctx.restore();
    hitRegions.push({
      id: "HOME_OPEN_SETTINGS",
      x: gearX - 4,
      y: gearY - 4,
      w: gearSize + 8,
      h: gearSize + 8
    });
    const clockCx = layout.stageLeft + 74;
    const clockCy = layout.topY + 106;
    drawAnalogWallClock(ctx, clockCx, clockCy, 38, view.clockInfo.clockText);
    const titleX = clockCx + 54;
    drawSoftText(ctx, view.copy.gameTitle, titleX, clockCy - 14, {
      size: FONT_SIZES.hero - 2,
      weight: "700",
      align: "left"
    });
    const subText = view.clockInfo.allCampaignFinished ? view.copy.allDoneBanner : `${view.clockInfo.dayLabel} \xB7 ${view.clockInfo.clockText}`;
    drawSoftText(ctx, subText, titleX, clockCy + 18, {
      size: FONT_SIZES.clock,
      weight: "600",
      color: ANIME_PALETTE.inkSoft,
      align: "left"
    });
  }
  function drawAnalogWallClock(ctx, cx, cy, radius, clockText) {
    const parts = clockText.split(":");
    const hour = Number.parseInt(parts[0] ?? "9", 10) || 9;
    const minute = Number.parseInt(parts[1] ?? "0", 10) || 0;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 4, radius, 0, Math.PI * 2);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#C89867";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 6, 0, Math.PI * 2);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = i * Math.PI / 6;
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(a) * (radius - 12),
        cy + Math.sin(a) * (radius - 12),
        1.6,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = ANIME_PALETTE.inkSoft;
      ctx.fill();
    }
    const hAngle = (hour % 12 + minute / 60) * Math.PI / 6 - Math.PI / 2;
    const mAngle = minute * Math.PI / 30 - Math.PI / 2;
    ctx.strokeStyle = ANIME_PALETTE.inkDark;
    ctx.lineCap = "round";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hAngle) * (radius * 0.44), cy + Math.sin(hAngle) * (radius * 0.44));
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(mAngle) * (radius * 0.62), cy + Math.sin(mAngle) * (radius * 0.62));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = ANIME_PALETTE.ctaCoral;
    ctx.fill();
    ctx.restore();
  }
  function drawMonitorDailySticky(ctx, layout, view, hitRegions) {
    const cx = layout.stageLeft + layout.stageW * 0.31;
    const cy = layout.winH * 0.48;
    const w = 104;
    const h = 84;
    const bestSteps = view.save.dailyBestStepsByDate[view.todayIsoDate];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.06);
    drawRoundedRect(ctx, -w / 2 + 3, -h / 2 + 5, w, h, 8);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fillStyle = ANIME_PALETTE.stickyYellow;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawRoundedRect(ctx, -16, -h / 2 - 5, 32, 11, 3);
    ctx.fillStyle = ANIME_PALETTE.ctaCoral;
    ctx.fill();
    drawSoftText(ctx, view.copy.dailyDesk, 0, bestSteps ? -9 : 2, {
      size: FONT_SIZES.button,
      weight: "700"
    });
    if (bestSteps !== void 0) {
      drawSoftText(ctx, `\u2713 ${bestSteps}\u6B65`, 0, 18, {
        size: FONT_SIZES.caption,
        weight: "600",
        color: ANIME_PALETTE.ctaGreenDark
      });
    }
    ctx.restore();
    hitRegions.push({
      id: "START_DAILY",
      x: cx - w / 2 - 6,
      y: cy - h / 2 - 6,
      w: w + 12,
      h: h + 12
    });
  }
  function drawHomeDeskCompanionAndTrinkets(ctx, art, layout, view, hitRegions) {
    const catX = layout.stageLeft + layout.stageW * 0.77;
    const catY = layout.winH * 0.71;
    const catSize = 98;
    const isPetted = view.nowMs < view.catPettedUntilMs;
    if (art.isCatReady() && art.catAtlas) {
      const pose = isPetted ? "happy" : "sleeping";
      const rect = getCatSpriteRect(pose, art.catAtlas.width, art.catAtlas.height);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(catX, catY + 18, 38, 16, 0, 0, Math.PI * 2);
      ctx.fillStyle = ANIME_PALETTE.shadowWarm;
      ctx.fill();
      ctx.drawImage(
        art.catAtlas,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        catX - catSize / 2,
        catY - catSize / 2,
        catSize,
        catSize
      );
      ctx.restore();
    }
    hitRegions.push({
      id: "PET_HOME_CAT",
      x: catX - 46,
      y: catY - 46,
      w: 92,
      h: 92
    });
    const tSize = 62;
    for (const placed of view.save.placedTrinkets) {
      const tx = layout.stageLeft + placed.xRatio * layout.stageW;
      const ty = placed.yRatio * layout.winH;
      const isSel = view.selectedTrinketId === placed.id;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(tx, ty + tSize * 0.34, tSize * 0.38, tSize * 0.16, 0, 0, Math.PI * 2);
      ctx.fillStyle = ANIME_PALETTE.shadowWarm;
      ctx.fill();
      if (isSel) {
        ctx.beginPath();
        ctx.arc(tx, ty, tSize * 0.52, 0, Math.PI * 2);
        ctx.strokeStyle = ANIME_PALETTE.creamLight;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawItemSpriteFromAtlas(ctx, art, placed.id, tx, ty, isSel ? tSize * 1.08 : tSize);
      ctx.restore();
      hitRegions.push({
        id: `TRINKET_${placed.id}`,
        x: tx - tSize / 2,
        y: ty - tSize / 2,
        w: tSize,
        h: tSize
      });
    }
  }
  function drawSelectedTrinketNoteBubble(ctx, layout, view) {
    if (!view.selectedTrinketId) return;
    const meta = view.trinkets.find((t) => t.id === view.selectedTrinketId);
    if (!meta) return;
    const boxW = Math.min(326, layout.stageW - 36);
    const boxH = 66;
    const bx = layout.stageLeft + (layout.stageW - boxW) / 2;
    const by = layout.winH - 166;
    ctx.save();
    drawRoundedRect(ctx, bx, by + 4, boxW, boxH, 16);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    drawRoundedRect(ctx, bx, by, boxW, boxH, 16);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, meta.name, bx + 18, by + 21, {
      size: FONT_SIZES.body,
      weight: "700",
      align: "left"
    });
    drawSoftText(ctx, meta.note, bx + 18, by + 45, {
      size: FONT_SIZES.caption + 1,
      weight: "500",
      color: ANIME_PALETTE.inkSoft,
      align: "left"
    });
    ctx.restore();
  }
  function drawHomeStartButton(ctx, layout, view, hitRegions) {
    const btnW = Math.min(224, layout.stageW - 64);
    const btnH = 58;
    const bx = layout.stageLeft + (layout.stageW - btnW) / 2;
    const by = layout.winH - 86;
    drawPaperButton(ctx, bx, by, btnW, btnH, view.copy.startWork, "green", false, FONT_SIZES.title);
    hitRegions.push({
      id: "START_CAMPAIGN",
      x: bx,
      y: by,
      w: btnW,
      h: btnH + 4
    });
  }
  function drawWarmPaperBackdrop(ctx, layout, cardH) {
    ctx.save();
    ctx.fillStyle = "rgba(56, 36, 24, 0.5)";
    ctx.fillRect(0, 0, layout.winW, layout.winH);
    const cardW = Math.min(340, layout.stageW - 32);
    const cardX = layout.stageLeft + (layout.stageW - cardW) / 2;
    const cardY = Math.round((layout.winH - cardH) / 2);
    drawRoundedRect(ctx, cardX + 3, cardY + 7, cardW, cardH, 22);
    ctx.fillStyle = "rgba(42, 26, 16, 0.3)";
    ctx.fill();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.fillStyle = ANIME_PALETTE.creamWarm;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawRoundedRect(ctx, cardX + cardW / 2 - 32, cardY - 7, 64, 15, 4);
    ctx.fillStyle = ANIME_PALETTE.tapeAmber;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    ctx.restore();
    return { cardX, cardY, cardW };
  }
  function drawBoxFullOverlay(ctx, art, layout, copy, showTutorialHint, hitRegions) {
    const cardH = showTutorialHint ? 276 : 248;
    const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);
    if (art.isCatReady() && art.catAtlas) {
      const rect = getCatSpriteRect("curious", art.catAtlas.width, art.catAtlas.height);
      ctx.drawImage(
        art.catAtlas,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        cardX + cardW - 86,
        cardY - 46,
        78,
        78
      );
    }
    drawSoftText(ctx, copy.boxFullTitle, cardX + cardW / 2, cardY + 46, {
      size: FONT_SIZES.hero - 2,
      weight: "700"
    });
    if (showTutorialHint) {
      drawSoftText(ctx, copy.trayFullLessonHint, cardX + cardW / 2, cardY + 84, {
        size: FONT_SIZES.body + 1,
        weight: "600",
        color: ANIME_PALETTE.inkSoft
      });
    }
    const btnX = cardX + 24;
    const btnW = cardW - 48;
    const rY = showTutorialHint ? cardY + 118 : cardY + 94;
    drawPaperButton(ctx, btnX, rY, btnW, 54, copy.rewindThree, "green", false, FONT_SIZES.cta - 1);
    hitRegions.push({ id: "MODAL_REWIND", x: btnX, y: rY, w: btnW, h: 58 });
    const sY = rY + 68;
    drawPaperButton(ctx, btnX, sY, btnW, 50, copy.restartNow, "cream", false, FONT_SIZES.button);
    hitRegions.push({ id: "MODAL_RESTART", x: btnX, y: sY, w: btnW, h: 54 });
  }
  function drawPauseOverlay(ctx, layout, copy, save, inPlayScene, hitRegions) {
    const cardH = inPlayScene ? 378 : 268;
    const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);
    drawSoftText(ctx, copy.pauseTitle, cardX + cardW / 2, cardY + 40, {
      size: FONT_SIZES.title + 2,
      weight: "700"
    });
    const padX = cardX + 22;
    const innerW = cardW - 44;
    const pillW = Math.floor((innerW - 16) / 3);
    const pillY = cardY + 74;
    const toggles = [
      { id: "TOGGLE_SOUND", label: copy.soundToggle, on: save.soundEnabled },
      { id: "TOGGLE_VIBRATE", label: copy.vibrationToggle, on: save.vibrationEnabled },
      { id: "TOGGLE_MOTION", label: copy.reducedMotionToggle, on: save.reducedMotion }
    ];
    toggles.forEach((t, idx) => {
      const px = padX + idx * (pillW + 8);
      drawPaperButton(
        ctx,
        px,
        pillY,
        pillW,
        44,
        `${t.label} ${t.on ? copy.stateOn : copy.stateOff}`,
        t.on ? "sticky" : "cream",
        false,
        FONT_SIZES.caption + 1
      );
      hitRegions.push({ id: t.id, x: px, y: pillY, w: pillW, h: 48 });
    });
    let curY = pillY + 64;
    drawPaperButton(ctx, padX, curY, innerW, 50, copy.resumeWork, "green", false, FONT_SIZES.cta - 2);
    hitRegions.push({ id: "PAUSE_RESUME", x: padX, y: curY, w: innerW, h: 54 });
    curY += 62;
    drawPaperButton(ctx, padX, curY, innerW, 48, copy.howToPlay, "sticky", false, FONT_SIZES.button);
    hitRegions.push({ id: "OPEN_CHEATSHEET", x: padX, y: curY, w: innerW, h: 52 });
    curY += 60;
    if (inPlayScene) {
      const halfW = Math.floor((innerW - 12) / 2);
      drawPaperButton(ctx, padX, curY, halfW, 48, copy.restartNow, "cream", false, FONT_SIZES.button);
      hitRegions.push({ id: "MODAL_RESTART", x: padX, y: curY, w: halfW, h: 52 });
      drawPaperButton(
        ctx,
        padX + halfW + 12,
        curY,
        halfW,
        48,
        copy.backToDesk,
        "cream",
        false,
        FONT_SIZES.button
      );
      hitRegions.push({
        id: "PAUSE_GO_HOME",
        x: padX + halfW + 12,
        y: curY,
        w: halfW,
        h: 52
      });
    }
  }
  function drawClockFlipOverlay(ctx, art, layout, dayLabel, nextClockText, isDaily, stepsUsed, optimalSteps, copy, hitRegions) {
    const cardH = isDaily ? 236 : 186;
    const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);
    if (art.isCatReady() && art.catAtlas) {
      const rect = getCatSpriteRect("happy", art.catAtlas.width, art.catAtlas.height);
      ctx.drawImage(
        art.catAtlas,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        cardX + cardW - 84,
        cardY - 46,
        78,
        78
      );
    }
    if (isDaily) {
      drawSoftText(ctx, `${copy.dailyStepsLabel}  ${stepsUsed}`, cardX + cardW / 2, cardY + 58, {
        size: FONT_SIZES.hero - 2,
        weight: "700"
      });
      drawSoftText(
        ctx,
        `${copy.dailyOptimalLabel}  ${optimalSteps}`,
        cardX + cardW / 2,
        cardY + 100,
        {
          size: FONT_SIZES.body + 1,
          weight: "600",
          color: ANIME_PALETTE.inkMuted
        }
      );
      const bx = cardX + 32;
      const bw = cardW - 64;
      drawPaperButton(
        ctx,
        bx,
        cardY + 148,
        bw,
        52,
        copy.backToDesk,
        "green",
        false,
        FONT_SIZES.cta - 2
      );
      hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 148, w: bw, h: 56 });
    } else {
      drawSoftText(ctx, dayLabel, cardX + cardW / 2, cardY + 58, {
        size: FONT_SIZES.clock,
        weight: "600",
        color: ANIME_PALETTE.inkSoft
      });
      drawSoftText(ctx, nextClockText, cardX + cardW / 2, cardY + 114, {
        size: 44,
        weight: "700"
      });
      hitRegions.push({
        id: "SKIP_CLOCK_FLIP",
        x: 0,
        y: 0,
        w: layout.winW,
        h: layout.winH
      });
    }
  }
  function drawClockOutTrinketOverlay(ctx, art, layout, copy, choices, trinkets, hitRegions) {
    const cardH = choices.length > 0 ? 304 : 210;
    const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);
    if (art.isCatReady() && art.catAtlas) {
      const rect = getCatSpriteRect("happy", art.catAtlas.width, art.catAtlas.height);
      ctx.drawImage(
        art.catAtlas,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        cardX + cardW / 2 - 42,
        cardY - 58,
        84,
        84
      );
    }
    drawSoftText(ctx, copy.clockOutTitle, cardX + cardW / 2, cardY + 56, {
      size: FONT_SIZES.hero - 1,
      weight: "700"
    });
    if (choices.length === 0) {
      const bx = cardX + 32;
      drawPaperButton(
        ctx,
        bx,
        cardY + 122,
        cardW - 64,
        54,
        copy.backToDesk,
        "green",
        false,
        FONT_SIZES.cta - 1
      );
      hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 122, w: cardW - 64, h: 58 });
      return;
    }
    drawSoftText(ctx, copy.pickTrinketPrompt, cardX + cardW / 2, cardY + 96, {
      size: FONT_SIZES.body,
      weight: "600",
      color: ANIME_PALETTE.inkSoft
    });
    const pad = 18;
    const gap = 10;
    const cellW = Math.floor((cardW - pad * 2 - gap * (choices.length - 1)) / choices.length);
    const cellH = 136;
    const cy = cardY + 132;
    choices.forEach((itemId, idx) => {
      const cx = cardX + pad + idx * (cellW + gap);
      const meta = trinkets.find((t) => t.id === itemId);
      ctx.save();
      drawRoundedRect(ctx, cx, cy + 3, cellW, cellH, 16);
      ctx.fillStyle = ANIME_PALETTE.shadowContact;
      ctx.fill();
      drawRoundedRect(ctx, cx, cy, cellW, cellH, 16);
      ctx.fillStyle = ANIME_PALETTE.creamLight;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = ANIME_PALETTE.lineBrown;
      ctx.stroke();
      drawItemSpriteFromAtlas(ctx, art, itemId, cx + cellW / 2, cy + 50, 62);
      drawSoftText(ctx, meta?.name ?? "", cx + cellW / 2, cy + 108, {
        size: FONT_SIZES.caption + 1,
        weight: "700"
      });
      ctx.restore();
      hitRegions.push({
        id: `CLAIM_TRINKET_${itemId}`,
        x: cx,
        y: cy,
        w: cellW,
        h: cellH
      });
    });
  }

  // src/render/tray-and-cat-painter.ts
  function drawCardboardOrganizerBox(ctx, art, layout, slots, inFlightItemIds, boxJumpOffset, nowMs, reducedMotion) {
    const dangerLevel = slots.length >= 6 ? 2 : slots.length >= DANGER_SLOT_THRESHOLD ? 1 : 0;
    const pulse = dangerLevel === 2 && !reducedMotion ? Math.sin(nowMs * 0.014) * 1.8 : 0;
    const bx = layout.trayX + pulse * 0.5;
    const by = layout.trayY - boxJumpOffset;
    const bw = layout.trayW;
    const bh = layout.trayH;
    if (dangerLevel >= 1 && art.isCatReady() && art.catAtlas) {
      const catRect = getCatSpriteRect("curious", art.catAtlas.width, art.catAtlas.height);
      const catSize = 62;
      ctx.drawImage(
        art.catAtlas,
        catRect.sx,
        catRect.sy,
        catRect.sw,
        catRect.sh,
        bx + bw - catSize - 8,
        by - catSize * 0.68,
        catSize,
        catSize
      );
    }
    ctx.save();
    drawRoundedRect(ctx, bx, by + 5, bw, bh, 18);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    drawRoundedRect(ctx, bx, by, bw, bh, 18);
    ctx.fillStyle = ANIME_PALETTE.kraftOuter;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = dangerLevel === 2 ? ANIME_PALETTE.tapeDanger : ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawRoundedRect(ctx, bx + 6, by + 6, bw - 12, bh - 12, 13);
    ctx.fillStyle = ANIME_PALETTE.kraftInner;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = ANIME_PALETTE.kraftDivider;
    ctx.stroke();
    drawMaskingTapeCorner(ctx, bx - 3, by + 6, -0.25, dangerLevel);
    drawMaskingTapeCorner(ctx, bx + bw - 21, by + 6, 0.25, dangerLevel);
    drawTrayCompartments(ctx, art, layout, slots, inFlightItemIds, boxJumpOffset);
    ctx.restore();
  }
  function drawMaskingTapeCorner(ctx, x, y, angle, dangerLevel) {
    ctx.save();
    ctx.translate(x + 12, y + 5);
    ctx.rotate(angle);
    drawRoundedRect(ctx, -12, -5, 24, 10, 3);
    ctx.fillStyle = dangerLevel === 2 ? ANIME_PALETTE.tapeDanger : dangerLevel === 1 ? ANIME_PALETTE.tapeAmber : ANIME_PALETTE.tapeCream;
    ctx.fill();
    ctx.strokeStyle = "rgba(92, 64, 51, 0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  function drawTrayCompartments(ctx, art, layout, slots, inFlightItemIds, boxJumpOffset) {
    const s = layout.slotSize;
    for (let i = 0; i < TRAY_CAPACITY; i += 1) {
      const center = getTraySlotCenter(layout, i);
      const cy = center.y - boxJumpOffset;
      drawRoundedRect(ctx, center.x - s / 2, cy - s / 2, s, s, 11);
      ctx.fillStyle = i >= DANGER_SLOT_THRESHOLD ? "rgba(229, 122, 100, 0.12)" : "rgba(184, 142, 96, 0.16)";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(150, 115, 82, 0.38)";
      ctx.stroke();
      const entry = slots[i];
      if (entry && !inFlightItemIds.has(entry.itemId)) {
        drawRoundedRect(ctx, center.x - s / 2 + 2, cy - s / 2 + 2, s - 4, s - 4, 10);
        ctx.fillStyle = ANIME_PALETTE.creamLight;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = ANIME_PALETTE.lineBrown;
        ctx.stroke();
        drawItemSpriteFromAtlas(ctx, art, entry.itemType, center.x, cy, s * 0.8);
      }
    }
  }
  function drawUndoStickyNote(ctx, layout, undoLabel, freeUndos, adProtected, canUndo, flutterOffset, hitRegions) {
    const { undoX, undoY, undoW, undoH } = layout;
    ctx.save();
    ctx.translate(undoX + undoW / 2, undoY + undoH / 2 - flutterOffset);
    ctx.rotate(-0.035);
    ctx.globalAlpha = canUndo ? 1 : 0.62;
    drawRoundedRect(ctx, -undoW / 2 + 2, -undoH / 2 + 4, undoW, undoH, 10);
    ctx.fillStyle = ANIME_PALETTE.shadowContact;
    ctx.fill();
    drawRoundedRect(ctx, -undoW / 2, -undoH / 2, undoW, undoH, 10);
    ctx.fillStyle = ANIME_PALETTE.stickyYellow;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    const text = adProtected ? undoLabel : freeUndos > 0 ? `${undoLabel} \xD7${freeUndos}` : `${undoLabel} +`;
    drawSoftText(ctx, text, 0, 1, {
      size: FONT_SIZES.button,
      weight: "700",
      color: ANIME_PALETTE.inkDark
    });
    ctx.restore();
    hitRegions.push({
      id: "ACTION_UNDO",
      x: undoX - 4,
      y: undoY - 4,
      w: undoW + 8,
      h: undoH + 8
    });
  }
  function drawFlyingItemsLayer(ctx, art, layout, flights, nowMs, reducedMotion) {
    const s = layout.slotSize;
    for (const flight of flights) {
      const pos = sampleFlyingItem(flight, nowMs, reducedMotion);
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.scale(pos.scaleX, pos.scaleY);
      drawRoundedRect(ctx, -s / 2 + 3, -s / 2 + 6, s, s, 12);
      ctx.fillStyle = ANIME_PALETTE.shadowWarm;
      ctx.fill();
      drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 12);
      ctx.fillStyle = ANIME_PALETTE.creamLight;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = ANIME_PALETTE.lineBrown;
      ctx.stroke();
      drawItemSpriteFromAtlas(ctx, art, flight.itemType, 0, 0, s * 0.82);
      ctx.restore();
    }
  }
  function drawPeelingStickiesLayer(ctx, peels, nowMs, reducedMotion) {
    if (reducedMotion) return;
    for (const peel of peels) {
      const p = (nowMs - peel.startMs) / Math.max(1, peel.durationMs);
      if (p < 0 || p >= 1) continue;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.translate(peel.x + p * 26, peel.y - p * 34);
      ctx.rotate(p * 0.55);
      drawRoundedRect(ctx, -20, -20, 40 * (1 - p * 0.3), 40, 6);
      ctx.fillStyle = ANIME_PALETTE.stickyYellow;
      ctx.fill();
      ctx.strokeStyle = ANIME_PALETTE.lineBrown;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }
  function drawCatPawOverlay(ctx, art, paw) {
    if (!paw.visible) return;
    const pawSize = 132;
    const pressShift = Math.sin(paw.pressProgress * Math.PI) * 14;
    const drawX = paw.targetX - pawSize * 0.22 - pressShift * 0.4;
    const drawY = paw.targetY - pawSize * 0.78 + pressShift;
    ctx.save();
    if (art.isCatReady() && art.catAtlas) {
      const rect = getCatSpriteRect("paw", art.catAtlas.width, art.catAtlas.height);
      ctx.drawImage(
        art.catAtlas,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        drawX,
        drawY,
        pawSize,
        pawSize
      );
    } else {
      ctx.beginPath();
      ctx.arc(paw.targetX, paw.targetY, 18, 0, Math.PI * 2);
      ctx.fillStyle = "#F5B971";
      ctx.fill();
    }
    ctx.restore();
  }

  // src/app/cheatsheet-controller.ts
  var CHEAT_DESKS = [
    {
      id: "cheat-1",
      index: 0,
      day: "mon",
      clock: "01",
      title: "\u70B9\u4E00\u4E0B",
      adProtected: true,
      cols: 3,
      rows: 3,
      // 3 cups, 2 already pre-loaded in tray -> 1 tap clears & flips page!
      layout: [". . .", ". Av .", ". . ."],
      legend: { A: "coffee_cup" },
      difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 }
    },
    {
      id: "cheat-2",
      index: 1,
      day: "mon",
      clock: "02",
      title: "\u6321\u8DEF",
      adProtected: true,
      cols: 3,
      rows: 3,
      // Duck at (0,1) pointing right B>, blocked by floating Mouse at (1,1) pointing down Av!
      layout: [". . .", "B> Av .", ". . ."],
      legend: { A: "wireless_mouse", B: "rubber_duck" },
      difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 }
    },
    {
      id: "cheat-3",
      index: 2,
      day: "mon",
      clock: "03",
      title: "\u51D1\u4E09\u4E2A",
      adProtected: true,
      cols: 3,
      rows: 3,
      layout: ["Av . B^", ". Av .", ". . A>"],
      legend: { A: "keycap", B: "desk_cactus" },
      difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 }
    }
  ];
  function buildMiniSession(cardIndex) {
    const base0 = CHEAT_DESKS[0];
    const base1 = CHEAT_DESKS[1];
    const base2 = CHEAT_DESKS[2];
    if (cardIndex === 0 && base0) {
      const fullCfg = {
        ...base0,
        layout: ["Av . Av", ". Av .", ". . ."]
      };
      let s = createInitialSession(fullCfg);
      s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_0" }).state;
      s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_2_0" }).state;
      return s;
    }
    if (cardIndex === 1 && base1) {
      const fullCfg = {
        ...base1,
        layout: ["A^ . A^", "B> Av .", "Bv . Bv"]
      };
      let s = createInitialSession(fullCfg);
      for (const id of ["item_0_0", "item_2_0"]) {
        s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
      }
      return s;
    }
    const fallback = base2 ?? {
      id: "cheat-3",
      index: 2,
      day: "mon",
      clock: "03",
      title: "\u51D1\u4E09\u4E2A",
      adProtected: true,
      cols: 3,
      rows: 3,
      layout: ["Av . .", ". Av .", ". . A>"],
      legend: { A: "keycap" },
      difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 }
    };
    return createInitialSession({
      ...fallback,
      layout: ["Av . .", ". Av .", ". . A>"]
    });
  }
  var CheatsheetController = class {
    constructor() {
      __publicField(this, "active", false);
      __publicField(this, "cardIndex", 0);
      __publicField(this, "miniSession", buildMiniSession(0));
      __publicField(this, "bump", null);
      __publicField(this, "bumpOrigin", { col: 0, row: 0 });
      __publicField(this, "cardAdvanceAtMs", 0);
      __publicField(this, "finishedAll", false);
      __publicField(this, "lastInteractMs", 0);
    }
    isOpen() {
      return this.active;
    }
    open(nowMs) {
      this.active = true;
      this.cardIndex = 0;
      this.finishedAll = false;
      this.cardAdvanceAtMs = 0;
      this.bump = null;
      this.lastInteractMs = nowMs;
      this.miniSession = buildMiniSession(0);
    }
    close() {
      this.active = false;
    }
    tick(nowMs, platform) {
      if (!this.active) return;
      if (this.cardAdvanceAtMs > 0 && nowMs >= this.cardAdvanceAtMs) {
        this.cardAdvanceAtMs = 0;
        if (this.cardIndex < 2) {
          this.cardIndex += 1;
          this.miniSession = buildMiniSession(this.cardIndex);
          this.bump = null;
          this.lastInteractMs = nowMs;
        } else {
          this.finishedAll = true;
        }
        return;
      }
      if (!this.finishedAll && this.cardAdvanceAtMs === 0 && nowMs - this.lastInteractMs > 6500) {
        const floating = this.miniSession.desk.items.find(
          (item) => this.miniSession.floatingIds.has(item.id)
        );
        if (floating) {
          this.handleItemTap(floating.id, nowMs, platform, true);
        }
      }
    }
    handleAction(actionId, nowMs, platform) {
      if (!this.active) return false;
      if (actionId === "CHEAT_CLOSE") {
        this.close();
        return true;
      }
      if (actionId.startsWith("CHEAT_ITEM_")) {
        const itemId = actionId.replace("CHEAT_ITEM_", "");
        this.handleItemTap(itemId, nowMs, platform, false);
        return true;
      }
      return false;
    }
    handleCheatEvents(events, nowMs, platform, byCatDemo) {
      for (const ev of events) {
        if (ev.type === "ITEM_BLOCKED") {
          platform.playCue("blocked_wood");
          this.bumpOrigin = { col: ev.item.col, row: ev.item.row };
          this.bump = {
            itemId: ev.item.id,
            blockerItemId: ev.evaluation.blockerItemId,
            blockerObstacleId: ev.evaluation.blockerObstacleId,
            direction: ev.item.direction,
            rayCells: ev.evaluation.rayCells,
            blockerCell: ev.evaluation.blockerCell,
            startMs: nowMs,
            durationMs: 420
          };
        } else if (ev.type === "ITEM_SLID") {
          platform.playCue(byCatDemo ? "cat_pat" : "land_ceramic");
        } else if (ev.type === "TRIPLET_CLEARED") {
          platform.playCue("match_drawer", 1);
        }
      }
    }
    handleItemTap(itemId, nowMs, platform, byCatDemo) {
      if (this.cardAdvanceAtMs > 0 || this.finishedAll) return;
      this.lastInteractMs = nowMs;
      const outcome = reduceSession(this.miniSession, { type: "TAP_ITEM", itemId });
      this.miniSession = outcome.state;
      this.handleCheatEvents(outcome.events, nowMs, platform, byCatDemo);
      if (this.miniSession.desk.items.length === 0) {
        if (byCatDemo) {
          this.miniSession = buildMiniSession(this.cardIndex);
          this.lastInteractMs = nowMs;
        } else {
          this.cardAdvanceAtMs = nowMs + 460;
        }
      }
    }
    renderMiniBoardItems(ctx, art, miniLayout, nowMs, reducedMotion, hitRegions) {
      const miniCell = miniLayout.deskCellSize;
      drawRoundedRect(
        ctx,
        miniLayout.deskOriginX - 10,
        miniLayout.deskOriginY - 10,
        miniCell * 3 + 20,
        miniCell * 3 + 20,
        18
      );
      ctx.fillStyle = "#EFE4D0";
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = ANIME_PALETTE.kraftDivider;
      ctx.stroke();
      const bumpActive = this.bump !== null && nowMs - this.bump.startMs < this.bump.durationMs;
      for (const item of this.miniSession.desk.items) {
        drawDeskItemTile(ctx, art, miniLayout, item, {
          isFloating: this.miniSession.floatingIds.has(item.id),
          isPressed: false,
          isShakingBlocker: bumpActive && this.bump?.blockerItemId === item.id,
          bump: this.bump,
          nowMs,
          reducedMotion
        });
        const pt = getGridCellCenter(miniLayout, item.col, item.row);
        hitRegions.push({
          id: `CHEAT_ITEM_${item.id}`,
          x: pt.x - miniCell / 2,
          y: pt.y - miniCell / 2,
          w: miniCell,
          h: miniCell
        });
      }
    }
    renderFooterOrPawHint(ctx, art, miniLayout, cardX, cardY, cardW, copy, nowMs, reducedMotion, hitRegions) {
      if (this.finishedAll) {
        const btnW = cardW - 64;
        const btnX = cardX + 32;
        drawPaperButton(
          ctx,
          btnX,
          cardY + 354,
          btnW,
          50,
          copy.cheatDone,
          "green",
          false,
          FONT_SIZES.cta
        );
        hitRegions.push({ id: "CHEAT_CLOSE", x: btnX, y: cardY + 354, w: btnW, h: 54 });
        return;
      }
      if (nowMs - this.lastInteractMs <= 3800) return;
      const target = this.miniSession.desk.items.find((i) => this.miniSession.floatingIds.has(i.id));
      if (!target) return;
      const pt = getGridCellCenter(miniLayout, target.col, target.row);
      drawCatPawOverlay(ctx, art, {
        visible: true,
        targetX: pt.x + 6,
        targetY: pt.y - 2,
        pressProgress: reducedMotion ? 0 : (Math.sin(nowMs * 8e-3) + 1) * 0.35
      });
    }
    render(ctx, art, stageLayout, copy, nowMs, reducedMotion, hitRegions) {
      if (!this.active) return;
      const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, stageLayout, 420);
      const closeX = cardX + cardW - 48;
      const closeY = cardY + 12;
      drawPaperButton(ctx, closeX, closeY, 36, 36, "\u2715", "cream", false, FONT_SIZES.body);
      hitRegions.push({ id: "CHEAT_CLOSE", x: closeX - 4, y: closeY - 4, w: 44, h: 44 });
      drawStepDots(ctx, cardX + 28, cardY + 30, this.cardIndex, this.finishedAll);
      const titles = [copy.cheatCard1, copy.cheatCard2, copy.cheatCard3];
      drawSoftText(ctx, titles[this.cardIndex] ?? copy.cheatCard1, cardX + cardW / 2, cardY + 68, {
        size: FONT_SIZES.title,
        weight: "700"
      });
      const miniCell = 62;
      const miniLayout = {
        ...stageLayout,
        deskCellSize: miniCell,
        deskOriginX: Math.round(cardX + (cardW - miniCell * 3) / 2),
        deskOriginY: cardY + 102
      };
      this.renderMiniBoardItems(ctx, art, miniLayout, nowMs, reducedMotion, hitRegions);
      drawBlockedRayOverlay(
        ctx,
        miniLayout,
        this.bump,
        this.bumpOrigin.col,
        this.bumpOrigin.row,
        nowMs
      );
      drawMiniThreeSlotTray(ctx, art, cardX, cardY + 314, cardW, this.miniSession);
      this.renderFooterOrPawHint(
        ctx,
        art,
        miniLayout,
        cardX,
        cardY,
        cardW,
        copy,
        nowMs,
        reducedMotion,
        hitRegions
      );
    }
  };
  function drawStepDots(ctx, startX, y, cardIndex, finishedAll) {
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(startX + i * 16, y, i === cardIndex ? 5 : 3.8, 0, Math.PI * 2);
      ctx.fillStyle = i < cardIndex || finishedAll ? ANIME_PALETTE.ctaGreen : i === cardIndex ? ANIME_PALETTE.tapeAmber : "#D8C6B0";
      ctx.fill();
    }
  }
  function drawMiniThreeSlotTray(ctx, art, cardX, trayY, cardW, session) {
    const slotS = 44;
    const gap = 8;
    const boxW = slotS * 3 + gap * 2 + 20;
    const boxH = slotS + 16;
    const bx = cardX + (cardW - boxW) / 2;
    drawRoundedRect(ctx, bx, trayY, boxW, boxH, 14);
    ctx.fillStyle = ANIME_PALETTE.kraftOuter;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    for (let i = 0; i < 3; i += 1) {
      const sx = bx + 10 + i * (slotS + gap);
      const sy = trayY + 8;
      drawRoundedRect(ctx, sx, sy, slotS, slotS, 10);
      ctx.fillStyle = ANIME_PALETTE.kraftInner;
      ctx.fill();
      const entry = session.tray[i];
      if (entry) {
        drawItemSpriteFromAtlas(
          ctx,
          art,
          entry.itemType,
          sx + slotS / 2,
          sy + slotS / 2,
          slotS * 0.8
        );
      }
    }
  }

  // src/app/tutorial-director.ts
  var TutorialDirector = class {
    constructor() {
      __publicField(this, "levelStartMs", 0);
      __publicField(this, "lastPlayerActionMs", 0);
      __publicField(this, "firstCupAutoSwatted", false);
      __publicField(this, "pointedBlockerId", null);
      __publicField(this, "pointBlockerUntilMs", 0);
      __publicField(this, "undoFlutterUntilMs", 0);
      __publicField(this, "undoIntroShown", false);
    }
    resetForLevel(nowMs) {
      this.levelStartMs = nowMs;
      this.lastPlayerActionMs = nowMs;
      this.firstCupAutoSwatted = false;
      this.pointedBlockerId = null;
      this.pointBlockerUntilMs = 0;
      this.undoFlutterUntilMs = 0;
      this.undoIntroShown = false;
    }
    notifyPlayerTap(nowMs) {
      this.lastPlayerActionMs = nowMs;
      this.pointedBlockerId = null;
    }
    notifyBlockedTap(session, blockerItemId, nowMs) {
      this.lastPlayerActionMs = nowMs;
      if (!blockerItemId) return;
      if (session.config.tutorialMode === "blocker_lesson" || session.config.index <= 2) {
        const target = resolveUltimateFloatingBlocker(session, blockerItemId);
        this.pointedBlockerId = target?.id ?? blockerItemId;
        this.pointBlockerUntilMs = nowMs + 2800;
      }
    }
    notifyUnmatchedTrayLand(session, nowMs) {
      if (session.config.tutorialMode === "undo_intro" && !this.undoIntroShown && session.tray.length >= 2) {
        this.undoIntroShown = true;
        this.undoFlutterUntilMs = nowMs + 1200;
      }
    }
    getUndoFlutterOffset(nowMs, reducedMotion) {
      if (reducedMotion || nowMs >= this.undoFlutterUntilMs) return 0;
      const rem = (this.undoFlutterUntilMs - nowMs) / 1200;
      return Math.abs(Math.sin(rem * Math.PI * 4)) * 7;
    }
    checkAutoFirstMatchSwat(session, nowMs) {
      if (session.config.tutorialMode !== "first_match" || this.firstCupAutoSwatted || session.stepCount > 0) {
        return null;
      }
      if (nowMs - this.levelStartMs < 720) {
        return null;
      }
      this.firstCupAutoSwatted = true;
      this.lastPlayerActionMs = nowMs;
      const firstCup = session.desk.items[0];
      return firstCup ? firstCup.id : null;
    }
    resolveFirstMatchOpeningPaw(session, layout, nowMs, reducedMotion) {
      if (session.config.tutorialMode !== "first_match") return null;
      if (!this.firstCupAutoSwatted && session.stepCount === 0) {
        const cup0 = session.desk.items[0];
        const elapsed = nowMs - this.levelStartMs;
        if (cup0 && elapsed >= 220) {
          const pt = getGridCellCenter(layout, cup0.col, cup0.row);
          const press = Math.max(0, Math.min(1, (elapsed - 480) / 260));
          return { visible: true, targetX: pt.x, targetY: pt.y, pressProgress: press };
        }
      }
      if (session.stepCount === 1 && session.desk.items[0]) {
        return buildHoverPaw(layout, session.desk.items[0], nowMs, reducedMotion);
      }
      return null;
    }
    resolveIdleOrBlockerTarget(session, nowMs) {
      if (this.pointedBlockerId && nowMs < this.pointBlockerUntilMs) {
        return session.desk.items.find((item) => item.id === this.pointedBlockerId) ?? null;
      }
      const isGuided = session.config.tutorialMode === "first_match" || session.config.tutorialMode === "blocker_lesson";
      if (isGuided && nowMs - this.lastPlayerActionMs > 4200) {
        return session.desk.items.find((item) => session.floatingIds.has(item.id)) ?? null;
      }
      return null;
    }
    computeCatPawState(session, layout, nowMs, reducedMotion) {
      if (session.phase !== "PLAYING") {
        return { visible: false, targetX: 0, targetY: 0, pressProgress: 0 };
      }
      const opening = this.resolveFirstMatchOpeningPaw(session, layout, nowMs, reducedMotion);
      if (opening) return opening;
      const target = this.resolveIdleOrBlockerTarget(session, nowMs);
      if (target) return buildHoverPaw(layout, target, nowMs, reducedMotion);
      return { visible: false, targetX: 0, targetY: 0, pressProgress: 0 };
    }
  };
  function buildHoverPaw(layout, item, nowMs, reducedMotion) {
    const pt = getGridCellCenter(layout, item.col, item.row);
    const wave = reducedMotion ? 0 : (Math.sin(nowMs * 7e-3) + 1) * 0.3;
    return {
      visible: true,
      targetX: pt.x + 8,
      targetY: pt.y - 4,
      pressProgress: wave
    };
  }
  function resolveUltimateFloatingBlocker(session, startItemId) {
    const floatingItem = session.desk.items.find(
      (item) => item.id === startItemId && session.floatingIds.has(item.id)
    );
    if (floatingItem) return floatingItem;
    const anyFloating = session.desk.items.find((item) => session.floatingIds.has(item.id));
    return anyFloating ?? null;
  }

  // src/app/game-app.ts
  var GameApp = class {
    constructor(deps) {
      __publicField(this, "platform");
      __publicField(this, "art");
      __publicField(this, "levels");
      __publicField(this, "trinkets");
      __publicField(this, "copy");
      __publicField(this, "getTodayIso");
      __publicField(this, "tutorial", new TutorialDirector());
      __publicField(this, "cheatsheet", new CheatsheetController());
      __publicField(this, "save");
      __publicField(this, "scene", "HOME");
      __publicField(this, "overlay", "NONE");
      __publicField(this, "session");
      __publicField(this, "activeDailyDate", null);
      __publicField(this, "dailyOptimalSteps", 27);
      __publicField(this, "layout");
      __publicField(this, "hitRegions", []);
      __publicField(this, "flights", []);
      __publicField(this, "peels", []);
      __publicField(this, "bump", null);
      __publicField(this, "bumpOrigin", { col: 0, row: 0 });
      __publicField(this, "boxJumpUntilMs", 0);
      __publicField(this, "pressedItemId", null);
      __publicField(this, "pressStartPt", { x: 0, y: 0 });
      __publicField(this, "draggingTrinketId", null);
      __publicField(this, "trinketDragMoved", false);
      __publicField(this, "selectedTrinketId", null);
      __publicField(this, "catPettedUntilMs", 0);
      __publicField(this, "autoCatSwipeItemId", null);
      __publicField(this, "autoCatSwipeAtMs", 0);
      __publicField(this, "clockFlipAdvanceAtMs", 0);
      __publicField(this, "nextFlipClockText", "10:00");
      __publicField(this, "toastText", "");
      __publicField(this, "toastUntilMs", 0);
      __publicField(this, "saveFlushDueMs", 0);
      __publicField(this, "lastTickMs", 0);
      this.platform = deps.platform;
      this.art = deps.art;
      this.levels = deps.levels;
      this.trinkets = deps.trinkets;
      this.copy = deps.copy;
      this.getTodayIso = deps.getTodayIsoDate ?? (() => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
      this.save = this.platform.loadSave();
      const firstLevel = this.levels[0];
      if (!firstLevel) {
        throw new Error("GameApp requires at least 1 level");
      }
      this.session = createInitialSession(firstLevel, this.save.cumulativeActiveMs);
      this.layout = computeStageLayout(
        this.platform.getWindowMetrics(),
        firstLevel.cols,
        firstLevel.rows
      );
      this.bootstrapInitialRoute(Date.now());
    }
    bootstrapInitialRoute(nowMs) {
      if (this.save.pendingTrinketChoices.length > 0) {
        this.scene = "HOME";
        this.overlay = "CLOCK_OUT";
        return;
      }
      if (this.tryRestoreActiveSession(nowMs)) {
        return;
      }
      if (!this.save.tutorialCompleted && this.save.unlockedLevelIndex === 0) {
        this.startCampaignLevel(0, nowMs);
        return;
      }
      this.scene = "HOME";
      this.overlay = "NONE";
    }
    tryRestoreActiveSession(nowMs) {
      const rec = this.save.activeSession;
      if (!rec || rec.actionLog.length === 0) return false;
      if (rec.dailyDate) {
        const daily = generateDailyDesk(rec.dailyDate);
        this.activeDailyDate = rec.dailyDate;
        this.dailyOptimalSteps = daily.optimalSteps;
        this.session = replayActionLog(daily.config, rec.actionLog, this.save.cumulativeActiveMs);
      } else {
        const cfg = this.levels.find((l) => l.id === rec.levelId);
        if (!cfg) return false;
        this.activeDailyDate = null;
        this.session = replayActionLog(cfg, rec.actionLog, this.save.cumulativeActiveMs);
      }
      if (this.session.phase === "CLEARED") {
        return false;
      }
      this.scene = "PLAY";
      this.overlay = this.session.phase === "BOX_FULL" ? "BOX_FULL" : "NONE";
      this.tutorial.resetForLevel(nowMs);
      this.refreshLayout();
      return true;
    }
    refreshLayout() {
      const cols = this.scene === "PLAY" ? this.session.desk.cols : 5;
      const rows = this.scene === "PLAY" ? this.session.desk.rows : 6;
      this.layout = computeStageLayout(this.platform.getWindowMetrics(), cols, rows);
    }
    getLayout() {
      return this.layout;
    }
    getScene() {
      return this.scene;
    }
    getOverlay() {
      return this.overlay;
    }
    getSession() {
      return this.session;
    }
    startCampaignLevel(levelIdx, nowMs) {
      const clamped = Math.max(0, Math.min(this.levels.length - 1, levelIdx));
      const cfg = this.levels[clamped];
      if (!cfg) return;
      this.activeDailyDate = null;
      this.session = createInitialSession(cfg, this.save.cumulativeActiveMs);
      this.scene = "PLAY";
      this.overlay = "NONE";
      this.clearVisualQueues();
      this.tutorial.resetForLevel(nowMs);
      this.refreshLayout();
      this.persistActiveSessionImmediate();
      this.platform.reportEvent("level_start", { levelId: cfg.id });
    }
    startDailyDesk(nowMs) {
      const today = this.getTodayIso();
      const daily = generateDailyDesk(today);
      this.activeDailyDate = today;
      this.dailyOptimalSteps = daily.optimalSteps;
      this.session = createInitialSession(daily.config, this.save.cumulativeActiveMs);
      this.scene = "PLAY";
      this.overlay = "NONE";
      this.clearVisualQueues();
      this.tutorial.resetForLevel(nowMs);
      this.refreshLayout();
      this.persistActiveSessionImmediate();
      this.platform.reportEvent("daily_start", { date: today });
    }
    openCheatsheet(nowMs) {
      this.cheatsheet.open(nowMs);
    }
    clearVisualQueues() {
      this.flights = [];
      this.peels = [];
      this.bump = null;
      this.autoCatSwipeItemId = null;
      this.autoCatSwipeAtMs = 0;
      this.clockFlipAdvanceAtMs = 0;
    }
    tick(nowMs) {
      const dt = this.lastTickMs > 0 ? Math.min(100, nowMs - this.lastTickMs) : 16;
      this.lastTickMs = nowMs;
      this.flushPendingSaveIfDue(nowMs);
      if (this.cheatsheet.isOpen()) {
        this.cheatsheet.tick(nowMs, this.platform);
        return;
      }
      this.flights = this.flights.filter((f) => nowMs - f.startMs < f.durationMs);
      this.peels = this.peels.filter((p) => nowMs - p.startMs < p.durationMs);
      if (this.scene === "PLAY") {
        this.tickPlayScene(dt, nowMs);
      }
    }
    flushPendingSaveIfDue(nowMs) {
      if (this.saveFlushDueMs > 0 && nowMs >= this.saveFlushDueMs) {
        this.saveFlushDueMs = 0;
        this.platform.writeSave(this.save);
      }
    }
    tickPlayScene(dt, nowMs) {
      if (this.overlay === "CLOCK_FLIP" && this.activeDailyDate === null) {
        if (this.clockFlipAdvanceAtMs > 0 && nowMs >= this.clockFlipAdvanceAtMs) {
          this.advanceAfterClockFlip(nowMs);
        }
        return;
      }
      if (this.overlay !== "NONE") return;
      this.session = reduceSession(this.session, { type: "TICK_ELAPSED", deltaMs: dt }).state;
      const tutorialSwatId = this.tutorial.checkAutoFirstMatchSwat(this.session, nowMs);
      if (tutorialSwatId) {
        this.executeDeskTap(tutorialSwatId, nowMs, true);
        return;
      }
      if (this.autoCatSwipeItemId && this.autoCatSwipeAtMs > 0 && nowMs >= this.autoCatSwipeAtMs) {
        const targetId = this.autoCatSwipeItemId;
        this.autoCatSwipeItemId = null;
        this.autoCatSwipeAtMs = 0;
        this.executeDeskTap(targetId, nowMs, true);
      }
    }
    handlePointerDown(x, y, nowMs) {
      this.pressStartPt = { x, y };
      const hit = this.findHitRegion(x, y);
      if (this.cheatsheet.isOpen()) {
        if (hit) this.cheatsheet.handleAction(hit.id, nowMs, this.platform);
        return;
      }
      if (hit?.id.startsWith("TRINKET_") && this.overlay === "NONE") {
        this.draggingTrinketId = hit.id.replace("TRINKET_", "");
        this.trinketDragMoved = false;
        return;
      }
      if (this.scene === "PLAY" && this.overlay === "NONE" && hit?.id.startsWith("TILE_")) {
        this.pressedItemId = hit.id.slice(5);
        this.platform.vibrateLight(nowMs);
      }
    }
    handlePointerMove(x, y) {
      if (this.draggingTrinketId) {
        const dist = Math.hypot(x - this.pressStartPt.x, y - this.pressStartPt.y);
        if (dist > 6) {
          this.trinketDragMoved = true;
          const xRatio = (x - this.layout.stageLeft) / Math.max(1, this.layout.stageW);
          const yRatio = y / Math.max(1, this.layout.winH);
          this.save = movePlacedTrinket(this.save, this.draggingTrinketId, xRatio, yRatio);
        }
        return;
      }
      if (this.pressedItemId) {
        const dist = Math.hypot(x - this.pressStartPt.x, y - this.pressStartPt.y);
        if (dist > 28) {
          this.pressedItemId = null;
        }
      }
    }
    completeTrinketPointerUp(id) {
      if (this.trinketDragMoved) {
        this.platform.writeSave(this.save);
        return;
      }
      this.selectedTrinketId = this.selectedTrinketId === id ? null : id;
      const meta = this.trinkets.find((t) => t.id === id);
      this.platform.playCue(meta?.foleyCue ?? "tap_float");
    }
    handlePointerUp(x, y, nowMs) {
      if (this.cheatsheet.isOpen()) return;
      if (this.draggingTrinketId) {
        const id = this.draggingTrinketId;
        this.draggingTrinketId = null;
        this.completeTrinketPointerUp(id);
        return;
      }
      if (this.pressedItemId) {
        const targetId = this.pressedItemId;
        this.pressedItemId = null;
        this.tutorial.notifyPlayerTap(nowMs);
        this.executeDeskTap(targetId, nowMs, this.autoCatSwipeItemId === targetId);
        return;
      }
      const hit = this.findHitRegion(x, y);
      if (hit) {
        this.dispatchUiAction(hit.id, nowMs);
      } else if (this.scene === "HOME" && this.overlay === "NONE") {
        this.selectedTrinketId = null;
      }
    }
    handlePointerCancel() {
      this.pressedItemId = null;
      this.draggingTrinketId = null;
    }
    findHitRegion(x, y) {
      for (let i = this.hitRegions.length - 1; i >= 0; i -= 1) {
        const r = this.hitRegions[i];
        if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return r;
        }
      }
      return null;
    }
    executeDeskTap(itemId, nowMs, swipedByCat) {
      const beforeDesk = this.session.desk;
      const outcome = reduceSession(this.session, {
        type: "TAP_ITEM",
        itemId,
        swipedByCat
      });
      this.session = outcome.state;
      for (const ev of outcome.events) {
        this.processSessionEvent(ev, beforeDesk.items, nowMs);
      }
      const autoLast = findAutoCatSwipeCandidate(this.session);
      if (autoLast) {
        this.autoCatSwipeItemId = autoLast.id;
        this.autoCatSwipeAtMs = nowMs + 320;
      } else {
        this.autoCatSwipeItemId = null;
        this.autoCatSwipeAtMs = 0;
      }
      this.scheduleActiveSessionSave(nowMs);
    }
    enqueueStickyPeels(peeledIds, beforeItems, nowMs) {
      this.platform.playCue("sticky_peel");
      for (const id of peeledIds) {
        const found = beforeItems.find((i) => i.id === id);
        if (found) {
          const pt = getGridCellCenter(this.layout, found.col, found.row);
          this.peels.push({ x: pt.x, y: pt.y, startMs: nowMs, durationMs: 440 });
        }
      }
    }
    handleBoxFullEvent() {
      this.platform.playCue("box_warn");
      const autoReset = this.session.config.tutorialMode === "first_match" || this.session.config.tutorialMode === "blocker_lesson";
      if (autoReset) {
        this.session = reduceSession(this.session, { type: "RESTART" }).state;
      } else {
        this.overlay = "BOX_FULL";
      }
    }
    processSessionEvent(ev, beforeItems, nowMs) {
      switch (ev.type) {
        case "ITEM_BLOCKED":
          this.platform.playCue("blocked_wood");
          this.bumpOrigin = { col: ev.item.col, row: ev.item.row };
          this.bump = {
            itemId: ev.item.id,
            blockerItemId: ev.evaluation.blockerItemId,
            blockerObstacleId: ev.evaluation.blockerObstacleId,
            direction: ev.item.direction,
            rayCells: ev.evaluation.rayCells,
            blockerCell: ev.evaluation.blockerCell,
            startMs: nowMs,
            durationMs: 420
          };
          this.tutorial.notifyBlockedTap(this.session, ev.evaluation.blockerItemId, nowMs);
          return;
        case "ITEM_SLID":
          this.enqueueFlight(ev.item, ev.targetSlotIndex, ev.swipedByCat, nowMs);
          this.tutorial.notifyUnmatchedTrayLand(this.session, nowMs);
          if (this.session.tray.length === 6) this.platform.playCue("box_warn");
          return;
        case "TRIPLET_CLEARED":
          this.boxJumpUntilMs = nowMs + 260;
          this.platform.playCue("match_drawer", ev.comboStreak);
          return;
        case "STICKY_PEELED":
          this.enqueueStickyPeels(ev.itemIds, beforeItems, nowMs);
          return;
        case "CAT_WOKE":
          this.platform.playCue("cat_purr");
          return;
        case "BOX_FULL":
          this.handleBoxFullEvent();
          return;
        case "DESK_CLEARED":
          this.handleLevelCleared(nowMs);
          return;
        default:
          return;
      }
    }
    enqueueFlight(item, slotIndex, swipedByCat, nowMs) {
      const start = getGridCellCenter(this.layout, item.col, item.row);
      const exit = computeDeskExitPoint(
        this.layout,
        item.col,
        item.row,
        item.direction,
        this.session.desk.cols,
        this.session.desk.rows
      );
      const dest = getTraySlotCenter(this.layout, Math.max(0, Math.min(6, slotIndex)));
      const meta = this.trinkets.find((t) => t.id === item.itemType);
      this.platform.playCue(swipedByCat ? "cat_pat" : meta?.foleyCue ?? "slide_cloth");
      this.flights.push({
        itemId: item.id,
        itemType: item.itemType,
        fromX: start.x,
        fromY: start.y,
        exitX: exit.x,
        exitY: exit.y,
        toX: dest.x,
        toY: dest.y,
        startMs: nowMs,
        durationMs: 320,
        swipedByCat
      });
    }
    handleLevelCleared(nowMs) {
      const victory = applyLevelVictoryToSave(
        this.save,
        this.session.config,
        this.levels,
        this.trinkets,
        this.activeDailyDate,
        this.session.stepCount
      );
      this.save = {
        ...victory.nextSave,
        cumulativeActiveMs: this.save.cumulativeActiveMs + this.session.elapsedMs
      };
      this.platform.writeSave(this.save);
      if (victory.triggeredClockOut) {
        this.platform.playCue("clock_out");
        this.overlay = "CLOCK_OUT";
        return;
      }
      this.platform.playCue("clock_tick");
      const nextCfg = this.levels[this.session.config.index + 1];
      this.nextFlipClockText = nextCfg?.clock ?? "18:00";
      this.overlay = "CLOCK_FLIP";
      this.clockFlipAdvanceAtMs = nowMs + 850;
    }
    advanceAfterClockFlip(nowMs) {
      this.clockFlipAdvanceAtMs = 0;
      if (this.session.config.id === "mon-1200") {
        this.scene = "HOME";
        this.overlay = "NONE";
        this.refreshLayout();
        return;
      }
      const nextIdx = this.session.config.index + 1;
      if (nextIdx < this.levels.length) {
        this.startCampaignLevel(nextIdx, nowMs);
      } else {
        this.scene = "HOME";
        this.overlay = "NONE";
        this.refreshLayout();
      }
    }
    dispatchNavigationAction(actionId, nowMs) {
      if (actionId === "START_CAMPAIGN") {
        const targetIdx = Math.min(this.levels.length - 1, this.save.unlockedLevelIndex);
        this.startCampaignLevel(targetIdx, nowMs);
        return true;
      }
      if (actionId === "START_DAILY") {
        this.startDailyDesk(nowMs);
        return true;
      }
      if (actionId === "PAUSE_GO_HOME") {
        this.scene = "HOME";
        this.overlay = "NONE";
        this.refreshLayout();
        return true;
      }
      if (actionId === "SKIP_CLOCK_FLIP") {
        this.advanceAfterClockFlip(nowMs);
        return true;
      }
      return false;
    }
    dispatchModalOrGameplayAction(actionId, nowMs) {
      switch (actionId) {
        case "PET_HOME_CAT":
          this.catPettedUntilMs = nowMs + 1600;
          this.platform.playCue("cat_purr");
          return true;
        case "HOME_OPEN_SETTINGS":
        case "OPEN_PAUSE":
          this.overlay = "PAUSE";
          return true;
        case "PAUSE_RESUME":
          this.overlay = "NONE";
          return true;
        case "OPEN_CHEATSHEET":
          this.overlay = "NONE";
          this.cheatsheet.open(nowMs);
          return true;
        case "MODAL_RESTART":
          this.overlay = "NONE";
          this.clearVisualQueues();
          this.session = reduceSession(this.session, { type: "RESTART" }).state;
          this.tutorial.resetForLevel(nowMs);
          this.persistActiveSessionImmediate();
          return true;
        case "MODAL_REWIND":
          this.handleRewindRequest(nowMs);
          return true;
        case "ACTION_UNDO":
          this.handleUndoRequest(nowMs);
          return true;
        default:
          return false;
      }
    }
    dispatchUiAction(actionId, nowMs) {
      if (this.dispatchNavigationAction(actionId, nowMs)) return;
      if (this.dispatchModalOrGameplayAction(actionId, nowMs)) return;
      if (actionId.startsWith("CLAIM_TRINKET_")) {
        const itemId = actionId.replace("CLAIM_TRINKET_", "");
        this.save = claimTrinketChoice(this.save, itemId, this.trinkets);
        this.selectedTrinketId = itemId;
        this.platform.writeSave(this.save);
        this.scene = "HOME";
        this.overlay = "NONE";
        this.refreshLayout();
        return;
      }
      this.handleSettingToggle(actionId);
    }
    handleSettingToggle(actionId) {
      if (actionId === "TOGGLE_SOUND") {
        this.save = { ...this.save, soundEnabled: !this.save.soundEnabled };
        this.platform.writeSave(this.save);
      } else if (actionId === "TOGGLE_VIBRATE") {
        this.save = { ...this.save, vibrationEnabled: !this.save.vibrationEnabled };
        this.platform.writeSave(this.save);
      } else if (actionId === "TOGGLE_MOTION") {
        this.save = { ...this.save, reducedMotion: !this.save.reducedMotion };
        this.platform.writeSave(this.save);
      }
    }
    handleUndoRequest(nowMs) {
      if (this.session.phase !== "PLAYING" || this.session.history.length === 0) {
        return;
      }
      if (this.session.config.adProtected || this.session.freeUndosRemaining > 0) {
        this.session = reduceSession(this.session, {
          type: "UNDO",
          useFreeQuota: true
        }).state;
        this.platform.playCue("tap_float");
        this.scheduleActiveSessionSave(nowMs);
        return;
      }
      void this.platform.requestRewardedAd(this.getTodayIso()).then((res) => {
        if (res.granted) {
          this.session = reduceSession(this.session, {
            type: "GRANT_AD_UNDOS",
            source: res.source
          }).state;
          this.session = reduceSession(this.session, {
            type: "UNDO",
            useFreeQuota: true
          }).state;
          this.platform.playCue("tap_float");
          this.persistActiveSessionImmediate();
        } else {
          this.showToast(this.copy.adFallbackExhausted, Date.now());
        }
      });
    }
    handleRewindRequest(nowMs) {
      if (this.session.config.adProtected) {
        this.session = reduceSession(this.session, {
          type: "REWIND_THREE",
          source: "COMPLETED"
        }).state;
        this.overlay = "NONE";
        this.platform.playCue("tap_float");
        this.scheduleActiveSessionSave(nowMs);
        return;
      }
      void this.platform.requestRewardedAd(this.getTodayIso()).then((res) => {
        if (res.granted) {
          this.session = reduceSession(this.session, {
            type: "REWIND_THREE",
            source: res.source
          }).state;
          this.overlay = "NONE";
          this.platform.playCue("tap_float");
          this.persistActiveSessionImmediate();
        } else {
          this.showToast(this.copy.adFallbackExhausted, Date.now());
        }
      });
    }
    showToast(msg, nowMs) {
      this.toastText = msg;
      this.toastUntilMs = nowMs + 1600;
    }
    scheduleActiveSessionSave(nowMs) {
      this.save = {
        ...this.save,
        activeSession: this.session.phase === "CLEARED" ? null : {
          levelId: this.session.config.id,
          dailyDate: this.activeDailyDate,
          actionLog: this.session.actionLog
        }
      };
      this.saveFlushDueMs = nowMs + 300;
    }
    persistActiveSessionImmediate() {
      this.saveFlushDueMs = 0;
      this.save = {
        ...this.save,
        activeSession: this.session.phase === "CLEARED" ? null : {
          levelId: this.session.config.id,
          dailyDate: this.activeDailyDate,
          actionLog: this.session.actionLog
        }
      };
      this.platform.writeSave(this.save);
    }
    render(ctx, nowMs) {
      this.hitRegions = [];
      const reducedMotion = this.platform.prefersReducedMotion();
      const clockInfo = getClockDisplayForIndex(
        this.levels,
        this.scene === "PLAY" && this.activeDailyDate === null ? this.session.config.index : this.save.unlockedLevelIndex
      );
      if (this.scene === "HOME") {
        drawWorkstationHomeScene(
          ctx,
          this.art,
          this.layout,
          {
            save: this.save,
            clockInfo,
            copy: this.copy,
            trinkets: this.trinkets,
            selectedTrinketId: this.selectedTrinketId,
            catPettedUntilMs: this.catPettedUntilMs,
            todayIsoDate: this.getTodayIso(),
            nowMs
          },
          this.hitRegions
        );
      } else {
        this.renderPlayDesk(ctx, clockInfo, nowMs, reducedMotion);
      }
      this.renderActiveOverlay(ctx, clockInfo.dayLabel, nowMs, reducedMotion);
      this.renderToastPill(ctx, nowMs);
    }
    renderPlayDesk(ctx, clockInfo, nowMs, reducedMotion) {
      drawDeskStageBackground(ctx, this.art, this.layout);
      drawTopClockHud(
        ctx,
        this.layout,
        clockInfo,
        this.activeDailyDate !== null,
        this.session.stepCount,
        this.hitRegions
      );
      const activeBump = this.bump && nowMs - this.bump.startMs < this.bump.durationMs ? this.bump : null;
      for (const obs of this.session.desk.obstacles) {
        const shaking = activeBump !== null && activeBump.blockerObstacleId === obs.id;
        drawDeskObstacle(ctx, this.art, this.layout, obs, shaking, nowMs, reducedMotion);
      }
      for (const item of this.session.desk.items) {
        const isFloating = this.session.floatingIds.has(item.id);
        const isShakingBlocker = activeBump !== null && activeBump.blockerItemId === item.id;
        drawDeskItemTile(ctx, this.art, this.layout, item, {
          isFloating,
          isPressed: this.pressedItemId === item.id,
          isShakingBlocker,
          bump: activeBump,
          nowMs,
          reducedMotion
        });
        const pt = getGridCellCenter(this.layout, item.col, item.row);
        const half = this.layout.deskCellSize / 2;
        this.hitRegions.push({
          id: `TILE_${item.id}`,
          x: pt.x - half,
          y: pt.y - half,
          w: this.layout.deskCellSize,
          h: this.layout.deskCellSize
        });
      }
      drawSleepingCatBadges(ctx, this.layout, this.session.desk.obstacles);
      drawBlockedRayOverlay(
        ctx,
        this.layout,
        activeBump,
        this.bumpOrigin.col,
        this.bumpOrigin.row,
        nowMs
      );
      const inFlightIds = new Set(this.flights.map((f) => f.itemId));
      const boxJump = !reducedMotion && nowMs < this.boxJumpUntilMs ? Math.sin((this.boxJumpUntilMs - nowMs) / 260 * Math.PI) * 5 : 0;
      drawCardboardOrganizerBox(
        ctx,
        this.art,
        this.layout,
        this.session.tray,
        inFlightIds,
        boxJump,
        nowMs,
        reducedMotion
      );
      drawUndoStickyNote(
        ctx,
        this.layout,
        this.copy.undoLabel,
        this.session.freeUndosRemaining,
        this.session.config.adProtected,
        this.session.history.length > 0,
        this.tutorial.getUndoFlutterOffset(nowMs, reducedMotion),
        this.hitRegions
      );
      drawPeelingStickiesLayer(ctx, this.peels, nowMs, reducedMotion);
      drawFlyingItemsLayer(ctx, this.art, this.layout, this.flights, nowMs, reducedMotion);
      const pawState = this.resolvePlayCatPaw(nowMs, reducedMotion);
      drawCatPawOverlay(ctx, this.art, pawState);
    }
    resolvePlayCatPaw(nowMs, reducedMotion) {
      if (this.autoCatSwipeItemId && this.autoCatSwipeAtMs > 0) {
        const target = this.session.desk.items.find((i) => i.id === this.autoCatSwipeItemId);
        if (target) {
          const pt = getGridCellCenter(this.layout, target.col, target.row);
          const rem = Math.max(0, this.autoCatSwipeAtMs - nowMs);
          const press = Math.max(0, Math.min(1, 1 - rem / 320));
          return { visible: true, targetX: pt.x, targetY: pt.y, pressProgress: press };
        }
      }
      return this.tutorial.computeCatPawState(this.session, this.layout, nowMs, reducedMotion);
    }
    renderActiveOverlay(ctx, dayLabel, nowMs, reducedMotion) {
      if (this.cheatsheet.isOpen()) {
        this.cheatsheet.render(
          ctx,
          this.art,
          this.layout,
          this.copy,
          nowMs,
          reducedMotion,
          this.hitRegions
        );
        return;
      }
      if (this.overlay === "BOX_FULL") {
        drawBoxFullOverlay(
          ctx,
          this.art,
          this.layout,
          this.copy,
          this.session.config.tutorialMode === "tray_pressure",
          this.hitRegions
        );
      } else if (this.overlay === "PAUSE") {
        drawPauseOverlay(
          ctx,
          this.layout,
          this.copy,
          this.save,
          this.scene === "PLAY",
          this.hitRegions
        );
      } else if (this.overlay === "CLOCK_FLIP") {
        drawClockFlipOverlay(
          ctx,
          this.art,
          this.layout,
          dayLabel,
          this.nextFlipClockText,
          this.activeDailyDate !== null,
          this.session.stepCount,
          this.dailyOptimalSteps,
          this.copy,
          this.hitRegions
        );
      } else if (this.overlay === "CLOCK_OUT") {
        drawClockOutTrinketOverlay(
          ctx,
          this.art,
          this.layout,
          this.copy,
          this.save.pendingTrinketChoices,
          this.trinkets,
          this.hitRegions
        );
      }
    }
    renderToastPill(ctx, nowMs) {
      if (!this.toastText || nowMs >= this.toastUntilMs) return;
      const w = 188;
      const h = 42;
      const x = this.layout.stageLeft + (this.layout.stageW - w) / 2;
      const y = this.layout.topY + this.layout.topH + 14;
      ctx.save();
      drawRoundedRect(ctx, x, y, w, h, 21);
      ctx.fillStyle = ANIME_PALETTE.creamLight;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = ANIME_PALETTE.lineBrown;
      ctx.stroke();
      drawSoftText(ctx, this.toastText, x + w / 2, y + h / 2 + 0.5, {
        size: FONT_SIZES.caption + 1,
        weight: "700"
      });
      ctx.restore();
    }
  };
  function computeDeskExitPoint(layout, col, row, dir, cols, rows) {
    const pt = getGridCellCenter(layout, col, row);
    const s = layout.deskCellSize;
    switch (dir) {
      case "UP":
        return { x: pt.x, y: layout.deskOriginY - s * 0.45 };
      case "DOWN":
        return { x: pt.x, y: layout.deskOriginY + rows * s + s * 0.45 };
      case "LEFT":
        return { x: layout.deskOriginX - s * 0.45, y: pt.y };
      case "RIGHT":
        return { x: layout.deskOriginX + cols * s + s * 0.45, y: pt.y };
    }
  }

  // src/app/boot-wx.ts
  function extractPt(pt) {
    if (!pt) return null;
    const x = pt.clientX ?? pt.pageX;
    const y = pt.clientY ?? pt.pageY;
    return typeof x === "number" && typeof y === "number" ? { x, y } : null;
  }
  function bootWeChatGame() {
    if (typeof wx === "undefined") return;
    const canvas = wx.createCanvas();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const adUnitId = true ? "" : "";
    const platform = new WeChatPlatformAdapter({
      rewardedAdUnitId: adUnitId,
      isProductionBuild: true
    });
    const art = loadArtRegistry(() => wx.createImage(), "images");
    const levels = [
      ...mon_default,
      ...tue_default
    ];
    const trinkets = trinkets_default;
    const copy = zh_CN_default;
    const app = new GameApp({ platform, art, levels, trinkets, copy });
    const syncCanvasBuffer = () => {
      app.refreshLayout();
      const l = app.getLayout();
      canvas.width = Math.floor(l.winW * l.dpr);
      canvas.height = Math.floor(l.winH * l.dpr);
    };
    syncCanvasBuffer();
    wx.onTouchStart((e) => {
      const pt = extractPt(e.touches[0]);
      if (pt) app.handlePointerDown(pt.x, pt.y, Date.now());
    });
    wx.onTouchMove((e) => {
      const pt = extractPt(e.touches[0]);
      if (pt) app.handlePointerMove(pt.x, pt.y);
    });
    wx.onTouchEnd((e) => {
      const pt = extractPt(e.changedTouches[0]);
      if (pt) app.handlePointerUp(pt.x, pt.y, Date.now());
    });
    wx.onTouchCancel?.(() => app.handlePointerCancel());
    wx.onWindowResize?.(() => syncCanvasBuffer());
    wx.onShareAppMessage?.(() => ({
      title: copy.shareTemplate.replace("{day}", "\u5468\u4E00").replace("{clock}", "\u4E09\u70B9")
    }));
    let paused = false;
    wx.onHide?.(() => {
      paused = true;
    });
    wx.onShow?.(() => {
      paused = false;
    });
    const canvasRaf = canvas.requestAnimationFrame?.bind(canvas);
    const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : canvasRaf ?? ((cb) => setTimeout(cb, 16));
    const loop = () => {
      if (!paused) {
        const now = Date.now();
        app.tick(now);
        const l = app.getLayout();
        ctx.save();
        ctx.setTransform(l.dpr, 0, 0, l.dpr, 0, 0);
        app.render(ctx, now);
        ctx.restore();
      }
      raf(loop);
    };
    raf(loop);
  }
  bootWeChatGame();
})();
