# shots/

Screenshot lists per app: `<app>.shots.ts`, `export default { … } satisfies HelpShotList` (spec §4.6). The runner
(`npm run shoot -- --app <app>`) checks the list at run time, too. Every marker target should be a stable hook the app
ships (`data-help="<name>"`); a target that matches 0 or 2+ elements fails that shot.
The runner waits for the page to settle before it captures (R-49) and scrolls a marker target below the fold into view;
a target taller than the view fails by name. Such a shot may set its own viewport height,
`height: { desktop: 1200 }` (R-59); on the phone picture a tall target's top is scrolled into view.

`rello.shots.ts` is a LOCAL list (README.md "Shoot an app from its own local demo"). Its targets with no stable mark in
Rello are named in the list with a comment, `no mark:`.

`rello.home-scout.shots.ts` holds the screens of a homeowner's page, which The Home Scout draws. It is shot from that
app's own local demo with `--from home-scout`; its pictures go to `images/rello/` with the rest. A run of one list
leaves the other's pictures alone.
