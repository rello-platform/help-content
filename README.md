# help-content

Help Center articles for every Rello Platform app, and the package `@rello-platform/help-content`.

Spec: `RELLO TO BE BUILT/BUILD-|-WORKSTREAM/HELP CENTER/SPEC-HELP-CENTER-PLATFORM-261209.md` (HELP PAGES KA).

## What's here (v0.6.0, units P-1 to P-4 and P-8 to P-10)

| Path | What |
|---|---|
| `apps/<app>.yaml` | The app's name, help title, plans and (if it has any) reader roles. No support fields: support is `PLATFORM_BRAND`'s (R-15). |
| `topics/<app>.yaml` | The topic cards on the Help Center home. |
| `glossary/<app>.yaml` | "Words to know" and dotted-underline definitions. |
| `synonyms/_shared.yaml`, `synonyms/<app>.yaml` | Everyday words → the words articles use, for search. |
| `articles/<app>/<slug>.md` | One article: YAML front matter, then the body (`:::step`, `:::callout` blocks). |
| `shots/`, `images/` | Empty until P-9 (screenshot runner) fills them. |
| `src/` | The package: `types.ts` (every help type), `schema.ts` (the validators), `routes.ts` (root), `search.ts` (`./search`), `server.ts` (`./server`). `src/build/` is the content build (pure; not compiled into `dist/`, not exported). |
| `scripts/` | `check-content.ts` and `build.ts` (both run by the hook), the loader, the consumer test, the preview (`preview*.ts`, P-8). |
| `worker/` | The help-content Worker (P-3): serves the R2 bucket read-only, and counts views (P-10, `stats.ts`). `paths.mjs` is the one table of R2 keys and Cache-Control, shared with `scripts/publish-ci.mjs`. |
| `wrangler.jsonc` | The Worker `help-content`, its R2 binding `HELP_CONTENT` → bucket `rello-help-content`, and the `HELP_STATS` Durable Object. |

**Who an article is for (R-121).** An app file may list `roles` (`key`, and `alsoReads`: other roles whose articles this
one reads too). An article may then name `roles`; one that names none is for everyone. A role the app doesn't declare is
refused, and for an app whose roles are listed in `src/build/app-roles.ts` (Rallyroo) the build refuses an app file whose
role names aren't exactly those. The build applies `alsoReads` and writes the full list as `article.roles`, so an app only
checks that the reader's role is in it, and **the app must do that check itself**: the package doesn't hide anything. An
app with no roles builds exactly as before.

**The app's pages.** An app file may list `screens`, its page paths without a tab. Then a route or a step's `goTo` that
names any other page is refused. The list is checked by hand against the app's page files, so add one only after finding
its page. An app that lists none is not checked.

**A `#` in an address** (`/leads#details`) is refused, in `routes` and in `goTo`: name the page, with its `?tab=` if it has one.

**An app nobody can buy yet.** While every plan in an app file is `onSale: false`, its articles may name those plans.
From the first plan on sale, an article naming only off-sale plans is refused again (R-11).

`CHANGELOG.md` lists what each version added.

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
- its own output (R-31): before writing, every block and inline the compiler emitted (quick answer, body, steps,
  callouts, qa answers, captions, video transcript) must be a known kind with its fields. A null, an unknown kind or
  a wrong-typed field is an `output` refusal naming the path (e.g. `body[4].items[0].body[1]`): a compiler bug,
  not a content fix;
- a shot the body uses but the front matter doesn't list, or a listed shot that is neither in
  `images/<app>/manifest.json` nor a `standIn`;
- a picture the front matter lists that no step (`shot="…"`) or `::figure` shows: a reader would never see it. The
  content check names the file and the picture. Put it under its words or take it off the list.

A step can carry "Take me there" (R-19): `:::step{title="…" goTo="/dashboard/rate-widget" guide="rate-widget-new"}`.
`guide` is the app's `data-guide` key; the app leaves the link out when the key isn't on the page.

The last line is `BUILD <app>: <n> articles, <n> terms, <n> shots (<n> stand-in), grade max <x>, <n> refusals`.
Paste it in the PR body. After it, one `NEEDS A LOOK <app> <shot> <width>: …` line per entry in the screenshot
runner's `images/<app>/needs-a-look.json`. Those lines are a report for the reviewer, never a refusal.

## Shoot the screens (P-9)

`npm run shoot -- --app <app> [--only <shotId>] [--db-branch <br-…>] [--branch-expires <ISO>]` shoots the screens
listed in `shots/<app>.shots.ts` (typed `satisfies HelpShotList`) into `images/<app>/` (spec §4.6). Run it by hand
for each wave of articles, against the app running on your own machine on its demo branch. Never run it against
production or on a timer. Commit what it writes as a normal pull request.

- **It refuses before opening a browser** when the base isn't `http://localhost` or `http://127.0.0.1` (the port
  comes from the list's `port`), or when the app's mode probe (`modeProbePath`; PathfinderPro:
  `/api/dev/help-shoot-mode`) does not answer 200 naming a Neon branch, headers and body within 5 s. A 404 means the app is outside its dev
  guard. A redirect, or a `--db-branch` that isn't the branch the app reports, is also refused. Otherwise the first
  line is the mode line: `SHOOT app=… base=… db=<branch> branch-expires=<ISO|not-given> mode=demo-branch`. The
  runner only prints the branch id; it never creates or deletes branches.
- **Writes can't leave the browser.** Every request that isn't a GET is aborted and printed as `ABORTED …`, and every
  WebSocket is closed unconnected and printed as `ABORTED WEBSOCKET …` (a still picture needs none; a dev server's
  reload socket is refused too). In a video the socket is left open but joined to nothing, and printed the same way: a
  dev server's page reloads itself after 12 refused ones. An address in an `ABORTED` line, and in a video's `scene.json`,
  comes without its query and what follows a `#`: they can hold a figure.
