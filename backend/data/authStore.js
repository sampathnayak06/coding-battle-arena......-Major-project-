import crypto from "crypto";
import { customAlphabet } from "nanoid";
import { mockUsers } from "./mockUsers.js";
import { User } from "../models/User.js";
import { Match } from "../models/Match.js";
import { VerificationCode } from "../models/VerificationCode.js";
import { sendVerificationCodeEmail, isGmailConfigured } from "../services/emailService.js";

const nanoid = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 24);

export function hashPassword(password) {
  const val = typeof password === "string" ? password.trim() : String(password || "");
  return crypto.createHash("sha256").update(val).digest("hex");
}

const MOCK_USER_IDS = ["u1", "u2", "u3", "u4", "u5", "u6", "u7"];

export async function seedInitialUsers() {
  try {
    // Automatically purge legacy mock/fake users from MongoDB
    const deletedUsers = await User.deleteMany({
      $or: [
        { id: { $in: MOCK_USER_IDS } },
        { email: /@arena\.dev$/i },
        { username: { $in: ["ShadowByte", "NullPointer_Kun", "RecursionQueen", "You", "SegFaultSaitama", "PirateStack", "GreenSwordAlgo"] } }
      ]
    });
    await Match.deleteMany({ matchId: /^m_u\d+_init$/ });
    if (deletedUsers.deletedCount > 0) {
      console.log(`🧹 Purged ${deletedUsers.deletedCount} legacy mock users from MongoDB.`);
    }
    console.log("✅ Database initialized with real player rankings only.");
  } catch (error) {
    console.error("❌ Error initializing user database:", error.message || error);
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function findUserByUsername(username) {
  if (!username || typeof username !== "string") return null;
  const clean = username.trim();
  return await User.findOne({ username: { $regex: new RegExp(`^${escapeRegex(clean)}$`, "i") } }).lean();
}

export async function findUserByEmail(email) {
  if (!email || typeof email !== "string") return null;
  const clean = email.trim().toLowerCase();
  return await User.findOne({ email: clean }).lean();
}

export async function findUserByGoogleId(googleId) {
  if (!googleId || typeof googleId !== "string") return null;
  return await User.findOne({ googleId: googleId.trim() }).lean();
}

async function generateUniqueUsername(rawName, email) {
  const baseFromName = String(rawName || "")
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 18);
  const baseFromEmail = String(email || "")
    .split("@")[0]
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 18);
  const base = (baseFromName.length >= 3 ? baseFromName : baseFromEmail.length >= 3 ? baseFromEmail : "Coder");

  if (!(await findUserByUsername(base))) return base;

  for (let i = 0; i < 15; i++) {
    const suffix = crypto.randomInt(100, 9999).toString();
    const candidate = `${base.slice(0, 14)}_${suffix}`;
    if (!(await findUserByUsername(candidate))) return candidate;
  }

  return `Coder_${nanoid(6)}`;
}

/**
 * Finds an existing user by Google ID or email (safely linking the Google ID
 * without overwriting stats/ELO/XP/coins/progress), or creates a new Google-authenticated
 * user without ever storing a password.
 */
