/**
 * The canonical Help Center types (platform spec §4.4, SPEC-HELP-CENTER-PLATFORM-261209.md).
 *
 * ONE SOURCE: rello-ui and every app import these (`import type { … } from "@rello-platform/help-content"`) and never
 * redeclare them (platform CLAUDE.md "Type discipline"). Pure types: nothing here runs.
 *
 * Three groups:
 *   1. The published bundle an app reads (HelpBundle and what it holds).
 *   2. What an app hands the components or records (load result, footer, Start here, stats, events, shot config).
 *   3. The authored files in this repo (front matter, apps/topics/glossary/synonyms yaml), checked by `schema.ts`.
 */
export declare const HELP_BUNDLE_SCHEMA_VERSION: 1;
export type HelpArticleType = "getting-started" | "how-to" | "explainer" | "faq" | "troubleshooting";
export type HelpAudience = "everyone" | "owner" | "officer";
export type HelpCalloutKind = "before-you-start" | "good-to-know" | "tip" | "troubleshooting";
export interface HelpPlan {
    key: string;
    name: string;
    onSale: boolean;
}
/**
 * The names substituted into every string of an app's bundle. `app` and `helpTitle` come from `apps/<app>.yaml`;
 * `supportName` and `supportEmail` always come from PLATFORM_BRAND ("Rallyroo Support", R-15), never from the app.
 */
export interface HelpNames {
    app: string;
    helpTitle: string;
    supportName: string;
    supportEmail: string;
}
export type HelpInline = {
    t: "text";
    v: string;
} | {
    t: "strong" | "em";
    c: HelpInline[];
} | {
    t: "code";
    v: string;
}
/** An on-screen label, shown bold, exactly as the screen has it. */
 | {
    t: "ui";
    v: string;
} | {
    t: "link";
    href: string;
    c: HelpInline[];
    external: boolean;
} | {
    t: "article";
    slug: string;
    c: HelpInline[];
} | {
    t: "term";
    term: string;
    c: HelpInline[];
};
/** A marking laid on top of a picture, never drawn into it (R-7). Positions are fractions (0–1) of the image. */
export interface HelpMarker {
    /** The number in a circle; boxes usually have none. */
    n?: number;
    kind: "circle" | "box";
    x: number;
    y: number;
    /** Boxes only. */
    w?: number;
    /** Boxes only. */
    h?: number;
}
export interface HelpImageVariant {
    /** In the published bundle a path on the content host; in a bundle from `createHelpLoader`, an absolute URL (R-96). */
    src: string;
    w: number;
    h: number;
}
export interface HelpImage {
    id: string;
    /** From the shot list (via the runner's manifest). null only for a stand-in with no picture yet. */
    alt: string | null;
    /** null: a stand-in with no picture yet (P-9 and the shot list supply it); the step shows no picture. */
    desktop: HelpImageVariant | null;
    phone?: HelpImageVariant;
    markers: HelpMarker[];
    /** A drawn stand-in until the runner shoots the real screen; shown with a "Stand-in" label (M2). */
    standIn: boolean;
    /** ISO time of the capture; null for a stand-in. */
    shotAt: string | null;
}
/**
 * "Take me there" (R-19): `path` is an app route in the front matter's route syntax; `guide` is the app's existing
 * `data-guide="<key>"` attribute (the Setup Guide's markers). Whether the key exists on the page is the app's runtime
 * job: when it doesn't, the link is left out.
 */