- **Only the app the probe checked.** A request to any other origin (scheme, host and port) is aborted and printed,
  through every hop of a redirect chain: the runner walks the chain itself and checks each `Location` before it is
  requested. A hop to another origin, a loop or more than 10 redirects aborts the request and prints one
  `ABORTED GET <hop> … a redirect chain from <address> …` line. A navigation still ends on the chain's real final URL (the
  browser re-follows the hops the runner already checked); any other request gets the checked final answer.
  `data:`, `blob:` and `about:` stay in the page. After each navigation and step the page must still be on that origin, or the shot fails and its old
  files stay.
- **Personas.** With `signInPath: null` the app signs itself in as one persona for the whole run (PathfinderPro's
  `getDevSession` bypass), and shots for other personas are printed as `SKIPPED`. With a `signInPath`, each persona
  signs in with `GET <signInPath>?persona=<value>`.
- **Markers** are read from each target's box as fractions of the desktop picture and written into
  `images/<app>/manifest.json`. Nothing is drawn into the pixels. A target matching 0 or 2+ elements fails that shot,
  and so does a target that isn't visible (no size, `display: none`, `visibility: hidden`, or opacity 0 on it or an
  ancestor); its old pictures and manifest entry stay. The manifest holds one marker list per shot, measured at desktop.
  The build draws each box a little outside the measured place (`src/build/outlines.ts`), so its border doesn't cover the
  words it marks; the manifest keeps the measured place. Where two boxes are close above and below, each gives up room there
  and gets more at its sides, so its round corner stays off the first letter. A mark has a number (`n`) only when each guide
  that shows it calls it "number 2" in its words; the content check refuses any other, because a number's badge covers words.
- **An outline must not hide a word** (prompt 365). A box whose outline would run over the label of the field it marks fails by
  name: mark the element that holds both, `div:has(> label[for='email'])`. For a dialog or an open menu, which lies over the
  page's own words, add `inside: true`: the outline is then drawn on its edge, not outside it. Only a field's own label is
  checked; look at the picture for other words close to a mark.
- **Masks.** Every `[data-help-mask]` element (`rate`, `date`, `count`, `time`; R-27) and every selector in the shot's
  `mask` is painted as a flat box in the `--neutral-200` token colour (fallback `#E5E7EB`). It is painted by the page,
  in the element's own place in the stacking order, so a menu that opens over a masked value stays in the picture.
  A masked canvas, picture, video, frame, SVG or form control is filled the same colour by an SVG filter, so its own
  painted content can't change the picture either. A masked part of a drawing (a label inside an SVG) is hidden whole instead,
  and nothing moves; when the page keeps it visible all the same, no picture is taken and the shot fails and names it (R-148).
- **Only a page that stands still is kept** (prompt 401, R-142). From the moment the masks are on until a look after the picture,
  any node added or removed and any words changed, in the page or in any frame, throw the picture away; so does a frame that
  comes, goes or is loaded again, and any figure left open. A figure already open just before the picture costs the try too, and
  no picture is taken (R-145). The masks then go on afresh and it is taken again, 3 times in all. After that the
  shot, or the video's step, fails and says where the page kept changing, and the old picture stays. A CSS animation, a caret
  or a spinner that only turns is no change. A value inside a component's own shadow root is neither masked nor watched.
- **Pictures** are WebP quality 80 from Chromium's own encoder: 2× for desktop and 3× for phone, named
  `<shotId>.<width>.<sha8>.webp`. The manifest's `w`/`h` are the picture's pixel size.
