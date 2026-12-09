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