export interface HelpGoTo {
    path: string;
    guide: string;
}
export interface HelpStep {
    title: string;
    body: HelpBlock[];
    shotId?: string;
    goTo?: HelpGoTo;
}
export type HelpBlock = {
    t: "p";
    c: HelpInline[];
} | {
    t: "h2";
    id: string;
    c: HelpInline[];
} | {
    t: "ul" | "ol";
    items: HelpInline[][];
} | {
    t: "steps";
    items: HelpStep[];
} | {
    t: "callout";
    kind: HelpCalloutKind;
    title?: string;
    c: HelpBlock[];
} | {
    t: "qa";
    q: HelpInline[];
    a: HelpBlock[];
} | {
    t: "figure";
    imageId: string;
    caption?: HelpInline[];
};
/** R-111 point 3: a place in a video the player can seek to. */
export interface HelpVideoChapter {
    /** Lowercase words joined by hyphens, unique in the article (the player's anchor is `video-<id>`). */
    id: string;
    /** Plain text. */
    title: string;
    /** Whole seconds; the first chapter is 0, each later one is greater, every one is less than durationSeconds. */
    startSeconds: number;
}
/**
 * R-203, R-208: the same film cut for a phone held upright (4 to 5): the same pictures, sound and running time, so the captions,
 * chapters and transcript of its sibling fit it. `src` and `poster` are addresses as in {@link HelpVideo}. `width` and
 * `height` are measured from the film, so a page can keep its place before it loads. A computer or a tablet plays `HelpVideo.src`.
 */
export interface HelpVideoPhone {
    src: string;
    poster: string;
    width: number;
    height: number;
}
/**
 * R-111 point 3, the bundle contract rello-ui reads. `src` (H.264 MP4), `captions` (WebVTT) and `poster` (WebP) are
 * paths on the content host (`/<app>/video/<sha8>.<mp4|vtt|webp>`) in the published bundle and absolute URLs in a
 * bundle from `createHelpLoader` (R-96). `durationSeconds` is measured from the MP4 by the build, never typed.
 * `transcript` is the article's own steps (R-88: the steps are the truth).
 */
export type HelpVideo = {
    status: "coming-soon";
} | {
    status: "ready";
    src: string;
    captions: string;
    poster?: string;
    /** R-203: absent when the video has no film of its own for a phone; a phone then plays `src`. */
    phone?: HelpVideoPhone;
    transcript: HelpBlock[];
    durationSeconds: number;
    chapters: HelpVideoChapter[];
};
export interface HelpArticle {
    slug: string;
    title: string;
    type: HelpArticleType;
    topic: string;
    plans: string[];
    /**
     * R-121: the reader roles this article is for, in the app file's order, with every role that also reads them already
     * added by the build (`HelpRole.alsoReads`): an app only asks whether the reader's role is in the list. Left out =
     * everyone, so an app that declares no roles builds the same bytes as before.
     */
    roles?: string[];
    routes: string[];
    audience: HelpAudience;
    lastChecked: string;
    checkedAt: string;
    readMinutes: number;
    /** Committer date of the last commit that touched the article file (computed by the build, never typed). */
    updatedAt: string;
    quickAnswer: HelpInline[];
    path: string[];
    body: HelpBlock[];
    video: HelpVideo | null;
    related: string[];
    shortLink: string | null;
}
export interface HelpTopic {
    key: string;
    title: string;
    blurb: string;
    order: number;
    featured: string[];
}
export interface HelpGlossaryTerm {
    term: string;
    meaning: string;
    aliases: string[];
    seeAlso: string | null;
}
/** MiniSearch options stored beside the serialized index, so the reader loads it with the options it was built with. */
export interface HelpSearchOptions {
    idField: "slug";
    fields: string[];
    storeFields: string[];
    searchOptions: {
        prefix: boolean;
        fuzzy: number;
        combineWith: "AND" | "OR";
        boost: Record<string, number>;
    };
}
export interface HelpBundle {
    schemaVersion: typeof HELP_BUNDLE_SCHEMA_VERSION;
    app: string;
    commit: string;
    commitTime: string;
    builtAt: string;
    names: HelpNames;
    plans: HelpPlan[];
    topics: HelpTopic[];
    articles: HelpArticle[];
    glossary: HelpGlossaryTerm[];
    images: Record<string, HelpImage>;
    /** Route pattern → article slugs, ordered. The one source for "Help for this page" (R-6). */
    routes: Record<string, string[]>;
    search: {
        index: unknown;
        options: HelpSearchOptions;
    };
}
/** `/<app>/current.json`: the per-app pointer, moved last on publish (R-1, R-3). */
export interface HelpPointer {
    schemaVersion: typeof HELP_BUNDLE_SCHEMA_VERSION;
    app: string;
    commit: string;
    commitTime: string;
    builtAt: string;
    bundlePath: string;
    bundleSha256: string;
    articleCount: number;
}
export interface HelpSearchHit {
    slug: string;
    title: string;
    topic: string;
    score: number;
    matchedTerms: string[];
}
/** Why a load did not give a fresh bundle. "invalid" covers bad JSON, a sha256 mismatch, a wrong app, an unknown schema version, and a missing base URL. */
export type HelpLoadFailure = {
    kind: "network" | "timeout";
} | {
    kind: "http";
    status: number;
} | {
    kind: "invalid";
    detail: string;
};
/** Unknown is never empty (R-4): each case has its own status. */
export type HelpLoadResult = {
    status: "ok";
    bundle: HelpBundle;
    checkedAt: string;
} | {
    status: "stale";
    bundle: HelpBundle;
    checkedAt: string;
    failure: HelpLoadFailure;
} | {
    status: "unavailable";
    failure: HelpLoadFailure;
};
/**
 * `createHelpLoader` options (`./server`, platform spec §4.4). The app passes `baseUrl` (its `HELP_CONTENT_BASE_URL`);
 * the package reads no env var. `appSlug` must be one of `APP_SLUGS` (`@rello-platform/slugs`).
 */
