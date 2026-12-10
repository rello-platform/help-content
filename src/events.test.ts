/**
 * P-10: the help event types match what PathfinderPro's POST /api/help/events accepts (PFP origin/main
 * src/lib/help/events.ts parseHelpEvent: it drops tenantId/agentId/userId, trims and lowercases a query, then runs
 * validateHelpEvent and its own app check).
 *
 * The compile-time half runs in `npm run typecheck` (tsconfig.test.json includes src/**): each `@ts-expect-error`
 * fails the typecheck if the type ever accepts that shape. A TypeScript type can't hold a length, a character set or a
 * hex pattern, so those bounds (clientEventId 8–100 of [A-Za-z0-9_-], bundleCommit 40 hex, note ≤ 1000, query ≤ 100,
 * lowercase and trimmed) are checked at run time below, by validateHelpEvent: the one function PFP calls.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CLIENT_EVENT_ID_PATTERN, HELP_EVENT_COMMIT_PATTERN, validateHelpEvent } from "./schema.js";
import type { HelpEvent, HelpFeedbackEvent, HelpSearchMissEvent, HelpViewBeacon } from "./types.js";

const COMMIT = "f2fc9ff5cb0123456789abcdef0123456789abcd";
const feedback: HelpFeedbackEvent = { kind: "helpful", app: "pathfinder-pro", slug: "add-a-lender", helpful: false, note: "how to add Wix", bundleCommit: COMMIT, clientEventId: "3f2b9c1e-7a4d" };
const miss: HelpSearchMissEvent = { kind: "search-zero", app: "pathfinder-pro", query: "wix embed", surface: "bubble", bundleCommit: COMMIT, clientEventId: "V1StGXR8_Z5jdHi6B-myT" };

// Compile-time: shapes PFP's route refuses do not type-check as a HelpEvent.
// @ts-expect-error kind "view" is not a HelpEvent (views go to the help Worker, never the app)
export const t1: HelpEvent = { kind: "view", app: "pathfinder-pro", slug: "x", bundleCommit: COMMIT, clientEventId: "abcdefgh" };
// @ts-expect-error surface is center | bubble
export const t2: HelpEvent = { ...miss, surface: "page" };
// @ts-expect-error clientEventId is required
export const t3: HelpFeedbackEvent = { kind: "helpful", app: "pathfinder-pro", slug: "x", helpful: true, note: null, bundleCommit: COMMIT };
// @ts-expect-error helpful is a boolean
export const t4: HelpEvent = { ...feedback, helpful: "no" };
// @ts-expect-error note is text or null
export const t5: HelpEvent = { ...feedback, note: 3 };
// @ts-expect-error tenantId is not part of the event (PFP takes it from the session only)
export const t6: HelpFeedbackEvent = { kind: "helpful", app: "pathfinder-pro", slug: "x", helpful: true, note: null, bundleCommit: COMMIT, clientEventId: "abcdefgh", tenantId: "t" };
// @ts-expect-error a search miss has no slug
export const t7: HelpSearchMissEvent = { kind: "search-zero", app: "pathfinder-pro", query: "x", surface: "center", bundleCommit: COMMIT, clientEventId: "abcdefgh", slug: "x" };
// @ts-expect-error the beacon's kind is "view"
export const t8: HelpViewBeacon = { app: "pathfinder-pro", slug: "x", kind: "helpful" };

describe("help events: the types and validateHelpEvent accept what PFP's route accepts, and refuse what it refuses", () => {
  it("accepts PFP's accepted bodies (a UUID-ish and a nanoid clientEventId, a 40-hex commit)", () => {
    const events: HelpEvent[] = [feedback, miss, { ...feedback, helpful: true, note: null }, { ...miss, surface: "center", clientEventId: "a".repeat(100) }];
    for (const e of events) assert.ok(validateHelpEvent(e).ok, JSON.stringify(e));
  });

  it("refuses the bounds a type can't hold, as PFP does", () => {
    const refused: [string, Record<string, unknown>][] = [
      ["clientEventId under 8", { ...feedback, clientEventId: "evt-1" }],
      ["clientEventId over 100", { ...feedback, clientEventId: "a".repeat(101) }],
      ["clientEventId with a space", { ...feedback, clientEventId: "evt 00001" }],
      ["clientEventId with a dot", { ...feedback, clientEventId: "evt.00001" }],
      ["bundleCommit short (7 hex)", { ...feedback, bundleCommit: "f2fc9ff" }],
      ["bundleCommit uppercase", { ...feedback, bundleCommit: COMMIT.toUpperCase() }],
      ["note over 1000", { ...feedback, note: "x".repeat(1001) }],
      ["query over 100", { ...miss, query: "x".repeat(101) }],
      ["query not lowercase", { ...miss, query: "Wix" }],
      ["query not trimmed", { ...miss, query: " wix " }],
    ];
    for (const [name, e] of refused) assert.ok(!validateHelpEvent(e).ok, name);
  });

  it("exports the two patterns PFP's route checks with, unchanged", () => {
    assert.equal(CLIENT_EVENT_ID_PATTERN.source, "^[A-Za-z0-9_-]{8,100}$");
    assert.equal(HELP_EVENT_COMMIT_PATTERN.source, "^[0-9a-f]{40}$");
  });
});
