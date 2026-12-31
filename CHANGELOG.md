# Changelog

## Unreleased (prompt 607: a phone film has to play at the same times)

- The build also compares when each film's pictures and sound play: where each starts, what is left out at its beginning, how
  long it runs and at what pace, and how long the film lasts (edit lists counted). Before, a phone film whose sound started late
  passed. A file whose timing the build doesn't understand is refused. All 56 phone films pass.
- Publishing calls wrangler's messages for a host name it can't resolve and for a request that timed out "no connection".
- `tools/phone-films`: a proof belongs to its plan's digest, and a step that isn't in order ends with 1. `put.py` now takes
  `<work>` too.
- Two comments say the same without a person's name.

## Unreleased (prompt 594: a film for a phone on all 56 videos)

- A video may have a film of its own for a phone, upright, 4 to 5: `video.phone` with `src`, `poster`, `width` and `height`
  (`HelpVideoPhone`). It is optional, and `schemaVersion` stays 1: an app that doesn't know it plays the film it played before. The
  loader makes both addresses absolute, so an app needs this version of the package before its player uses the field.
- The build refuses a phone film that isn't the same film as the computer's (pictures, length, sound) or was made from an
  earlier take of it. Publishing uploads both files before the bundle.
- All 56 videos have one. The tool that makes them is `tools/phone-films`.
- Publishing: a wrangler that doesn't end is stopped, with the processes in its group, and can't hold up the run: one that got
  away from the group is no longer waited for. Every file that failed is
  named, with Cloudflare's status or error code instead of what wrangler printed. No name or password of a clone address is logged.

## Unreleased (prompt 594: quicker publishing, and a small install)

- Publishing asks for up to 6 pictures and video files at the same time instead of one after another. The bundle and then the
  pointer record are still written only after every file of that app is there, nothing is overwritten, and an answer that can't
  be read still fails the app. After a failure no other file is started, and those under way are waited for.
- The help pictures and videos are left out of the archive that npm installs this package from (`.gitattributes`). Nothing an
  app imports changed. Tags from before this one stay as they are.

## Unreleased (prompt 574: a voice on the PathfinderPro videos)

- All 40 PathfinderPro videos have the same voice as the Rallyroo ones, captions that say the same words, and chapter and running
  times to match. No film was taken again; each runs at the pace of its words. The scripts are in `voice/pathfinder-pro/`.

## Unreleased (prompt 573: American words, and a voice on the videos)

- Every guide, caption, term, topic and picture text says it as an American would: check a box, click a button, press a key. No
  step means anything else. Chapter ids keep their old words, because people may have saved a link to one. The step headings that
  changed have a new `#address`. A test fails when the word tick, untick, or one with -s, -ed or -ing comes back in the text of a
  built guide, term or topic, in a caption, or in a picture's description.
- A help video may have one AAC-LC sound track. Two, or one that is anything else, are refused with the reason. A silent video is
  still fine.
- `npm run voice` puts a voice on a silent film from a script in `voice/<app>/`, with captions and chapter times to match. One run
  sends at most 40 requests, or `--max-requests`. It writes all of its files, or puts the old ones back; if that fails too, a
  folder with the old ones stays, and no other run starts until it is gone. Of what the voice service sends it keeps only a
  take, in a file of its own. It sends no request before this computer has shown that it can do all that comes after one.

## Unreleased (prompt 497: one key for each plan name in an article)

- The build writes one plan key for each plan name into an article, the first in the app file, so the page prints each name
  once. The app's own list of plans is unchanged, and so is every article whose plans have different names. Nothing an app
  imports changed. It comes out when rello-ui compares names.

## Unreleased (prompt 388: nine new Rallyroo views)

- Nine new Rallyroo pictures, each under the step it shows, and the new realtor prospect form down to its Create button.
- An outline that gives up room above or below, because another is close, gets 5.5 guide pixels at its sides instead of 3.5.
  Its round corner lay on the first letter of a label (HA-1770). It moves outlines in seven older pictures, one of them
  PathfinderPro's (`pfp.pipeline.quotes`); none covers more than it did, and no picture is retaken for it.

## Unreleased (prompt 365: outlines clear of the words, and no picture that is never shown)

- The build draws every box outline 3.5 guide pixels outside what it marks, kept inside the picture; two that would touch
  share the space. Every guide in every app gets it with no picture retaken, and the manifest keeps the measured place.
