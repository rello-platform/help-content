# help-content

Help Center articles for every Rello Platform app, and the package `@rello-platform/help-content`.

Spec: `RELLO TO BE BUILT/BUILD-|-WORKSTREAM/HELP CENTER/SPEC-HELP-CENTER-PLATFORM-261209.md` (HELP PAGES KA).

## What's here (v0.2.0, units P-1 and P-2)

| Path | What |
|---|---|
| `apps/<app>.yaml` | The app's name, help title and plans. No support fields: support is `PLATFORM_BRAND`'s (R-15). |
| `topics/<app>.yaml` | The topic cards on the Help Center home. |
| `glossary/<app>.yaml` | "Words to know" and dotted-underline definitions. |
| `synonyms/_shared.yaml`, `synonyms/<app>.yaml` | Everyday words → the words articles use, for search. |
| `articles/<app>/<slug>.md` | One article: YAML front matter, then the body (`:::step`, `:::callout` blocks). |
| `shots/`, `images/` | Empty until P-9 (screenshot runner) fills them. |
| `src/` | The package: `types.ts` (every help type) and `schema.ts` (the validators). `src/build/` is the content build (pure; not compiled into `dist/`, not exported). |
| `scripts/` | `check-content.ts` and `build.ts` (both run by the hook), the loader, the consumer test. |

Later units add publishing through the Worker (P-3), the loader and search entries (P-4), the preview (P-8), the shot runner (P-9) and measurement (P-10).

## Build the bundles

`npm run build -- --all` (or `--app <slug>`; `--out <dir>`, default `dist`) writes `dist/<app>/bundle.json` and
`dist/<app>/current.json` (spec §4.2). Both are gitignored: they name their own commit. The same commit gives the
same bytes. It refuses, naming `file:line` and the rule:

- a schema issue (the same checks as `check:content`);
- raw HTML, a link that is not `https:`, `mailto:`, `tel:`, an app path or `[[slug]]`, an unknown directive;
- an unknown `{{token}}`, a `{{` left after substitution, a `{{term:…}}` the glossary lacks, a `[[slug]]` that doesn't exist;
- a brand word (R-8 as amended by R-15): "Rello" and "hellorello" in every app, another app's name (from its
  `apps/<app>.yaml`, minus `otherBrandsAllowed`), and in a separately sold app "Rallyroo"/"hellorallyroo". The
  exact phrase "Rallyroo Support" is allowed, and the support address comes from the template (`names`);
- "simply", "just", "easy" or "obviously" anywhere, and an article of 80+ prose words above Flesch–Kincaid grade 8;
- a shot the body uses but the front matter doesn't list, or a listed shot that is neither in
  `images/<app>/manifest.json` nor a `standIn`.

A step can carry "Take me there" (R-19): `:::step{title="…" goTo="/dashboard/rate-widget" guide="rate-widget-new"}`.
`guide` is the app's `data-guide` key; the app leaves the link out when the key isn't on the page.

The last line is `BUILD <app>: <n> articles, <n> terms, <n> shots (<n> stand-in), grade max <x>, <n> refusals`.
Paste it in the PR body.

## Use the package

```jsonc
// package.json — pin a tag, never a branch
"@rello-platform/help-content": "github:rello-platform/help-content#v0.1.0"
```

```ts
import { validateHelpEvent, type HelpBundle, type HelpEvent } from "@rello-platform/help-content";
```

## Write an article

1. Add `articles/<app>/<slug>.md`. The file name is the slug: lowercase-hyphenated.
2. Run `npm run check:content`. Every refusal prints `file:line  path  message`.
3. A how-to title starts with a verb in `HOW_TO_VERBS` (`src/schema.ts`); add a verb in the same PR if needed.

## Before you push

`npm install`, then `npm run hooks` once per clone (sets `core.hooksPath` to `.husky`; `npm test` fails until it is
set). The pre-push hook runs typecheck, compile, stale-`dist/` check, tests, the consumer test, lint and the content
check. Never `--no-verify`.

## Releasing

Bump `version` in `package.json`, `npm run compile`, commit `dist/`, merge, then push tag `vX.Y.Z` (it must equal
the version). `.github/workflows/publish.yml` runs on that tag only.
