/**
 * PathfinderPro's shot list (platform spec §4.6), read by `npm run shoot -- --app pathfinder-pro`.
 *
 * Every marker target is a stable hook PathfinderPro ships (`data-help="<name>"`, its src/lib/help-shoot/star-shots.ts,
 * HELP CENTER U-1) or the menu's own markup. Masks: the runner covers every `[data-help-mask]` element (rate, date,
 * count, time; R-27) on every shot; the list below names the kinds this screen has, for the reader.
 * Two values change between runs with no data-help-mask of their own, so their shots name them here (R-27): the month on
 * rello-ui's Usage & spend card (every Billing-tab shot), and the trial's end date and time on the plans page's trial
 * confirm (now + 14 days).
 *
 * R-69 C: the six drawings of other companies' screens (pfp.illustration.paste-code, .gmail-signature,
 * .outlook-signature, .apple-mail-signature, .cname-record and .billing-portal) left their articles: no truthful
 * screenshot is possible, so the step text carries them. The shots below are 69 of the 84 (the 79, plus the five third-shoot
 * click states).
 * R-76: pfp.checkout.page (the public checkout) is shot inside a persona run, because /checkout reads no session.
 * R-69 A, B and E (second shoot, part 2): every target PathfinderPro's SHOT_HOOKS names (src/lib/help-shoot/star-shots.ts,
 * #1272 squash-merged as 6295404e) that a shoot server reaches has its entry here, with the same persona, path, clicks and
 * hook; every hook and click is in that file's allTargetedHooks() (the orphan rule). Class E (the Rello / Home Scout
 * reads) is the demo-answer seam inside PathfinderPro, so it needs nothing here beyond the entries.
 *
 * Stand-ins only (15 of 79), each with its reason:
 *   pfp.rate-widget.list, .loans, .look, .buttons and .add-to-website: the target is inside Home Scout's Rate Widget
 *   designer frame, which PathfinderPro cannot mark (star-shots.ts UNHOOKABLE_SHOTS). Since R-95 A-2 they have entries
 *   (below, with pfp.setup.identity): see "R-95 A-2" at the end of this note.
 *   Not reachable on a shoot server (a2-147's walk, 43 of 53; DISCOVERED-PFP-HELP-SHOOT-NEON-RUN-SIDE-FINDINGS-261210
 *   items 7-9, R-80), as of the second shoot: pfp.cyr.nmls-required and .apply-link (R-97: since PathfinderPro #1277,
 *   4c839213, both draw from demo answers on the megan-no-nmls and megan-no-apply-link personas; the fourth shoot takes them);
 *   pfp.email-signature.match-my-design-form (a Rello offer read; now a demo answer); pfp.upgrade.plan-preview and .plan-confirm (Rello's
 *   plan-change preview); pfp.my-rates.lender-requests, pfp.email-signature.loan-officers, pfp.cyr.page-address and
 *   .rate-check-status (each needs a seed row: a lender request, an officer with no login, a second page, a texting
 *   registration); pfp.plan-ended (the dev sign-in always answers plan "full", so /plan-ended redirects).
 * Listed but refused at review (a1-185, 24 of the 64): they shoot, but the picture shows a wrong state, so they stay
 * stand-ins in the articles until PathfinderPro gives the shoot a demo answer or a seed row. The 12
 * pfp.email-signature editor shots (the preview's render call leaves the origin, so it reads "We couldn't build your
 * signature right now"); pfp.cyr.go-live-address, .ready-to-quote, .share-it and .domain-add (Ready to quote's Home
 * Scout reads); pfp.setup.identity (the identity frame is Home Scout's own screen; R-95 A-2 below); pfp.settings.billing-manage (the usage read has no
 * billing portal); pfp.my-rates.todays-rates and .custom-assumptions (no rate sheet for the demo lenders);
 * pfp.cyr.domain-status (no domain row); pfp.upgrade.cyr-started (the trial is still starting); pfp.my-rates.request-lender
 * (its placeholder names a real lender); pfp.setup.not-finished (it shows the Rallyroo support address).
 *
 * Third shoot (prompt 199, PathfinderPro c7fb63ae): `allowPost` lets the signature host's same-origin stand-in through
 * (R-89), so the 12 editor shots draw their preview; Ready to quote, Today's rates, Custom Assumptions, Manage billing and
 * the custom domain draw from demo answers and seed. Still refused at review: pfp.email-signature.match-my-design ("Coming
 * soon": the offer read), pfp.setup.identity (the identity frame drew empty then; R-95 A-2 below), pfp.my-rates.request-lender,
 * pfp.setup.not-finished and pfp.upgrade.cyr-started, for the reasons above. Click states added: pay-editor-changed,
 * match-all-confirm, delete-question, people-no-login and rate-check-ready. Not drawable here: the charge terms under People
 * (they answer a real POST) and Copy again (the headless browser refuses the clipboard write); both need a PathfinderPro
 * demo answer or seed row.
 * R-92 (HA-860): pfp.my-rates.custom-assumptions is a stand-in again: its frames showed lender par/note rates with
 * no mask. PathfinderPro adds data-help-mask="rate" to that span; the fourth shoot re-takes it.
 * Fourth shoot (prompt 238, PathfinderPro 4c839213): new entries pfp.cyr.apply-link, .nmls-required,
 * pfp.email-signature.match-my-design-form, .copy-again, pfp.my-rates.lender-not-on and pfp.settings.people-terms (the one
 * named POST, R-99); real now: those six, match-my-design, custom-assumptions (its par/note figures are masked),
 * upgrade.cyr-started and setup.not-finished (its support address is allowed). Kept as before at review: pfp.my-rates.team-lenders
 * (the team is seeded unlocked now; its steps describe the locked team) and pfp.upgrade.signature (a taller frame draws
 * Rallyroo wording on the Full PathfinderPro card). Still stand-ins: pfp.setup.identity, the five pfp.rate-widget.*, and
 * pfp.my-rates.request-lender.
 * R-95 A-2 (R-101, help-content prompt 248): pfp.setup.identity and the five pfp.rate-widget.* shots are Home Scout's own
 * screens that PathfinderPro shows in a frame. They need no demo answer: since PathfinderPro #1282 (46130a4e) a shoot can
 * run a real, unedited local Home Scout (`run-local.sh --persona megan-rates --home-scout <clone>`, PathfinderPro then on
 * https://localhost:3006, Home Scout on https://localhost:3004; seeded for megan-rates only). These six entries name
 * that origin (`extraOrigin`), so the runner lets GETs out to it during them alone, every other method to it stays
 * aborted (Home Scout's autosave PUT included), and they are shot only in an `--https` run; their steps wait inside the
 * frame by its title. They stay `standIn` in the articles until a real shoot (the fifth) replaces the pictures.
 * Fifth shoot (prompt 252, PathfinderPro 579b79d0, Home Scout 110a46fd): #1283's states and seed rows. New entries
 * pfp.plan-ended, pfp.upgrade.plan-preview, .plan-confirm (every amount and date masked), pfp.cyr.page-address,
 * .rate-check-status, pfp.email-signature.loan-officers, pfp.my-rates.lender-requests, pfp.settings.people-no-login-terms
 * (its named POST, R-100) and pfp.checkout.retry (its named POST on the made-up retry.example buyer, R-103: the route
 * answers before it calls anything). The six Home Scout frame shots are real; their save line carries a shot-level hide
 * (R-103) in case it shows. Still a stand-in: pfp.my-rates.request-lender (waits for PathfinderPro #1280).
 * Persona keys map to PathfinderPro's made-up help-demo personas; the runner shoots one persona per server start
 * (signInPath null), so a run skips every other persona's shots.
 */
import type { PlacedShotList } from "../scripts/shoot-local.js";
import type { HelpShotStep } from "../src/types.js";

/**
 * Prompt 387: the signature editor's Preview is a frame that draws a rate line (rate, APR, points). The runner covers a frame's
 * figures only when a step names the frame, so every picture of the editor ends with this wait: it also makes sure the line is
 * drawn before the cover goes on.
 */
/** The Billing tab's extras print their price ("$5 a month · $50 a year") with no data-help-mask: covered like every other price. */
export const EXTRA_PRICE = ":text-matches('\\\\$[0-9.]+ a month')";

const PREVIEW_RATE_LINE: HelpShotStep = { frame: "Your signature, as it will look in an email", waitFor: { text: "30-Year Fixed" } };
/** Prompt 410: the Preview's box is shorter than Megan's signature, so a picture about the wording scrolls it to the end, where the legal line is. */
const PREVIEW_LEGAL_LINE: HelpShotStep = { frame: "Your signature, as it will look in an email", scrollTo: { text: "Megan Whitaker, NMLS #9900201. Canyon Ridge Home Loans, NMLS #9950201. Equal Housing Opportunity." }, align: "end" };
/** Clicked first and End pressed last, so the page itself stops at its foot and the help button is below the Preview, not on the legal line (phone). */
const PLAIN_WORDS: HelpShotStep = { click: "text=as it looks in an email" };