- No mark carries a number: the badge covered words, and no guide's words used one. Eight round marks become outlines, and
  no mark is lost. A number is refused unless each guide that shows the picture says it ("number 2").
- A picture listed at a guide's top that no step or figure shows is refused. Twelve were: three now sit under
  their words, nine came off the list.
- The picture tool's `place` step also refuses a target hidden by a cover that lets clicks through (HA-1291).
- An outline no longer hides words beside what it marks. Eight Rallyroo pictures mark each field with its label, five
  PathfinderPro pictures draw it on the dialog's or menu row's own edge (`inside: true`), and one marks the card alone. No
  picture is retaken. The picture tool now refuses a box whose outline would run over the label of the field it marks.

## Unreleased (prompt 370: PathfinderPro videos, batch 1)

- Steps grouped under `###` headings are now counted, transcribed and found by search, through one helper
  (`src/build/steps.ts`). It changes two guides: `give-a-loan-type-its-own-sample-borrower` (8 steps) and
  `duplicate-rename-or-delete-a-signature` (6). Every other guide builds to what it did before.

## Unreleased (prompt 345: Rallyroo's real pictures, part 1)

- The picture tool shoots an app from its own local demo: a list with `localRun`, and `--sessions <folder>`
  (scripts/shoot-local.ts). It is refused for any other database, host, port or mode, and when the demo doesn't answer.
  PathfinderPro's list, tests and way of shooting are unchanged, and nothing an app imports changed.
- Rallyroo's shot list and its first 28 pictures of 41. The other 13 are still stand-ins: 11 need Harvest Home, The Oven or
  The Home Scout, and 2 are held.
- The picture tool and the video recorder refuse a picture when an iframe they don't mask holds a `data-help-mask` element
  or can't be read, and name the iframe. Before, the figure showed and nothing was said (prompt 365).
- The picture tool and the recorder keep a picture only when nothing in the page or in any frame came, went or changed its words
  while it was taken. They take it up to 3 times, then fail and say where the page kept changing. Before, a figure that came
  after the masks could be in a picture, and could replace a covered one (prompt 401, R-142: HA-1470, 1520, 1540, 1541).
- Where a picture was covered is remembered in `images/<app>/covers.json`, not guessed from its colours, so a cover put on,
  taken off or moved is always noticed, over pale words too (HA-1471, HA-1472). Each picture is written once at its next
  shoot. Readers get none of it.
- A picture's number counts when only its digit is bold, and the start of a phone number doesn't (HA-1380, HA-1383). Two
  marks that share an edge no longer overlap (HA-1382). The `place` step looks at what is painted over its target, so a wide
  border or an inset shadow is a cover and a clear gradient isn't (HA-1384).
- The picture tool always writes a picture whose covers changed. Before, a change of 2 % or less kept the old file, so a
  picture with an open figure stayed after the figure was covered. It says of each picture "written" or "kept, N % changed".

## Unreleased (prompt 340: Rallyroo's help, part 2)

- Fourteen more guides: photo, logo, texts, booking hours, meeting types, calendar and trusted pros; loan corrections, a
  homeowner who can't get in, one who refinanced elsewhere, sponsored agents, home values, common questions,
  and an upload that didn't work. Every picture is still to come (`standIn: true`).
- Rallyroo lists one more page: `/configurations/brand`.

## Unreleased (prompt 333, R-120, R-121: Rallyroo's help, part 1)

- New app `rello` (Rallyroo Help): ten guides, five topics, ten words to know. Every plan is off sale, and every
  picture is still to come (`standIn: true`).
- An app file may declare reader `roles`, and an article may name the ones it is for. `alsoReads` says once that a
  broker-owner reads what a lo-owner reads. The bundle's `article.roles` is left out when an article is for everyone.
  New type `HelpRole` (`key`, `alsoReads`).
- `HelpAppConfig.roles`, `HelpAppConfig.screens` and `HelpArticleFrontMatter.roles` are optional: a config or front matter
  written for v0.7.1 compiles and validates as it did (prompt 347).
- The build refuses an app file whose role names aren't the ones its app has. Rallyroo's five are in
  `src/build/app-roles.ts`; an app with no list there may declare its own (prompt 347).
- An article's plan must be a key the app file itself declares: a word every object has, like `constructor`, was let
  through (prompt 347).
- An app whose plans are all off sale is accepted, and so are its articles. With any plan on sale, both rules are as before.
- "Sponsor" and "Upload" may start a how-to title.
- An app file may list its pages under `screens`; a route or a `goTo` naming any other page is refused. Rallyroo lists
  twelve. PathfinderPro lists none and is not checked.
