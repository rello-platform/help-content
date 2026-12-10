# shots/

Screenshot lists per app: `<app>.shots.ts`, `export default { … } satisfies HelpShotList` (spec §4.6). The runner
(`npm run shoot -- --app <app>`) checks the list at run time, too. Every marker target should be a stable hook the app
ships (`data-help="<name>"`); a target that matches 0 or 2+ elements fails that shot.
