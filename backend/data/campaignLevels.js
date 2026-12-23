import { mcqQuestions, codeQuestions, stripAnswer, shuffle, normalizeMcqOptions, validateMcq } from "./quizData.js";
import { problems } from "./problemsData.js";
import { getLevelQuestions } from "./campaignCurriculum.js";

export const CAMPAIGN_LEVELS = [
  // --- REALM 1: NOVICE GROVE (Levels 1-5) ---
  {
    levelId: 1,
    title: "Level 1: Novice Initiation",
    subtitle: "Core syntax, output statements & fundamental tags.",
    difficulty: "Beginner",
    tierName: "Novice",
    passingScore: 300,
    oneStarScore: 300,
    twoStarScore: 500,
    threeStarScore: 700,
    timeLimitMinutes: 10,
    mcqCount: 5,
    codeCount: 0,
    xpReward: 100,
    coinReward: 50,
    color: "#22c55e",
    icon: "🌱"
  },
  {
    levelId: 2,
    title: "Level 2: Variable Vault",
    subtitle: "Declarations, data types & basic math operators.",
    difficulty: "Beginner",
    tierName: "Novice",
    passingScore: 350,
    oneStarScore: 350,
    twoStarScore: 550,
    threeStarScore: 750,
    timeLimitMinutes: 10,
    mcqCount: 5,
    codeCount: 0,
    xpReward: 110,
    coinReward: 55,
    color: "#4ade80",
    icon: "☘️"
  },
  {
    levelId: 3,
    title: "Level 3: Condition Checkpoint",
    subtitle: "If-else branching, boolean logic & comparisons.",
    difficulty: "Beginner",
    tierName: "Novice",
    passingScore: 400,
    oneStarScore: 400,
    twoStarScore: 600,
    threeStarScore: 800,
    timeLimitMinutes: 10,
    mcqCount: 5,
    codeCount: 0,
    xpReward: 120,
    coinReward: 60,
    color: "#a3e635",
    icon: "⚡"
  },
  {
    levelId: 4,
    title: "Level 4: Loop Citadel",
    subtitle: "For loops, while loops & iteration patterns.",
    difficulty: "Beginner",
    tierName: "Novice",
    passingScore: 450,
    oneStarScore: 450,
    twoStarScore: 650,
    threeStarScore: 850,
    timeLimitMinutes: 10,
    mcqCount: 5,
    codeCount: 0,
    xpReward: 130,
    coinReward: 65,
    color: "#facc15",
    icon: "🔥"
  },
  {
    levelId: 5,
    title: "Level 5: Crystal Sentinel",
    subtitle: "Boss Fight: Prove mastery over novice fundamentals!",
    difficulty: "Beginner Milestone",
    tierName: "Novice Boss",
    passingScore: 500,
    oneStarScore: 500,
    twoStarScore: 700,
    threeStarScore: 900,
    timeLimitMinutes: 12,
    mcqCount: 5,
    codeCount: 1,
    xpReward: 200,
    coinReward: 100,
    bossName: "Crystal Warden",
    color: "#fb923c",
    icon: "🛡️"
  },

  // --- REALM 2: NEON NEXUS (Levels 6-10) ---
  {
    levelId: 6,
    title: "Level 6: Function Forge",
    subtitle: "Parameters, return values & function scope.",
    difficulty: "Easy+",
    tierName: "Apprentice",
    passingScore: 500,
    oneStarScore: 500,
    twoStarScore: 720,
    threeStarScore: 920,
    timeLimitMinutes: 12,
    mcqCount: 5,
    codeCount: 1,
    xpReward: 150,
    coinReward: 75,
    color: "#38bdf8",
    icon: "⚔️"
  },
  {
    levelId: 7,
    title: "Level 7: Array Outpost",
    subtitle: "Index access, push/pop & basic list traversal.",
    difficulty: "Easy+",
    tierName: "Apprentice",
    passingScore: 520,
    oneStarScore: 520,
    twoStarScore: 740,
    threeStarScore: 940,
    timeLimitMinutes: 12,
    mcqCount: 5,
    codeCount: 1,
    xpReward: 160,
    coinReward: 80,
    color: "#00e5ff",
    icon: "🔮"
  },
  {
    levelId: 8,
    title: "Level 8: String Sanctum",
    subtitle: "Concatenation, slicing & pattern matching.",
    difficulty: "Easy+",
    tierName: "Apprentice",
    passingScore: 540,
    oneStarScore: 540,
    twoStarScore: 760,
    threeStarScore: 960,
    timeLimitMinutes: 12,
    mcqCount: 5,
    codeCount: 1,
    xpReward: 170,
    coinReward: 85,
    color: "#818cf8",
    icon: "💎"
  },
  {
    levelId: 9,
    title: "Level 9: Object Orbital",
    subtitle: "Key-value dictionaries, maps & attributes.",
    difficulty: "Easy+",
    tierName: "Apprentice",
    passingScore: 560,
    oneStarScore: 560,
    twoStarScore: 780,
    threeStarScore: 980,
    timeLimitMinutes: 12,
    mcqCount: 5,
    codeCount: 1,
    xpReward: 180,
    coinReward: 90,
    color: "#a855f7",
    icon: "📜"
  },
  {
    levelId: 10,
    title: "Level 10: Neon Overseer",
    subtitle: "Boss Fight: Overcome the Cyber Guardian of Neon Nexus.",
    difficulty: "Apprentice Milestone",
    tierName: "Apprentice Boss",
    passingScore: 600,
    oneStarScore: 600,
    twoStarScore: 820,
    threeStarScore: 1020,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 300,
    coinReward: 150,
    bossName: "Neon Architect",
    color: "#c084fc",
    icon: "👑"
  },

  // --- REALM 3: ALGORITHM ARENA (Levels 11-15) ---
  {
    levelId: 11,
    title: "Level 11: Linear Search Line",
    subtitle: "Traversing lists & searching target values.",
    difficulty: "Medium",
    tierName: "Adept",
    passingScore: 600,
    oneStarScore: 600,
    twoStarScore: 800,
    threeStarScore: 1000,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 1,
    xpReward: 200,
    coinReward: 100,
    color: "#f43f5e",
    icon: "🎯"
  },
  {
    levelId: 12,
    title: "Level 12: Binary Search Spire",
    subtitle: "O(log N) division & sorted array lookups.",
    difficulty: "Medium",
    tierName: "Adept",
    passingScore: 620,
    oneStarScore: 620,
    twoStarScore: 820,
    threeStarScore: 1020,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 1,
    xpReward: 210,
    coinReward: 105,
    color: "#ec4899",
    icon: "⚡"
  },
  {
    levelId: 13,
    title: "Level 13: Sorting Stronghold",
    subtitle: "Bubble, selection & comparison algorithms.",
    difficulty: "Medium",
    tierName: "Adept",
    passingScore: 640,
    oneStarScore: 640,
    twoStarScore: 840,
    threeStarScore: 1040,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 1,
    xpReward: 220,
    coinReward: 110,
    color: "#d946ef",
    icon: "🛡️"
  },
  {
    levelId: 14,
    title: "Level 14: Two Pointers Pass",
    subtitle: "Pair finding, window bounds & converging pointers.",
    difficulty: "Medium",
    tierName: "Adept",
    passingScore: 660,
    oneStarScore: 660,
    twoStarScore: 860,
    threeStarScore: 1060,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 230,
    coinReward: 115,
    color: "#a855f7",
    icon: "⚔️"
  },
  {
    levelId: 15,
    title: "Level 15: Glitch Titan",
    subtitle: "Boss Fight: defeat the Algorithm Anomaly!",
    difficulty: "Adept Milestone",
    tierName: "Adept Boss",
    passingScore: 700,
    oneStarScore: 700,
    twoStarScore: 900,
    threeStarScore: 1100,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 400,
    coinReward: 200,
    bossName: "Glitch Titan",
    color: "#8b5cf6",
    icon: "🏆"
  },

  // --- REALM 4: DATA MATRIX (Levels 16-20) ---
  {
    levelId: 16,
    title: "Level 16: Stack Sanctuary",
    subtitle: "LIFO push/pop & balanced parenthesis checks.",
    difficulty: "Medium+",
    tierName: "Expert",
    passingScore: 700,
    oneStarScore: 700,
    twoStarScore: 900,
    threeStarScore: 1100,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 250,
    coinReward: 125,
    color: "#6366f1",
    icon: "📚"
  },
  {
    levelId: 17,
    title: "Level 17: Queue Quarters",
    subtitle: "FIFO enqueue/dequeue & buffering logic.",
    difficulty: "Medium+",
    tierName: "Expert",
    passingScore: 720,
    oneStarScore: 720,
    twoStarScore: 920,
    threeStarScore: 1120,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 260,
    coinReward: 130,
    color: "#3b82f6",
    icon: "🔄"
  },
  {
    levelId: 18,
    title: "Level 18: Hash Table Haven",
    subtitle: "O(1) lookups, collision resolution & maps.",
    difficulty: "Medium+",
    tierName: "Expert",
    passingScore: 740,
    oneStarScore: 740,
    twoStarScore: 940,
    threeStarScore: 1140,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 270,
    coinReward: 135,
    color: "#0284c7",
    icon: "🔑"
  },
  {
    levelId: 19,
    title: "Level 19: Recursion Realm",
    subtitle: "Base cases, call stack unwinding & recursive trees.",
    difficulty: "Medium+",
    tierName: "Expert",
    passingScore: 760,
    oneStarScore: 760,
    twoStarScore: 960,
    threeStarScore: 1160,
    timeLimitMinutes: 15,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 280,
    coinReward: 140,
    color: "#06b6d4",
    icon: "🌀"
  },
  {
    levelId: 20,
    title: "Level 20: Matrix Overlord",
    subtitle: "Boss Fight: Conquer the Data Matrix Core.",
    difficulty: "Expert Milestone",
    tierName: "Expert Boss",
    passingScore: 800,
    oneStarScore: 800,
    twoStarScore: 1000,
    threeStarScore: 1200,
    timeLimitMinutes: 18,
    mcqCount: 5,
    codeCount: 3,
    xpReward: 500,
    coinReward: 250,
    bossName: "Matrix Core Overlord",
    color: "#14b8a6",
    icon: "🔥"
  },

  // --- REALM 5: CYBER CORE (Levels 21-25) ---
  {
    levelId: 21,
    title: "Level 21: Sliding Window Sector",
    subtitle: "Subsegment sum optimization & dynamic bounds.",
    difficulty: "Hard",
    tierName: "Master",
    passingScore: 800,
    oneStarScore: 800,
    twoStarScore: 1000,
    threeStarScore: 1200,
    timeLimitMinutes: 18,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 300,
    coinReward: 150,
    color: "#10b981",
    icon: "⚡"
  },
  {
    levelId: 22,
    title: "Level 22: Binary Tree Temple",
    subtitle: "In-order, pre-order & post-order traversals.",
    difficulty: "Hard",
    tierName: "Master",
    passingScore: 820,
    oneStarScore: 820,
    twoStarScore: 1020,
    threeStarScore: 1220,
    timeLimitMinutes: 18,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 320,
    coinReward: 160,
    color: "#22c55e",
    icon: "🌲"
  },
  {
    levelId: 23,
    title: "Level 23: Graph Network",
    subtitle: "BFS & DFS graph traversal algorithms.",
    difficulty: "Hard",
    tierName: "Master",
    passingScore: 840,
    oneStarScore: 840,
    twoStarScore: 1040,
    threeStarScore: 1240,
    timeLimitMinutes: 18,
    mcqCount: 5,
    codeCount: 2,
    xpReward: 340,
    coinReward: 170,
    color: "#84cc16",
    icon: "🌐"
  },
  {
    levelId: 24,
    title: "Level 24: Dynamic Programming Peak",
    subtitle: "Memoization, tabulation & optimal substructure.",
    difficulty: "Hard",
    tierName: "Master",
    passingScore: 860,
    oneStarScore: 860,
    twoStarScore: 1060,
    threeStarScore: 1260,
    timeLimitMinutes: 18,
    mcqCount: 5,
    codeCount: 3,
    xpReward: 360,
    coinReward: 180,
    color: "#eab308",
    icon: "💎"
  },
  {
    levelId: 25,
    title: "Level 25: Shadow Reaper",
    subtitle: "Boss Fight: Defeat the Cyber Core Master.",
    difficulty: "Master Milestone",
    tierName: "Master Boss",
    passingScore: 900,
    oneStarScore: 900,
    twoStarScore: 1100,
    threeStarScore: 1300,
    timeLimitMinutes: 20,
    mcqCount: 5,
    codeCount: 3,
    xpReward: 600,
    coinReward: 300,
    bossName: "Shadow Reaper",
    color: "#f59e0b",
    icon: "👑"
  },

  // --- REALM 6: GRANDMASTER PEAK (Levels 26-30) ---
  {
    levelId: 26,
    title: "Level 26: Bit Manipulation Barrier",
    subtitle: "Bitwise AND, OR, XOR & shift masks.",
    difficulty: "Hard+",
    tierName: "Grandmaster",
    passingScore: 900,
    oneStarScore: 900,
    twoStarScore: 1100,
    threeStarScore: 1300,
    timeLimitMinutes: 20,
    mcqCount: 5,
    codeCount: 3,
    xpReward: 400,
    coinReward: 200,
    color: "#f97316",
    icon: "🔮"
  },
  {
    levelId: 27,
    title: "Level 27: Backtracking Bastion",
    subtitle: "Combinatorial generation, permutations & N-Queens.",
    difficulty: "Hard+",
    tierName: "Grandmaster",
    passingScore: 920,
    oneStarScore: 920,
    twoStarScore: 1120,
    threeStarScore: 1320,
    timeLimitMinutes: 20,
    mcqCount: 5,
    codeCount: 3,
    xpReward: 420,
    coinReward: 210,
    color: "#ef4444",
    icon: "⚔️"
  },
  {
    levelId: 28,
    title: "Level 28: System Design Stratum",
    subtitle: "Caching, concurrency, event loops & memory layout.",
    difficulty: "Hard+",
    tierName: "Grandmaster",
    passingScore: 940,
    oneStarScore: 940,
    twoStarScore: 1140,
    threeStarScore: 1340,
    timeLimitMinutes: 20,
    mcqCount: 5,
    codeCount: 3,
    xpReward: 440,
    coinReward: 220,
    color: "#dc2626",
    icon: "⚙️"
  },
  {
    levelId: 29,
    title: "Level 29: Optimization Abyss",
    subtitle: "Peak algorithmic complexity reduction & edge cases.",
    difficulty: "Hard+",
    tierName: "Grandmaster",
    passingScore: 960,
    oneStarScore: 960,
    twoStarScore: 1160,
    threeStarScore: 1360,
    timeLimitMinutes: 20,
    mcqCount: 5,
    codeCount: 3,
    xpReward: 460,
    coinReward: 230,
    color: "#b91c1c",
    icon: "⚡"
  },
  {
    levelId: 30,
    title: "Level 30: Coding King Apex",
    subtitle: "Final Campaign Boss: Claim the Grandmaster Crown!",
    difficulty: "Grandmaster Apex",
    tierName: "Coding King Boss",
    passingScore: 1000,
    oneStarScore: 1000,
    twoStarScore: 1200,
    threeStarScore: 1400,
    timeLimitMinutes: 20,
    mcqCount: 5,
    codeCount: 3,
    xpReward: 1000,
    coinReward: 500,
    bossName: "Apex Cyber Sovereign",
    color: "#ff2e88",
    icon: "🏆"
  }
];