- PathfinderPro's bundle is byte-identical, and v0.7.1's loader reads both apps' bundles.
- The asset-address test counts each app's picture and video files on disk (not the manifest or captions): with files the
  build must emit addresses, with none it must emit none.

## Unreleased (prompt 306: the masks reach PathfinderPro's signature Preview)

- The mask painter puts its style in with `evaluate`, not `addStyleTag`, which never returned in a frame with scripts off
  (`<iframe sandbox="" srcdoc>`). Painted frames that worked before are unchanged.
- A video scene may name `maskFrames` (iframe titles) so the masks reach a frame on no origin of its own.
- choose-which-loans-show-in-your-signature has its video: a brand-new account picking four loans and how the rate line
  shows (R-112).

## Unreleased (prompt 293, R-113: a video may cover one section of its article)

- A video may name one `##` section of its article (`section:` in the front matter, and in the video plan). The plan then
  has one scene per step of that section only; captions, chapters and the bundle's transcript are that section's step
  words. The build refuses an unknown section id, a section with no steps and a malformed id; the recorder also refuses
  a scene count that doesn't match the section and a plan whose section differs from a ready video's front matter. A
  video with no section covers every step, exactly as before: the five ready videos build byte-identical. The bundle
  contract (R-111 point 3) is unchanged.
- turn-on-your-lenders-and-set-how-youre-paid has its video: the owner's section (steps 1 to 6), a brand-new account
  turning on two lenders and saving its pay (R-112, R-113).

## Unreleased (prompt 292: Growth's next help videos, batch 1)

- A video scene may say `continues: true`: it picks up the previous scene's page where it left off, with no reload, so a
  value typed in one step and saved in a later one is still in the field. Only after the scene just before it in the
  plan, recorded in the same run, with the same persona, extra origin and writes; never on the first scene; a continued
  step recorded alone (`--step`) fails and names the step it continues.
- save-your-nmls-and-licensed-states and set-the-sample-borrower-behind-your-rates have their videos, each a brand-new
  account doing every step (R-112).

## Unreleased (R-112: help videos as a brand-new account; Rates and Check Your Rate videos)

- A video scene with `writes: "local"` lets the page's own writes reach the local app (the probed localhost origin and
  the shot's local extra origin), sent once, never redirected, listed in `allowed`; every other origin is still refused
  and the plan's quiet paths stay aborted. New actions for such a scene: `type` (made-up text, typed a character at a
  time), `upload` (a picture from `shots/`) and a frame `click`. A fulfilled local write counts as settled.
- In video scenes, Home Scout's uploaded-logo read on its production host is answered from the same path on the local
  Home Scout (`LOCAL_COPIES`); every other production path stays refused.
- get-started-with-signature is re-recorded from a brand-new account (2:47, 7 chapters; poster: Copy signature).
- get-started-with-rates (3:46, 9 chapters) and get-started-with-check-your-rate (3:33, 9 chapters) have their videos.
- Audit 27 HA-55 fixes: Check Your Rate step 8 masks the domain panel's "Can't check right now (checked …)" line (a test
  records it twice with different times and needs the same frames; its control shows the time without the mask), and
  step 8 is re-recorded. LOCAL_COPIES needs a .png, .jpg, .jpeg or .gif name and refuses any dot segment as written,
  raw or percent-encoded.

## Unreleased (R-111: help videos, and the first one, Get started with Signature)

- Videos live in the repo under `videos/<app>/`; a how-to or getting-started article's front matter names its `.mp4`,
  `.vtt`, optional `.webp` poster and `chapters`. The build refuses a missing file, a wrong type, an MP4 that is not
  H.264 or not fast-start or has sound, a file over its limit (MP4 10 MB), chapters out of order, a repeated chapter id,
  a chapter at or past the end, and a video on an explainer or faq. `durationSeconds` is measured from the MP4, never
  typed (a typed one is an unknown key).
- The bundle's ready video is R-111 point 3's shape: `status`, `src`, `captions`, `poster?`, `transcript` (the steps),
  `durationSeconds`, `chapters`; the files at `/<app>/video/<sha8>.<mp4|vtt|webp>`, made absolute by the loader (R-96).
  `BUILD` prints `videos ready X of Y slots`.
- Publish uploads the files to R2, content-addressed and append-only. The Worker serves `/<app>/video/<sha8>.<ext>` with
  its content type and immutable caching; an MP4 answers a byte range with 206 and Content-Range, a range past the end
  with 416, and an R2 failure with 503.