export interface HelpLoaderOptions {
    appSlug: string;
    /** `https:`, or `http://localhost` in development. A trailing slash is stripped. Asset addresses are joined to it (R-96). */
    baseUrl: string;
    fetch?: typeof fetch;
    /** Milliseconds since the epoch; defaults to `Date.now`. */
    now?: () => number;
    /** How long a check (good or failed) is reused with no network. Default 60 000. */
    freshMs?: number;
    /** Per request. Default 3 000. */
    timeoutMs?: number;
}
/** What `createHelpLoader` returns. `get()` never rejects: every outcome is a HelpLoadResult (R-4). */
export interface HelpLoader {
    get(): Promise<HelpLoadResult>;
}
/**
 * Why a search returned what it did. "no-match" (searched, nothing found), "too-short" (not searched) and
 * "unavailable" (the bundle's index could not be read) are kept apart, so a caller never counts an unreadable index
 * or a one-letter query as a search that found nothing (`unknown-is-not-absent`).
 */
export type HelpSearchReason = "ok" | "no-match" | "too-short" | "unavailable";
/** The hits (at most 8, best first), carrying their reason. Still a `HelpSearchHit[]`, so it fits HelpSearch's `search` prop. */
export type HelpSearchResult = HelpSearchHit[] & {
    reason: HelpSearchReason;
};
/** What `createHelpSearch(bundle)` returns (`./search`). */
export type HelpSearchFn = (query: string) => HelpSearchResult;
/** The search params `articlesForPath` reads `tab` from: a query string, `URLSearchParams`, or Next's `ReadonlyURLSearchParams`. */
export type HelpRouteSearch = string | {
    get(name: string): string | null;
};
/** The Help Center footer line "Help content <sha7> · updated <age>" (+ "· couldn't refresh"), R-3. */
export interface HelpFooterInfo {
    commit: string;
    builtAt: string;
    stale: boolean;
}
/** One Setup Guide step on the Help Center home (R-14 D-10): each step links to its how-to article when it has one. */
export interface HelpStartHereStep {
    label: string;
    done: boolean;
    articleSlug: string | null;
}
/** "Start here" (M1): the app's Setup Guide steps for the user's plan, plus "Read the full guide" (R-14 D-10). */
export interface HelpStartHere {
    planName: string;
    steps: HelpStartHereStep[];
    /** That plan's getting-started article (FACTS ★1–★4); null leaves the "Read the full guide" link out. */
    guideSlug: string | null;
}
/** `/<app>/stats.json` from the help Worker's view counter (R-13). Unreadable → the "Popular this week" section is left out. */
export interface HelpStats {
    app: string;
    /** ISO week in UTC (weeks start Monday 00:00 UTC), e.g. "2026-W50". */
    week: string;
    /** When the Worker computed this answer (ISO); the answer is cached up to 1 hour. */
    generatedAt: string;
    /** Most views first, then slug A→Z; at most 5. Empty only when nothing was counted this week. */
    top: {
        slug: string;
        views: number;
    }[];
}
/** The article a person read, carried with a "Message us" hand-off (R-6); the app puts it in its own request field. */
export interface HelpArticleRef {
    slug: string;
    title: string;
}
/** A "Was this helpful?" answer: written only on the person's tap, in the app's own store (R-10). */
export interface HelpFeedbackEvent {
    kind: "helpful";
    /** An APP_SLUGS key; PFP's route also requires its own slug. */
    app: string;
    /** The article's slug. */
    slug: string;
    helpful: boolean;
    /** "What were you looking for?" (≤ 1000 characters, trimmed; blank → null), only with `helpful: false`. */
    note: string | null;
    /** The bundle's full commit, 40 lowercase hex (`HELP_EVENT_COMMIT_PATTERN`). */
    bundleCommit: string;
    /** Minted once per tap, re-sent unchanged on retry: 8–100 of `[A-Za-z0-9_-]` (`CLIENT_EVENT_ID_PATTERN`). */
    clientEventId: string;
}
/** A search that found nothing: recorded on Enter or blur, once per distinct query, never per keystroke (R-10). */
export interface HelpSearchMissEvent {
    kind: "search-zero";
    app: string;
    /** Trimmed, lowercased, 1–100 characters (PFP trims and lowercases before it checks). */
    query: string;
    surface: "center" | "bubble";
    /** As HelpFeedbackEvent.bundleCommit. */
    bundleCommit: string;
    /** As HelpFeedbackEvent.clientEventId. */
    clientEventId: string;
}
export type HelpEvent = HelpFeedbackEvent | HelpSearchMissEvent;
/**
 * The view beacon body (R-13, B-2): `navigator.sendBeacon(<base>/e, JSON.stringify(beacon))` from the app's
 * `onArticleOpen` and its article page. Sent as text/plain (no CORS preflight); the help Worker counts it only when
 * `app` has a published bundle holding `slug`. Never sent to the app or the hub.
 */