export async function findOrCreateGoogleUser({ googleId, email, name = "", heroId = "kairo" }) {
  const cleanGoogleId = String(googleId || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();

  if (!cleanGoogleId || !cleanEmail) {
    throw new Error("Verified Google ID and email are required.");
  }

  // 1. Check if already linked by googleId
  const existingByGoogle = await User.findOne({ googleId: cleanGoogleId });
  if (existingByGoogle) {
    return {
      user: existingByGoogle.toObject(),
      isNewUser: false,
      linkedExistingAccount: false
    };
  }

  // 2. Check if an account with the same email already exists — link safely
  const existingByEmail = await User.findOne({ email: cleanEmail });
  if (existingByEmail) {
    if (existingByEmail.googleId && existingByEmail.googleId !== cleanGoogleId) {
      throw new Error("This email is already linked to a different Google account.");
    }
    existingByEmail.googleId = cleanGoogleId;
    existingByEmail.authProvider = existingByEmail.passwordHash ? "local+google" : "google";
    await existingByEmail.save();
    return {
      user: existingByEmail.toObject(),
      isNewUser: false,
      linkedExistingAccount: true
    };
  }

  // 3. Create brand-new user account (never store a Google password)
  const username = await generateUniqueUsername(name, cleanEmail);
  const id = `u_${nanoid(8)}`;
  const userDoc = new User({
    id,
    username,
    email: cleanEmail,
    passwordHash: "",
    googleId: cleanGoogleId,
    authProvider: "google",
    heroId: heroId || "kairo",
    elo: 1000,
    coins: 200,
    xp: 0,
    level: 1,
    wins: 0,
    losses: 0,
    winStreak: 0,
    achievements: ["First Step"],
    badges: ["Newbie Coder"],
    tokens: []
  });

  try {
    await userDoc.save();
    return {
      user: userDoc.toObject(),
      isNewUser: true,
      linkedExistingAccount: false
    };
  } catch (err) {
    // Handle concurrent sign-in race cleanly (duplicate key error 11000)
    if (err && err.code === 11000) {
      const recovered =
        (await User.findOne({ googleId: cleanGoogleId }).lean()) ||
        (await User.findOne({ email: cleanEmail }).lean());
      if (recovered) {
        return {
          user: recovered,
          isNewUser: false,
          linkedExistingAccount: false
        };
      }
    }
    throw err;
  }
}

export async function findUserById(userId) {
  if (!userId || typeof userId !== "string") return null;
  return await User.findOne({ id: userId }).lean();
}

export async function createUser({ username, email, password, heroId }) {
  const id = `u_${nanoid(8)}`;
  const cleanUsername = String(username || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const passwordHash = hashPassword(password);

  const userDoc = new User({
    id,
    username: cleanUsername,
    email: cleanEmail,
    passwordHash,
    heroId: heroId || "naruto",
    elo: 1000,
    coins: 200,
    xp: 0,
    level: 1,
    wins: 0,
    losses: 0,
    winStreak: 0,
    achievements: ["First Step"],
    badges: ["Newbie Coder"],
    tokens: []
  });

  await userDoc.save();
  return userDoc.toObject();
}

export async function createSession(userId) {
  const token = nanoid(24);
  await User.updateOne({ id: userId }, { $push: { tokens: token } });
  return token;
}

export async function getUserByToken(token) {
  if (!token || typeof token !== "string") return null;
  return await User.findOne({ tokens: token }).lean();
}

export function publicUser(user) {
  if (!user) return null;
  const { passwordHash, tokens, googleId, _id, __v, ...safe } = user;
  return {
    ...safe,
    hasPassword: Boolean(passwordHash),
    googleLinked: Boolean(googleId)
  };
}

export function maskEmail(email) {
  if (!email || typeof email !== "string") return "";
  const [local, domain] = email.trim().toLowerCase().split("@");
  if (!domain) return email;
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export async function createAndSendVerificationCode({ email, type, username = "" }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanEmail) throw new Error("Email is required for verification code.");

  // Generate 6-digit cryptographic numeric code
  const code = crypto.randomInt(100000, 999999).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes TTL

  // Delete previous pending codes for this email and type
  await VerificationCode.deleteMany({ email: cleanEmail, type });

  // Store new code in MongoDB
  await VerificationCode.create({
    email: cleanEmail,
    code,
    type,
    expiresAt
  });

  // Dispatch email via Google Mail (Gmail SMTP)
  const mailResult = await sendVerificationCodeEmail({
    to: cleanEmail,
    code,
    type,
    username
  });

  return {
    success: true,
    maskedEmail: maskEmail(cleanEmail),
    devMode: mailResult.devMode,
    devCode: mailResult.devMode ? code : undefined,
    message: `Verification code sent to ${maskEmail(cleanEmail)}`
  };
}

export async function verifyAndConsumeCode({ email, code, type }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanCode = String(code || "").trim();

  if (!cleanEmail || !cleanCode) {
    throw new Error("Email and verification code are required.");
  }

  const record = await VerificationCode.findOne({ email: cleanEmail, type }).sort({ createdAt: -1 });
  if (!record) {
    throw new Error("No active verification code found for this email. Please request a new code.");
  }

  if (new Date() > record.expiresAt) {
    await VerificationCode.deleteOne({ _id: record._id });
    throw new Error("Verification code has expired. Please request a new code.");
  }

  if (record.code !== cleanCode) {
    throw new Error("Invalid verification code. Please check your inbox and try again.");
  }

  // Code verified! Remove it so it cannot be reused (one-time use)
  await VerificationCode.deleteOne({ _id: record._id });
  return true;
}

export async function resetUserPassword(identifier, newPassword, code) {
  if (!identifier || typeof identifier !== "string") {
    throw new Error("Username or email is required");
  }
  const clean = identifier.trim();
  if (!newPassword || typeof newPassword !== "string" || newPassword.trim().length < 4) {
    throw new Error("New password must be at least 4 characters");
  }

  const user = await User.findOne({
    $or: [
      { username: { $regex: new RegExp(`^${escapeRegex(clean)}$`, "i") } },
      { email: clean.toLowerCase() }
    ]
  });

  if (!user) {
    throw new Error("No account found with that username or email");
  }

  // If code is provided, verify it against the user's registered email
  if (code) {
    await verifyAndConsumeCode({ email: user.email, code, type: "reset_password" });
  }

  user.passwordHash = hashPassword(newPassword.trim());
  user.authProvider = user.googleId ? "local+google" : "local";
  user.tokens = [];
  await user.save();
  return user.toObject();
}

export async function getLiveLeaderboard(getTierForElo) {
  const users = await User.find({
    id: { $nin: MOCK_USER_IDS },
    email: { $not: /@arena\.dev$/i },
    username: { $nin: ["ShadowByte", "NullPointer_Kun", "RecursionQueen", "You", "SegFaultSaitama", "PirateStack", "GreenSwordAlgo"] }
  })
    .sort({ elo: -1 })
    .limit(100)
    .lean();

  return users.map((u, i) => ({
    rank: i + 1,
    ...publicUser(u),
    tier: getTierForElo(u.elo).name
  }));
}

export async function getLiveProfile(userId, getTierForElo) {
  let user = userId ? await User.findOne({ id: userId }).lean() : null;
  if (!user) {
    user = await User.findOne().lean();
  }
  if (!user) {
    return {
      id: "u_default",
      username: "Player",
      heroId: "naruto",
      elo: 1000,
      coins: 200,
      xp: 0,
      level: 1,
      wins: 0,
      losses: 0,
      tier: "Bronze",
      matchHistory: []
    };
  }

  // Retrieve user match history dynamically from Match collection
  const rawMatches = await Match.find({ "players.userId": user.id })
    .sort({ timestamp: -1 })
    .limit(30)
    .lean();

  const formattedHistory = rawMatches.map((m) => {
    const p = m.players.find((player) => player.userId === user.id) || m.players[0] || {};
    return {
      id: m.matchId,
      timestamp: m.timestamp ? new Date(m.timestamp).toISOString() : new Date().toISOString(),
      mode: m.mode || "1v1 Battle Arena",
      platform: m.platform || "desktop",
      language: (m.language || "JAVASCRIPT").toUpperCase(),
      levelName: m.levelName || "Level 1: Novice",
      result: p.won ? "VICTORY" : "DEFEAT",
      accuracy: typeof p.accuracy === "number" ? p.accuracy : m.accuracy || 0,
      questionsCleared: p.questionsCleared || m.questionsCleared || 0,
      totalQuestions: p.totalQuestions || m.totalQuestions || 14,
      skippedCount: typeof p.skippedCount === "number" ? p.skippedCount : m.skippedCount || 0,
      skippedQuestionIds: p.skippedQuestionIds || m.skippedQuestionIds || [],
      participationScore: typeof p.participationScore === "number" ? p.participationScore : m.participationScore || 0,
      questionHistory: m.questionHistory || [],
      eloDelta: p.eloDelta || m.eloDelta || 0,
      coinsEarned: p.coinsEarned || m.coinsEarned || 0,
      xpEarned: p.xpEarned || m.xpEarned || 0
    };
  });

  return {
    ...publicUser(user),
    tier: getTierForElo(user.elo).name,
    matchHistory: formattedHistory,
    skills: user.skills || {
      arrays: 92,
      dynamicProgramming: 78,
      graphs: 61,
      strings: 88,
      trees: 74
    },
    badges: user.badges || ["First Blood", "5-Win Streak", "AI Slayer"]
  };
}

/**
 * Idempotent match completion recording into MongoDB.
 * Prevents duplicate rewards if called multiple times for the same matchId.
 */
export async function recordMatchResult({
  matchId,
  userId,
  won,
  accuracy = 0,
  eloDelta = 0,
  coinsEarned = 0,
  xpEarned = 0,
  mode = "AI Practice",
  platform = "desktop",
  language = "HTML",
  levelName = "Level 1: Novice",
  questionsCleared = 0,
  totalQuestions = 14,
  skippedCount = 0,
  skippedQuestionIds = [],
  participationScore = 0,
  questionHistory = [],
  allPlayers = []
}) {
  if (!userId) return null;

  // 1. Idempotency Check: Prevent duplicate rewards for the same matchId
  if (matchId) {
    const existingMatch = await Match.findOne({ matchId }).lean();
    if (existingMatch) {
      console.log(`[authStore] Match ${matchId} already recorded in MongoDB. Skipping duplicate reward.`);
      const currentUser = await User.findOne({ id: userId }).lean();
      return publicUser(currentUser);
    }
  }

  // 2. Fetch User & Compute Updated Stats
  const user = await User.findOne({ id: userId });
  if (!user) return null;

  const newElo = Math.max(0, user.elo + eloDelta);
  const newCoins = user.coins + coinsEarned;
  const newXp = (user.xp || 0) + xpEarned;
  const newLevel = Math.floor(newXp / 500) + 1;
  const newWins = won ? user.wins + 1 : user.wins;
  const newLosses = won ? user.losses : user.losses + 1;
  const newStreak = won ? (user.winStreak || 0) + 1 : 0;

  // 3. Atomically Update User in MongoDB
  user.elo = newElo;
  user.coins = newCoins;
  user.xp = newXp;
  user.level = newLevel;
  user.wins = newWins;
  user.losses = newLosses;
  user.winStreak = newStreak;

  await user.save();

  // 4. Create and Save Match Record in MongoDB
  const finalMatchId = matchId || `m_${nanoid(12)}`;
  const matchPlayers = allPlayers.length > 0
    ? allPlayers.map((p) => ({
      userId: p.userId || p.id,
      username: p.username || "Guest",
      heroId: p.heroId || "naruto",
      isAI: !!p.isAI,
      questionsCleared: p.questionsCleared || 0,
      totalQuestions: totalQuestions,
      accuracy: p.accuracy || 0,
      hp: p.hp || 0,
      won: p.won || false,
      skippedCount: p.skippedCount || 0,
      skippedQuestionIds: Array.isArray(p.skippedQuestionIds) ? p.skippedQuestionIds : [],
      participationScore: p.participationScore || 0,
      eloDelta: p.eloDelta || 0,
      coinsEarned: p.coinsEarned || 0,
      xpEarned: p.xpEarned || 0
    }))
    : [
      {
        userId: user.id,
        username: user.username,
        heroId: user.heroId,
        isAI: false,
        questionsCleared,
        totalQuestions,
        accuracy,
        hp: 100,
        won,
        skippedCount,
        skippedQuestionIds: Array.isArray(skippedQuestionIds) ? skippedQuestionIds : [],
        participationScore,
        eloDelta,
        coinsEarned,
        xpEarned
      }
    ];

  const matchDoc = new Match({
    matchId: finalMatchId,
    mode,
    platform: platform || "desktop",
    language: String(language).toUpperCase(),
    difficulty: 1,
    levelName: levelName || "Level 1: Novice",
    players: matchPlayers,
    winnerId: won ? user.id : undefined,
    questionsCleared,
    totalQuestions,
    skippedCount,
    skippedQuestionIds: Array.isArray(skippedQuestionIds) ? skippedQuestionIds : [],
    participationScore,
    questionHistory: Array.isArray(questionHistory) ? questionHistory : [],
    accuracy,
    eloDelta,
    coinsEarned,
    xpEarned,
    timestamp: new Date()
  });

  await matchDoc.save();

  return publicUser(user.toObject());
}