- `npm run record` records an article's video from `shots/<app>.videos.ts` with the picture runner's fence and masks on
  every frame, and `--assemble` writes the H.264 MP4 (yuv420p, fast-start, silent), WebVTT captions (the step words)
  and WebP poster.
- Types for the package: `HelpVideoChapter`; a ready `HelpVideo` gains `durationSeconds` and `chapters`;
  `HelpVideoFrontMatter` names files, not URLs, and has no `transcript`.
- get-started-with-signature has its video (2:36, 7 chapters).

## Unreleased (R-106: the Home Scout pages row in the Add to Website picture; shot list only, not in the package)

- pfp.rate-widget.add-to-website starts its frame view at the step's subtitle: on desktop Copy code and the whole "Add to
  one of your Home Scout pages" row, with its locked button, are in the picture; on phone Copy code is (the row is below
  it, R-104 rule 3). Its alt describes the new picture. pfp.upgrade.signature is unchanged (held for PathfinderPro #1280).

## Unreleased (R-103: a shot's own hide list; the fifth shoot)

- A shot may carry its own `hide`: CSS selectors hidden (visibility only, nothing moves) in that shot alone, in the
  page and the shot's frames, on top of the list's `hide`. `validateShotList` checks it as it checks the list's: a
  non-empty list of non-blank selectors. A selector that can't be used fails the shot by name. Made for Home Scout's
  "Changes not saved." line and its Retry, which the five pfp.rate-widget.* shots draw only because the runner aborts the
  editor's autosave PUT (R-101); PathfinderPro's own editors use the same card, so a list-wide hide would also hide a
  save error those screens should show.
- R-104 (HA-46): a frame `scrollTo` may say `align: "end"`. The target's foot then goes to the foot of the frame's view,
  24 px left below it, instead of its top to the top. Made for a step whose control (Next, Save) sits below more than
  the 718 px frame can show at once: the picture keeps the control the step presses, with as much as fits above it.
  `validateShotList` refuses any other `align`, and `align` on a click, a wait or a page step.
- R-104 pictures: pfp.setup.identity is scrolled to Save changes; the rate widget's loans, look and buttons shots put
  Next at the foot of the frame's view; the widget list's phone picture scrolls the frame into view;
  pfp.my-rates.lenders' phone picture is 1720 px tall, holding the whole lenders card. Their alts describe the new
  pictures.
- Types only for the package (`HelpShot.hide`, the scrollTo `align`): no consumer needs a new tag.

## Unreleased (R-95 A-2, R-101: the runner reaches PathfinderPro's local Home Scout inside its frame; repo tooling and shot list)

- A shot list may name `extraOrigins: ["https://localhost:<port>"]`: exactly one entry, https, the host `localhost`, an
  explicit port that is not the app's own, nothing after the port. `validateShotList` (and `runShoot`, for a list that
  skipped it) refuses http, any other host (127.0.0.1 and ::1 too), a path or a bare `/`, a query, a fragment,
  credentials and a second entry.
- A shot names it with `extraOrigin`. Only while that shot is captured, only GET requests to that origin are let out,
  and every redirect hop must stay on it. Every other method to it is aborted (Home Scout's autosave
  `PUT /api/admin/widgets/<id>` included) and printed as `ABORTED … the runner lets only GET out to the extra origin`.
  In any other shot it is aborted like every other origin. `allowPost` and `allowRequest` are unchanged (probed origin
  only). The run reports the GETs let out (`extraGets`, and `extra-origin GETs N` in the last line).
- `--https` (no value): the base becomes `https://<host>:<port>` for an app on local https (PathfinderPro's
  `run-local.sh --home-scout`). A shot naming the extra origin is shot only in such a run; otherwise it is skipped by
  name. The browser context ignores certificate errors only when the base is https or the shot names the extra origin,
  both localhost by the rules above; nothing is installed in a keychain or trust store. The mode probe needs the app's
  CA for that one process (`NODE_EXTRA_CA_CERTS=<app clone>/.help-shoot-tls/ca.pem`); its refusal says so.
- Frame steps: `{ frame, click | waitFor | scrollTo }`, where `frame` is an iframe's `title` and the target is
  `{ text }` or `{ role, name }`, matched exactly and strictly (0 or 2+ matches fail the step). `scrollTo` scrolls the
  framed page to the target (80 px headroom), then the page to the frame. The shot's frames (those on its extra origin
  and those its steps name) get the same settle wait (a "Loading…" line inside them holds the capture), masks
  (`[data-help-mask]` and the shot's `mask`) and `hide` list (Next's dev badge) as the page.