export function getCampaignLevelConfig(levelId) {
  const id = Number(levelId);
  return CAMPAIGN_LEVELS.find((l) => l.levelId === id) || null;
}

// Builds the unique, validated, randomized question series for a specific campaign level and language.
// Never silently recycles questions from other levels when a level's pool is missing or exhausted.
export function buildCampaignLevelSeries(levelId, language = "javascript") {
  const config = getCampaignLevelConfig(levelId);
  const lang = String(language || "javascript").toLowerCase();

  if (!config) {
    const err = new Error(`Question pool unavailable: Level ${levelId} does not exist.`);
    err.code = "QUESTION_POOL_EXHAUSTED";
    throw err;
  }

  const levelQuestions = getLevelQuestions(config.levelId, lang, { strict: true, randomize: false });
  const seenIds = new Set();
  const seenPrompts = new Set();
  const validMcqs = [];
  const validCodes = [];

  for (const q of levelQuestions) {
    if (!q || seenIds.has(q.id)) continue;
    const promptKey = String(q.question || q.statement || "").trim().toLowerCase();
    if (promptKey && seenPrompts.has(promptKey)) continue;

    if (q.type === "mcq") {
      if (!validateMcq(q, lang)) continue;
      seenIds.add(q.id);
      if (promptKey) seenPrompts.add(promptKey);
      validMcqs.push(normalizeMcqOptions(stripAnswer(q, true)));
    } else if (q.type === "code") {
      seenIds.add(q.id);
      if (promptKey) seenPrompts.add(promptKey);
      validCodes.push(stripAnswer(q, true));
    }
  }

  if (validMcqs.length === 0 && validCodes.length === 0) {
    const err = new Error(
      `Question pool exhausted for Level ${config.levelId} (${lang.toUpperCase()}). No valid unique questions remain without recycling.`
    );
    err.code = "QUESTION_POOL_EXHAUSTED";
    throw err;
  }

  // Randomize MCQ order while keeping any boss/code challenge at the finale
  return [...shuffle(validMcqs), ...validCodes];
}
