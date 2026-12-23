import { Router } from "express";
import { getLiveProfile, publicUser } from "../data/authStore.js";
import { getTierForElo, animeHeroes, resolveHeroId, getHeroById } from "../data/animeData.js";
import { requireAuth } from "./auth.js";
import { User } from "../models/User.js";

const router = Router();

// PUT /api/profile/character — Save the authenticated player's selected 3D character
router.put("/character", requireAuth, async (req, res) => {
  try {
    const rawHeroId = typeof req.body.heroId === "string" ? req.body.heroId.trim() : "";
    if (!rawHeroId) {
      return res.status(400).json({ error: "Character ID (heroId) is required." });
    }

    const resolvedId = resolveHeroId(rawHeroId);
    const hero = animeHeroes.find((h) => h.id === resolvedId);
    if (!hero) {
      return res.status(400).json({ error: "Invalid character selection." });
    }

    const updated = await User.findOneAndUpdate(
      { id: req.user.id },
      { $set: { heroId: resolvedId } },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: "User account not found." });
    }

    // Sync updated character across all connected devices for this account
    if (globalThis.__io) {
      globalThis.__io.to(`user:${req.user.id}`).emit("user:dataUpdated", {
        userId: req.user.id,
        heroId: resolvedId
      });
    }

    res.json({
      success: true,
      heroId: resolvedId,
      hero,
      user: publicUser(updated)
    });
  } catch (err) {
    console.error("[profile/character] error:", err);
    res.status(500).json({ error: err.message || "Failed to save character selection." });
  }
});

router.get("/:userId?", async (req, res) => {
  try {
    const profile = await getLiveProfile(req.params.userId, getTierForElo);
    const hero = getHeroById(profile?.heroId);
    res.json({ profile, hero });
  } catch (err) {
    console.error("[profile] error:", err);
    res.status(500).json({ error: err.message || "Failed to fetch profile" });
  }
});

export default router;