- Shot list: pfp.setup.identity and the five pfp.rate-widget.* entries name https://localhost:3004 and wait inside the
  frame; the rate-widget shots mask the live preview's "Updated: <today>". The articles keep `standIn` until the fifth
  shoot replaces the pictures.
- Types only for the package (`HelpShot.extraOrigin`, `HelpShotList.extraOrigins`, the frame step and target types),
  used by this repo's shot lists: no consumer needs a new tag.

## Unreleased (R-97, R-99: one named PATCH or POST for one shot; R-93: the `price` mask kind)

- A shot may name `allowRequest: { method: "PATCH", path }` (`HelpShot` in `src/types.ts`): the runner lets exactly
  that method and path out, on the probed origin, while it captures that shot only. No query or fragment (an empty `?`
  too), never redirected, answered once through the route; any status, 409 included, reaches the page. Every other
  non-GET stays aborted. `validateShotList` refuses any other method, a path that isn't a plain `/api/…` path, and an
  extra key. The list-level `allowPost` rule is unchanged.
- R-99: `allowRequest.method` may also be `"POST"` (PathfinderPro's people POST, which answers 409 with the charge
  terms in a local help shoot). Everything else stays as above; PUT, DELETE, GET and lowercase methods are refused.
- The runner knows the `price` mask kind (it already covered every `[data-help-mask]`; it no longer prints a NOTE).
- Types only for the package, used by this repo's shot lists: no consumer needs a new tag.

## 0.7.1 (R-96: pictures load in the app; the loader gives absolute asset addresses)

- A bundle from `createHelpLoader` carries every asset address as an absolute URL, `<baseUrl><path>`:
  `images[*].desktop.src` and `.phone.src`, and a video's `src`, `captions` and `poster`. Before, an app's page asked
  its own host for `/<app>/img/<sha8>.webp` and got 404. Only a path starting with one `/` changes; routes, `goTo`
  paths and link hrefs are the app's own pages and stay. The bundle file on the content host is unchanged.
- A patch release: no type or export changes. A consumer must not add the content host to these addresses itself
  (none did).

## Unreleased (R-70: reach counts the pages a buyer on a plan on sale can land on; repo tooling and content, not in the package)

