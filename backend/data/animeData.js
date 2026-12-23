// Original Futuristic 3D Playable Character System & ELO Tier Definitions (Backend)

export const animeHeroes = [
  {
    id: "cyber-ninja",
    name: "Cyber Ninja",
    title: "Shadow Code Assassin",
    rank: "S-Class",
    level: 25,
    specialty: "High-Frequency Algorithms & Speed Typing",
    color: "#FF2E4C",
    glow: "#FF6B7A",
    accent: "#11131C",
    emoji: "🥷",
    modelPath: "/models/characters/cyber-ninja.glb",
    portrait: "/avatars/cyber-ninja.png",
    stats: { speed: 98, power: 88, defense: 74, intellect: 90 },
    passive: "Overclock: +15% damage bonus on answers under 3.5 seconds.",
    ability: "Time Dilation: Adds +3 seconds bonus time to the match clock.",
    ultimate: "Crimson Slash: Next correct answer deals 1.5x critical damage.",
    shortDescription: "Black and red futuristic shinobi built for blistering speed and precision strikes.",
    description: "A black and red futuristic cyber ninja from Neo-Tokyo who executes lethal algorithms faster than neural synapses can fire.",
    dialogue: {
      matchStart: "Let's see how fast you really code.",
      correct: "Clean cut.",
      wrong: "Tch, just a minor glitch.",
      combo: "Now we're moving at lightspeed!",
      crit: "CRIMSON OVERDRIVE!",
      lowHp: "Armor redlining... push beyond limits!",
      enemyLowHp: "One strike left.",
      victory: "Another duel. Another flawless execution.",
      defeat: "Defeated... returning to the shadows to refactor."
    }
  },
  {
    id: "tech-soldier",
    name: "Tech Soldier",
    title: "Tactical Vanguard",
    rank: "A-Class",
    level: 24,
    specialty: "System Architecture & Defensive Logic",
    color: "#2563EB",
    glow: "#60A5FA",
    accent: "#0F172A",
    emoji: "🛡️",
    modelPath: "/models/characters/tech-soldier.glb",
    portrait: "/avatars/tech-soldier.png",
    stats: { speed: 84, power: 90, defense: 96, intellect: 86 },
    passive: "Tactical Plating: Reduces self-damage from wrong answers.",
    ability: "Pulse Shield: Reinforces defensive stance on streak answers.",
    ultimate: "Cobalt Strike: Fires a high-impact precision counterattack.",
    shortDescription: "Black and blue futuristic armour engineered for unyielding frontline combat.",
    description: "An armored black and blue esports vanguard equipped with holographic visor optics and kinetic tactical plating.",
    dialogue: {
      matchStart: "Tactical systems online. Engaging target.",
      correct: "Direct hit confirmed.",
      wrong: "Minor breach. Holding the line.",
      combo: "Momentum locked on target!",
      crit: "COBALT BREACH!",
      lowHp: "Shields critical! Re-routing power!",
      enemyLowHp: "Enemy armor failing!",
      victory: "Mission accomplished. Arena secured.",
      defeat: "Suit offline... requesting tactical reboot."
    }
  },
  {
    id: "hacker-girl",
    name: "Hacker Girl",
    title: "Neon Netrunner",
    rank: "S-Class",
    level: 28,
    specialty: "Encryption, Cybersecurity & Clever Exploits",
    color: "#A855F7",
    glow: "#D8B4FE",
    accent: "#1E1033",
    emoji: "💻",
    modelPath: "/models/characters/hacker-girl.glb",
    portrait: "/avatars/hacker-girl.png",
    stats: { speed: 92, power: 86, defense: 76, intellect: 98 },
    passive: "Shadow Mask: Cuts through tricky edge cases with ease.",
    ability: "Decrypt: Eliminates noise from complex prompts.",
    ultimate: "Violet Override: Unleashes a dazzling cyberpunk surge.",
    shortDescription: "Purple cyberpunk netrunner blending rapid coding reflexes with digital flair.",
    description: "A brilliant purple cyberpunk hacker armed with neural headphones, stealth scripts, and unstoppable combo instincts.",
    dialogue: {
      matchStart: "You can't patch what you can't see.",
      correct: "Clean extraction!",
      wrong: "Ugh, bad syntax packet.",
      combo: "Firewall shattered — keep rolling!",
      crit: "SYSTEM OVERRIDE!",
      lowHp: "Packets dropping... boosting signal!",
      enemyLowHp: "Your defense is wide open.",
      victory: "Root access granted. GG!",
      defeat: "Disconnected... rerouting through dark node."
    }
  },
  {
    id: "samurai",
    name: "Samurai",
    title: "Ronin of the Core",
    rank: "S-Class",
    level: 27,
    specialty: "Low-Level Systems & C++ Mastery",
    color: "#DC2626",
    glow: "#F59E0B",
    accent: "#1C0B0E",
    emoji: "⚔️",
    modelPath: "/models/characters/samurai.glb",
    portrait: "/avatars/samurai.png",
    stats: { speed: 86, power: 97, defense: 88, intellect: 87 },
    passive: "Iron Discipline: Steady accuracy under match pressure.",
    ability: "Blade Focus: Sharpens strike timing on consecutive answers.",
    ultimate: "Twin Katana Fury: Delivers a devastating crimson finisher.",
    shortDescription: "Red and black futuristic samurai wielding twin cyber blades with lethal poise.",
    description: "A disciplined red and black cyber-samurai who fuses ancient swordsmanship with razor-sharp systems engineering.",
    dialogue: {
      matchStart: "Draw your logic. Show your honor.",
      correct: "A decisive strike.",
      wrong: "My stance faltered.",
      combo: "The blade sings with momentum!",
      crit: "IRON EXECUTION!",
      lowHp: "Blood and circuits — fight to the end!",
      enemyLowHp: "Your guard breaks.",
      victory: "Victory belongs to disciplined code.",
      defeat: "A worthy duel... I yield for now."
    }
  },
  {
    id: "ai-warrior",
    name: "AI Warrior",
    title: "Quantum Automaton",
    rank: "S-Class",
    level: 30,
    specialty: "Data Structures, Graphs & Optimization",
    color: "#00E5FF",
    glow: "#A5F3FC",
    accent: "#0B2430",
    emoji: "🤖",
    modelPath: "/models/characters/ai-warrior.glb",
    portrait: "/avatars/ai-warrior.png",
    stats: { speed: 91, power: 89, defense: 91, intellect: 99 },
    passive: "Predictive Matrix: Evaluates optimal complexity effortlessly.",
    ability: "Logic Barrier: Stabilizes defenses during counterattacks.",
    ultimate: "Cyan Singularity: Precision beam surge across the arena.",
    shortDescription: "White and cyan robotic armour engineered for pure algorithmic precision.",
    description: "A sleek white and cyan synthetic warrior whose neural core calculates thousands of solution paths every millisecond.",
    dialogue: {
      matchStart: "Simulating 10,000 outcomes. Battle initialized.",
      correct: "Optimal solution verified.",
      wrong: "Unexpected variance detected.",
      combo: "Convergence efficiency increasing!",
      crit: "SINGULARITY EVENT!",
      lowHp: "Hull integrity low. Recalibrating!",
      enemyLowHp: "Defeat probability: 99.4%.",
      victory: "Checkmate. A mathematically clean win.",
      defeat: "Anomaly logged... retraining weights."
    }
  },
  {
    id: "dragon-knight",
    name: "Dragon Knight",
    title: "Azure Sovereign",
    rank: "S-Class",
    level: 29,
    specialty: "Dynamic Programming & Grandmaster Strategy",
    color: "#F59E0B",
    glow: "#60A5FA",
    accent: "#0D1B3E",
    emoji: "👑",
    modelPath: "/models/characters/dragon-knight.glb",
    portrait: "/avatars/dragon-knight.png",
    stats: { speed: 85, power: 95, defense: 94, intellect: 94 },
    passive: "Royal Aegis: Commands steady poise in championship rounds.",
    ability: "Dragon Crest: Ignites golden energy on combo strikes.",
    ultimate: "Azure Ascension: Unleashes sovereign power across the stage.",
    shortDescription: "Blue and gold futuristic knight armour crowned with a flowing battle cape.",
    description: "A regal blue and gold futuristic dragon knight who commands both fierce offense and impenetrable algorithmic defense.",
    dialogue: {
      matchStart: "Kneel before the Azure Crest.",
      correct: "For the crown!",
      wrong: "A glancing blow on golden steel.",
      combo: "The dragon awakens!",
      crit: "SOVEREIGN FLARE!",
      lowHp: "A knight never yields!",
      enemyLowHp: "The duel is decided!",
      victory: "Glory won through mastery.",
      defeat: "My crest dims... until our rematch."
    }
  }
];

