/**
 * Brand words (R-8 as amended by R-15, Kelly 11-30; platform spec §4.2 step 4). Every word comes from PLATFORM_BRAND
 * (`@rello-platform/slugs`) or from another app's own `apps/<app>.yaml`; none is typed here.
 *
 * - Always refused, every app: PLATFORM_BRAND.legacyName ("Rello"), the legacy domain ("hellorello"), and every other
 *   app's display name, minus `otherBrandsAllowed`.
 * - Refused in a separately sold app, allowed in the hub's own bundle: PLATFORM_BRAND.name ("Rallyroo") and the
 *   PLATFORM_BRAND.domain stem ("hellorallyroo").
 * - Allowed everywhere: the exact phrase HELP_SUPPORT.supportName ("Rallyroo Support"). The support address reaches
 *   readers through the template (`names.supportEmail`), which is not scanned; typed in text, its domain is refused.
 * - Allowed in FULL_OFFER_APP's articles only (KA R-109, agreed by the Rallyroo KA; PathfinderPro #1289 @ 7f27f118,
 *   full-pfp-availability.ts:40, :43): the two whole phrases the Full PathfinderPro offer shows on screen,
 *   fullOfferPhrases(). Built from the app's own name and PLATFORM_BRAND.name, never typed. Not in its glossary, topics,
 *   alt text or app file, and not in any other app. The domain stem stays refused everywhere.
 *
 * Case-insensitive, on word boundaries. No inline disable exists (like rello-ui's `noInlineConfig`).
 */
import { PLATFORM_BRAND, type AppSlug } from "@rello-platform/slugs";
import { HELP_SUPPORT } from "../schema.js";

/** The hub's own app: the platform name is its own name there. */
export const HUB_APP: AppSlug = "rello";

/** "hellorallyroo.com" → "hellorallyroo". */
export const PLATFORM_DOMAIN_STEM = PLATFORM_BRAND.domain.split(".")[0] ?? PLATFORM_BRAND.domain;

/** The legacy domain stem ("hellorello"): the platform domain stem with the legacy name in place of the name. */
export const LEGACY_DOMAIN_STEM = PLATFORM_DOMAIN_STEM.replace(PLATFORM_BRAND.name.toLowerCase(), PLATFORM_BRAND.legacyName.toLowerCase());
if (LEGACY_DOMAIN_STEM === PLATFORM_DOMAIN_STEM) {
  // PLATFORM_BRAND changed shape: the domain no longer contains the name. Fail loudly rather than check nothing.
  throw new Error(`brand: cannot derive the legacy domain from PLATFORM_BRAND.domain "${PLATFORM_BRAND.domain}"`);
}

export interface BrandWord {
  word: string;
  /** Why it is refused, for the message. */
  why: string;
}

export interface BrandRules {
  words: BrandWord[];
  /** Removed from the text before matching: exact case, and only as whole phrases (HA-43, R-23). */
  allowedPhrases: string[];
}

/** The app whose screens offer Full PathfinderPro (R-109). */
export const FULL_OFFER_APP: AppSlug = "pathfinder-pro";

/**
 * The two phrases the Full PathfinderPro offer shows (PathfinderPro full-pfp-availability.ts:40 FULL_COMES_WITH_RALLYROO and
 * :43 SEE_RALLYROO_PLANS @ 7f27f118), built the way PathfinderPro builds them: from PLATFORM_BRAND.name and the app's name.
 */
export function fullOfferPhrases(ownName: string): string[] {
  return [`Full ${ownName} comes with every ${PLATFORM_BRAND.name} plan`, `See ${PLATFORM_BRAND.name} plans`];
}

/** Where a string sits: an article's own text (title, quick answer, body, path) or anywhere else in the bundle. */
export type BrandPlace = "article" | "other";

export function brandRules(
  app: string,
  ownName: string,
  otherApps: { app: string; name: string }[],
  otherBrandsAllowed: string[],
  place: BrandPlace = "other",
): BrandRules {
  const allowed = new Set(otherBrandsAllowed.map((n) => n.toLowerCase()));
  const words: BrandWord[] = [
    { word: PLATFORM_BRAND.legacyName, why: "the legacy name (PLATFORM_BRAND.legacyName): customer text never says it (R-8)" },
    { word: LEGACY_DOMAIN_STEM, why: "the legacy domain: customer text never says it (R-8)" },
  ];
  for (const o of otherApps) {
    if (o.app === app || o.name.toLowerCase() === ownName.toLowerCase() || allowed.has(o.name.toLowerCase())) continue;
    words.push({ word: o.name, why: `another app's name (apps/${o.app}.yaml); list it in otherBrandsAllowed only if this app sells it` });
  }
  if (app !== HUB_APP) {
    const fix = `write "Contact us", "message us" or "${HELP_SUPPORT.supportName}" (R-15)`;
    words.push({ word: PLATFORM_BRAND.name, why: `the platform name (PLATFORM_BRAND.name) in a separately sold app: ${fix}` });
    words.push({ word: PLATFORM_DOMAIN_STEM, why: `the platform domain in a separately sold app: the template supplies the support address; ${fix}` });
  }
  const allowedPhrases: string[] = [HELP_SUPPORT.supportName];
  if (app === FULL_OFFER_APP && place === "article") allowedPhrases.push(...fullOfferPhrases(ownName));
  return { words, allowedPhrases };
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Letter/number boundaries on both sides of `body`. */
function bounded(body: string): string {
  return `(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`;
}

/** A case-insensitive match on letter/number boundaries. */
export function wordPattern(word: string): RegExp {
  return new RegExp(bounded(escape(word)), "iu");
}

/**
 * The brand words found in `text`, in rule order. The allowed phrases are taken out first, exact case and only as whole
 * phrases: "Rallyroo Support Team" keeps the allowance, "Rallyroo Supporter" does not (HA-43, R-23); "See Rallyroo plans."
 * keeps it, "See Rallyroo plansX" and a lone "Rallyroo plan" do not.
 */
export function brandHits(text: string, rules: BrandRules): BrandWord[] {
  let t = text;
  for (const phrase of rules.allowedPhrases) t = t.replace(new RegExp(bounded(escape(phrase)), "gu"), " ");
  return rules.words.filter((w) => wordPattern(w.word).test(t));
}

/** PLAN line 81: refused anywhere in a bundle's visible text. */
export const BANNED_WORDS: readonly string[] = ["simply", "just", "easy", "obviously"];

export function bannedHits(text: string): string[] {
  return BANNED_WORDS.filter((w) => wordPattern(w).test(text));
}