- **"Changed a lot."** Each picture is compared with the committed one as decoded (pixelmatch, threshold 0.1).
  - Over 2 % of pixels changed (or a new shot): the new picture is written and listed in
    `images/<app>/needs-a-look.json` with the articles that use it.
  - 2 % or less: the old file stays, unless a marker moved by more than 0.5 % of the picture. Then the new picture
    is written so that picture and markers agree, but it isn't listed.
  - A cover that changed (a figure covered now that wasn't, or the other way round) is always written, however small the
    change (prompt 365). It isn't listed either. Where each picture was covered is remembered in `images/<app>/covers.json`,
    by picture file (prompt 401): commit it with the pictures. A picture it doesn't know is written once. Only the picture tool
    reads it; it isn't in a bundle and isn't published.
  - **If your branch has new pictures** (`covers.json`): 1. Merge main, then take your pictures again with the tool; each is
    written once, because where the old one was covered isn't known. 2. Commit `images/<app>/covers.json` with the pictures and
    the manifest. If it clashes in a merge, keep every line of both sides. 3. If you can't take them again now, change nothing:
    a picture `covers.json` doesn't know is written at its next shoot.
  - The run prints one line per picture, `PICTURE <shotId> <width>: written (<why>)` or `: kept, N % changed`, and counts
    both in its last line.
  - The list holds this run's entries only. Files the manifest no longer names are deleted. On a full run, manifest
    entries for shots no longer in the shot list are dropped.
- Exit 0 when every shot it ran was shot; 1 when refused or when a shot failed; 2 for bad arguments or a bad list.

Chromium is Playwright's headless shell. It is a devDependency with no install script, so `npm ci` downloads no
browser (Workers Builds and publish.yml stay browser-free). `npm run test:shoot` installs it on first use
(`npx playwright install --only-shell chromium`, about 200 MB under `~/Library/Caches/ms-playwright`). Then it runs
the browser tests against `test/fixture-app/`.

### Shoot an app from its own local demo (Rallyroo)

Rallyroo's app ships no picture route and no demo sign-in, on purpose. Its own repo starts the demo and writes the
sign-in files, and the picture tool asks that demo which run it is:

```
# in a clone of Rello with no .env file, once a day (Rello: scripts/help-demo/README.md)
scripts/help-demo/demo.sh db && scripts/help-demo/demo.sh seed && scripts/help-demo/demo.sh start --role A
# here
npm run shoot -- --app rello --sessions <that clone>/node_modules/.cache/help-demo
# back there
scripts/help-demo/demo.sh stop
```

A homeowner's page is drawn by The Home Scout, so its screens are a second list, shot from that app's demo:

```
# in a clone of The-Home-Scout with no .env file (its scripts/help-demo/README.md)
scripts/help-demo/demo.sh db && scripts/help-demo/demo.sh seed && scripts/help-demo/demo.sh start && scripts/help-demo/demo.sh session
# here
npm run shoot -- --app rello --from home-scout --sessions <that clone>/node_modules/.cache/help-demo
```

That list is `shots/rello.home-scout.shots.ts` and says `servedBy: "home-scout"`, so the database asked for is
`home_scout_help_demo`. A run of either list leaves the other's pictures and manifest entries alone.

A list with `localRun: { answerPort }` is this kind (scripts/shoot-local.ts; the list `satisfies LocalShotList`). Before
a browser opens, the run is refused unless the demo's answer at `127.0.0.1:<answerPort>` names the database
`<app>_help_demo` (from the app's slug, so no list can name another), development mode and the app's port. No answer is a
refusal too. Every person's sign-in file must be there, in date and good for localhost only. Such a list can't name a
second origin or let a write out, and the page must stay on `http://localhost:<port>` like any other shoot.

Five things only a local list may use:

- `answer: { path, body }`: the page's own POST to that path gets this made-up answer inside the browser, and the app
  never receives it. Each use is printed as `ANSWERED`. Give it the shape of the app's own type.
  The path starts with `/api/`, or with `/apps/<other app>/api/` for another app's screen shown inside this one.
- `{ upload: "<selector>", file: "shots/fixtures/….png" }`: a step that picks a made-up picture.
- `{ place: "<selector>", top: { desktop: 560, phone: 480 } }`: a step that scrolls the element's top to that many px below the
  top of the view, for a page with a sticky header. It fails when the page can't scroll there or something
  covers it, even a cover that lets clicks through. `top: { phone: 16 }` alone scrolls the phone
  picture and leaves the desktop one where the page put it.
- a marker target by role and name, `role=button[name="Add window"]`, for a control with no stable hook.
- `phoneMarks: false` on a shot whose screen a phone lays out differently (a table drawn as cards): the markers are the
  desktop picture's alone, and the phone picture does not look for them.

Any list, local or not, may place something for the phone picture alone: `{ place: "<selector>", top: { phone: 120 } }`.
The desktop picture is taken as if the step weren't there. A list that isn't local and does so `satisfies
PlacedShotList`; a local list stays a `LocalShotList`. Use it where a phone
picture would otherwise miss the tab, box or card its step names; a marker still scrolls into view after it, so the marks
must fit the phone's view from where the element is placed.

Every run, of either kind, puts each shot's `alt` from the list in the manifest, printed as `WORDS` when it changed and
the picture wasn't retaken. `scripts/shoot-local.test.ts` fails when the two differ.

## Record a help video (R-111)

A how-to or getting-started article may have a video. Its files live in the repo under `videos/<app>/` (lowercase,
hyphenated names: an `.mp4`, a `.vtt` and an optional `.webp` poster), and the article's front matter names them:

```yaml
video:
  src: get-started-with-signature.mp4
  captions: get-started-with-signature.vtt
  poster: get-started-with-signature.webp
  chapters:
    - id: open-get-started
      title: "Open Get started"
      startSeconds: 0
```

The build refuses a missing file, a wrong type (by name or by its bytes), an MP4 that is not H.264 or not fast-start, one with
two sound tracks, or with one that is not AAC-LC by its own audio configuration (no sound is fine: a silent film stays a good
video), a file over its limit (MP4 10 MB, VTT 100 KB, poster 1 MB), chapters out of order, a repeated
chapter id, a chapter at or past the end, and a video on any other kind of article. It measures `durationSeconds` from
the MP4 (it is never typed) and emits R-111's object: `src`, `captions` and `poster` at
`/<app>/video/<sha8>.<ext>`, the transcript (the article's steps), `durationSeconds` and `chapters`. Publish uploads the
files to R2 under those content-addressed keys; the Worker serves them with their content type, immutable caching and,
for the MP4, byte ranges (206; 416 for a range past the end; 503 when R2 can't be read).
Every answer on a video address carries `Access-Control-Allow-Origin: *`, so a page on another web address may read the file.

**A film for a phone (R-203, R-208).** On a phone the computer's film is a small wide strip, so a video may have a second film, cut
upright (4 to 5) out of the first. A computer or a tablet always plays the first one.

```yaml
video:
  src: get-started-with-signature.mp4
  captions: get-started-with-signature.vtt
  poster: get-started-with-signature.webp
  phone:
    src: get-started-with-signature-phone.mp4
    poster: get-started-with-signature-phone.webp
    madeFrom: "0123abcd" # the first 8 of the computer film's sha256
  chapters: …
```

`tools/phone-films` makes both files and writes the field (its README says how). The bundle then has `video.phone`: `src`, `poster`,
and `width` and `height`, measured from the film. The captions, chapters and transcript are the video's own, so the build refuses a
phone film that isn't the same film: another number of pictures, another length, or other sound. The two must also play alike:
pictures and sound each start, leave out their beginning and run for as long as the computer film's, at its pace, and the film
lasts as long (edit lists counted, to 2 thousandths of a second). A file whose timing is laid out in a way the build doesn't
understand is refused for that, and never passes as the same. It also refuses one that isn't
4 to 5, a poster of another shape, and a field without `src`, `poster` or `madeFrom`; the limits are those above. **When the
computer's film is made again (a new recording, a new voice), `madeFrom` no longer fits and the build stops**: make the phone film
again, or take the `phone` field out, and phones play the computer's film.

`npm run record -- --app <app> --article <slug> --work <dir outside the repo> [--db-branch <br-…>] [--branch-expires
<ISO>] [--https] [--step <n>]` records the article from `shots/<app>.videos.ts` (scripts/record-core.ts) on the app
running locally on its demo branch, as for the pictures: the same mode probe, fenced browser and masks, painted before
every frame. Run it once per persona the plan names, then with `--assemble` to write `videos/<app>/<slug>.*` and print
the front matter (needs ffmpeg with libx264: `brew install ffmpeg`; the build itself needs no encoder). The captions are
the article's own step words; a click that tries to write fails its scene, so controls that save are pointed at. The work folder is refused
before anything is deleted or written when it, the article's folder in it, or a link on the way to either leads into this repository.

**A voice on a video (R-191).** The recorder writes a silent film. `npm run voice -- --app <app> --work <dir outside the repo>
--max-characters <n> [--max-requests <n>] [--env-file <file>] <slug> [<slug> …]` (scripts/voice-core.ts) speaks its script and
writes the `.mp4`, the `.vtt` and the article's chapter seconds. A script is `voice/<app>/<slug>.yaml`:

```yaml
film: 0123456789abcdef0123456789abcdef01234567 # the silent film's git blob id
seconds: 60 # how long the film runs
lines:
  - at: 1.3 # the second in the silent film this line belongs to
    chapter: open-your-profile # on the line that opens a chapter; every chapter, in order
    say: "Let's add a photo of you."
```

- **The silent film stays the source.** It is kept in main's history, and the script names it by its blob id, so the tool needs a
  clone with the whole history. For a new film: record it, commit it, put `git rev-parse HEAD:videos/<app>/<slug>.mp4` in `film`,
  then add the voice. Never voice a voiced video.
- **The caption is the line, word for word.** Write the app's own names as the app does; an `&` in one is read "and". Don't write
  an abbreviation that would be spelled out letter by letter (a test looks at every script).
- One request buys the whole script in one take. The film runs up to twice as fast between two lines, and down to half its speed
  where a line is longer than its moment.
- **It costs money.** `ELEVENLABS_API_KEY` is read from the environment or from `--env-file`; it is never an argument and never
  printed. A usable take is kept in the work folder, in a file this tool writes itself (the sound, the letters and their seconds):
  a take that is saved there is not bought again. Changing one word buys that whole script again. A take in the older form (it
  holds an `alignment`) stops the run. Don't delete it, or it is bought again: convert it, with `readAnswer` and then `keptForm` from
  `scripts/voice-core.ts`. Nothing else of
  what ElevenLabs sends is kept or shown: an answer that can't be used leaves only the reason, and an error its number and, when
  there is one, ElevenLabs' own short code for it.
- It stops, and writes nothing in the repository, with no key, more letters than `--max-characters`, more requests than
  `--max-requests` (40 when not given), an answer that isn't 200 or doesn't come in time, letter times for other words, sound that
  ends before the last letter, a line that doesn't fit its moment, or a missing film. It never asks twice by itself. No test calls ElevenLabs.
- Before the first request it proves, by doing it, that this computer can do what comes after one: read an MP3, make H.264 and AAC
  with the settings of the finished film, and write, move and delete a file in the work folder. If ffmpeg fails after a request all
  the same (gone, stopped, out of time), the take is kept, its sound not yet checked: run the same command again. If the take
  can't be written, the last line says that it was paid for and is lost.
- In a video's work folder the tool's own names are `take-….json`, `take-….json.part`, `take.mp3`, `film.mp4` and `voiced.mp4`. Keep
  nothing of your own under these names. It proves what it can do in a new folder, `proof-` and six letters, and deletes that folder.
  Any other file there is left alone.
- Finished files are laid ready in a folder of the run's own, `.voice-files-…` in the repository's root, with a copy of the old ones,
  and then moved. When one can't be moved, the old ones are put back. If that fails too, the last line names the files and the folder
  with the old ones, and no other run starts until that folder is gone.

**An app filmed from its own local demo (Rallyroo, prompt 469).** Start the demo as for the pictures ("Shoot an app from its own
local demo") and add `--sessions <that clone>/node_modules/.cache/help-demo`; leave out `--db-branch`, `--branch-expires` and
`--https`, which such a run refuses. A flag given twice, a flag with nothing after it and a word that belongs to no flag are bad arguments. The demo is asked the same questions as for the pictures, and every person the plan names
(with `--step`, that step's) needs a good sign-in file, before a browser opens. One run films everyone. `writes: "local"` lets
a scene save in the demo's own database, and nothing else is reached.

**A page that moves under the pointer (prompt 469).** Rallyroo's side menu narrows when the pointer leaves it, and everything beside
it moves. So a place counts once the target has stood there a quarter of a second, and when the pointer arrives the target is
measured again: if it is somewhere else, the pointer moves on to it, in the film too, at most four times. Just before every
press (a click, a tick, a picked file, a field typed in, in an iframe too) what lies under the pointer has to be the target,
something inside it or its own label. If not, nothing is pressed and the step fails, naming what was there. The press itself is looked at once
more as the browser hands it over, and stopped before the page hears of it when something else got it. The pointer goes to the target's
middle. When the middle can't be seen, because the target is partly past the edge of the view or cut off by a box or an iframe round it, it
goes to the middle of the part that can; the look and the press use that same point. A target under a sticky bar
fails the look: put a `scrollTo` before it. One under a link that covers its whole card does too: name the link.

**Another control inside the target is not the target** (a link in a tick box's label, a button on a card that is one link, a list's button in a
named box): name the one to press. A control is what the browser makes work, what has a control's role, what takes the focus or can be
typed in, and what has an `onclick` of its own. What holds an element is read as the page is drawn, so the words in a custom
element's button belong to that button. A decorative icon in a button is part of it too, with `tabindex="-1"` on it or not: hidden from screen
readers (`aria-hidden="true"`, on it or on a box round it in the button), with no role and no handler that can be seen. Any part of the target that React gives a
press handler of its own (`onPointerDown`, `onMouseDown`, `onPointerUp`, `onMouseUp`, `onClick` or a `Capture` form) is another control, icon or not, unless that handler
does nothing or only stops the event (below): a press there would do both things. The recorder can't tell a thing that only a script's `addEventListener` works: aim at such a thing by its own name.

**The release and the click are looked at too.** A page may change once it has heard the start of a press: a menu opens under the pointer, or the
button goes and another lies there. When the release or the click would then go to another control, that control hears nothing and the
step fails ("the press was stopped halfway"). One exception: a list that opens on the press and calls that release off itself, as
Radix's Select does with `preventDefault` on the document, is an ordinary press; its option hears nothing either way.

**What is round the target counts as another control there.** A button in a card or a table's row may hide or move as it is pressed, or a list may open
over it. The release or the click then lands on the card, which would do its own thing. The card hears nothing and the step fails when it, or
anything else that held the target, has a handler of its own for that release or click (`onclick`, `onpointerup`, `onmouseup`, or React's
`onClick`, `onPointerUp`, `onMouseUp` and their `Capture` forms), or takes the focus (`tabindex="-1"` too). It makes no difference whether that handler acts on
its background only, or whether a list calls the release off. An ordinary click on the target that goes up through the card is as good as ever. Not counted:
a menu, a list box, a dialog, a tab's panel and the page's `<main>` that take the focus only for what is in them, and a handler that does nothing or only stops the event.
React puts an empty `onclick` on whatever is given an `onClick`, so the recorder reads React's own handler, by its text. It only stops the event when it is a plain function
whose every statement is `stopPropagation()` or `preventDefault()` on its only parameter, and every one is reached; what is further out isn't asked then. Accepted:
`(e) => e.stopPropagation()`, `(e) => { e.preventDefault(); e.stopPropagation(); }`, the same as a `function`, with `return` before the last call, and as a minifier writes them. (`onclick`
set by the page itself may call `stopImmediatePropagation()` too; React's event has no such call.) Anything else counts as a handler that acts, though it may be harmless: a stop on `e.nativeEvent`
(React goes on all the same) or on another object, a condition, a statement after a `return`, a bracketed comma expression (`(e) => (e.preventDefault(), e.stopPropagation())`), and an `async` handler.

What this can't do:

- A handler that stops the click by calling another function, or that is wrapped (`useCallback` is fine, a library's own wrapper isn't), counts as one that
  acts: the step fails though nothing would have happened.
- A handler set with `addEventListener` on a card that doesn't take the focus can't be seen, nor can one that React calls because of where a
  thing stands in the app's code and not on the page (a list drawn in the body, whose card is elsewhere).
- When the target is taken out of the page altogether, the browser sends no click to anybody. The press then passes, whether the target acted on its start or not.
- A page that works its controls from a listener on the window or the document hears the release before it is stopped.
- A suggestion that is picked as the button goes down and is gone at once fails the step when another control lies right under it. Type
  the whole value instead, where the field takes it.
- On a page that rewrites itself whole (`document.open`), a listener of the page's own on the window hears the whole of a wrong press,
  from its start to its click, and may act on it. The button that was pressed hears nothing, and the step fails.

`{ press: "Enter" }` presses Enter in the field that has the focus, in a scene with `writes: "local"`, and fails when no field a person
can type in has it (a read-only one doesn't count). No other key can be named. The film shows it as it shows typing, by what it does; no key is drawn. A caption that says
to press Enter is up before it is pressed.

A step that fails leaves `<work>/<article>/failed-step-<n>.png` and `.txt`: the page as it was and its words, with the same covers
as every frame (`[covered]` in the words, for a covered iframe as a whole too). What a person can type in or pick from is left out with everything in it, however
the page makes it so: a field, editable text, a document in `designMode`, and an iframe that lies in one of them. When the page can't be covered, neither is kept and the run says why.

**R-112: a brand-new account doing each step.** A scene with `writes: "local"` lets the page's own writes (any method but
GET) reach the local app it records: the probed origin (localhost or 127.0.0.1 only) and the shot's local extra origin
(the local Home Scout). Each is sent once, never redirected, printed as `ALLOWED` and listed in the run's `allowed`. Every
other origin stays refused, every method (R-102), and the plan's `quiet` paths stay aborted on both. Only such a scene may
`type` (made-up text, at most 80 characters, one frame per character), `slide`, `upload` a file from `shots/` (the file picker
opens and the repo's file is chosen) or `click` inside a frame. In every video scene a production-host read that a
local app writes into its own page (listed in `LOCAL_COPIES`, scripts/shoot-core.ts: today Home Scout's uploaded-logo
path, a name ending in .png, .jpg, .jpeg or .gif, with no dot segment as written) is answered from the same path on the
local extra origin, never from the production host; any other path on that host is still refused. Persona state for a recording is reset on the throwaway demo branch only.

**Made-up answers in a scene (prompt 479), for an app filmed from its own local demo.** Some things can't happen on this Mac: a text that would be sent, a
photo put into storage. The scene gives the page the answer itself, and the app isn't asked:

```ts
answers: [
  { method: "POST", path: "/api/uploads/presign", times: 1, body: { uploadUrl: "/api/made-up/photo.jpg", publicUrl: "/api/made-up/photo.jpg" } },
  { method: "PUT", path: "/api/made-up/photo.jpg", times: 1, body: {} },
  { method: "GET", path: "/api/made-up/photo.jpg", times: 1, file: "shots/fixtures/demo-megan-photo.jpg" },
],
shown: "img[alt='Your photo']",
```

GET, POST, PUT and PATCH, matched exactly by method and path on the app's own address: a query, a longer path or another address is another request. The
status is always 200. A path is `/api/…`, or `/apps/<app>/api/…` for an app shown inside this one, with no query. `times` is 1 to 20 for each entry. `file` is a PNG or JPEG in `shots/`, for a GET. It is shown as it is: for a photo the scene has cropped or zoomed, give one that is cropped the same way. Two answers to the same request are given in their order. `times` is exact: the scene
fails when the page asks less often, never, or once too often (the app isn't asked then either). A request the scene doesn't name goes the way it always goes. Each one
answered is printed as `ANSWERED` and listed in the scene's `scene.json`. A scene that continues has its own answers and none of the scene before.
**An answer never stands in for a step the screen would contradict (R-131).** So `shown` has to say what the page shows once the step is done, and the scene fails when its
last picture doesn't show that: some of it has to be in the view, not cut off by a box round it, and not see-through (less than a fifth of it left), just before that picture and just after it. `waitFor` takes no
picture and `hold` only makes the last one longer, so after a `waitFor` for a result, point at that result (`{ point: … }`). What is drawn over it, a mask among them, isn't looked at: look at the
last picture yourself. The recorder can't know the rest: whoever writes the plan checks that the words are true in the real app, and that no later scene
shows the opposite, for the app has saved nothing. A page the browser goes to is never made up, nor anything outside `/api/`.

**A file to upload may be a `.csv` too**, from `shots/` like the pictures, with made-up people only. No `.xlsx`.

**`{ slide: "<selector>", to: 1.5 }` moves a slider (prompt 479)**, in a scene with `writes: "local"`: the pointer takes the knob, drags it and lets go, and the page hears what it
hears from a hand. The step fails when the slider isn't on that value at the end, or when the value is outside its range or between its steps. Only the browser's
own slider (`<input type="range">`), lying down, from left to right; none in an iframe, and none that a page draws itself. With `say: true`, and a caption still waiting to be shown, that caption is up before the knob is taken.

**A video from more than one of our demos (prompt 479).** Each scene says which demo draws it: `demo: "home-scout"`, `"harvest-home"`, `"the-oven"`, or the list's own app
(`"rello"`). Once one scene says so, every scene does. The names are fixed in scripts/record-demos.ts; a plan can't bring an address. For each other demo the command takes
`--demo-<name> <that clone>/node_modules/.cache/help-demo`, and every demo the run films is asked before a browser opens:

- **Home Scout** has a shot list of its own, `shots/<app>.home-scout.shots.ts`. Its address, its people (`persona` is a key of that list), its hide list and its check are
  used, and its sign-in files are read from the folder given. No scene continues from one address to the other.
- **Harvest Home and The Oven** are shown inside Rallyroo at `/apps/<name>`, signed in as the same person, so a scene may continue into them. Rallyroo's own check comes first. Then
  the run that their `demo.sh start` left in that folder has to say it is ready, and what answers on their port has to say it is that app. They can't say which database they
  are on; that rests on `demo.sh`, which starts them on the demo's own and no other. A scene that comes to a page of theirs, or to an iframe of one, and doesn't name that
  demo fails before a picture is taken. The addresses of the page and its frames are looked at once more when a picture has been taken, before it is kept.

**`unhide: ["aside[aria-label='Setup guide']"]`, beside `article`, shows what the shot list's `hide` hides**, in that video alone. Each selector is written as the list has it. The
pictures and every other video hide it as before.

**An iframe with scripts off.** A scene may name iframes by title (`maskFrames: ["Your signature, as it will look in an
email"]`) when the masks must reach one that is on no origin of its own, such as PathfinderPro's signature Preview
(`<iframe sandbox="" srcdoc>`). The same masks and hide list are painted in it before every frame; the scene fails if a
named iframe appears in none of its frames, or reloads between the paint and the picture.

**A mask names a thing, never its state (R-145).** `check:content` refuses `:not(`, `[hidden`, `:visible`, `[aria-` and
`[data-state` in a `mask` of any list in `shots/`: the tool covers what a mask matches when the covers go on, and doesn't watch
attributes. Mask the thing itself; a mask that matches something hidden does no harm.

**A frame nobody named (prompt 365).** A picture or a video frame is refused when an iframe on the page holds a
`data-help-mask` element and isn't one the masks reach, or can't be read; the message names the iframe. For a picture,
add a step that names it (`{ frame: "<its title>", waitFor: … }`); for a video, add its title to `maskFrames`.

Every scene loads its `path` afresh, unless it says `continues: true`: then it picks up the page the scene just before it
left (same persona, extra origin and writes; recorded in the same run, so not with `--step`), and a value typed in one
step is still there when a later step saves it.

**R-113: a video of one section.** When an article's steps split by audience under `##` headings (the owner's steps, then
a team loan officer's), one brand-new account sees only one of them, so a video may cover one section. The plan names
it (`section: <the ## heading's id>` beside `article` in `shots/<app>.videos.ts`), and the plan then has one scene per
step of that section only, `step` counting from the section's first step; captions and chapters are that section's step
words. `--assemble` prints `section:` into the front matter block, and the build then takes the transcript from that
section only. The build refuses a section that is not a `##` heading of the article, one that holds no steps, and a
malformed id; the recorder refuses those too, a scene count that doesn't match the section, and a plan whose section
differs from a ready video's front matter. The section is cut out in one place (`sectionBody`, src/build/bundle.ts).
The bundle's video object is unchanged (R-111 point 3; no `section` key); a video without `section` covers every step,
as before.

```yaml
video:
  src: turn-on-your-lenders-and-set-how-youre-paid.mp4
  captions: turn-on-your-lenders-and-set-how-youre-paid.vtt
  poster: turn-on-your-lenders-and-set-how-youre-paid.webp
  section: steps-on-your-own-plan-or-as-a-team-s-owner
  chapters:
    - id: open-my-rates
      title: "Open My Rates"
      startSeconds: 0
```

## Publishing (P-3): every push to main, no step to remember

Workers Builds runs `npm run publish:ci` (`scripts/publish-ci.mjs`) on every push to `main` (R-3). Nobody runs it
from a laptop. **No R2 object is ever overwritten (R-30):** every key names its content, and is written only when absent.

0. `WORKERS_CI_BRANCH` set and not `main` → exit 1 before anything. A shallow clone is deepened, so each article's
   `updatedAt` is its own last commit (on a depth-1 clone every file reads as HEAD); if it can't be, the run fails.
1. Builds every app (`npm run build -- --all`); a refusal exits 1 and uploads nothing. Each pointer must pass
   `worker/pointer.mjs` (the Worker's own validator) before anything is uploaded.
2. Per app: the pictures and video files R2 lacks, at most 6 at a time (`FILES_AT_A_TIME`, R-204: Workers Builds stops a
   run after 20 minutes); once every one is there, `<app>/v/<commit>/bundle.json`, then one immutable **pointer record** at
   `<app>/pointers/<13 digits: 9999999999999 − commitTime ms>-<commit>.json`. After a failure no other file is started, the
   ones under way are waited for, and neither the bundle nor the record is written. A key that already holds the same bytes
   (a re-run) is left alone; one that holds different bytes fails the app. An R2 read that fails is UNKNOWN and
   fails the app: only wrangler's "The specified key does not exist." means absent.
3. `wrangler deploy --var WORKER_COMMIT:<commit> --var HELP_APPS:<apps>`.
4. Waits once, 11 s (`READ_WAIT_MS`: the Worker's 10 s pointer cache + 1 s; HA-102, R-35), then reads
   `<base>/<app>/current.json` from the Worker with an ordinary GET, no retry (`$HELP_CONTENT_BASE_URL`, else the
   workers.dev URL wrangler printed) and prints `PUBLISHED <app> <commit> (<n> articles)`, or `POINTER: newer <sha> is live`, or `FAILED`
   (an older commit served, or what is live couldn't be read: unknown is red).

**Which commit is current is decided by the Worker, at read time.** It lists `<app>/pointers/` (R2 lists keys
ascending, so the first is the newest commitTime) and serves the first **valid** record, walking past invalid ones
(at most 10). Two publishes in any order or interleaving end serving the newer commit. Equal commitTimes: the
commit string breaks the tie (ascending), the same way in either order. A record is valid only when it is the exact
pointer shape (`worker/pointer.mjs`: every field, no extras, `bundlePath` = that app's bundle key for that commit)
and its key names its own commit and commitTime.

| Path | Answer |
|---|---|
| `/<app>/v/<commit>/bundle.json`, `/<app>/img/<sha8>.webp` | `public, max-age=31536000, immutable` |
| `/<app>/current.json` (strong ETag `"<commit>"`, 304 on If-None-Match) | `public, max-age=30, must-revalidate`; the isolate reuses its answer ≤ 10 s, whatever the request's headers (HA-102) |
| `/<app>/stats.json` → `HelpStats { app, week, generatedAt, top: [{ slug, views }] }` (this ISO week's top 5) | `public, max-age=3600`; 503 `no-store` when it can't be computed, never an empty list in its place |
| `POST /e` (view beacon) | 204 counted; 400 / 413 / 415 not counted; 503 when the bundle or the counter can't be read |
| `/health` → `{ worker, apps: { <app>: <commit> \| null \| "unknown" \| { commit, newestRecord: "invalid", skipped, reason } } }` | `no-store` |

Anything else is 404. An R2 list or get that fails is 503, never 404; records that exist but are all invalid are 503
too. Check a merge went live: `GET <base>/<app>/current.json` → `commit` = the merge SHA.

R2 operations: per publish, per app, 1 get per picture + 1 put per missing picture, 1 get + ≤ 1 put for the bundle,
1 get + ≤ 1 put for the record, then 1 deploy and 1 read of current.json. Per current.json answer the isolate hasn't
cached: 1 list (Class A, limit 1) + 1 get (Class B), plus 1 of each per invalid record skipped.

### Views (P-10, R-13)

Apps send `navigator.sendBeacon(<base>/e, JSON.stringify({ app, slug, kind: "view" }))` (`HelpViewBeacon`) when an
article opens. The Worker adds 1 in the `HelpStats` Durable Object (SQLite, binding `HELP_STATS`, migration `v1` in
`wrangler.jsonc`), keyed (app, slug, ISO week in UTC). Nothing touches Neon, the hub or the app. A beacon is counted
only when `app` has a published bundle (its newest valid pointer record) and `slug` is an article in it; anything else
is 400 and counts nothing. "Popular this week" reads `GET <base>/<app>/stats.json`; when that can't be read, the
section is left out.

**CORS.** `sendBeacon` with a string sends `Content-Type: text/plain;charset=UTF-8`, a CORS-safelisted type, so it
needs no preflight, and a beacon never reads the answer. `POST /e` accepts `text/plain` and `application/json` (any
charset), at most 1024 bytes, body exactly `{app, slug, kind:"view"}`. `OPTIONS /e` (the preflight a `fetch()` with
`application/json` makes) answers 204 with `Access-Control-Allow-Origin: *`, `-Allow-Methods: POST`,
`-Allow-Headers: content-type`, `-Max-Age: 86400`, and no `-Allow-Credentials` (nothing reads a cookie). Every `/e` and
`stats.json` answer carries `Access-Control-Allow-Origin: *`.

## Measure reach (P-10)

`npm run reach -- --app pathfinder-pro --app-repo ~/PathfinderPro [--bundle dist/pathfinder-pro/bundle.json] [--base <url>]`
(`scripts/reach.ts`, spec §4.7):

```
REACH pathfinder-pro: X of Y pages have ≥ 1 tagged article (bundle <sha7>, PathfinderPro <sha7>, <UTC>)
EXCLUDED (redirect-only): <route> (<file>)     every run, found from the syntax tree (R-14 D-1)
EXCLUDED (help page): <route>
EXCLUDED (no plan on sale opens it): <route> (route-map row "<key>"[, cells <NAME>]: <mode> <cell>, …)   (R-70)
UNTAGGED: n of Y, then each route
DEAD TAGS: n, then each article route that matches no page, with its slugs
STAND-INS: n of m shots
```

Y = `src/app/(dashboard)/**/page.tsx` at the app's `origin/main` (it fetches first), minus help pages, minus
redirect-only pages (every path through the default export calls `redirect()`), and (R-70, D-1 amended) minus pages
no plan on sale can open. That last rule reads the app's route map (`src/lib/gateway/route-map.ts`) from its syntax
tree, never by running it. The table is what the module exports as `export const ROUTE_MAP` (R-77), followed to the
const object it names, never a const that only looks like a table. A page belongs to the row with the longest path at
or above it, and leaves Y when that
row's cell for every gateway mode (the plans on sale) sends the mode elsewhere: `upgrade`, `home`, or `gateway-home`
on a page below the row's own page. It resolves string literals, `const` strings, `const` objects, spreads of `const`
objects (later keys win) and computed keys from a `const` string; a cell that isn't a string in a column that isn't a
gateway mode is ignored. Any other shape (R-74) could open, close or move a page, so the answer is one line,
`REACH <app>: UNKNOWN (route map: <shape> at <row>)`, exit 1: a gateway cell that is a call or a condition, a whole
`cells: f()`, a spread, computed key or name that doesn't resolve (an import, a `let`), a spread at the row or table
level that doesn't resolve, or a path that isn't a string. An app without that file excludes nothing this way; a file
with no exported const `ROUTE_MAP`, or one that isn't a const object, is `UNKNOWN` too. So is a table the module might change after
its initializer, read by an allow-list (R-83). A second module-level value binding named `ROUTE_MAP` (a variable,
function, class, enum, namespace, import or re-export, its name quoted or not (R-87); types don't count) is `ROUTE_MAP declared more than once`. Every
reference to `ROUTE_MAP`, a const the table resolves through, or a const alias of one must only read: its declaration, a
type position, the sole argument of `Object.keys` / `Object.values` / `Object.entries` / `Object.freeze` /
`Object.isFrozen` / `JSON.stringify`, a chain whose value is a const's initializer, a comparison operand, a condition, a
return value, an untagged template's `${…}` or a value in such a literal, a spread reach follows into the table, or
the iterable of a `for…of` whose loop variable is a `const` (R-86; not `let`/`var`, an existing target or `for await`).
Anything else is `<chain> used as <kind> at line <n>`.

X = those pages with ≥ 1 article from `articlesForPath`, for the page, any `?tab=` the bundle uses, or a literal path
in the bundle that Next.js serves from the page: `/dashboard/locked/check-your-rate` credits `/dashboard/locked/[slug]`
(a literal page of that name would take it first). The bundle is the Worker's (`--base`, else
`$HELP_CONTENT_BASE_URL`, else `https://help-content.hellorallyroo.com`: 2 GETs, sha256 checked, no retry) or a local
file with `--bundle` (build it with `npm run build -- --app <app>` to measure a branch). A bundle or app repo that
can't be read prints `REACH <app>: UNKNOWN (…)` and exits 1, never a count.

## Use the package

```jsonc
// package.json — pin a tag, never a branch
"@rello-platform/help-content": "github:rello-platform/help-content#v0.3.0"
```

Three entries (spec §4.4):

```ts
// Server only (throws on import in a browser). The app passes its HELP_CONTENT_BASE_URL; the package reads no env.
import { createHelpLoader } from "@rello-platform/help-content/server";
const help = createHelpLoader({ appSlug: "pathfinder-pro", baseUrl: process.env.HELP_CONTENT_BASE_URL ?? "" });
const r = await help.get(); // "ok" | "stale" (last good copy + failure) | "unavailable" (no copy: HelpUnavailable, R-4)

// Browser: search over the bundle's prebuilt index. Each result carries a reason:
// "ok" | "no-match" | "too-short" (under 2 characters) | "unavailable" (the index can't be read).
import { createHelpSearch } from "@rello-platform/help-content/search";
const search = createHelpSearch(bundle); // at most 8 hits; AND, then OR when AND finds nothing

// Anywhere: "Help for this page" from the bundle's route map ([name] segments; ?tab= only through `search`).
import { articlesForPath, type HelpBundle } from "@rello-platform/help-content";
const forPage = articlesForPath(bundle, usePathname(), useSearchParams()); // [] for an unknown path
```

The loader caches per process (keyed `baseUrl|appSlug`): a check is reused for 60 s, concurrent calls share one,
a loaded bundle's picture and video addresses are absolute URLs on `baseUrl` (R-96), `current.json` is read with `If-None-Match`, and the bundle is fetched only when the commit changes and its sha256,
app and schema version check out. Before the swap it checks the bundle is usable (R-29): `articles.length` equals
the pointer's whole-number `articleCount`, every article has a string `slug` and `title` and an array `body`, every
`routes` value is an array, and `search.index` is present. A zero-article bundle under `articleCount: 0` is valid
(R-23). It goes no deeper on purpose: the build checks every block before writing (R-31). A failure is logged once
per change of state.

## Write an article

1. Add `articles/<app>/<slug>.md`. The file name is the slug: lowercase-hyphenated.
2. Run `npm run check:content`. Every refusal prints `file:line  path  message`. A `LOOK` line refuses nothing: it names an
   outlined picture that several steps show. Read each step beside the picture; a step whose thing isn't outlined needs its own.
3. A how-to title starts with a verb in `HOW_TO_VERBS` (`src/schema.ts`); add a verb in the same PR if needed.
4. Read it in the preview (below) at page, tab and phone size, then paste the `BUILD` line into the PR.

## Preview before you open a PR (P-8)

```sh
npm run preview -- --app pathfinder-pro            # http://127.0.0.1:4400/   (--port <n> for another port)
```

It builds the app's bundle (the same build and refusals as `npm run build`; a refusal prints and nothing is served)
and shows it with the published rello-ui components (`@rello-platform/ui`, a devDependency pinned to a tag), as the
app will:

| Page | What |
|---|---|
| `/` | The Help Center home (HelpCenterHome, M1) |
| `/<slug>` | The article as a page (HelpArticle, M2) |
| `/tab?path=/dashboard/rates` | The bubble's Help tab at 380 px (HelpTab, M3), listing `articlesForPath` for that route |
| `/phone/<slug>` | The article in a 390 px phone frame |
| `?plans=rates` on any page | The reader's plan, to see R-20's plan line; without it the plan is "not known" |

Stand-in pictures show rello-ui's "Stand-in" box. Presses that would reach the app (Message us, Yes/No, Take me
there) print a line in the preview's status bar instead; nothing is sent. It listens on this machine only: a
non-loopback `--host` is refused, a request with a non-loopback Host header gets 421, and every page's
Content-Security-Policy lets it load only from the preview itself. The first line it prints is the `BUILD` summary;
restart it to pick up edits. `scripts/preview.test.ts` (every article, the home and the tab, over HTTP) and
`test/preview-browser.test.ts` (hydration, search, the tab's open and Back, no other host) are its tests.

## Before you push

`npm install`, then `npm run hooks` once per clone (sets `core.hooksPath` to `.husky`; `npm test` fails until it is
set). The pre-push hook runs typecheck, compile, stale-`dist/` check, tests, the screenshot runner's browser tests
and the preview's browser test (`npm run test:shoot`), the consumer test, lint and the content check. It runs both test commands through
`scripts/strict-test.mjs`, which refuses any `not ok` line even when the exit
code is 0 (a `describe()` that throws while registering drops its tests and exits 0 on Node 22); only a real
`# TODO` / `# SKIP` directive is excepted, never a test name that contains one. Put setup that can
throw in `before()`, never in a `describe` callback. Never `--no-verify`.

## Releasing

Bump `version` in `package.json`, `npm run compile`, commit `dist/`, merge, then push tag `vX.Y.Z` (it must equal
the version). `.github/workflows/publish.yml` runs on that tag only.