export interface HelpViewBeacon {
    app: string;
    slug: string;
    kind: "view";
}
export type HelpShotWidthName = "desktop" | "phone";
export interface HelpShotMarkerSpec {
    n?: number;
    kind: "circle" | "box";
    /** A CSS selector that must match exactly one element; its box becomes the marker position. */
    target: string;
    /**
     * A box only (prompt 365): draw the outline on the thing's own edge instead of outside it. For a dialog or an open menu,
     * which lies over the words of the page behind it.
     */
    inside?: true;
}
/**
 * R-95 A-2 (R-101): the roles a frame target may name: what a reader sees and presses, never a selector into the other
 * app's markup.
 */
export type HelpFrameRole = "button" | "link" | "tab" | "heading" | "checkbox" | "radio" | "textbox" | "status";
/**
 * R-95 A-2 (R-101): a target inside a framed page (another app's screen the app shows in a frame), found by what the
 * reader sees: an element whose whole text is `text`, or an element with `role` whose accessible name is `name`. Both
 * match exactly and must find exactly one element.
 */
export type HelpFrameTarget = {
    text: string;
} | {
    role: HelpFrameRole;
    name: string;
};
export type HelpShotStep = {
    click: string;
} | {
    waitFor: string;
} | {
    fill: string;
    value: string;
}
/** Prompt 199 i: picks the option of a native <select> whose value or label is `value` (Playwright selectOption). */
 | {
    select: string;
    value: string;
} | {
    press: string;
}
/**
 * R-95 A-2 (R-101): a click, a wait or a scroll inside the one `<iframe>` whose `title` is `frame` (e.g. "Rate widget
 * designer"). A wait here is the framed page's own ready signal; the runner also waits for that frame to settle.
 * `scrollTo` waits for its target, then brings it to the top of the view (80 px left above it), for a step whose
 * content sits below the fold; nothing is clicked. R-104: with `align: "end"` the target's foot goes to the foot of
 * the frame's view instead (24 px left below it), so the control a step presses (Next, Save) is in the picture with
 * as much as fits above it.
 */
 | {
    frame: string;
    click: HelpFrameTarget;
} | {
    frame: string;
    waitFor: HelpFrameTarget;
} | {
    frame: string;
    scrollTo: HelpFrameTarget;
    align?: "end";
};
export interface HelpShot {
    id: string;
    /** A key of `HelpShotList.personas`. */
    persona: string;
    /** App path the shot starts from. */
    path: string;
    steps: HelpShotStep[];
    alt: string;
    markers: HelpShotMarkerSpec[];
    /** Selectors covered before capture: rates, dates, counts (R-7). */
    mask: string[];
    widths: HelpShotWidthName[];
    /**
     * R-59: this shot's own viewport height in CSS px, per width (1–4000), for a marker target taller than the list's
     * view. Unset widths use `HelpShotList.widths`. The picture is that much taller; the app never changes for it.
     */
    height?: Partial<Record<HelpShotWidthName, number>>;
    /**
     * R-97, R-99: one PATCH or POST the runner lets out while it captures this shot, and no other: for a box the app draws
     * only on that answer, where the app answers it under a local help shoot without writing. A plain `/api/…` path,
     * matched exactly (no query), on the probed origin, never redirected. Left out: none.
     */
    allowRequest?: {
        method: "PATCH" | "POST";
        path: string;
    };
    /**
     * R-95 A-2 (R-101): the list's extra origin (`HelpShotList.extraOrigins`), named by a shot whose screen frames that
     * local app. Only while this shot is captured does the runner let GET requests out to it; every other method to it
     * stays aborted. Shot only in an `--https` run. Left out: nothing leaves the probed origin.
     */
    extraOrigin?: string;
    /**
     * R-103: CSS selectors this shot alone hides (visibility only, nothing moves), in the page and the shot's frames, on
     * top of the list's `hide`. For a shoot artefact on one screen that a real user never sees (Home Scout's "Changes not
     * saved." line after the runner aborts its autosave PUT). Left out: only the list's `hide`.
     */
    hide?: string[];
}
export interface HelpShotList {
    app: string;
    /** Where the app runs locally, from the app's own config, never hard-coded in the runner (R-14 D-3). PFP: http://localhost with port 3006. */
    baseUrl: string;
    port: number;
    /** The dev-only route that proves the app runs on the demo branch; 404 outside its guard (R-14 D-4). PFP: /api/dev/help-shoot-mode. */
    modeProbePath: string;
    /**
     * The dev-only persona sign-in; the runner adds `?persona=<value>`. PFP's spec names /api/dev/help-shoot-session.
     * null: the app signs the persona in by its own dev bypass for the whole run (R-15 G-5 prefers reusing PFP's
     * getDevSession bypass), and the runner shoots one persona per run.
     */
    signInPath: string | null;
    widths: Record<HelpShotWidthName, {
        width: number;
        height: number;
    }>;
    /** Persona key → the value the sign-in takes (PFP: megan-signature, megan-rates, megan-cyr, megan-cyr-team-owner). */
    personas: Record<string, string>;
    shots: HelpShot[];
    /**
     * R-89 (a5-191 DISCOVERED 261211 item 2): app paths on the probed origin where the runner lets a POST through, for a
     * dev-only stand-in the app answers in a shoot (PFP: its signature host's same-origin stand-in). Each is a plain
     * `/api/dev/…` path, matched exactly (no query); at most 4. Every other non-GET stays aborted, and nothing leaves
     * the origin. Left out: none.
     */
    allowPost?: string[];
    /**
     * DISCOVERED 261211 item 5: selectors hidden (visibility only, so nothing moves) in every picture, for a dev tool's
     * own badge the app can't turn off (PFP: Next's dev "Issues" badge, `nextjs-portal`). Left out: none.
     */
    hide?: string[];
    /**
     * R-95 A-2 (R-101): exactly one other local app a shot may name with `extraOrigin`, written `https://localhost:<port>`
     * (no other host, no http, no path or query), on another port than the app's own. PathfinderPro: its local Home
     * Scout, https://localhost:3004. Left out: none.
     */
    extraOrigins?: string[];
}
/** R-121: one kind of reader, as an app file declares it. */
export interface HelpRole {
    /** The app's own word for the role (Rallyroo: `GuideRole` in Rello's src/lib/home-insight/guide-steps.ts). */
    key: string;
    /** Roles whose articles this role reads too, so no article has to list both. One level: none of them has its own. */
    alsoReads: string[];
}
/**
 * `apps/<app>.yaml`: the only place an app's own words live. There is no support name or address here on purpose:
 * support is "Rallyroo Support" at PLATFORM_BRAND.supportEmail in every app (R-15, Kelly 11-30), so the build reads
 * them from `@rello-platform/slugs` (`HELP_SUPPORT`), and the schema refuses a `supportName`/`supportEmail` key.
 */
