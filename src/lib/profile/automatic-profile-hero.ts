import { createHash } from "node:crypto";
import { PROFILE_HERO_PRESETS } from "@/config/profile-hero-presets";

type AutomaticRecipeImage = {
  imageUrl: string | null;
};

export type AutomaticProfileHero = {
  imageUrls: string[];
  fallbackBackground: string;
};

// Server only. Never return the session identifier or use it for authorization.
export function selectAutomaticProfileHero(
  userId: string,
  sessionId: unknown,
  recipes: readonly AutomaticRecipeImage[],
): AutomaticProfileHero {
  const session = typeof sessionId === "string" && sessionId
    ? sessionId
    : "";
  const rank = (kind: string, value: string) =>
    createHash("sha256")
      .update(JSON.stringify([userId, session, kind, value]))
      .digest("hex");

  // Rank by URL rather than list position or update time. Reordering the query
  // cannot change the image, and removing one candidate leaves the others ranked.
  const imageUrls = [...new Set(
    recipes.flatMap(({ imageUrl }) => imageUrl ? [imageUrl] : []),
  )]
    .map((url) => ({ url, score: rank("recipe", url) }))
    .sort((a, b) => a.score.localeCompare(b.score) || a.url.localeCompare(b.url))
    .map(({ url }) => url);

  const fallback = [...PROFILE_HERO_PRESETS]
    .map((preset) => ({ preset, score: rank("preset", preset.key) }))
    .sort((a, b) => a.score.localeCompare(b.score))[0].preset;

  return { imageUrls, fallbackBackground: fallback.placeholderBackground };
}
