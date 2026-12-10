# help-content — repo notes for agents

Platform rules: `~/.claude/CLAUDE.md`. Spec: iCloud `RELLO TO BE BUILT/BUILD-|-WORKSTREAM/HELP CENTER/SPEC-HELP-CENTER-PLATFORM-261209.md`.
Rulings: the HELP PAGES KA's `KA-RULINGS` (iCloud `Prompts/help-pages/`).

- **Package + content in one repo.** `src/` is the package (pure: no fs, no network, no React). `scripts/` reads files.
- **dist/ is committed** (consumers install from git tags). `npm run compile` and commit `dist/` with every `src/` change;
  the hook refuses a stale `dist/`.
- **Hooks:** `npm run hooks` once per clone. Never `--no-verify`. There is NO CI except `publish.yml` on `v*` tags
  (carve-out 9). Do not add another workflow.
- **Lockfile:** `@rello-platform/*` must resolve `git+https`. After `npm install`, run
  `npx --yes github:rello-platform/scripts#v0.20.0 check-lockfile-ssh --fix`.
- **Words (R-8, R-15):** customer-facing text says "Rallyroo Support" / "message us" for support in every app. Only
  sign-in, account and billing articles name the app. Never "Rello"/"hellorello" in customer text. Support name and
  address come from `PLATFORM_BRAND` (`@rello-platform/slugs`); `apps/*.yaml` must not carry them.
- **Slugs:** app keys are `APP_SLUGS` from `@rello-platform/slugs`; never a hand-typed list.
- **Every check refuses:** unknown keys are errors. Add a key to the schema and its test in the same PR.
- **Build (P-2):** `npm run build -- --all` (in the hook) writes `dist/<app>/{bundle,current}.json`, gitignored and
  left out of the package (`files` lists only top-level `dist/*`). `src/build/` is excluded from `tsc` emit: never
  export it from `src/index.ts`. Brand words come from `PLATFORM_BRAND` and other apps' `apps/*.yaml` names; never
  type a brand word into the build. No per-article override of any refusal: rewrite the text.
- **Publish (P-3, R-30):** Workers Builds runs `npm run publish:ci` on every push to main; it is the only writer of R2
  and the only `wrangler deploy`. Never run either from a laptop (the local token has no R2 scope anyway). **Never
  overwrite an R2 object**: pointers are append-only records under `<app>/pointers/`, and the Worker picks the newest
  valid one at read time; never reintroduce a single mutable `current.json` or a read-compare-write. R2 keys and
  Cache-Control live once, in `worker/paths.mjs`; the pointer check lives once, in `worker/pointer.mjs`; both are
  imported by the Worker and `scripts/publish-ci.mjs`. Unknown is not absent: only wrangler's "The specified key does
  not exist." counts as absent. `.node-version` pins Node 22 for Workers Builds (its default is 24, which
  `engine-strict` refuses).
