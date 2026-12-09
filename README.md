# help-content

Help Center articles for every Rello Platform app, and the package `@rello-platform/help-content`.

Spec: `RELLO TO BE BUILT/BUILD-|-WORKSTREAM/HELP CENTER/SPEC-HELP-CENTER-PLATFORM-261209.md` (HELP PAGES KA).

## What's here (v0.1.0, unit P-1)

| Path | What |
|---|---|
| `apps/<app>.yaml` | The app's name, help title and plans. No support fields: support is `PLATFORM_BRAND`'s (R-15). |
| `topics/<app>.yaml` | The topic cards on the Help Center home. |
| `glossary/<app>.yaml` | "Words to know" and dotted-underline definitions. |
| `synonyms/_shared.yaml`, `synonyms/<app>.yaml` | Everyday words → the words articles use, for search. |
| `articles/<app>/<slug>.md` | One article: YAML front matter, then the body (`:::step`, `:::callout` blocks). |
| `shots/`, `images/` | Empty until P-9 (screenshot runner) fills them. |
| `src/` | The package: `types.ts` (every help type) and `schema.ts` (the validators). |
| `scripts/` | `check-content.ts` (run by the hook), the loader, the consumer test. |

Later units add the bundle build (P-2), publishing through the Worker (P-3), the loader and search entries (P-4), the preview (P-8), the shot runner (P-9) and measurement (P-10).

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