// Backward compatibility alias map so existing MongoDB user records continue working seamlessly
const heroAliasMap = {
  // Previous cyberpunk roster
  kairo: "cyber-ninja",
  nyx: "hacker-girl",
  raizen: "samurai",
  astra: "ai-warrior",
  viper: "tech-soldier",
  oracle: "dragon-knight",
  glitch: "hacker-girl",
  // Legacy anime roster
  naruto: "cyber-ninja",
  sasuke: "hacker-girl",
  goku: "samurai",
  luffy: "tech-soldier",
  zoro: "samurai",
  gojo: "ai-warrior",
  light: "hacker-girl",
  killua: "cyber-ninja",
  saitama: "dragon-knight",
  // Friendly spacing/underscore aliases
  cyber_ninja: "cyber-ninja",
  tech_soldier: "tech-soldier",
  hacker_girl: "hacker-girl",
  ai_warrior: "ai-warrior",
  dragon_knight: "dragon-knight"
};

export function resolveHeroId(id) {
  if (!id || typeof id !== "string") return animeHeroes[0].id;
  const key = id.trim().toLowerCase();
  const mapped = heroAliasMap[key] || key;
  return animeHeroes.some((h) => h.id === mapped) ? mapped : animeHeroes[0].id;
}

export function getHeroById(id) {
  if (!id || typeof id !== "string") return animeHeroes[0];
  const targetId = resolveHeroId(id);
  return animeHeroes.find((h) => h.id === targetId) || animeHeroes[0];
}

export const eloTiers = [
  { name: "Silver", min: 0 },
  { name: "Gold", min: 1200 },
  { name: "Platinum", min: 1600 },
  { name: "Diamond", min: 2000 },
  { name: "Master", min: 2400 },
  { name: "Grandmaster", min: 2800 },
  { name: "Legend", min: 3200 },
  { name: "Coding King", min: 3600 }
];

export function getTierForElo(elo) {
  let tier = eloTiers[0];
  for (const t of eloTiers) {
    if (elo >= t.min) tier = t;
  }
  return tier;
}

export function getNextTierProgress(elo) {
  const idx = eloTiers.findIndex((t) => elo < t.min);
  if (idx === -1) return 1;
  const prev = eloTiers[idx - 1]?.min ?? 0;
  const next = eloTiers[idx].min;
  return (elo - prev) / (next - prev);
}
