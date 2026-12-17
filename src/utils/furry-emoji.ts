/**
 * Furry emoji helpers.
 *
 * These are a curated subset of volpeon's freely-shared emoji packs
 * (CC-BY-NC-SA-4.0), self-hosted under /emojis. Volpeon's site forbids
 * hotlinking individual emojis, so we keep a small selection locally.
 *
 * Packs: neofox, gphn, drgn, at https://volpeon.ink/emojis/
 *
 * Emojis are picked by emoji stem (e.g. "happy", "notice"). Each call tries
 * to randomize across as many packs as possible, and falls back to a pack
 * that actually ships that stem. If no pack has the stem at all, it uses a
 * safe default ("happy") that every pack carries.
 */

export type EmojiPack = "neofox" | "gphn" | "drgn";

const PACKS: EmojiPack[] = ["neofox", "gphn", "drgn"];

// Keep in sync with whatever is copied into public/emojis/. Lists which stems
// each pack actually ships. happy, heart, uwu, comfy_happy, think and notice
// are present in all three; the rest are pack-specific.
const EMOJI_PATHS: Record<string, string[]> = {
  neofox: ["floof_happy", "floof", "happy", "heart", "hug_heart", "floof_cute", "smug", "uwu", "comfy_happy", "think", "notice"],
  gphn: ["happy", "wave", "floof_uwu", "floof", "heart_cute", "flat_heart", "heart", "comfy_cup", "pat_floof", "think", "uwu", "comfy_happy", "notice"],
  drgn: ["happy", "happy_blep", "wave", "heart", "nuzzle_heart", "flat_heart", "pat", "nuzzle", "comfy_blep", "pleading", "uwu", "comfy_happy", "think", "notice"],
};

/** Stem that every pack carries; the fallback when a requested stem is missing everywhere. */
const FALLBACK_STEM = "happy";

function pickOne<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Packs that actually ship a given stem. */
function packsWith(stem: string): EmojiPack[] {
  return PACKS.filter((p) => EMOJI_PATHS[p].includes(stem));
}

/**
 * Returns a furry emoji for an emoji stem, randomizing the pack.
 * Picks among the packs that carry the stem, or falls back to a universal
 * stem (and its packs) if none do.
 */
export function randomPackEmoji(stem: string): string {
  const available = packsWith(stem);
  const effectiveStem = available.length > 0 ? stem : FALLBACK_STEM;
  const candidates = available.length > 0 ? available : packsWith(FALLBACK_STEM);
  const pack = pickOne(candidates);
  return `/emojis/${pack}/${pack}_${effectiveStem}.png`;
}
