import { useState } from "react";
import { animeHeroes, getHeroById } from "../data/animeData.js";
import { updateSelectedCharacter } from "../api.js";
import { CHARACTER_ANIMATIONS, EXPECTED_GLB_ASSETS } from "../three/characterAssets.js";
import Character3DViewer from "./Character3DViewer.jsx";
import audioManager from "../services/audioManager.js";

const ANIM_LABELS = {
  idle: "Idle",
  run: "Run",
  attack: "Attack",
  hit: "Hit",
  victory: "Victory",
  defeat: "Defeat"
};

export default function CharacterSelectModal({ profile, onClose, onCharacterSaved }) {
  const initialHero = getHeroById(profile?.heroId || "cyber-ninja");
  const [selectedId, setSelectedId] = useState(initialHero.id);
  const [previewAnim, setPreviewAnim] = useState("idle");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showAssetsInfo, setShowAssetsInfo] = useState(false);

  const selectedHero = getHeroById(selectedId);
  const unlockedList = Array.isArray(profile?.unlockedHeroes) ? profile.unlockedHeroes : null;
  const isHeroUnlocked = (id) => {
    if (!unlockedList) return true; // All 6 unlocked when no lock list is configured on account
    return unlockedList.includes(id);
  };
  const selectedUnlocked = isHeroUnlocked(selectedHero.id);
  const isCurrentActive = getHeroById(profile?.heroId).id === selectedHero.id;

  async function handleConfirmSelection() {
    if (!selectedUnlocked || saving) return;
    setError("");
    setSuccess("");
    audioManager.playClick();

    // Guest users update local state only
    if (!profile || profile.isGuest) {
      onCharacterSaved?.({ ...(profile || {}), heroId: selectedHero.id });
      setSuccess(`${selectedHero.name} equipped for this guest session!`);
      setTimeout(() => onClose?.(), 650);
      return;
    }

    setSaving(true);
    try {
      const res = await updateSelectedCharacter(selectedHero.id);
      if (res?.user) {
        onCharacterSaved?.(res.user);
      } else {
        onCharacterSaved?.({ ...profile, heroId: selectedHero.id });
      }
      setSuccess(`${selectedHero.name} saved to your account!`);
      setPreviewAnim("victory");
      setTimeout(() => onClose?.(), 850);
    } catch (err) {
      setError(err.message || "Failed to save character selection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay char-select-overlay" style={{ zIndex: 1200 }}>
      <div
        className="char-select-modal glass-panel"
        style={{ "--char-color": selectedHero.color, "--char-glow": selectedHero.glow }}
      >
        <button className="hint-close char-select-close" onClick={onClose} aria-label="Close character selection">
          ✕
        </button>

        <div className="char-select-header">
          <div>
            <span className="char-select-kicker">CODING BATTLE ARENA · 3D ROSTER</span>
            <h2 className="char-select-title">Choose Your 3D Fighter</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost char-assets-toggle"
            onClick={() => setShowAssetsInfo((v) => !v)}
          >
            📦 3D GLB Paths
          </button>
        </div>

        {showAssetsInfo && (
          <div className="char-assets-drawer">
            <strong>Optional External GLB/GLTF Drop-In Locations</strong>
            <p>
              Real articulated Three.js 3D rigs with all 6 animations are active immediately. To swap in sculpted
              Blender/Mixamo GLB models, drop them in <code>frontend/public/models/characters/</code> and enable them
              in <code>manifest.json</code>:
            </p>
            <div className="char-assets-grid">
              {EXPECTED_GLB_ASSETS.map((a) => (
                <span key={a.id}>
                  <strong>{a.name}:</strong> <code>{a.path}</code>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="char-select-body">
          {/* Left: Interactive 3D Viewport + Animation Controls */}
          <div className="char-select-stage-col">
            <div className="char-select-stage-frame">
              <Character3DViewer
                characterId={selectedHero.id}
                animation={previewAnim}
                height={340}
                interactive={true}
                autoRotate={previewAnim === "idle"}
                showPedestal={true}
              />
            </div>

            <div className="char-anim-bar" role="group" aria-label="Preview character animation">
              {CHARACTER_ANIMATIONS.map((anim) => (
                <button
                  key={anim}
                  type="button"
                  className={`char-anim-btn ${previewAnim === anim ? "active" : ""}`}
                  onClick={() => {
                    audioManager.playClick();
                    setPreviewAnim(anim);
                  }}
                >
                  {ANIM_LABELS[anim]}
                </button>
              ))}
            </div>
          </div>

          {/* Right: 6-Character Roster + Details */}
          <div className="char-select-info-col">
            <div className="char-roster-grid">
              {animeHeroes.map((hero) => {
                const isSelected = hero.id === selectedHero.id;
                const unlocked = isHeroUnlocked(hero.id);
                const equipped = getHeroById(profile?.heroId).id === hero.id;
                return (
                  <button
                    key={hero.id}
                    type="button"
                    className={`char-roster-card ${isSelected ? "selected" : ""} ${!unlocked ? "locked" : ""}`}
                    style={{ "--hero-color": hero.color, "--hero-glow": hero.glow }}
                    onClick={() => {
                      audioManager.playClick();
                      setSelectedId(hero.id);
                      setPreviewAnim("idle");
                      setError("");
                      setSuccess("");
                    }}
                  >
                    <span className="char-roster-emoji">{unlocked ? hero.emoji : "🔒"}</span>
                    <span className="char-roster-name">{hero.name}</span>
                    {equipped && <span className="char-roster-badge">EQUIPPED</span>}
                    {!unlocked && <span className="char-roster-badge locked">LOCKED</span>}
                  </button>
                );
              })}
            </div>

            <div className="char-detail-card">
              <div className="char-detail-top">
                <div>
                  <h3 style={{ color: selectedHero.color }}>{selectedHero.name}</h3>
                  <span className="char-detail-role">{selectedHero.title} · {selectedHero.rank}</span>
                </div>
                <span className={`char-unlock-pill ${selectedUnlocked ? "open" : "locked"}`}>
                  {selectedUnlocked ? "✓ UNLOCKED" : "🔒 LOCKED"}
                </span>
              </div>

              <p className="char-detail-desc">{selectedHero.shortDescription}</p>

              <div className="char-stats-grid">
                {Object.entries(selectedHero.stats).map(([k, v]) => (
                  <div key={k} className="char-stat-item">
                    <div className="char-stat-label">
                      <span>{k.toUpperCase()}</span>
                      <span>{v}</span>
                    </div>
                    <div className="char-stat-track">
                      <div className="char-stat-fill" style={{ width: `${v}%`, background: selectedHero.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {error && <div className="auth-error">{error}</div>}
            {success && <div className="auth-success">{success}</div>}

            <div className="char-select-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-start char-confirm-btn"
                onClick={handleConfirmSelection}
                disabled={!selectedUnlocked || saving}
                style={{ background: `linear-gradient(90deg, ${selectedHero.color}, var(--neon-cyan))` }}
              >
                {saving
                  ? "SAVING…"
                  : isCurrentActive
                  ? `✓ ${selectedHero.name.toUpperCase()} SELECTED`
                  : `⚔️ SELECT ${selectedHero.name.toUpperCase()}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
