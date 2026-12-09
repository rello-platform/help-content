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
// ─── 1. The published bundle ─────────────────────────────────────────────────────────────────────────────────────
export const HELP_BUNDLE_SCHEMA_VERSION = 1;