export default {
  app: "pathfinder-pro",
  // R-89 (a5-191 DISCOVERED 261211 item 2): PathfinderPro's signature host stand-in, answered by the shoot server itself
  // (src/lib/help-shoot/demo-answers.ts @ c7fb63ae). The only non-GET the runner lets through for this app.
  allowPost: ["/api/dev/help-shoot-signature-host/v1/install-html"],
  // DISCOVERED 261211 item 5: Next's dev overlay (its "Issues" badge) is not part of PathfinderPro's screen.
  hide: ["nextjs-portal"],
  // R-95 A-2 (R-101): PathfinderPro's local Home Scout (run-local.sh --home-scout, #1282). Only the shots that frame it name
  // it; only GETs reach it, only during those shots, only in an --https run.
  extraOrigins: ["https://localhost:3004"],
  baseUrl: "http://localhost",
  port: 3006,
  modeProbePath: "/api/dev/help-shoot-mode",
  signInPath: null,
  widths: { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } },
  personas: {
    signature: "megan-signature",
    // Prompt 410: the same officer at a company whose signature has no button and no banner yet, for the two videos that add one.
    signaturePlain: "megan-signature-plain",
    rates: "megan-rates",
    cyr: "megan-cyr",
    cyrTeamOwner: "megan-cyr-team-owner",
    locked: "megan-signature",
    // R-69 B personas (PathfinderPro scripts/help-demo, src/lib/help-shoot/personas.ts @ 6295404e; all made up).
    teamMember: "tyler-cyr-team-member",
    cyrTrial: "megan-cyr-trial",
    setupUnfinished: "megan-setup-unfinished",
    stillSettingUp: "megan-still-setting-up",
    // Fourth shoot (PathfinderPro 4c839213): #1274's card-back state, #1277's no-apply-link and no-NMLS officers.
    cyrCardBack: "megan-cyr-card-back",
    noApplyLink: "megan-no-apply-link",
    noNmls: "megan-no-nmls",
    // Fifth shoot (PathfinderPro #1283, 579b79d0): each state on its own made-up company, so no earlier picture changes.
    planEnded: "megan-plan-ended",
    cyrTwoPages: "megan-cyr-two-pages",
    cyrTexting: "megan-cyr-texting",
    // Prompt 410: real estate agents already text her number; megan-cyr-texting above still waits for the carriers.
    cyrRateChecks: "megan-cyr-rate-checks",
    signatureOfficers: "megan-signature-officers",
    ratesLenderRequest: "megan-rates-lender-request",
  },
  shots: [
    {
      id: "pfp.account-menu.open",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro with the account menu open in the top right. The menu lists Home, Get Started, My Rates, Rate Widget, Email Signature and more.",
      markers: [
        { kind: "box", target: "[data-help='account-menu-button']" },
        { kind: "box", target: "[role='menu'] a[href='/dashboard/rate-widget']", inside: true },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.account-menu.my-rates",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro's menu, open under your name in the top right corner. My Rates is near the top of the list.",
      markers: [
        { kind: "box", target: "[data-help='account-menu-button']" },
        { kind: "box", target: "[role='menu'] a[href='/dashboard/rates']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      // HA-1851: the team owner's guide opens the menu on the team owner's account, as its next picture shows.
      id: "pfp.account-menu.my-rates-team",
      persona: "cyrTeamOwner",
      path: "/dashboard/rates",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro's menu, open from the top right corner, with your name at its top. My Rates is near the top of the list.",
      markers: [
        { kind: "box", target: "[data-help='account-menu-button']" },
        { kind: "box", target: "[role='menu'] a[href='/dashboard/rates']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.account-menu.locked",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro's menu, open under your name in the top right corner. Check Your Rate has a lock because it isn't on this plan.",
      markers: [
        { kind: "box", target: "[data-help='account-menu-button']" },
        { kind: "box", target: "[role='menu'] [data-guide='nav:locked:check-your-rate']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.get-started.signature",
      persona: "signature",
      path: "/dashboard/setup",
      steps: [],
      alt: "PathfinderPro's Get started page on the Signature plan. The Get set up card lists six steps, each with a circle that checks off by itself.",
      markers: [{ kind: "box", target: "[data-help='get-started-list']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): the list is 1064 px tall at 390 wide; the runner adds 80 px of headroom.
      height: { phone: 1150 },
    },
    {
      id: "pfp.get-started.rates",
      persona: "rates",
      path: "/dashboard/setup",
      steps: [],
      alt: "PathfinderPro's Get started page on the Rates plan. The Get set up card lists eight steps, each with a circle that checks off by itself.",
      markers: [{ kind: "box", target: "[data-help='get-started-list'] > :first-child" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): the list is 1430 px tall at 390 wide; the runner adds 80 px of headroom.
      height: { phone: 1510 },
    },
    {
      id: "pfp.get-started.cyr",
      persona: "cyr",
      path: "/dashboard/setup",
      steps: [],
      alt: "PathfinderPro's Get started page on the Check Your Rate plan. The Get set up card lists nine steps, each with a circle that checks off by itself.",
      markers: [{ kind: "box", target: "[data-help='get-started-list']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): the runner adds 80 px of headroom. Prompt 328: nine steps since Enter your closing costs joined.
      height: { desktop: 1200, phone: 1720 },
    },
    {
      id: "pfp.get-started.cyr-team-owner",
      persona: "cyrTeamOwner",
      path: "/dashboard/setup",
      steps: [],
      alt: "PathfinderPro's Get started page on the Check Your Rate Team plan. The Get set up card lists ten steps, ending with Invite your loan officers, each with a circle that checks off by itself.",
      markers: [{ kind: "box", target: "[data-help='get-started-list']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): the runner adds 80 px of headroom. Prompt 328: ten steps since Enter your closing costs joined.
      height: { desktop: 1300, phone: 1870 },
    },
    {
      id: "pfp.my-rates.lenders",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [],
      alt: "My Rates. Your lenders lists each lender with its status, one lender's pay is open with Lender-paid, Borrower-paid and Save and turn on, and Add a lender sits below.",
      markers: [
        { kind: "box", target: "[data-help='lenders']" },
        { kind: "box", target: "[data-help='comp']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // R-59: this target is 1040 px at 1440 wide (a1-185, lenders on), taller than the 900 px view; 1200 fitted it with the
      // runner's 80 px of headroom. Since R-91 b, Granite Arch's pay form opens under it and the target is 1516 px (a1-238),
      // so 1600 (prompt 252 C). R-104 (HA-941): on phone the target is 329 to 1949 px (1620; measured on br-bold-surf-afk0xe66,
      // lenders on), Save and turn on at 1262 and Add a lender at 1394, so the phone view is the target plus the 80 px headroom.
      height: { desktop: 1600, phone: 1720 },
    },
    {
      id: "pfp.my-rates.sample-borrower",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [],
      alt: "The Set Your Default Assumptions card on My Rates, with Loan amount, Down payment (%), Credit score, Other details and the Save borrower button.",
      markers: [{ kind: "box", target: "[data-help='sample-borrower']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-864 (prompt 238, measured on br-little-rice-afje2aqn): the phone target's own height plus the runner's 80 px headroom.
      // Target 869 px at 390 wide, Save borrower at its foot.
      height: { phone: 980 },
    },
    {
      id: "pfp.settings.compliance",
      persona: "rates",
      path: "/dashboard/settings/compliance",
      steps: [],
      alt: "The licensing page. A note at the top says credit pull is part of Full PathfinderPro, which comes with every plan, with a link to see the plans. Below it, Individual NMLS ID, the Licensed US states list and the Save your licensing button.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): Save your licensing ends at 1346 px (desktop) and 2066 px (phone) on a page with no marker; the runner adds 80 px of headroom.
      height: { desktop: 1430, phone: 2150 },
    },
    {
      id: "pfp.settings.compliance-save",
      persona: "rates",
      path: "/dashboard/settings/compliance",
      // Prompt 426 (HA-1751): the button is gray until something changes (ComplianceSettingsForm.tsx SaveRow, dirty). The demo has
      // Utah ticked, so Idaho is ticked here; Save isn't pressed, so nothing is written.
      steps: [{ click: "input[aria-label='License Idaho']" }, { waitFor: "button:has-text('Save your licensing'):enabled" }],
      alt: "The licensing page after one more state is checked: the Save your licensing button, under the list of states, can be clicked now.",
      markers: [{ kind: "box", target: "section[aria-labelledby='individual-section'] > div > button" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // As pfp.settings.compliance, which this page is.
      height: { desktop: 1430, phone: 2150 },
    },
    {
      id: "pfp.email-signature.page",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [],
      alt: "The Email Signature page, with the New signature button and your signatures.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.people",
      persona: "cyrTeamOwner",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "Settings and Billing, People section: the people on the account and the Add a person form with Team login.",
      markers: [{ kind: "box", target: "[data-help='team-people']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.people-signature",
      persona: "signature",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "Settings and Billing, People section: the account owner, and the form to add a person, with the Team login and Loan officer without a login tabs.",
      markers: [{ kind: "box", target: "[data-help='team-people']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.pages-list",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [],
      alt: "Check Your Rate pages: the main page's row with its link, Page on or Page off, and the Edit button.",
      markers: [{ kind: "box", target: "[data-help='cyr-main-page-edit']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.pages-list-copy-link",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [],
      alt: "Check Your Rate pages. The main page says Page on, and has the buttons Copy link, Open page and Edit.",
      markers: [{ kind: "box", target: "div:has(> [data-help='cyr-main-page-edit']) > button:first-child" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.pages-list-open-page",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [],
      alt: "Check Your Rate pages. The main page has Open page between Copy link and Edit.",
      markers: [{ kind: "box", target: "div:has(> [data-help='cyr-main-page-edit']) > a[target='_blank']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.page-on",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { waitFor: "[data-help='cyr-page-on-switch']" }],
      alt: "The Check Your Rate editor. At the top right are the Live or Off badge and the Page on switch.",
      markers: [{ kind: "box", target: "[data-help='cyr-page-on-switch']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      // HA-1852: the same officer and address as pfp.cyr.nmls-required, once her NMLS is saved and the page is on.
      // The demo stores that page off: it is switched on in the demo's rows for this picture only.
      id: "pfp.cyr.page-on-after-nmls",
      persona: "noNmls",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { waitFor: "[data-help='cyr-page-on-switch']" }],
      alt: "The Check Your Rate editor. At the top are the Live badge and the Page on switch, switched on.",
      markers: [{ kind: "box", target: "[data-help='cyr-page-on-switch']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      // HA-1850: the step is about a new page, so this is the second page ("VA loans", off), not the main one.
      id: "pfp.cyr.editor-steps",
      persona: "cyrTwoPages",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-extra-page-edit']" }, { waitFor: "[data-help='cyr-step-words']" }],
      alt: "The Check Your Rate editor and its steps: Titles & Paragraph, Style, Loans, Go Live and Rate Check by Text.",
      markers: [{ kind: "box", target: "[role='tablist'][aria-label='Check Your Rate steps']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      // HA-1850: the switch on the second page. pfp.cyr.page-on is the same switch on the main page, for the other guides.
      id: "pfp.cyr.second-page-on",
      persona: "cyrTwoPages",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-extra-page-edit']" }, { waitFor: "[data-help='cyr-page-on-switch']" }],
      alt: "The editor for a second Check Your Rate page. At the top, the badge says Off beside the Page on switch.",
      markers: [{ kind: "box", target: "[data-help='cyr-page-on-switch']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.go-live-step",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { waitFor: "[data-help='cyr-step-go-live']" }],
      alt: "The Check Your Rate editor. Go Live is the fourth step, after Loans.",
      markers: [{ kind: "box", target: "[data-help='cyr-step-go-live']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.live-badge",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { waitFor: "[data-help='cyr-page-on-switch']" }],
      alt: "The top of the Check Your Rate editor. The word Live is beside the Page on switch.",
      markers: [{ kind: "box", target: "span:has(+ div > [data-help='cyr-page-on-switch'])" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.pipeline.quotes",
      persona: "cyr",
      path: "/dashboard/pipeline?tab=quotes",
      steps: [],
      alt: "Pipeline with the Quotes tab open. Each card shows a borrower, the loan they priced and the rates they saw.",
      markers: [
        { kind: "box", target: "[data-help='pipeline-quotes-tab']" },
        { kind: "box", target: "[data-help='pipeline-quotes-panel']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.rate-check",
      persona: "cyr",
      path: "/dashboard/check-your-rate?tab=text",
      steps: [],
      alt: "The Check Your Rate editor on its last step, Rate Check by Text, with what an agent texts and the Turn on Rate Check by text button.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): Turn on Rate Check by text ends at 1100 px at 390 wide, on a page with no marker; the runner adds 80 px of headroom.
      height: { phone: 1180 },
    },
    {
      id: "pfp.locked.check-your-rate",
      persona: "locked",
      path: "/dashboard/locked/check-your-rate",
      steps: [],
      alt: "The Check Your Rate page on the Signature plan, locked, with the Start your free 14-day trial button.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.upgrade.signature",
      persona: "signature",
      path: "/dashboard/upgrade",
      steps: [],
      alt: "The top of the plans page: your current package, then the first of the plan cards. On a wide screen the Check Your Rate, Rates, Refi Radar and Full PathfinderPro cards show. The last says it comes with every Rallyroo plan, with a link to see the plans.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): Start your free 14-day trial ends at 1369 px (desktop) and 1649 px (phone); Change your plan stays lower on the page, as the steps say; the runner adds 80 px of headroom.
      // HA-864 (prompt 238): a frame tall enough for the plan choices (Switch to Rates at 1982 px desktop, 3431 px phone;
      // 2400 / 3900 tried) draws the Full PathfinderPro card's "smart nurture with Rallyroo and Milo", so it was refused and
      // these heights stayed until that card's words were allowed.
      // R-106 point 1 (Rallyroo KA): an upgrade screen may name Rallyroo, so HA-864's refusal is withdrawn and the frame is
      // tall enough for the plan choices (sixth shoot, prompt 269).
      // Prompt 272 (PathfinderPro #1289 @ 7f27f118, measured on br-solitary-moon-afsb0e2v): the Full PathfinderPro card now
      // ends with "Full PathfinderPro comes with every Rallyroo plan" and its link (desktop 2572-2640 px; the card's heading
      // 2216). Desktop is tall enough to hold that line. The phone picture is the top of the page alone: it ends partway
      // through the first card, well above that offer, and a card a step names has a picture of its own.
      height: { desktop: 2720, phone: 1000 },
    },
    {
      // A phone picture of one card: pfp.upgrade.signature's page, placed at the Check Your Rate card.
      id: "pfp.upgrade.cyr-card",
      persona: "signature",
      path: "/dashboard/upgrade",
      steps: [{ waitFor: "[data-help='upgrade-cyr-start']" }, { place: "#upgrade-cyr", top: { phone: 130 } }],
      alt: "The Check Your Rate card on the plans page, with its price, what it does and Start your free 14-day trial.",
      markers: [{ kind: "box", target: "[data-help='upgrade-cyr-start']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { desktop: 2720, phone: 1250 },
    },
    {
      id: "pfp.upgrade.rates-card",
      persona: "signature",
      path: "/dashboard/upgrade",
      steps: [{ waitFor: "[data-help='upgrade-plan-switch-rates']" }, { place: "#upgrade-rates", top: { phone: 140 } }],
      alt: "The Rates card on the plans page, with its price, what it includes, the Discount code box and Switch to Rates.",
      markers: [{ kind: "box", target: "article[data-product='widget'] [data-plan-switch-code]" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { desktop: 2720, phone: 826 },
    },
    {
      id: "pfp.upgrade.change-your-plan",
      persona: "signature",
      path: "/dashboard/upgrade",
      steps: [],
      alt: "Change your plan, lower on the plans page, with the other plans you can move to.",
      markers: [{ kind: "box", target: "[data-upgrade-change-plan]" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.billing",
      persona: "rates",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "Settings and Billing: Usage & spend at the top, with nothing used yet this period. On a wide screen, Extras follows.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p", EXTRA_PRICE],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.billing-tab",
      persona: "rates",
      path: "/dashboard/settings?tab=billing",
      // Prompt 426: Billing is past the right edge of its row of tabs, so it is pressed, which scrolls the row to it.
      steps: [{ click: "[role='tab'][data-guide='tab:billing']" }, { waitFor: "[data-help='settings-billing-panel']" }],
      alt: "Settings, with the Billing tab chosen in the row of tabs.",
      markers: [{ kind: "box", target: "[role='tab'][data-guide='tab:billing']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p", EXTRA_PRICE],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.account-menu.cyr",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro's menu on the Check Your Rate plan. Check Your Rate, Pipeline (Quotes) and My Rates open; Rate Widget and Email Signature show a lock.",
      markers: [
        { kind: "box", target: "[data-help='account-menu-button']" },
        { kind: "box", target: "[role='menu'] [data-guide='nav:locked:email-signature']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.account-menu.check-your-rate",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro's menu, open under your name in the top right corner. Check Your Rate is near the top of the list.",
      markers: [
        { kind: "box", target: "[data-help='account-menu-button']" },
        { kind: "box", target: "[role='menu'] a[href='/dashboard/check-your-rate']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.account-menu.pipeline",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro's menu, open under your name in the top right corner. Pipeline (Quotes) comes after Check Your Rate.",
      markers: [
        { kind: "box", target: "[data-help='account-menu-button']" },
        { kind: "box", target: "[role='menu'] a[href='/dashboard/pipeline']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.my-rates.team-choice",
      persona: "cyrTeamOwner",
      path: "/dashboard/rates",
      steps: [],
      alt: "My Rates for a Check Your Rate Team owner. Lenders and pricing for your team offers Locked and Unlocked, above Your lenders.",
      // Prompt 426: the team card alone, by the one thing only it holds (its Locked and Unlocked choices).
      markers: [{ kind: "box", target: "[data-help='lenders'] section:has([data-lock-choice])" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // The view stays tall enough for the whole section, so Your lenders is under the card in the picture.
      // R-59: the owner's lenders section is 1128 px at 1440 wide (a1-145), 1334 px with lenders on (a1-185); 1450 fits it
      // with the runner's 80 px of headroom (1414) and 36 px to spare.
      // Prompt 446: 1100 on the phone, so Your lenders, which the description names, is in that picture too (the card ends at 843).
      height: { desktop: 1450, phone: 1100 },
    },
    {
      // R-69 D, R-76: the public checkout with no query (every plan). It reads no session (PathfinderPro
      // src/app/checkout/page.tsx:25-27 @ 4841c1d5), so the Rates run draws the page a visitor sees. Local dev app only.
      id: "pfp.checkout.page",
      persona: "rates",
      path: "/checkout",
      steps: [],
      alt: "The checkout page under the heading Show borrowers the numbers early. You choose Monthly or Yearly and enter your email; the first group of plans, Start here, begins below.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      // HA-1021 (R-110, prompt 272): "Continue without add-ons" shows only after a refused checkout that carried an add-on
      // (PricingClient.tsx:494-512 @ 7f27f118). &cyr=1 starts Check Your Rate on. The buyer is on the made-up retry domain,
      // so the route answers 503 "Checkout isn't available right now" before it reads any add-on, any database or Rello
      // (api/public/checkout/route.ts:133, demo-answers.ts:897-903). The same one POST pfp.checkout.retry lets out.
      id: "pfp.checkout.without-add-ons",
      persona: "rates",
      path: "/checkout?plan=pathfinder-rates&cycle=month&cyr=1",
      steps: [
        { fill: "input[type='email']", value: "buyer@retry.example" },
        { click: "button:has-text('Continue to secure checkout')" },
        { waitFor: "div[role='alert'] a:has-text('Continue without add-ons')" },
      ],
      alt: "Checkout for Rates with Check Your Rate added, after Continue to secure checkout: the answer under the button, with Try again and Continue without add-ons.",
      markers: [{ kind: "box", target: "article div[role='alert']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      allowRequest: { method: "POST", path: "/api/public/checkout" },
    },
    // R-69 A (PathfinderPro #1272 @ 6295404e, star-shots.ts SHOT_HOOKS): the Check Your Rate editor's steps and Go Live.
    {
      id: "pfp.cyr.editor-words",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-words']" }, { waitFor: "[data-help='cyr-editor-words']" }],
      alt: "The Check Your Rate editor on the Titles & Paragraph step, with Title, Top paragraph, Card title, Card wording and Progress bar.",
      markers: [{ kind: "box", target: "[data-help='cyr-editor-words']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): at 390 wide the Live preview sits under the words card (764-1724 px) and runs to the page's end (2666 px); the runner adds 80 px of headroom.
      height: { phone: 2680 },
    },
    {
      id: "pfp.cyr.editor-preview",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { waitFor: "[data-help='cyr-editor-words']" }],
      alt: "Live preview in the Check Your Rate editor: your page as you have it now.",
      markers: [{ kind: "box", target: "aside[aria-labelledby='cyr-prev-h']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // Live preview is about 810 px tall and starts about 400 px down the page at 1440 wide.
      height: { desktop: 1290 },
    },
    {
      id: "pfp.cyr.style-logo",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-style']" }, { waitFor: "[data-help='cyr-style-logo']" }, { place: "[data-help='cyr-step-style']", top: { phone: 120 } }],
      alt: "The Check Your Rate editor on the Style step, with the Logo box.",
      markers: [{ kind: "box", target: "[data-help='cyr-style-logo']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.style-colors",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-style']" }, { waitFor: "[data-help='cyr-style-colors']" }],
      alt: "The Check Your Rate editor on the Style step: Main color and Accent color, each with its swatches and a color code.",
      markers: [{ kind: "box", target: "[data-help='cyr-style-colors']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): Heading font and Body font end near 1200 px at 1440 wide and 1870 px at 390 wide, below the view; the runner adds 80 px of headroom.
      height: { desktop: 1290, phone: 1950 },
    },
    {
      id: "pfp.cyr.style-fonts",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-style']" }, { waitFor: "#cyr-body-font" }],
      alt: "The Style step of the Check Your Rate editor, with Heading font and Body font.",
      markers: [
        { kind: "box", target: "fieldset[data-cyr-field='headingFont']" },
        { kind: "box", target: "div:has(> #cyr-body-font)" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.style-header-links",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-style']" }, { waitFor: "[data-help='cyr-style-header-links']" }],
      alt: "The Check Your Rate editor on the Style step, with Header links and + Add link.",
      markers: [{ kind: "box", target: "[data-help='cyr-style-header-links']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.go-live-address",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-go-live']" }, { waitFor: "[data-help='cyr-web-address']" }],
      alt: "The Check Your Rate editor on the Go Live step, with Your web address.",
      markers: [{ kind: "box", target: "[data-help='cyr-web-address']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.share-it",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-go-live']" }, { waitFor: "[data-help='cyr-share-it']" }],
      alt: "The Go Live step's Share it section: Copy link, the QR code and the code for your website.",
      markers: [{ kind: "box", target: "[data-help='cyr-share-it']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // R-59: this target is 1049 px at 1440 wide (a1-185, lenders on), taller than the 900 px view; 1200 fits it with the
      // runner's 80 px of headroom. The phone picture keeps 844 and scrolls to its top.
      height: { desktop: 1200 },
    },
    {
      id: "pfp.cyr.domain-add",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-go-live']" }, { waitFor: "[data-help='cyr-domain']" }],
      alt: "The Go Live step's Use your own domain section with a domain already added: it waits for its DNS record, shows the record to add, and has Check now and Remove.",
      markers: [{ kind: "box", target: "[data-help='cyr-domain']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.domain-status",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-go-live']" }, { waitFor: "[data-help='cyr-domain']" }],
      alt: "The Go Live step's Use your own domain section, where your domain's status shows.",
      markers: [{ kind: "box", target: "[data-help='cyr-domain']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.ready-to-quote",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-go-live']" }, { waitFor: "[data-help='cyr-ready-to-quote']" }],
      alt: "The Go Live step's Ready to quote card.",
      markers: [{ kind: "box", target: "[data-help='cyr-ready-to-quote']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.page-more",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-more']" }, { waitFor: "[data-help='cyr-main-page-more-menu']" }],
      alt: "Check Your Rate pages with the main page's ⋯ menu open: Duplicate, and a note that your main page can't be deleted.",
      markers: [{ kind: "box", target: "[data-help='cyr-main-page-more-menu']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.rate-check-form",
      persona: "cyr",
      path: "/dashboard/check-your-rate?tab=text",
      steps: [{ click: "[data-help='cyr-rate-check-turn-on']" }, { waitFor: "[data-help='cyr-rate-check-form']" }],
      alt: "Rate Check by Text after Turn on Rate Check by text: the business details form.",
      markers: [{ kind: "box", target: "[data-help='cyr-rate-check-form']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): the form is 1830 px tall at 390 wide; the runner adds 80 px of headroom.
      height: { desktop: 1200, phone: 1910 },
    },
    {
      id: "pfp.cyr.rate-check-fee",
      persona: "cyr",
      path: "/dashboard/check-your-rate?tab=text",
      steps: [{ click: "[data-help='cyr-rate-check-turn-on']" }, { waitFor: "[data-help='cyr-rate-check-fee']" }],
      alt: "The Rate Check by Text form's Texting setup fee box, above Submit and Cancel.",
      markers: [{ kind: "box", target: "[data-help='cyr-rate-check-fee']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    // R-69 A: the email signature editor's cards and steps (a signature is made on the branch first, through the app).
    {
      id: "pfp.email-signature.top-card",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { waitFor: "[data-help='email-signature-top-card']" }, PREVIEW_RATE_LINE],
      alt: "The email signature editor's top card, with Signature name.",
      markers: [{ kind: "box", target: "[data-help='email-signature-top-card']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.preview",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { waitFor: "[data-testid='preview-column']" }, PREVIEW_RATE_LINE],
      alt: "Preview in the email signature editor: the signature as it looks in an email, with its rate line.",
      markers: [{ kind: "box", target: "[data-testid='preview-column']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.design",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-design']" }, { waitFor: "[data-help='email-signature-designs']" }, PREVIEW_RATE_LINE],
      alt: "The email signature editor on Design, with the design tiles 01 to 10.",
      markers: [{ kind: "box", target: "[data-help='email-signature-designs']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-864 (prompt 238, measured on br-little-rice-afje2aqn): the phone target's own height plus the runner's 80 px headroom.
      // All ten tiles: the target is 1691 px at 390 wide.
      height: { phone: 1800 },
    },
    {
      id: "pfp.email-signature.match-my-design",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-design']" }, { waitFor: "[data-help='email-signature-match-my-design']" }, PREVIEW_RATE_LINE],
      alt: "The Match my design card on the Design step, with its button and its price.",
      markers: [{ kind: "box", target: "[data-help='email-signature-match-my-design']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.style-images",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-style']" }, { waitFor: "[data-help='email-signature-images']" }],
      alt: "The email signature editor on Style, with Headshot and Logo.",
      markers: [{ kind: "box", target: "[data-help='email-signature-images']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.style-colors",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-style']" }, { waitFor: "[data-help='email-signature-colors']" }, PREVIEW_RATE_LINE],
      alt: "The Colors section on the Style step: Name and text, Buttons and links, Details and Divider.",
      markers: [{ kind: "box", target: "[data-help='email-signature-colors']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.style-loans",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-style']" }, { waitFor: "[data-help='email-signature-loans']" }, PREVIEW_RATE_LINE, { place: "[data-help='email-signature-tab-style']", top: { phone: 120 } }],
      alt: "Loans in the rate line (up to 4) on the Style step, Loan 1 to Loan 4.",
      markers: [{ kind: "box", target: "[data-help='email-signature-loans']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { phone: 1688 },
    },
    {
      id: "pfp.email-signature.rate-view",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-style']" }, { waitFor: "[data-help='email-signature-rate-view']" }, PREVIEW_RATE_LINE],
      alt: "How the rate line shows on the Style step: Fade, Still row and Headline.",
      markers: [{ kind: "box", target: "[data-help='email-signature-rate-view']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.buttons",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-buttons']" }, { waitFor: "[data-help='email-signature-buttons']" }, PREVIEW_RATE_LINE],
      alt: "The email signature editor on Buttons, with Button 1 and Button 2.",
      markers: [{ kind: "box", target: "[data-help='email-signature-buttons']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-864 (prompt 238, measured on br-little-rice-afje2aqn): the phone target's own height plus the runner's 80 px headroom.
      // Both buttons with their lines: the target is 1011 px at 390 wide.
      height: { phone: 1120 },
    },
    {
      id: "pfp.email-signature.wording",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-wording']" }, { waitFor: "[data-help='email-signature-wording']" }, PREVIEW_RATE_LINE, PLAIN_WORDS, PREVIEW_LEGAL_LINE, { press: "End" }],
      alt: "The email signature editor on Wording, from Name at the top down to Legal wording.",
      markers: [{ kind: "box", target: "[data-help='email-signature-wording']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // R-59: this target is 1692 px at 1440 wide (a1-185, lenders on), taller than the 900 px view; 1800 fits it with the
      // runner's 80 px of headroom. The phone picture keeps 844 and scrolls to its top.
      // HA-864 (prompt 238, measured on br-little-rice-afje2aqn): the phone target's own height plus the runner's 80 px headroom.
      // Down to Social links and below: the target is 2548 px at 390 wide.
      // Prompt 410: 100 more on the phone, so the help button is below Next: Banner, not on it.
      height: { desktop: 1800, phone: 2760 },
    },
    {
      id: "pfp.email-signature.banner",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-banner']" }, { waitFor: "[data-help='email-signature-banner']" }, PREVIEW_RATE_LINE],
      alt: "The email signature editor on Banner: Banner wording, Banner color, Banner link and When it shows.",
      markers: [{ kind: "box", target: "[data-help='email-signature-banner']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.banner-step",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { waitFor: "[data-help='email-signature-tab-banner']" }, PREVIEW_RATE_LINE],
      alt: "The email signature editor. Banner is the fifth step, after Wording.",
      markers: [{ kind: "box", target: "[data-help='email-signature-tab-banner']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.add-to-email",
      persona: "signature",
      path: "/dashboard/email-signature",
      // HA-1020 / R-110 point 1: a first copy, so the button must read Copy signature. The seed marks megan-signature's only
      // signature copied (R-91 h; CopyPanel.tsx:518 then draws Copy again), so with that seed this wait fails and the runner
      // keeps the committed picture instead of writing a copied one.
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-add']" }, { waitFor: "[data-help='email-signature-add-to-email'] button:has-text('Copy signature')" }, PREVIEW_RATE_LINE],
      alt: "The email signature editor on Add to Email, with the Copy signature button.",
      markers: [{ kind: "box", target: "[data-help='email-signature-add-to-email']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // Prompt 387: the target ends at 895 px at 1440 wide, 5 px above the foot of a 900 px view, which leaves its outline no room; 980 adds the runner's 80.
      height: { desktop: 980 },
    },
    {
      id: "pfp.email-signature.copy-panel",
      persona: "signature",
      path: "/dashboard/email-signature",
      // HA-1020 / R-110 point 1: a first copy, so the button must read Copy signature. The seed marks megan-signature's only
      // signature copied (R-91 h; CopyPanel.tsx:518 then draws Copy again), so with that seed this wait fails and the runner
      // keeps the committed picture instead of writing a copied one.
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-add']" }, { waitFor: "[data-help='email-signature-add-to-email'] button:has-text('Copy signature')" }, PREVIEW_RATE_LINE],
      alt: "The Add to Email step, with the Copy signature button.",
      markers: [{ kind: "box", target: "[data-help='email-signature-add-to-email']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // Prompt 387: the target ends at 895 px at 1440 wide, 5 px above the foot of a 900 px view, which leaves its outline no room; 980 adds the runner's 80.
      height: { desktop: 980 },
    },
    // R-141 (HA-1550): the line beside the button when a change hasn't saved. The runner stops every save, so the job title typed
    // here really is unsaved, and the app says so itself.
    {
      id: "pfp.email-signature.copy-line",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [
        { click: "[data-help='email-signature-row-edit']" },
        { click: "[data-help='email-signature-tab-wording']" },
        { fill: "[data-help='email-signature-wording'] input[placeholder='For example: Senior Loan Officer']", value: "Loan Officer" },
        { click: "[data-help='email-signature-tab-add']" },
        { waitFor: "[data-help='email-signature-add-to-email'] span:text-is('Save your changes first, then copy.')" },
        PREVIEW_RATE_LINE,
      ],
      alt: "The Add to Email step with a change that hasn't saved. The line beside or under the Copy signature button says: Save your changes first, then copy.",
      markers: [{ kind: "box", target: "[data-help='email-signature-add-to-email']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { desktop: 980 },
    },
    {
      id: "pfp.email-signature.list-more",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-more']" }, { waitFor: "[data-help='email-signature-row-more-menu']" }],
      alt: "The Email Signature page with a signature's ⋯ open: Duplicate and Delete.",
      markers: [{ kind: "box", target: "[data-help='email-signature-row-more-menu']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    // R-69 A: My Rates (lenders turned on through the app's own routes first, R-72).
    {
      id: "pfp.my-rates.todays-rates",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [],
      alt: "Today's rates on My Rates: each loan with its Rate, APR, Points and From, and Copy as email table.",
      markers: [{ kind: "box", target: "[data-help='my-rates-todays-rates']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.my-rates.custom-assumptions",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [],
      alt: "Custom Assumptions on My Rates: a tab for each kind of loan (a list on a phone), and Assumptions for this rate on each loan type.",
      markers: [{ kind: "box", target: "[data-help='my-rates-custom-assumptions']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // R-59: this target is 1894 px at 1440 wide (a1-185, lenders on), taller than the 900 px view; 2000 fits it with the
      // runner's 80 px of headroom. The phone picture keeps 844 and scrolls to its top.
      height: { desktop: 2000 },
    },
    {
      // HA-1023 (R-110, prompt 272): the steps that say press Save need one loan type's assumptions open. The first
      // "Assumptions for this rate" in Custom Assumptions (RateTypeCoverageSection.tsx:1014-1031 @ 7f27f118) opens
      // AssumptionsForm, which only reads (GET /api/agent/assumptions/<type>, AssumptionsForm.tsx:160). The marker is the
      // opened panel: the sibling after the expanded button's row. No new data-help name (orphan rule).
      id: "pfp.my-rates.assumptions-open",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [
        { click: "[data-help='my-rates-custom-assumptions'] button[aria-expanded='false']:has-text('Assumptions for this rate') >> nth=0" },
        { waitFor: "[data-help='my-rates-custom-assumptions'] button[aria-expanded='true']:has-text('Assumptions for this rate')" },
        { waitFor: "[data-help='my-rates-custom-assumptions'] div:has(> button[aria-expanded='true']) + div button:has-text('Save')" },
      ],
      alt: "One loan type's Assumptions for this rate opened under Custom Assumptions on My Rates: its sample borrower, with Save.",
      markers: [{ kind: "box", target: "[data-help='my-rates-custom-assumptions'] div:has(> button[aria-expanded='true']) + div" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // At 390 wide the opened panel runs past the 844 px view, so Save fell below it: the view holds the whole panel.
      height: { phone: 1300 },
    },
    {
      id: "pfp.my-rates.set-default",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [{ click: "[data-help='my-rates-set-default-open']" }, { waitFor: "[data-help='my-rates-set-default']" }],
      alt: "The Set Default Assumptions box, with Match all to Default, Cancel and Save Default.",
      markers: [{ kind: "box", target: "[data-help='my-rates-set-default']", inside: true }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): the box is 1398 px tall at 390 wide, so Match all to Default and Save Default fall below 844; the runner adds 80 px of headroom.
      height: { phone: 1480 },
    },
    {
      id: "pfp.my-rates.add-lender",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [],
      alt: "Add a lender on My Rates: Search lenders, the lender list with Added or Add, and Request a lender.",
      markers: [{ kind: "box", target: "[data-help='my-rates-add-lender']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.my-rates.request-lender",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [{ click: "[data-help='my-rates-request-lender-open']" }, { waitFor: "[data-help='my-rates-request-lender']" }],
      alt: "The Request a lender form: Lender name, where the rate sheets come from, a sample rate sheet, Notes and Send request.",
      markers: [{ kind: "box", target: "[data-help='my-rates-request-lender']", inside: true }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.my-rates.pay-editor",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [{ click: "[data-help='my-rates-first-lender']" }, { waitFor: "[data-help='my-rates-pay-editor']" }],
      alt: "A lender's pay settings open on My Rates: Lender-paid (LPC) or Borrower-paid (BPC), Markup %, and Save compensation.",
      markers: [{ kind: "box", target: "[data-help='my-rates-pay-editor']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    // R-69 B: Tyler Hansen, a loan officer on the Check Your Rate Team company.
    {
      id: "pfp.my-rates.team-lenders",
      persona: "teamMember",
      path: "/dashboard/rates",
      steps: [],
      alt: "My Rates for a loan officer on a team: Your company's lenders, locked by the company owner, each on with the company's pay.",
      markers: [{ kind: "box", target: "[data-help='my-rates-team-lenders']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.my-rates.team-lenders-member",
      persona: "teamMember",
      path: "/dashboard/rates",
      steps: [],
      alt: "A team loan officer's lenders when the owner has unlocked the team: company lenders show their pay with Stop using and Set my own pay; lenders the company doesn't use have Use this lender.",
      markers: [{ kind: "box", target: "[data-help='my-rates-team-lenders']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // R-91 a (prompt 238): the team is seeded UNLOCKED. The card is 1300 px at 390 wide; Use this lender sits at its foot.
      height: { phone: 1400 },
    },
    // R-69 A: Settings & Billing below the first screen.
    {
      id: "pfp.settings.billing-manage",
      persona: "rates",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "The Billing tab, with Manage billing.",
      // Prompt 426: the button alone. The panel's first card holds no other button.
      markers: [{ kind: "box", target: "[data-help='settings-billing-panel'] > :first-child button" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p", EXTRA_PRICE],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.rate-watch",
      persona: "cyr",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "The Billing tab's Rate Watch line: your borrowers on Rate Watch stop getting their rate emails when Check Your Rate ends.",
      markers: [{ kind: "box", target: "[data-help='settings-rate-watch']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p", EXTRA_PRICE],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.company-look",
      persona: "cyrTeamOwner",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "Company look on the Billing tab: Logo address, the colors, the fonts and Save company look.",
      markers: [{ kind: "box", target: "[data-help='settings-company-look']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): the card is 916 px tall at 390 wide, so Save company look falls below 844; the runner adds 80 px of headroom.
      height: { phone: 1000 },
    },
    {
      id: "pfp.settings.data-export",
      persona: "rates",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "Your data on the Billing tab, with Download my data.",
      markers: [{ kind: "box", target: "[data-help='settings-data-export']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p", EXTRA_PRICE],
      widths: ["desktop", "phone"],
    },
    // R-69 B: a running Check Your Rate trial.
    {
      id: "pfp.settings.cyr-trial",
      persona: "cyrTrial",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "Your Check Your Rate free trial on the Billing tab: the trial's dates, the price after the trial, how to cancel, and Turn off my trial.",
      markers: [{ kind: "box", target: "[data-help='settings-cyr-trial']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p"],
      widths: ["desktop", "phone"],
    },
    // R-69 A/B: the identity page, and the two accounts whose setup isn't done.
    {
      // R-95 A-2: Home Scout's licensing editor in PathfinderPro's frame (a real local Home Scout; see the note above).
      id: "pfp.setup.identity",
      persona: "rates",
      path: "/dashboard/setup/identity",
      extraOrigin: "https://localhost:3004",
      // R-104: every step using this shot ends with Save. The frame's view is 718 px and Logo (728) to Save changes (2246)
      // spans 1518 px of the framed page (desktop; 900 to 3078 on phone, measured on br-bold-surf-afk0xe66), so the logo and
      // Save can't share one view. The picture shows Save changes, the control those steps press, at the foot of the view.
      steps: [
        { frame: "Licensing and logo editor", waitFor: { role: "textbox", name: "Your NMLS number" } },
        { frame: "Licensing and logo editor", scrollTo: { role: "button", name: "Save changes" }, align: "end" },
      ],
      alt: "The identity page with Home Scout's licensing editor scrolled to the bottom: the state advertising disclosures and Save changes.",
      markers: [{ kind: "box", target: "[data-help='setup-identity']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // Fifth shoot: the frame is a fixed 720 px (PathfinderPro HsEmbedFrame.tsx:134), so the page target (heading + frame)
      // is about 900 px and was cut off in the 900 / 844 px views. The frame's own content still scrolls inside it.
      height: { desktop: 1100, phone: 1100 },
    },
    {
      // The top of the same editor: the frame can't hold the NMLS numbers and Save changes at once.
      id: "pfp.setup.identity-nmls",
      persona: "rates",
      path: "/dashboard/setup/identity",
      extraOrigin: "https://localhost:3004",
      steps: [
        { frame: "Licensing and logo editor", waitFor: { role: "textbox", name: "Your NMLS number" } },
        { frame: "Licensing and logo editor", scrollTo: { role: "textbox", name: "Your NMLS number" } },
      ],
      alt: "The identity page with Home Scout's licensing editor at the top: the boxes for your NMLS number, your company's NMLS number and your legal entity name.",
      markers: [{ kind: "box", target: "[data-help='setup-identity']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { desktop: 1100, phone: 1100 },
    },
    {
      id: "pfp.setup.identity-logo",
      persona: "rates",
      path: "/dashboard/setup/identity",
      extraOrigin: "https://localhost:3004",
      steps: [
        { frame: "Licensing and logo editor", waitFor: { role: "textbox", name: "Your NMLS number" } },
        { frame: "Licensing and logo editor", scrollTo: { role: "heading", name: "Logo" } },
      ],
      alt: "The identity page with Home Scout's licensing editor at the Logo box, where you add your logo.",
      markers: [{ kind: "box", target: "[data-help='setup-identity']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { desktop: 1100, phone: 1100 },
    },
    {
      // HA-1852: pfp.setup.identity on the account of pfp.cyr.nmls-required, for the guide that starts there.
      // R-95 A-2: Home Scout's licensing editor in PathfinderPro's frame (a real local Home Scout; see the note above).
      id: "pfp.setup.identity-no-nmls",
      persona: "noNmls",
      path: "/dashboard/setup/identity",
      extraOrigin: "https://localhost:3004",
      // R-104: every step using this shot ends with Save. The frame's view is 718 px and Logo (728) to Save changes (2246)
      // spans 1518 px of the framed page (desktop; 900 to 3078 on phone, measured on br-bold-surf-afk0xe66), so the logo and
      // Save can't share one view. The picture shows Save changes, the control those steps press, at the foot of the view.
      steps: [
        { frame: "Licensing and logo editor", waitFor: { role: "textbox", name: "Your NMLS number" } },
        { frame: "Licensing and logo editor", scrollTo: { role: "button", name: "Save changes" }, align: "end" },
      ],
      alt: "The identity page with Home Scout's licensing editor scrolled to the bottom: the state advertising disclosures and Save changes.",
      markers: [{ kind: "box", target: "[data-help='setup-identity']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // Fifth shoot: the frame is a fixed 720 px (PathfinderPro HsEmbedFrame.tsx:134), so the page target (heading + frame)
      // is about 900 px and was cut off in the 900 / 844 px views. The frame's own content still scrolls inside it.
      height: { desktop: 1100, phone: 1100 },
    },
    // R-95 A-2: Home Scout's Rate Widget designer in PathfinderPro's frame. The list waits for the seeded widget ("Website
    // rates"; "Loading your rate widgets…" shows first and the runner waits it out); each step opens Edit, then its step.
    {
      id: "pfp.rate-widget.list",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      // R-103: Home Scout's save line says "Changes not saved." with Retry only because the runner aborts the editor's
      // autosave PUT (R-101); no real user sees it. rello-ui BuilderTopCard marks that line (v2.57.0, Home Scout 110a46fd).
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      // R-104 (HA-943): on phone the frame starts 671 px down the page, so the page scrolls the whole frame into view.
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", scrollTo: { text: "Website rates" } },
      ],
      alt: "The Rate Widget page listing your widget, Website rates, with Copy code, Copy link, Edit and + New rate widget.",
      markers: [],
      // The live preview's "Updated: <today>" (inside Home Scout's preview frame) changes every day (R-27). Fifth shoot: the
      // widget row's "Saved <date>" is a date with no data-help-mask in Home Scout, so the shot masks it (prompt 252 D).
      // Prompt 410: the small preview now draws the demo's made-up rates, so its rate, APR and points are covered too.
      mask: [".hsrw-rate", ".hsrw-pts", ".hsrw-tnum", "text=/[0-9]\\.[0-9]{3}%/", "[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /", "text=/^Saved [A-Z][a-z]{2} [0-9]{1,2}(, [0-9]{4})?$/"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.rate-widget.loans",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      // R-103: Home Scout's save line says "Changes not saved." with Retry only because the runner aborts the editor's
      // autosave PUT (R-101); no real user sees it. rello-ui BuilderTopCard marks that line (v2.57.0, Home Scout 110a46fd).
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Edit" } },
        // R-104 (HA-943): Next: Look at the foot of the frame's view. On desktop the whole step fits above it; on phone the
        // step is 1050 px, so the picture keeps the loans, + Add a loan and Next: Look.
        // Two sample loans taken off in the editor (nothing is saved), so the presets fit above Next on a phone.
        { frame: "Rate widget designer", click: { role: "button", name: "Remove 15-Year Fixed card" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Remove FHA 30-Year card" } },
        { frame: "Rate widget designer", scrollTo: { role: "button", name: "Next: Look ›" }, align: "end" },
      ],
      alt: "The rate widget's Loans step, step 1 of 6: the presets, the loans the widget shows, + Add a loan and Next: Look.",
      markers: [],
      // The live preview's "Updated: <today>" (inside Home Scout's preview frame) changes every day (R-27).
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /", "text=/^[0-9]+[.][0-9]{3}%$/"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.rate-widget.look",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      // R-103: Home Scout's save line says "Changes not saved." with Retry only because the runner aborts the editor's
      // autosave PUT (R-101); no real user sees it. rello-ui BuilderTopCard marks that line (v2.57.0, Home Scout 110a46fd).
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Edit" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Look" } },
        // R-104 (HA-943): Next: Colors at the foot of the frame's view. On desktop all six layouts fit above it; on phone
        // they stack (Table 1039 to Next 2165), so the picture keeps Stack, Strip, Ticker and Next: Colors.
        { frame: "Rate widget designer", scrollTo: { role: "button", name: "Next: Colors ›" }, align: "end" },
      ],
      alt: "The rate widget's Look step, step 2 of 6: layouts such as Stack, Strip and Ticker, and Next: Colors.",
      markers: [],
      // The live preview's "Updated: <today>" (inside Home Scout's preview frame) changes every day (R-27).
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /"],
      widths: ["desktop", "phone"],
    },
    {
      // The first layouts: on a phone the six don't fit the frame at once, so pfp.rate-widget.look shows the rest.
      id: "pfp.rate-widget.look-first",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Edit" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Look" } },
        { frame: "Rate widget designer", scrollTo: { text: "Table" } },
      ],
      alt: "The rate widget's Look step, step 2 of 6: the layouts, starting with Table, Tiles and Rounded.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.rate-widget.buttons",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      // R-103: Home Scout's save line says "Changes not saved." with Retry only because the runner aborts the editor's
      // autosave PUT (R-101); no real user sees it. rello-ui BuilderTopCard marks that line (v2.57.0, Home Scout 110a46fd).
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Edit" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Buttons" } },
        // R-104 (HA-943): Next: Points at the foot of the frame's view, with the button under your rates above it.
        { frame: "Rate widget designer", scrollTo: { role: "button", name: "Next: Points ›" }, align: "end" },
      ],
      alt: "The rate widget's Buttons step, step 4 of 6: the button under your rates, its words and its web address, and Next: Points.",
      markers: [],
      // The live preview's "Updated: <today>" (inside Home Scout's preview frame) changes every day (R-27).
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.rate-widget.add-to-website",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      // R-103: Home Scout's save line says "Changes not saved." with Retry only because the runner aborts the editor's
      // autosave PUT (R-101); no real user sees it. rello-ui BuilderTopCard marks that line (v2.57.0, Home Scout 110a46fd).
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Edit" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Add to Website" } },
        // R-106: the view starts at the step's subtitle (measured on br-cool-cloud-afqen4dy, framed page: subtitle 552, Copy
        // code 642, the Home Scout pages row and its locked "Comes with Rallyroo" button 1115 to 1159; view 718). Desktop holds
        // Copy code and the whole row. On phone they span 1119 to 1941, so Copy code, the step's control, wins (R-104 rule 3).
        // HA-1024 (R-110, prompt 272): a taller phone view can't help: the designer frame stays ~714 px tall (1200 and 1700 px
        // views tried on br-solitary-moon-afsb0e2v), and Copy code to the locked row's end is 822 px. The alt says where it shows.
        { frame: "Rate widget designer", scrollTo: { text: "Copy the code into your website, or share your rates another way." } },
      ],
      alt: "The rate widget's Add to Website step, step 6 of 6: Copy code above the code to paste into your website. On a wide screen, lower down, Add to one of your Home Scout pages has a locked button.",
      markers: [],
      // The live preview's "Updated: <today>" (inside Home Scout's preview frame) changes every day (R-27).
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.setup.not-finished",
      persona: "setupUnfinished",
      path: "/dashboard/setup/identity",
      steps: [],
      alt: "Your licensing and logo page saying Your account didn't finish setting up, with Try again and Contact us.",
      markers: [{ kind: "box", target: "[data-help='setup-embed-state']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.setup.still-setting-up",
      persona: "stillSettingUp",
      path: "/dashboard/setup/identity",
      steps: [],
      alt: "Your licensing and logo, saying Still being set up: we're finishing your account, and there's nothing you need to do.",
      markers: [{ kind: "box", target: "[data-help='setup-embed-state']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    // R-69 A: the plans page after a click (every non-GET is aborted, so nothing starts).
    {
      id: "pfp.upgrade.cyr-confirm",
      persona: "signature",
      path: "/dashboard/upgrade",
      steps: [{ click: "[data-help='upgrade-cyr-start']" }, { waitFor: "[data-help='upgrade-cyr-confirm']" }],
      alt: "The plans page after Start your free 14-day trial: Start your free trial? and its terms.",
      markers: [{ kind: "box", target: "[data-help='upgrade-cyr-confirm']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help='upgrade-cyr-confirm'] li:has-text('Your trial ends on')"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.upgrade.cyr-started",
      persona: "cyrCardBack",
      path: "/dashboard/upgrade?cyr_card=done",
      steps: [],
      alt: "The plans page after a card is saved: your free trial has started.",
      markers: [{ kind: "box", target: "[data-help='upgrade-cyr-started']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    // Third shoot (prompt 199 C): click states on the existing seed. Each is the screen at the moment its step begins.
    {
      id: "pfp.my-rates.pay-editor-changed",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [
        { click: "[data-help='my-rates-first-lender']" },
        { waitFor: "[data-help='my-rates-pay-editor']" },
        { fill: "[data-help='my-rates-pay-editor'] input[type='number'] >> nth=0", value: "1.375" },
        { waitFor: "[data-help='my-rates-pay-editor'] button:has-text('Save'):enabled" },
      ],
      alt: "A lender's pay settings on My Rates with the amount changed: Lender-paid (LPC) chosen, a new Markup %, and Save compensation ready to click.",
      markers: [{ kind: "box", target: "[data-help='my-rates-pay-editor']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.my-rates.match-all-confirm",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [
        { click: "[data-help='my-rates-set-default-open']" },
        { waitFor: "[data-help='my-rates-set-default']" },
        { click: "[data-help='my-rates-set-default'] button:has-text('Match all to Default')" },
        { waitFor: "[data-match-all-warning]" },
      ],
      alt: "Set Default Assumptions after Match all to Default: the warning names what it copies and skips, with Proceed and Cancel.",
      markers: [{ kind: "box", target: "[role='alert']:has([data-match-all-warning])" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.delete-question",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [
        { click: "[data-help='email-signature-row-more']" },
        { waitFor: "[data-help='email-signature-row-more-menu']" },
        { click: "[data-help='email-signature-row-more-menu'] button:has-text('Delete')" },
        { waitFor: "[data-help='email-signature-row-more-menu'] button:has-text('Keep it')" },
      ],
      alt: "A signature's ⋯ row asking whether to delete it, with Delete and Keep it.",
      markers: [{ kind: "box", target: "[data-help='email-signature-row-more-menu']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.people-no-login",
      persona: "signature",
      path: "/dashboard/settings?tab=billing",
      steps: [
        { click: "[data-help='team-people'] button:has-text('Loan officer without a login')" },
        { waitFor: "[data-help='team-people'] button[aria-pressed='true']:has-text('Loan officer without a login')" },
      ],
      alt: "Settings and Billing, People: Loan officer without a login chosen, with First name, Last name, Email and Add.",
      markers: [{ kind: "box", target: "[data-help='team-people'] form[aria-label='Add a person']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "h3:text-is('Usage & spend') + p"],
      widths: ["desktop", "phone"],
    },

    {
      id: "pfp.cyr.rate-check-ready",
      persona: "cyr",
      path: "/dashboard/check-your-rate?tab=text",
      steps: [
        { click: "[data-help='cyr-rate-check-turn-on']" },
        { waitFor: "[data-help='cyr-rate-check-form']" },
        { select: "#rct-business-businessType", value: "Sole proprietorship" },
        { waitFor: "[data-help='cyr-rate-check-form'] #first-name" },
        { fill: "[data-help='cyr-rate-check-form'] #first-name", value: "Megan" },
        { fill: "[data-help='cyr-rate-check-form'] #last-name", value: "Sample" },
        { fill: "[data-help='cyr-rate-check-form'] #brand-name-or-dba", value: "Red Rock Mortgage" },
        { fill: "[data-help='cyr-rate-check-form'] #email", value: "megan@redrockmortgage.example" },
        { fill: "[data-help='cyr-rate-check-form'] #phone", value: "8015550100" },
        { fill: "[data-help='cyr-rate-check-form'] #us-mobile-number", value: "8015550101" },
        { fill: "[data-help='cyr-rate-check-form'] #street-address", value: "100 Sample Street" },
        { fill: "[data-help='cyr-rate-check-form'] #city", value: "Salt Lake City" },
        { fill: "[data-help='cyr-rate-check-form'] #state", value: "UT" },
        { fill: "[data-help='cyr-rate-check-form'] #zip", value: "84101" },
        { click: "[data-help='cyr-rate-check-fee'] input[type='checkbox']" },
        { waitFor: "[data-help='cyr-rate-check-form'] button[type='submit']:enabled" },
      ],
      alt: "Rate Check by Text with the form filled in and the setup fee checked, so Submit can be clicked.",
      markers: [{ kind: "box", target: "[data-help='cyr-rate-check-form'] button[type='submit']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // HA-853 (prompt 199, measured on br-weathered-feather-afzipidf): more of the filled form above Submit; the runner adds 80 px of headroom.
      height: { desktop: 1200 },
    },
    // Fourth shoot (prompt 238, PathfinderPro 4c839213, star-shots.ts SHOT_HOOKS): states #1275, #1276 and #1277 draw.
    {
      id: "pfp.cyr.apply-link",
      persona: "noApplyLink",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { click: "[data-help='cyr-step-go-live']" }, { waitFor: "[data-help='cyr-apply-link']" }],
      alt: "Ready to quote on Check Your Rate: the Apply-now link row says Missing, with an empty field and Save.",
      markers: [{ kind: "box", target: "[data-help='cyr-apply-link']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.nmls-required",
      persona: "noNmls",
      path: "/dashboard/check-your-rate",
      // Prompt 426: the message at the top of the page, which the step names (CheckYourRateEditor.tsx:1211); it has a test id only.
      // The Go Live card shows the same words lower down.
      steps: [
        { click: "[data-help='cyr-main-page-edit']" },
        { click: "[data-help='cyr-step-go-live']" },
        { click: "[data-help='cyr-page-on-switch']" },
        { waitFor: "[data-testid='cyr-nmls-required']" },
      ],
      alt: "Check Your Rate stays off: a box says to add your personal NMLS in Setup → Identity first, with Go to Identity.",
      markers: [{ kind: "box", target: "[data-testid='cyr-nmls-required']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
      // R-97, R-99: the page-on save. PathfinderPro answers 409 nmls_required for this persona in a local help shoot, before
      // any read or write (#1277); the page-off resend after it is answered from the stored row. Nothing is written.
      allowRequest: { method: "PATCH", path: "/api/check-your-rate" },
    },
    {
      id: "pfp.email-signature.match-my-design-form",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [
        { click: "[data-help='email-signature-row-edit']" },
        { click: "[data-help='email-signature-tab-design']" },
        { click: "[data-help='email-signature-match-my-design-open']" },
        { waitFor: "[data-help='email-signature-match-my-design-form']" },
        PREVIEW_RATE_LINE,
      ],
      alt: "The Match my design form: add a screenshot of your current signature, say what to keep, check the box for the purchase terms, then Send request.",
      markers: [{ kind: "box", target: "[data-help='email-signature-match-my-design-form']", inside: true }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
      // The dialog grows with the view and scrolls inside below it: at 900 / 844 px it stops in the terms, before the tick
      // box and Send request (first pass, prompt 238). Tall views let it show whole.
      height: { desktop: 1700, phone: 2200 },
    },
    {
      id: "pfp.my-rates.lender-not-on",
      persona: "rates",
      path: "/dashboard/rates",
      // R-91 b: turn-on-lenders adds Granite Arch Lending with no pay saved. Its pay form opens by itself under its name
      // (the chip's button is disabled and expanded), so no click; the marker is the one chip in that state.
      steps: [],
      alt: "A lender that is not on yet: its pay form open below its name, to choose how you're paid and click Save and turn on.",
      markers: [{ kind: "box", target: "li[data-lender-chip]:has(button[disabled][aria-expanded='true'])" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.people-terms",
      persona: "cyrTeamOwner",
      path: "/dashboard/settings?tab=billing",
      // Team login, the form's own first choice: the demo terms name "one team login" (demo-answers.ts DEMO_PEOPLE_TERMS),
      // so a "Loan officer without a login" add would draw terms that contradict the choice above them (first pass).
      steps: [
        { click: "[data-help='team-people'] button:has-text('Team login')" },
        { fill: "[data-help='team-people'] form[aria-label='Add a person'] input >> nth=0", value: "Jordan" },
        { fill: "[data-help='team-people'] form[aria-label='Add a person'] input >> nth=1", value: "Reyes" },
        { fill: "[data-help='team-people'] form[aria-label='Add a person'] input >> nth=2", value: "jordan.reyes@wasatchteam.example" },
        { click: "[data-help='team-people'] form[aria-label='Add a person'] button[type='submit']" },
        { waitFor: "[data-help='team-people'] input[type='checkbox']" },
      ],
      alt: "People in Settings after adding a team login: the terms to read, a box to check, and Confirm and Cancel. Nothing is added yet.",
      markers: [{ kind: "box", target: "[data-help='team-people']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']", "h3:text-is('Usage & spend') + p"],
      widths: ["desktop", "phone"],
      // R-91 g, R-99: the Add press. PathfinderPro answers 409 acceptance_needed with made-up terms in a local help shoot,
      // before any read or write (#1275, people.ts addOrRestore). Nothing is added or bought.
      allowRequest: { method: "POST", path: "/api/settings/extras/people" },
      // The People card is 1028 px at 390 wide; the terms sit at its foot.
      height: { phone: 1140 },
    },
    {
      id: "pfp.email-signature.copy-again",
      persona: "signature",
      path: "/dashboard/email-signature",
      // R-91 h: the seed sets copiedAt on megan-signature's signature, so Add to Email says Copy again.
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-add']" }, { waitFor: "[data-help='email-signature-add-to-email'] button:has-text('Copy again')" }, PREVIEW_RATE_LINE],
      alt: "The email signature editor on Add to Email for a signature you copied before: the button says Copy again.",
      markers: [{ kind: "box", target: "[data-help='email-signature-add-to-email']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
      // Prompt 387: the target ends at 895 px at 1440 wide, 5 px above the foot of a 900 px view, which leaves its outline no room; 980 adds the runner's 80.
      height: { desktop: 980 },
    },

    // Fifth shoot (prompt 252): PathfinderPro #1283's states (579b79d0), each on its persona's seeded company.
    {
      id: "pfp.plan-ended",
      persona: "planEnded",
      path: "/plan-ended",
      steps: [],
      alt: "Your plan has ended: the date you can download your data until, Download my data, and Billing to start a plan again.",
      markers: [{ kind: "box", target: "[data-help='plan-ended']" }],
      // R-100: the date you can download until carries data-help-mask="date".
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.upgrade.plan-preview",
      persona: "signature",
      path: "/dashboard/upgrade",
      steps: [{ click: "[data-help='upgrade-plan-switch-rates']" }, { waitFor: "[data-help='upgrade-plan-preview']" }, { place: "#upgrade-rates", top: { phone: 60 } }],
      alt: "The plans page after Switch to Rates: each line of the change, the Total and Due now, a discount code box, and Review and confirm. On a wide screen, the Refi Radar card sits beside it, and the Full PathfinderPro card below says it comes with every Rallyroo plan, with a link to see the plans.",
      markers: [{ kind: "box", target: "[data-help='upgrade-plan-preview']" }],
      // R-100: each amount carries data-help-mask="price" and each line's date data-help-mask="date" (PlanSwitchPanel.tsx).
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
      // Prompt 272 (PathfinderPro #1289): the Full PathfinderPro card starts near the foot of the 900 px desktop view. That
      // view is tall enough to reach its "Full PathfinderPro comes with every Rallyroo plan" line (card heading to line:
      // 356 px, measured on br-solitary-moon-afsb0e2v; the card sits lower in a taller view, so 1150 still cut it), so the
      // offer is never drawn without its words. The phone view is at the Rates card's preview and ends above that card.
      height: { desktop: 1700, phone: 922 },
    },
    {
      id: "pfp.upgrade.plan-confirm",
      persona: "signature",
      path: "/dashboard/upgrade",
      // The confirm is the page's own dialog: no request leaves the page (a5-243).
      steps: [
        { click: "[data-help='upgrade-plan-switch-rates']" },
        { waitFor: "[data-help='upgrade-plan-preview']" },
        { place: "[data-help='upgrade-plan-review']", top: { phone: 760 } },
        { click: "[data-help='upgrade-plan-review']" },
        { waitFor: "[data-help='upgrade-plan-confirm']" },
      ],
      alt: "Confirm your plan change: you're moving from Signature to Rates, the lines, Total and Due now again, with Cancel and Confirm the change. On a wide screen, the Rates, Refi Radar and Full PathfinderPro cards are behind it. The last says it comes with every Rallyroo plan, with a link to see the plans.",
      markers: [{ kind: "box", target: "[data-help='upgrade-plan-confirm']", inside: true }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
      // Prompt 272 (PathfinderPro #1289): the Full PathfinderPro card starts near the foot of the 900 px desktop view. That
      // view is tall enough to reach its "Full PathfinderPro comes with every Rallyroo plan" line (card heading to line:
      // 356 px, measured on br-solitary-moon-afsb0e2v; the card sits lower in a taller view, so 1150 still cut it), so the
      // offer is never drawn without its words. The phone view is at the Rates card's preview and ends above that card.
      height: { desktop: 1700 },
    },
    {
      id: "pfp.cyr.page-address",
      persona: "cyrTwoPages",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-extra-page-edit']" }, { click: "[data-help='cyr-step-go-live']" }, { waitFor: "[data-help='cyr-page-address']" }],
      alt: "A second Check Your Rate page on its Go Live step, with no page address yet: the box to type its address in.",
      markers: [{ kind: "box", target: "[data-help='cyr-page-address']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { phone: 1370 },
    },
    {
      id: "pfp.cyr.rate-check-status",
      persona: "cyrTexting",
      path: "/dashboard/check-your-rate?tab=text",
      steps: [],
      alt: "Rate Check by text after you send it: the status says it was sent to the carriers.",
      markers: [{ kind: "box", target: "[data-help='cyr-rate-check-status']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.loan-officers",
      persona: "signatureOfficers",
      path: "/dashboard/email-signature",
      // Fifth shoot: the loan officer's name pressed (EmailSignatureScreen.tsx LoanOfficers, aria-pressed), so the picture
      // shows their signatures with New signature, and My signatures to go back (the article's three steps).
      steps: [
        { click: "[data-help='email-signature-loan-officers'] button:has-text('Jordan Ellery')" },
        { waitFor: "[data-help='email-signature-loan-officers'] button[aria-pressed='true']:has-text('Jordan Ellery')" },
      ],
      alt: "Email Signature with Your loan officers: Jordan Ellery chosen, with New signature for their signatures and My signatures to go back to your own.",
      markers: [{ kind: "box", target: "[data-help='email-signature-loan-officers']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.loan-officers-new",
      persona: "signatureOfficers",
      path: "/dashboard/email-signature",
      // Taken before Jordan has a signature, as pfp.email-signature.loan-officers is.
      steps: [
        { click: "[data-help='email-signature-loan-officers'] button:has-text('Jordan Ellery')" },
        { waitFor: "[data-help='email-signature-loan-officers'] button[aria-pressed='true']:has-text('Jordan Ellery')" },
      ],
      alt: "Email Signature with a loan officer chosen, and New signature under their name.",
      markers: [{ kind: "box", target: "[data-testid='no-signatures'] button" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.loan-officer-preview",
      persona: "signatureOfficers",
      path: "/dashboard/email-signature",
      // Prompt 426: Jordan needs a signature first. Take pfp.email-signature.loan-officers and .loan-officers-new, then press
      // New signature for Jordan in the app on the same branch, then take this one. The name, the phone and the legal line must all show.
      steps: [
        { click: "[data-help='email-signature-loan-officers'] button:has-text('Jordan Ellery')" },
        { waitFor: "[data-help='email-signature-loan-officers'] button[aria-pressed='true']:has-text('Jordan Ellery')" },
        { click: "[data-help='email-signature-row-edit']" },
        PREVIEW_RATE_LINE,
        { frame: "Your signature, as it will look in an email", scrollTo: { text: "Jordan Ellery, NMLS #9900203. Bear Lake Ridge Mortgage, NMLS #9950201. Equal Housing Opportunity." }, align: "end" },
      ],
      alt: "Preview of a loan officer's signature: their photo and phone number, then the legal line with their name and both NMLS numbers.",
      markers: [{ kind: "box", target: "[data-testid='signature-preview']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.loan-officer-preview-name",
      persona: "signatureOfficers",
      path: "/dashboard/email-signature",
      // As pfp.email-signature.loan-officer-preview, with the Preview left at its top: the whole photo and the name.
      steps: [
        { click: "[data-help='email-signature-loan-officers'] button:has-text('Jordan Ellery')" },
        { waitFor: "[data-help='email-signature-loan-officers'] button[aria-pressed='true']:has-text('Jordan Ellery')" },
        { click: "[data-help='email-signature-row-edit']" },
        PREVIEW_RATE_LINE,
      ],
      alt: "Preview of a loan officer's signature from the top: their photo, their name and their phone number.",
      markers: [{ kind: "box", target: "[data-testid='signature-preview']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.email-signature.loan-officer-copy",
      persona: "signatureOfficers",
      path: "/dashboard/email-signature",
      // Prompt 426 (HA-1750): after pfp.email-signature.loan-officer-preview, on the same branch: the signature made for that one.
      // Jordan's name, phone and legal line must all show, with Copy signature (never copied: CopyPanel.tsx says Copy again once it is).
      steps: [
        { click: "[data-help='email-signature-loan-officers'] button:has-text('Jordan Ellery')" },
        { waitFor: "[data-help='email-signature-loan-officers'] button[aria-pressed='true']:has-text('Jordan Ellery')" },
        { click: "[data-help='email-signature-row-edit']" },
        { click: "[data-help='email-signature-tab-add']" },
        { waitFor: "[data-help='email-signature-add-to-email'] button:has-text('Copy signature')" },
        PREVIEW_RATE_LINE,
        { frame: "Your signature, as it will look in an email", scrollTo: { text: "Jordan Ellery, NMLS #9900203. Bear Lake Ridge Mortgage, NMLS #9950201. Equal Housing Opportunity." }, align: "end" },
      ],
      alt: "Add to Email for a loan officer's signature, with the Copy signature button and a Preview of their photo, phone number and legal line.",
      markers: [{ kind: "box", target: "[data-help='email-signature-add-to-email'] button[aria-describedby$='-status']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // Not measured: tall enough, as read from the code, for the button and the whole Preview, which sits under it on a phone.
      height: { desktop: 1250, phone: 2150 },
    },
    {
      id: "pfp.my-rates.lender-requests",
      persona: "ratesLenderRequest",
      path: "/dashboard/rates",
      steps: [],
      alt: "My Rates with a lender you asked us to add, and where that request stands.",
      markers: [{ kind: "box", target: "[data-help='my-rates-lender-requests']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.people-no-login-terms",
      persona: "signature",
      path: "/dashboard/settings?tab=billing",
      // #1283: a loan officer without a login answers the Extra Signature terms (demo-answers.ts DEMO_EXTRA_MLO_TERMS,
      // Rello's own words at a9f36c6b), so the terms match the choice above them.
      steps: [
        { click: "[data-help='team-people'] button:has-text('Loan officer without a login')" },
        { waitFor: "[data-help='team-people'] button[aria-pressed='true']:has-text('Loan officer without a login')" },
        { fill: "[data-help='team-people'] form[aria-label='Add a person'] input[name='firstName']", value: "Jordan" },
        { fill: "[data-help='team-people'] form[aria-label='Add a person'] input[name='lastName']", value: "Ellery" },
        { fill: "[data-help='team-people'] form[aria-label='Add a person'] input[name='email']", value: "jordan.ellery@canyonridgehomeloans.example" },
        { click: "[data-help='team-people'] form[aria-label='Add a person'] button[type='submit']" },
        { waitFor: "[data-help='team-people'] [data-testid='people-acceptance-panel']" },
      ],
      alt: "People in Settings after adding a loan officer without a login: the extra signature's terms, a box to check, and Confirm and Cancel. Nothing is added yet.",
      markers: [{ kind: "box", target: "[data-help='team-people']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "[data-help-mask='price']", "h3:text-is('Usage & spend') + p"],
      widths: ["desktop", "phone"],
      // R-100: the Add press. PathfinderPro answers 409 acceptance_needed with the terms in a local help shoot, before any
      // read or write (people.ts addOrRestore). Path read at 579b79d0: PeopleSection.tsx:150-151.
      allowRequest: { method: "POST", path: "/api/settings/extras/people" },
      // The terms under People run past an 844 px phone view (first pass cut off the tick box and Confirm).
      height: { phone: 1700 },
    },
    {
      // R-103: a buyer on the made-up retry domain. PathfinderPro's route (src/app/api/public/checkout/route.ts @ 579b79d0)
      // answers 503 "Checkout isn't available right now" for it before Rello is called; it reads and writes no database,
      // and its only outbound call is to RELLO_API_URL (a refused local port in a shoot).
      id: "pfp.checkout.retry",
      persona: "rates",
      path: "/checkout?plan=pathfinder-rates&cycle=month",
      steps: [
        { fill: "input[type='email']", value: "buyer@retry.example" },
        { click: "button:has-text('Continue to secure checkout')" },
        { waitFor: "div[role='alert']:has-text(\"Checkout isn't available right now\")" },
      ],
      alt: "Checkout for Rates after Continue to secure checkout: Checkout isn't available right now. Nothing was charged. With Try again.",
      // Marker targets are plain CSS (the runner reads them with querySelectorAll): the one answer box under the card's button.
      markers: [{ kind: "box", target: "article div[role='alert']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      allowRequest: { method: "POST", path: "/api/public/checkout" },
    },
    {
      id: "pfp.checkout.retry-continue",
      persona: "rates",
      path: "/checkout?plan=pathfinder-rates&cycle=month",
      steps: [
        { fill: "input[type='email']", value: "buyer@retry.example" },
        { click: "button:has-text('Continue to secure checkout')" },
        { waitFor: "div[role='alert']:has-text(\"Checkout isn't available right now\")" },
      ],
      alt: "Checkout for Rates, with Continue to secure checkout. Under it: Checkout isn't available right now. Nothing was charged.",
      // the plan card's own button (it holds a hidden "for Rates"), not Try again in the answer under it
      markers: [{ kind: "box", target: "article button:has(> span):not([role='alert'] *)" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      allowRequest: { method: "POST", path: "/api/public/checkout" },
    },
    // 361: Legal wording, the last part of the Wording step.
    // The Preview is a frame of its own, and the masks reach a frame only when a step names it. Its rate line is made up, and
    // is greyed all the same.
    // Prompt 410: the Preview's box is shorter than the signature, so it is scrolled to its end, where the legal line is. Taken with --home-scout (R-143).
    {
      id: "pfp.email-signature.legal-wording",
      persona: "signature",
      path: "/dashboard/email-signature",
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-wording']" }, { waitFor: "[data-help='email-signature-wording'] fieldset" }, { frame: "Your signature, as it will look in an email", waitFor: { text: "6.412% APR" } }, { click: "text=as it looks in an email" }, { frame: "Your signature, as it will look in an email", scrollTo: { text: "Megan Whitaker, NMLS #9900201. Canyon Ridge Home Loans, NMLS #9950201. Equal Housing Opportunity." }, align: "end" }, { press: "End" }],
      alt: "The foot of the Wording step in the email signature editor. Legal wording has boxes for the words before, between and after your two NMLS numbers, with Swap the two NMLS pieces. The Preview shows the line at its end.",
      markers: [{ kind: "box", target: "[data-help='email-signature-wording'] fieldset" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { phone: 1330 },
    },
    {
      id: "pfp.email-signature.legal-wording-preview",
      persona: "signature",
      path: "/dashboard/email-signature",
      // Prompt 426: the runner can't mark a line inside a frame, so the box is round the Preview and the line is its last one.
      steps: [{ click: "[data-help='email-signature-row-edit']" }, { click: "[data-help='email-signature-tab-wording']" }, { waitFor: "[data-help='email-signature-wording'] fieldset" }, { frame: "Your signature, as it will look in an email", waitFor: { text: "6.412% APR" } }, { click: "text=as it looks in an email" }, { frame: "Your signature, as it will look in an email", scrollTo: { text: "Megan Whitaker, NMLS #9900201. Canyon Ridge Home Loans, NMLS #9950201. Equal Housing Opportunity." }, align: "end" }, { press: "End" }],
      alt: "Preview in the email signature editor. The legal wording is its last line: a name beside its NMLS number, then a company beside its own.",
      markers: [{ kind: "box", target: "[data-testid='signature-preview']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    // 361: Rate Checks in the Pipeline. Six made-up rate checks, all with 555-01xx numbers.
    {
      id: "pfp.pipeline.rate-checks",
      persona: "cyrRateChecks",
      path: "/dashboard/pipeline?tab=rate_checks",
      steps: [{ waitFor: "[data-testid='rate-check-usage']" }],
      alt: "The Rate Checks tab in the Pipeline. Each rate check shows its status and what went back to the agent: handed to you, or quote link sent.",
      markers: [{ kind: "box", target: "#pipeline-panel-rate_checks" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { phone: 1420 },
    },
    // 361: one rate check open. The list draws each row twice (a table from 640 px, cards below), so the step opens the one
    // on screen.
    {
      id: "pfp.pipeline.rate-check-open",
      persona: "cyrRateChecks",
      path: "/dashboard/pipeline?tab=rate_checks",
      steps: [{ waitFor: "[data-testid='rate-check-usage']" }, { click: "button[aria-label^='Open rate check R12 ']:visible" }, { waitFor: "[data-testid='rate-check-dialog']" }, { fill: "[data-testid='rate-check-dialog'] textarea", value: "Hi Avery, I'm working on this one. Can your buyer talk today?" }],
      alt: "A rate check open in the Pipeline. Scenario marks details that were assumed or worked out, The texts shows the messages, and Handle it has Reply from here, Send, Call and Close this rate check.",
      markers: [{ kind: "box", target: "[data-testid='rate-check-dialog']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { desktop: 1150, phone: 1500 },
    },
    // 361: Costs & Defaults, where Closing costs opens.
    {
      id: "pfp.settings.costs-defaults",
      persona: "cyr",
      path: "/dashboard/settings?tab=closing",
      steps: [{ waitFor: "a[href='/dashboard/settings/closing-costs']" }],
      alt: "Settings & Billing on the Costs & Defaults tab. The Closing costs row at the top has the Open button.",
      markers: [{ kind: "box", target: "a[href='/dashboard/settings/closing-costs']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    // 361: company fees (made-up amounts, saved on the demo branch, so the card reads Complete). One amount is typed over and
    // not saved, so Save is live, as it is when a person gets to it.
    {
      id: "pfp.closing-costs.company-fees",
      persona: "cyr",
      path: "/dashboard/settings/closing-costs",
      steps: [{ waitFor: "section[aria-labelledby='tenant-fees-heading']" }, { fill: "#tenant-fee-processing", value: "625" }],
      alt: "The Closing costs page. Company fees reads Complete, with an amount in each fee: origination, underwriting, processing, credit report and more. Save is at the top of the card.",
      markers: [{ kind: "box", target: "section[aria-labelledby='tenant-fees-heading']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { desktop: 1275, phone: 1912 },
    },
    // 361: By state, Utah alone (the persona's one licensed state).
    {
      id: "pfp.closing-costs.by-state",
      persona: "cyr",
      path: "/dashboard/settings/closing-costs",
      steps: [{ waitFor: "section[aria-labelledby='market-fees-UT']" }, { fill: "#fee-UT-title_endorsements", value: "85" }],
      alt: "Utah under By state on the Closing costs page. It reads Complete, with amounts for appraisal, settlement fee, title endorsements and closing protection letter, and its own Save button.",
      markers: [{ kind: "box", target: "section[aria-labelledby='market-fees-UT']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // Prompt 410: taken with Megan licensed in Wyoming too (made up, on the demo branch), so another state follows Utah and
      // the phone's help button isn't on Utah's last words: the page ends right under its last state.
      height: { phone: 1040 },
    },
    // 361: a team loan officer's own adjustments on one lender, saved (two rows), the list open to change. The first lender's
    // buttons are the ones pressed: each lender row has its own.
    {
      id: "pfp.my-rates.my-adjustments",
      persona: "teamMember",
      path: "/dashboard/rates",
      steps: [
        { waitFor: "[data-help='my-rates-team-lenders']" },
        { click: ":nth-match([data-help='my-rates-team-lenders'] button:text-is('My adjustments'), 1)" },
        { waitFor: "form[aria-label='Your own adjustments for this lender']" },
      ],
      alt: "My adjustments open on one of the company's lenders. Each adjustment has a Type, a Name and Points, with Remove. Below are Add adjustment and Save my adjustments.",
      markers: [{ kind: "box", target: "li[data-team-lender]:has(form[aria-label='Your own adjustments for this lender'])" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { desktop: 968, phone: 1000 },
    },
    // 361: the officer's main rates page. "+ Rates Page" shows because the shoot's stand-in answers "serve" for a seeded Rates officer.
    {
      id: "pfp.rate-widget.rates-page",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "+ Rates Page" } },
        { frame: "Rate widget designer", waitFor: { text: "Your main rates page" } },
        // Prompt 446: once the page is saved, its preview has to load first, as in pfp.rate-widget.shareable-page-share.
        { frame: "Rate widget designer", scrollTo: { text: "Rates on this page, in order" } },
        { frame: "Rate widget designer", click: { text: "Rates on this page, in order" } },
        { frame: "Rate widget designer", scrollTo: { text: "Your main rates page" } },
      ],
      alt: "The top of Your main rates page: Your rates page address with a check mark under it, then Font, Colors and Title.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /", "text=/^Saved [A-Z][a-z]{2} [0-9]{1,2}(, [0-9]{4})?$/"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.rate-widget.rates-page-rates",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "+ Rates Page" } },
        { frame: "Rate widget designer", waitFor: { text: "Your main rates page" } },
        { frame: "Rate widget designer", scrollTo: { text: "Rates on this page, in order" } },
      ],
      alt: "Your main rates page, further down: Rates on this page, in order, then Save, Preview, Copy URL and Text it to me.",
      markers: [],
      // The page's own preview draws the demo's made-up rates, so they are covered as in pfp.rate-widget.list.
      mask: [".hsrw-rate", ".hsrw-pts", ".hsrw-tnum", "text=/[0-9]\\.[0-9]{3}%/", "[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /", "text=/^Saved [A-Z][a-z]{2} [0-9]{1,2}(, [0-9]{4})?$/"],
      widths: ["desktop", "phone"],
    },
    // 361: one widget's own page, open in Add to Website, with its address saved.
    {
      id: "pfp.rate-widget.shareable-page",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Edit" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Add to Website" } },
        { frame: "Rate widget designer", click: { text: "Shareable rates page" } },
        { frame: "Rate widget designer", waitFor: { text: "Page address" } },
        // Prompt 446: once the page is saved, its preview has to load first, as in pfp.rate-widget.shareable-page-share.
        { frame: "Rate widget designer", scrollTo: { text: "Page preview" } },
        { frame: "Rate widget designer", click: { text: "Page preview" } },
        { frame: "Rate widget designer", scrollTo: { text: "Shareable rates page" } },
      ],
      alt: "Shareable rates page open in the widget's Add to Website step: the page is on, with its Page address filled in.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.rate-widget.shareable-page-share",
      persona: "rates",
      path: "/dashboard/rate-widget",
      extraOrigin: "https://localhost:3004",
      hide: ["[data-builder-save-status][data-kind='error']", "[data-builder-save-status][data-kind='error'] ~ button"],
      steps: [
        { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Edit" } },
        { frame: "Rate widget designer", click: { role: "button", name: "Add to Website" } },
        { frame: "Rate widget designer", click: { text: "Shareable rates page" } },
        { frame: "Rate widget designer", waitFor: { text: "Page address" } },
        // Prompt 446: the page's preview loads only once it has been in view. Not loaded, the runner waits on it until the designer
        // reloads (about 40 s) and says "Open it again from there". So: the preview, a click on its plain heading, then the buttons.
        { frame: "Rate widget designer", scrollTo: { text: "Page preview" } },
        { frame: "Rate widget designer", click: { text: "Page preview" } },
        { frame: "Rate widget designer", scrollTo: { role: "button", name: "Copy URL" }, align: "end" },
      ],
      alt: "The end of Shareable rates page in the widget's Add to Website step, with Preview and Copy URL.",
      markers: [],
      // The page's own preview draws the demo's made-up rates, so they are covered as in pfp.rate-widget.list.
      mask: [".hsrw-rate", ".hsrw-pts", ".hsrw-tnum", "text=/[0-9]\\.[0-9]{3}%/", "[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']", "text=/^Updated: /", "text=/^Saved [A-Z][a-z]{2} [0-9]{1,2}(, [0-9]{4})?$/"],
      widths: ["desktop", "phone"],
    },
    // 361: a made-up cell number typed in, not saved. The box has no name of its own, so its id (the only phone box with one) finds it.
    {
      id: "pfp.settings.text-alerts-phone",
      persona: "rates",
      path: "/dashboard/settings?tab=profile",
      steps: [{ waitFor: "input[id][type='tel'][placeholder='(801) 555-1234']" }, { click: "button:text-is('My Profile')" }, { fill: "input[id][type='tel'][placeholder='(801) 555-1234']", value: "(801) 555-0164" }],
      alt: "The Text alerts phone box on the My Profile tab, with a cell number typed in and Save under it.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { phone: 1200 },
    },
    // 361: the My Profile tab.
    {
      id: "pfp.settings.my-profile",
      persona: "rates",
      path: "/dashboard/settings?tab=profile",
      steps: [{ waitFor: "input[id][type='tel'][placeholder='(801) 555-1234']" }, { click: "button:text-is('My Profile')" }],
      alt: "The My Profile tab with First Name, Last Name, Title and Phone filled in, and Saved at the top.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { phone: 1200 },
    },
    // 361: the state boxes in Home Scout's licensing editor, none ticked.
    {
      id: "pfp.setup.state-disclosures",
      persona: "rates",
      path: "/dashboard/setup/identity",
      extraOrigin: "https://localhost:3004",
      steps: [
        { frame: "Licensing and logo editor", waitFor: { text: "State advertising disclosures" } },
        { frame: "Licensing and logo editor", scrollTo: { text: "State advertising disclosures" } },
      ],
      alt: "State advertising disclosures: a box to check for each state that needs extra wording. The boxes for Illinois and Texas come first.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.setup.state-disclosures-boxes",
      persona: "rates",
      path: "/dashboard/setup/identity",
      extraOrigin: "https://localhost:3004",
      steps: [
        { frame: "Licensing and logo editor", waitFor: { role: "textbox", name: "Your NMLS number" } },
        { frame: "Licensing and logo editor", scrollTo: { text: "Illinois" } },
      ],
      alt: "Home Scout's state advertising disclosures on the identity page: the boxes for Illinois, Texas and New York, and New York license type.",
      markers: [{ kind: "box", target: "[data-help='setup-identity']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      height: { phone: 1100 },
    },
    // 361: Utah ticked (not saved), its line and its wording. It starts with no state ticked: the seed ticks Utah, so untick it and save first.
    {
      id: "pfp.setup.state-disclosure-open",
      persona: "rates",
      path: "/dashboard/setup/identity",
      extraOrigin: "https://localhost:3004",
      steps: [
        { frame: "Licensing and logo editor", waitFor: { text: "State advertising disclosures" } },
        { frame: "Licensing and logo editor", click: { role: "checkbox", name: "Utah" } },
        { frame: "Licensing and logo editor", click: { role: "button", name: "See the wording for Utah" } },
        { frame: "Licensing and logo editor", scrollTo: { role: "button", name: "Save changes" }, align: "end" },
      ],
      alt: "Utah's line starts with Ready. See the wording is open with the words filled in, and Save changes is below.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
  ],
} satisfies PlacedShotList;