- `npm run reach` leaves out of Y each page whose route-map row (`src/lib/gateway/route-map.ts`, read from the syntax
  tree) sends every gateway mode elsewhere (`upgrade`, `home`, or `gateway-home` below the row's own page), and prints
  each as `EXCLUDED (no plan on sale opens it)` with the row and its cells. No route map: no change. A route map with
  no readable table: `UNKNOWN`.
- R-74 (HA-740): a route-map shape reach can't read is one `REACH <app>: UNKNOWN (route map: <shape> at <row>)` line
  and exit 1, never a count: a call or condition in a gateway cell, a whole `cells: f()`, a spread, computed key or name
  that doesn't resolve, a row- or table-level spread that doesn't resolve. Literals, `const` strings and objects,
  spreads of `const` objects and computed keys from a `const` string still resolve; a non-literal cell in a column that
  isn't a gateway mode is ignored. The `KEPT` line is gone.
- R-77 (HA-760, HA-761): the route table is the module's `export const ROUTE_MAP`, followed to the const object it
  names, never the first table-shaped const. No such export, or one that isn't a const object: `UNKNOWN`. Rows are
  read whole by the R-74 rules, so a const-string computed `path` / `cells` key makes a row.
- R-78 (HA-762, HA-763): a table the module may change after its initializer is
  `REACH <app>: UNKNOWN (route map: <shape> at line <n>)`: `ROUTE_MAP` declared twice, or an assignment, `++`/`--`,
  `delete`, method call, non-reader call argument or `let`/`var` alias touching `ROUTE_MAP`, a const the table resolves
  through, or a const alias of one. `ROUTE_MAP[key]` with a run-time key is a read, not an alias.
- R-83 (HA-764, HA-765): the R-78 rule checks are replaced by an allow-list. Any second module-level value binding
  named `ROUTE_MAP` (enum, namespace, import, re-export included) is UNKNOWN, and every reference to a watched name
  outside the five read contexts is `UNKNOWN (route map: <chain> used as <kind> at line <n>)`.
- R-86: a sixth read context, the iterable of a `for…of` whose loop variable is a `const` declaration (PathfinderPro
  route-map.ts:702). A `let`/`var`/`using` loop variable, a `for…in`, an existing target and `for await` stay UNKNOWN.
- R-87 (HA-766, HA-767): a re-export whose name is quoted (`export { x as "ROUTE_MAP" }`, `export * as "ROUTE_MAP"`) is a second `ROUTE_MAP`, UNKNOWN like the unquoted one.
- A literal path in the bundle credits the page Next.js serves it from (`/dashboard/locked/check-your-rate` →
  `/dashboard/locked/[slug]`).
- Content: "What a preview page shows" (the 13 preview routes) and "Why does Refi Radar say Coming soon?". `/login`
  and `/checkout` left the route tags (the bubble mounts only in the dashboard); "Checkout didn't go through" is a faq
  now ("Why didn't my checkout go through?"), same slug and body.
- PathfinderPro at 4841c1d: 27 of 27 (was 12 of 31).

## 0.7.0 (R-49: the runner waits for the page; R-59 adds `HelpShot.height` to the package types)

- Before it captures, the runner waits until the page's own requests have settled (none in flight for 500 ms) and
  nothing on the page is `aria-busy="true"` or shows a "Loading…" status. It waits after the first load, after the
  last step and after any scroll. Past the limit (20 s; `settleTimeoutMs` in tests) the shot fails as "the page never
  settled …", naming up to three pending requests or the loading indicator. A loading state is never captured. From
  the first PathfinderPro shoot (a1-89): 4 of 7 pictures had caught a loading state.
- A marker target below the fold is scrolled into view before markers are measured (up to 80 px of headroom above
  it, never more than the room left below it: at the page's end the scroll is clamped and the target lands lower). A target, or the targets together, taller than the view fails the shot by name ("… is taller than the
  view (H px in a V px view)"). On the phone picture the scroll is best effort.
- R-59: a shot may set its own viewport height per width, `height: { desktop?, phone? }` (whole CSS px, 1–4000;
  `HelpShot.height` in `src/types.ts`), for a target taller than the list's view. The picture is that much taller;
  the app never changes for a picture. `validateShotList` refuses a non-number, 0 or less, more than 4000, a fraction,
  another width key, an empty or non-object height.
- R-59: on the phone picture (markers are measured on desktop only) a target taller than the view has its top
  scrolled to the top of the view, with no step-back, and the page settles again after that scroll.
- Fixture pages `/late`, `/hang`, `/never`, `/below`, `/at-end`, `/taller`, `/tall-below`, `/tall-lazy` and
  `test/shoot-wait.test.ts` (10 tests; 5 red on 1d0e9f01, `/at-end` red on 96de8496, the R-59 ones red on 07b871af).
- HA-640: the runner guards' healthy control prints the run's lines when it fails (`test/shoot-guards.test.ts`).

## 0.6.0 (P-8: the article preview; repo tooling, not in the package)

- **`npm run preview -- --app <app> [--port 4400] [--host 127.0.0.1]`** (`scripts/preview.ts`, `scripts/preview-core.ts`;
  spec §4.2 "Preview before publish"). Builds the app's bundle with `buildApp` and serves, on loopback only, the home
  (`/`), every article (`/<slug>`), the bubble's Help tab at 380 px (`/tab?path=<route>`, `articlesForPath`) and a
  390 px phone frame (`/phone/<slug>`), rendered on the server and hydrated in the browser with the published
  rello-ui components. Refuses a non-loopback `--host`; answers a non-loopback Host header with 421; every page
  carries a Content-Security-Policy that allows only the preview itself.
- devDependencies: `@rello-platform/ui` `github:rello-platform/rello-ui#v2.66.0`, `react`/`react-dom` 19.2.3 (as
  PathfinderPro), `@types/react` 19.2.7, `@types/react-dom` 19.2.3. `next` is not installed: the preview's esbuild
  bundles alias rello-ui's `next/link` import to a plain anchor (`scripts/preview-next-link.ts`).
- Tests: `scripts/preview.test.ts` (smoke: `/`, every article's h1, the tab for `/dashboard/rates`, the phone frame,
  404, CSP, the Host and bind refusals; prints `articles previewable: N of N in the bundle`) and
  `test/preview-browser.test.ts` (hydration with no console error, search in the page, the tab's open and Back focus,
  no request to another host, the policy refusing one).
- `.github/pull_request_template.md` asks for the `BUILD` line and the preview command.

## 0.5.0 (P-10: measurement; HA-102)

- **Event types finalised against PathfinderPro's `POST /api/help/events` (origin/main 3648dc36).** `validateHelpEvent`
  now refuses a `clientEventId` that isn't 8–100 of `[A-Za-z0-9_-]` (`CLIENT_EVENT_ID_PATTERN`), a `bundleCommit` that
  isn't 40 lowercase hex (`HELP_EVENT_COMMIT_PATTERN`; was 7–40), and an untrimmed query. PFP already enforced the
  first two itself, so nothing it accepts is newly refused. New types `HelpViewBeacon`; `HelpStats` documented.
- **`npm run reach`** (`scripts/reach.ts`, spec §4.7): the `REACH <app>: X of Y` line from the app's origin/main and the
  bundle (the Worker's, or `--bundle`), redirect-only pages excluded structurally and listed every run, then untagged
  pages, `DEAD TAGS` and `STAND-INS`. Unreadable → `UNKNOWN`, exit 1. Every piece of the bundle it reads (slug lists,
  articles, images, the app name) is checked first, and every line is built before the first is printed, so a malformed
  bundle is one `UNKNOWN` line, never a count (HA-380).
- **View counter (R-13, B-2):** Worker `POST /e`, the SQLite `HelpStats` Durable Object keyed (app, slug, ISO week),
  `GET /<app>/stats.json` (top 5, 1 hour). `wrangler.jsonc` gains the `HELP_STATS` binding and migration `v1`, so the
  first deploy from main creates the class. Only a slug in the app's newest valid bundle counts.
- **HA-102 (R-35):** no request header skips the Worker's pointer cache any more. publish-ci waits once, 11 s, then
  reads `current.json` with an ordinary GET; an older or unreadable answer stays red, no retry.
- `GUIDE_KEY_PATTERN` accepts ":" between lowercase-hyphenated words (`^[a-z0-9]+(?:[-:][a-z0-9]+)*$`), so a step's
  `goTo` can name PathfinderPro's real data-guide keys (`section:lenders`, `tab:quotes`, `nav:locked:<seam>`; R-41).
  A leading, trailing or doubled ":" is still refused.
- Tests (R-41): checks of the live library use today's UTC date and count what is on disk; the FACTS glossary check is
  "all 30 FACTS terms present by name"; search-ranking and build-behaviour tests use a fixture library.

## 0.4.0 (P-9: screenshot runner; repo tooling, not in the package)

- `npm run shoot -- --app <app> [--only <shotId>] [--db-branch <id>] [--branch-expires <ISO>]`
  (`scripts/shoot.ts`, `scripts/shoot-core.ts`; spec §4.6). It covers the mode line and its refusals, aborting every
  non-GET request, markers as fractions, masks over every `[data-help-mask]` kind painted in the page, WebP q80 at
  2×/3×, the 2 % pixelmatch check, `needs-a-look.json` and deleting unnamed files.
- Audit HA-10 (R-36): requests and redirects to any origin but the probed one are aborted and the page must stay on
  it (HA-161); every WebSocket is closed unconnected (HA-162); masked replaced elements (canvas, img, video, iframe,
  svg, …) are filled too (HA-163); the probe's 5 s deadline covers the body (HA-160); a hidden marker target fails
  the shot (HA-164).
- Audit HA-10b (R-39): every hop of a redirect chain is checked before anything is fulfilled; another origin, a loop
  or more than 10 redirects aborts the request with one named line (HA-230).
- `shots/pathfinder-pro.shots.ts` with the spec's one shot, `pfp.account-menu.open`.
- The build prints `NEEDS A LOOK` lines from `images/<app>/needs-a-look.json` (a report, never a refusal).
- devDependencies `playwright` 1.65.1 and `pixelmatch` 8.0.0, both exact. `npm run test:shoot` (the browser tests
  against `test/fixture-app/`) is now in the pre-push hook. `npm test` stays browser-free.

## 0.3.1 (P-4 follow-ups; R-31)

- **The build checks its own output.** Before a bundle is written, `emitBundle` (src/build/bundle.ts) walks every
  article's quick answer, body, steps, callouts, qa answers, figure captions, video transcript and every inline in
  them, on the serialized bytes. It refuses the build on a null, an unknown block or inline kind, or a missing or
  wrong-typed field. The refusal is named: rule `output`, `articles/<app>/<slug>.md`, with the path, e.g.
  `body[4].items[0].body[1]`.
  - Such a refusal means a compiler bug. The loader stays shallow (R-29), so a new block kind never strands older
    apps on stale help (R-31).
  - The walk runs on the compiled articles before search indexing, the route map and every other step that reads
    them, so a compiler fault is this named refusal, never a throw (HA-183). `emitBundle` walks the written bytes
    again as the last step.
  - A ready video's `poster` is checked too: a string when present (HA-180).
- **Tests can't silently vanish.** Registration-time work in `scripts/build.test.ts` (`readGit`, the real article
  read) and `src/search.test.ts` (`realBundle()`) moved into `before()`.
  - A throw there now fails those tests (exit 1). Before, it dropped them with exit 0: in a checkout with no commit,
    3 tests disappeared.
  - The pre-push hook runs `npm test` through `scripts/strict-test.mjs`, which refuses any `not ok` line even when
    the exit code is 0. Its control is `scripts/strict-test.test.ts`.
  - The only exception is a real TAP directive: `# TODO` or `# SKIP` after the line's first unescaped `#`, any case,
    then whitespace or the end of the line. A test name containing "# TODO" (Node writes it `\# TODO`) still refuses
    (HA-181). stdout and stderr each keep their own partial line, so one stream's text never hides the other's
    `not ok` (HA-182).

## 0.3.0 (P-4: loader, search and routes)

- **`./server`: `createHelpLoader({ appSlug, baseUrl, fetch?, now?, freshMs?, timeoutMs? })`** (spec §4.4, R-4).
  `appSlug` must be in `APP_SLUGS` (else it throws); `baseUrl` must be `https:` or `http://localhost` (a trailing
  slash is stripped; a missing or unusable one gives `unavailable` / `invalid` with no fetch). One module-level cache
  keyed `baseUrl|appSlug`; a check is reused for `freshMs` (60 000), good or failed; single-flight; `current.json` with
  `If-None-Match`, `cache: "no-store"` and a `timeoutMs` (3 000) timeout per request; the bundle is fetched only for a
  new commit and swapped in only after its sha256, `app`, `schemaVersion` and `commit` check out. Returns `ok`,
  `stale` (the last good bundle plus the failure) or `unavailable`; never an empty bundle. `console.error` once per
  change of state. Throws on import in a browser.
- **`./search`: `createHelpSearch(bundle)`** returns `(query) => HelpSearchResult`: the trimmed query, under 2
  characters → `[]` with reason `"too-short"`; cut to 100 characters; AND, then OR; at most 8 hits. Reasons
  `"ok" | "no-match" | "too-short" | "unavailable"` (an unreadable index, logged once). Browser-safe.
- **Root: `articlesForPath(bundle, pathname, search?)` and `normalizeRoute(pathname)`**: query, hash and trailing
  slash stripped; `[name]` segments; a literal segment beats `[name]` as in Next.js routing; `?tab=` patterns only
  through `search`, listed first; route-map order; an unknown path → `[]`. Root runtime exports 27 → 29.
- New types in `src/types.ts`: `HelpLoaderOptions`, `HelpLoader`, `HelpSearchReason`, `HelpSearchResult`,
  `HelpSearchFn`, `HelpRouteSearch`.
- **Correction (R-29, written after the release):** the loader's usability check before a swap is a consistency
  check. A failure is `invalid`, so the result is `stale` (last good bundle kept) or `unavailable`. The check:
  - the pointer's `articleCount` is a whole number ≥ 0, and the bundle's `articles.length` equals it;
  - every article is an object with a string `slug`, a string `title` and an array `body`;
  - every `routes` value is an array, and `search.index` is present.

  A zero-article bundle under `articleCount: 0` is valid (R-23: no minimum count). The check goes no deeper than
  this on purpose (R-31; 0.3.1 moved the block-by-block check into the build).
- `minisearch` (7.2.0, exact) moves from `devDependencies` to `dependencies`: `./search` loads it at runtime.

## 0.2.0 (P-2: content build)

- `npm run build -- --all` writes a deterministic `dist/<app>/{bundle,current}.json` with the brand, link, banned-word,
  reading-level and shot refusals, the MiniSearch index and the route map. `validateMarkers` exported (27 exports).

## 0.1.0 (P-1: schema, types, first content)

- The canonical help types (`src/types.ts`), the content schema (`src/schema.ts`), pathfinder-pro's app, topics,
  glossary and synonyms, and the first article.
