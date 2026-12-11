import type { HelpAppConfig, HelpArticleFrontMatter, HelpArticleType, HelpAudience, HelpEvent, HelpGlossaryFile, HelpGoTo, HelpMarker, HelpSynonymsFile, HelpTopicsFile } from "./types.js";
export declare const ARTICLE_TYPES: readonly HelpArticleType[];
export declare const AUDIENCES: readonly HelpAudience[];
/** Types that belong to a screen, so they must name at least one route. */
export declare const ROUTED_TYPES: readonly HelpArticleType[];
/** lowercase-hyphenated, ≤ 80 characters (the file name). */
export declare const SLUG_PATTERN: RegExp;
export declare const SLUG_MAX = 80;
/** An app path: segments of lowercase-hyphen words or `[name]`, optionally `?tab=<word>` (PFP's only query routing). */
export declare const ROUTE_PATTERN: RegExp;
/** e.g. `pfp.account-menu.open`: at least two parts joined by `.`, each lowercase-hyphenated. */
export declare const SHOT_ID_PATTERN: RegExp;
export declare const PLAN_KEY_PATTERN: RegExp;
export declare const TOPIC_KEY_PATTERN: RegExp;
/**
 * A step's goTo guide key (R-19): the app's own `data-guide="<key>"`. Lowercase-hyphenated words, joined by ":" for the
 * app's "<kind>:<value>" keys (R-41; PFP: "section:lenders", "tab:quotes", "nav:locked:rate-widget"). No leading,
 * trailing or doubled ":".
 */
export declare const GUIDE_KEY_PATTERN: RegExp;
export declare const SHORT_LINK_PATTERN: RegExp;
/** A git commit SHA, 7–40 hex characters. */
export declare const COMMIT_PATTERN: RegExp;
/** A help event's `bundleCommit`: the full commit the build writes (`git rev-parse HEAD`), as PFP's route requires. */
export declare const HELP_EVENT_COMMIT_PATTERN: RegExp;
/** A help event's `clientEventId`: 8–100 letters, digits, `-` or `_` (a UUID or nanoid; PFP route, R-34 U-6). */
export declare const CLIENT_EVENT_ID_PATTERN: RegExp;
/** The plan list meaning every plan. Reserved: no app may name a plan "all". */
export declare const ALL_PLANS = "all";
export declare const LIMITS: {
    readonly titleMin: 8;
    readonly titleMax: 90;
    readonly quickAnswerWords: 60;
    readonly pathMin: 2;
    readonly pathMax: 7;
    readonly pathItemMax: 40;
    readonly relatedMax: 6;
    readonly markerNumberMax: 20;
    readonly featuredMax: 5;
    readonly glossaryMeaningWords: 30;
    readonly nameMax: 60;
    readonly blurbMax: 120;
    readonly noteMax: 1000;
    readonly queryMax: 100;
    readonly clientEventIdMax: 100;
};
/**
 * A how-to title starts with one of these (PLAN line 81: "Title starts with a verb for how-tos"). Grow the list in the
 * same PR as the article that needs a new verb; the refusal message names this constant.
 */
export declare const HOW_TO_VERBS: readonly string[];
/** Who answers support in every app (R-15, Kelly 11-30): read from PLATFORM_BRAND, never typed. */
export declare const HELP_SUPPORT: Readonly<{
    supportName: "Rallyroo Support";
    supportEmail: "support@hellorallyroo.com";
}>;
/** `path` is dotted with `[i]` for list items (`shots[0].markers[1].x`); the loader maps it to a line. */
export interface SchemaIssue {
    file: string;
    path: string;
    message: string;
}
export type Checked<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
    issues: SchemaIssue[];
};
export interface FrontMatterContext {
    app: HelpAppConfig;
    topicKeys: ReadonlySet<string>;
    /** YYYY-MM-DD; a lastChecked after it is refused. Passed in so tests are deterministic. */
    today: string;
}
export interface HelpLibraryArticle {
    file: string;
    slug: string;
    frontMatter: HelpArticleFrontMatter;
}
/** One app's validated files, checked together by `validateLibrary`. */
export interface HelpLibrary {
    app: HelpAppConfig;
    topics: HelpTopicsFile;
    glossary: HelpGlossaryFile;
    synonyms: HelpSynonymsFile[];
    articles: HelpLibraryArticle[];
}
/** `apps/<app>.yaml`. The file name must be `<app>.yaml`. */
export declare function validateAppConfig(raw: unknown, file: string): Checked<HelpAppConfig>;
/** `topics/<app>.yaml`. */
export declare function validateTopicsFile(raw: unknown, file: string): Checked<HelpTopicsFile>;
/** `glossary/<app>.yaml`. A term may not repeat another term or alias (case-insensitive). */
export declare function validateGlossaryFile(raw: unknown, file: string): Checked<HelpGlossaryFile>;
/** `synonyms/_shared.yaml` (no app) or `synonyms/<app>.yaml`. Keys and words are lowercase with no outer spaces; each lists ≥ 1 word. */
export declare function validateSynonymsFile(raw: unknown, file: string): Checked<HelpSynonymsFile>;
export declare const FRONT_MATTER_KEYS: readonly string[];
/**
 * Checks a list of screenshot markers with the front matter's rules (kind, x/y in [0, 1], a box inside the picture,
 * no unknown key). The build checks `images/<app>/manifest.json` markers with it (HA-45); `base` is the list's issue
 * path there (e.g. `shots.pfp.rate-widget.list.markers`), so an issue names the marker as `<base>[<i>]`.
 */
export declare function validateMarkers(raw: unknown, file: string, base: string): Checked<HelpMarker[]>;
/** R-111: the video file names in front matter: lowercase words joined by hyphens, then the kind's extension. */
export declare const VIDEO_FILE_PATTERN: {
    readonly src: RegExp;
    readonly captions: RegExp;
    readonly poster: RegExp;
};
/** R-111: the article types a video belongs to. */
export declare const VIDEO_ARTICLE_TYPES: readonly HelpArticleType[];
/** R-111: a chapter id (the player's anchor is `video-<id>`). */
export declare const CHAPTER_ID_PATTERN: RegExp;
/** One article's front matter. Fills defaults: routes/path/shots/related → [], video → null, shortLink → null. */
export declare function validateFrontMatter(raw: unknown, file: string, ctx: FrontMatterContext): Checked<HelpArticleFrontMatter>;
/** Checks one app's files together: slugs, links between articles, featured and seeAlso, and that every file is this app's. */
export declare function validateLibrary(lib: HelpLibrary): SchemaIssue[];
/**
 * Checks the shape of a step's `goTo` (R-19): `path` in the front matter's route syntax, `guide` lowercase-hyphen.
 * `base` is the issue path of the step (the build passes e.g. `step`). Whether the guide key exists on the page is the
 * app's runtime check, so no app list lives here.
 */
export declare function validateGoTo(raw: unknown, file: string, base: string): Checked<HelpGoTo>;
/** Validates a `HelpFeedbackEvent` or `HelpSearchMissEvent` body exactly (PFP's POST /api/help/events reads this). */
export declare function validateHelpEvent(raw: unknown): Checked<HelpEvent>;
//# sourceMappingURL=schema.d.ts.map