export interface HelpAppConfig {
    app: string;
    name: string;
    helpTitle: string;
    /** Names this app's text may contain besides its own (R-8). */
    otherBrandsAllowed: string[];
    plans: Record<string, {
        name: string;
        onSale: boolean;
    }>;
    /** R-121: who an article may be written for. Left out or empty = the app declares none (PathfinderPro). */
    roles?: HelpRole[];
    /** The app's page paths an article or a step's goTo may name, without a tab. Left out or empty = none listed, unchecked. */
    screens?: string[];
}
export interface HelpShotRef {
    id: string;
    standIn?: boolean;
    /** Overrides the runner's manifest positions (stand-ins, illustrations). */
    markers?: HelpMarker[];
}
/**
 * R-111: an article's video as its front matter names it. `src`, `captions` and `poster` are file names in
 * `videos/<app>/` (`<name>.mp4`, `<name>.vtt`, `<name>.webp`); the build measures the running time from the MP4 and
 * takes the transcript from the article's steps. R-113: `section`, when given, is the id of one `##` heading of the
 * article that holds steps: the video covers that section's steps only (its transcript, captions and chapters).
 * Without it the video covers every step of the article.
 */
export type HelpVideoFrontMatter = "coming-soon" | {
    src: string;
    captions: string;
    poster?: string;
    phone?: HelpVideoPhoneFrontMatter;
    section?: string;
    chapters: HelpVideoChapter[];
};
/**
 * R-203, R-208: the film for a phone, made from the computer's by tools/phone-films. `src` and `poster` are file names in
 * `videos/<app>/` that end `-phone.mp4` and `-phone.webp`. `madeFrom` is the first 8 of the sha256 of the computer's film it
 * was made from: when that film is taken again, the build refuses the old phone film.
 */
export interface HelpVideoPhoneFrontMatter {
    src: string;
    poster: string;
    madeFrom: string;
}
/** An article's front matter, as authored (platform spec §4.1). */
export interface HelpArticleFrontMatter {
    title: string;
    type: HelpArticleType;
    topic: string;
    plans: string[];
    /** Role keys the app file declares; left out or empty = everyone (R-121). */
    roles?: string[];
    routes: string[];
    audience: HelpAudience;
    lastChecked: string;
    checkedAt: string;
    quickAnswer: string;
    path: string[];
    shots: HelpShotRef[];
    video: HelpVideoFrontMatter | null;
    related: string[];
    shortLink: string | null;
}
export interface HelpTopicsFile {
    app: string;
    topics: HelpTopic[];
}
export interface HelpGlossaryFile {
    app: string;
    terms: HelpGlossaryTerm[];
}
/** `synonyms/_shared.yaml` has no app; `synonyms/<app>.yaml` names its app. */
export interface HelpSynonymsFile {
    app: string | null;
    synonyms: Record<string, string[]>;
}
//# sourceMappingURL=types.d.ts.map