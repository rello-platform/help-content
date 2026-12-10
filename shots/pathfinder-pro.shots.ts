/**
 * PathfinderPro's shot list (platform spec §4.6), read by `npm run shoot -- --app pathfinder-pro`.
 *
 * Every marker target is a stable hook PathfinderPro ships (`data-help="<name>"`, its src/lib/help-shoot/star-shots.ts,
 * HELP CENTER U-1) or the menu's own markup. Masks: the runner covers every `[data-help-mask]` element (rate, date,
 * count, time; R-27) on every shot; the list below names the kinds this screen has, for the reader.
 *
 * Not here yet (stand-ins in put-your-rates-on-your-website.md): pfp.rate-widget.list, .loans, .look, .buttons and
 * .add-to-website target the Rate Widget page, which has no data-help hook on PathfinderPro main (aae67e78); each is
 * added here when PathfinderPro adds its hooks.
 *
 * R-69 C: the six drawings of other companies' screens (pfp.illustration.paste-code, .gmail-signature,
 * .outlook-signature, .apple-mail-signature, .cname-record and .billing-portal) left their articles: no truthful
 * screenshot is possible, so the step text carries them. The shots below are 79 of the old 85.
 * R-76: pfp.checkout.page (the public checkout) is shot inside a persona run, because /checkout reads no session.
 *
 * Wave 1 (★1–★10, FACTS-PFP-HELP-261209 §4.0): the shots below this list's first are the ones whose markers target a
 * hook in PathfinderPro's STAR_SHOT_HOOKS (src/lib/help-shoot/star-shots.ts @ 3648dc36), or that need no marker (a
 * whole page). Still stand-ins only, waiting on a hook or a click path PathfinderPro doesn't mark yet:
 *   pfp.setup.identity (the identity form has no data-help), pfp.my-rates.custom-assumptions, .add-lender, .pay-editor
 *   (opens on a lender click) and .team-lenders, pfp.email-signature.add-to-email (the Add to Email tab),
 *   pfp.cyr.go-live-address and .share-it (the Go Live step).
 *
 * Wave 2d (troubleshooting T-1–T-14, FACTS-PFP-HELP-261209 §4.4; PathfinderPro @ 1fc4004b): no new whole-page shot, since
 * each picture needs a state the personas don't have or a click PathfinderPro doesn't mark. Stand-ins only:
 *   pfp.my-rates.todays-rates (Today's rates sits below the first screen; no data-help), pfp.email-signature.copy-panel
 *   and .rate-view (the editor's Add to Email and Style steps open on a click with no hook), pfp.cyr.nmls-required (needs
 *   a persona with no personal NMLS), pfp.setup.not-finished and .still-setting-up (need an account whose setup didn't
 *   finish).
 *   Shared with wave 2b's list (#10), which defines them: pfp.settings.billing and pfp.cyr.domain-status. They are
 *   stand-ins on this branch so the two lists don't both define them.
 * Wave 2a (H-1..H-11, FACTS §2A-§2B): one new shot has a real target, pfp.settings.people-signature (the People
 * section's data-help="team-people", PeopleSection.tsx:281 @ 3648dc36, as the Signature-plan owner who adds a loan
 * officer without a login). Still stand-ins only, waiting on a PathfinderPro data-help hook for the part each shows:
 *   the email signature editor's tabs and cards, pfp.email-signature.design, .style-images, .style-colors,
 *   .style-loans, .buttons, .wording, .banner, .match-my-design, .match-my-design-form (a dialog), .list-more (the ⋯
 *   menu), .top-card and .loan-officers; and on My Rates,
 *   pfp.my-rates.set-default, .request-lender (a dialog), .lender-requests and .todays-rates.
 *   HA-340 fix round: H-5 no longer shows Extras (People's Add buys the extra signature), so pfp.settings.extras is gone.
 *   H-10's Team-member step reuses wave 1's stand-in pfp.my-rates.team-lenders.
 * Wave 2b (H-12–H-23, FACTS-PFP-HELP-261209 §4.1; PathfinderPro @ 3648dc36): pfp.cyr.rate-check,
 * pfp.locked.check-your-rate, pfp.upgrade.signature and pfp.settings.billing above are whole pages, no marker. Still
 * stand-ins only, waiting on a hook or a click path PathfinderPro doesn't mark yet:
 *   the editor's steps and Go Live (no data-help on a step button or a Go Live row): pfp.cyr.editor-words, .style-logo,
 *   .style-colors, .style-header-links, .page-address, .ready-to-quote, .apply-link, .domain-add, .domain-status,
 *   .rate-check-form, .rate-check-fee, .rate-check-status, and .page-more (the row's ⋯ menu);
 *   the plans page after a click (no data-help on /dashboard/upgrade): pfp.upgrade.cyr-confirm, .cyr-started,
 *   .plan-preview and .plan-confirm;
 *   Billing sections below the first screen (no data-help): pfp.settings.billing-manage, .company-look and
 *   .data-export; pfp.my-rates.team-lenders-member (a team member's view; the personas have no team member);
 *   pfp.plan-ended (needs a persona whose plan has ended; none exists).
 *
 * Wave 2c (E-1..E-10, FACTS-PFP-HELP-261209 §4.2; PathfinderPro @ 1fc4004b): pfp.account-menu.cyr circles the menu's
 * locked Email Signature item (data-guide="nav:locked:email-signature", UserMenu.tsx:164) and pfp.my-rates.team-choice
 * boxes My Rates' lenders section, which holds "Lenders and pricing for your team" for the owner (MyRatesSimple.tsx:115,
 * 126). Still stand-ins only, waiting on a hook or a persona PathfinderPro doesn't have yet:
 *   pfp.my-rates.todays-rates (no data-help on the Today's rates table), pfp.settings.rate-watch (the Rate Watch line on
 *   Billing has no data-help and its count no data-help-mask), pfp.settings.cyr-trial (the running trial's card on
 *   Billing has no data-help, and no persona has a running trial). E-1, E-7, E-8 and E-10 also name wave 2b's stand-ins
 *   pfp.upgrade.signature, .cyr-confirm, pfp.plan-ended and pfp.my-rates.team-lenders-member by the same ids.
 */
import type { HelpShotList } from "../src/types.js";

export default {
  app: "pathfinder-pro",
  baseUrl: "http://localhost",
  port: 3006,
  modeProbePath: "/api/dev/help-shoot-mode",
  signInPath: null,
  widths: { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } },
  personas: {
    signature: "megan-signature",
    rates: "megan-rates",
    cyr: "megan-cyr",
    cyrTeamOwner: "megan-cyr-team-owner",
    locked: "megan-signature",
  },
  shots: [
    {
      id: "pfp.account-menu.open",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro with the account menu open in the top right. The menu lists Home, Get Started, My Rates, Rate Widget, Email Signature and more.",
      markers: [
        { n: 1, kind: "circle", target: "[data-help='account-menu-button']" },
        { n: 2, kind: "circle", target: "[role='menu'] a[href='/dashboard/rate-widget']" },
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
      markers: [{ n: 1, kind: "box", target: "[data-help='get-started-list']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.get-started.rates",
      persona: "rates",
      path: "/dashboard/setup",
      steps: [],
      alt: "PathfinderPro's Get started page on the Rates plan. The Get set up card lists eight steps, each with a circle that checks off by itself.",
      markers: [{ n: 1, kind: "box", target: "[data-help='get-started-list']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.get-started.cyr",
      persona: "cyr",
      path: "/dashboard/setup",
      steps: [],
      alt: "PathfinderPro's Get started page on the Check Your Rate plan. The Get set up card lists eight steps, each with a circle that checks off by itself.",
      markers: [{ n: 1, kind: "box", target: "[data-help='get-started-list']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.get-started.cyr-team-owner",
      persona: "cyrTeamOwner",
      path: "/dashboard/setup",
      steps: [],
      alt: "PathfinderPro's Get started page on the Check Your Rate Team plan. The Get set up card lists nine, ending with Invite your loan officers, steps, each with a circle that checks off by itself.",
      markers: [{ n: 1, kind: "box", target: "[data-help='get-started-list']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // R-59: this list is 1043 px at 1440 wide (a1-104), taller than the list's 900 px view; 1200 fits it with the
      // runner's 80 px of headroom (1123) and 77 px to spare. The phone picture keeps 844 and scrolls to its top.
      height: { desktop: 1200 },
    },
    {
      id: "pfp.my-rates.lenders",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [],
      alt: "My Rates. Lenders explains how your lenders compete, Your lenders lists each lender with its status, and Add a lender sits below.",
      markers: [
        { n: 1, kind: "box", target: "[data-help='lenders']" },
        { n: 2, kind: "box", target: "[data-help='comp']" },
      ],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.my-rates.sample-borrower",
      persona: "rates",
      path: "/dashboard/rates",
      steps: [],
      alt: "The Set Your Default Assumptions card on My Rates, with Loan amount, Down payment (%), Credit score, Other details and the Save borrower button.",
      markers: [{ n: 1, kind: "box", target: "[data-help='sample-borrower']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.compliance",
      persona: "rates",
      path: "/dashboard/settings/compliance",
      steps: [],
      alt: "The licensing page, with Individual NMLS ID, the Licensed US states list and the Save your licensing button.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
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
      markers: [{ n: 1, kind: "box", target: "[data-help='team-people']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.people-signature",
      persona: "signature",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "Settings and Billing, People section: the people on the account and the form to add a loan officer without a login.",
      markers: [{ n: 1, kind: "box", target: "[data-help='team-people']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.pages-list",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [],
      alt: "Check Your Rate pages: the main page's row with its link, Page on or Page off, and the Edit button.",
      markers: [{ n: 1, kind: "circle", target: "[data-help='cyr-main-page-edit']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.cyr.page-on",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='cyr-main-page-edit']" }, { waitFor: "[data-help='cyr-page-on-switch']" }],
      alt: "The Check Your Rate editor. At the top right are the Live or Off badge and the Page on switch.",
      markers: [{ n: 1, kind: "circle", target: "[data-help='cyr-page-on-switch']" }],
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
        { n: 1, kind: "circle", target: "[data-help='pipeline-quotes-tab']" },
        { n: 2, kind: "box", target: "[data-help='pipeline-quotes-panel']" },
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
      alt: "The plans page: your current package at the top, then a card for each plan and add-on you can move to.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.settings.billing",
      persona: "rates",
      path: "/dashboard/settings?tab=billing",
      steps: [],
      alt: "Settings and Billing with the Billing tab open: your usage and the Manage billing button.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
    {
      id: "pfp.account-menu.cyr",
      persona: "cyr",
      path: "/dashboard/check-your-rate",
      steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
      alt: "PathfinderPro's menu on the Check Your Rate plan. Check Your Rate, Pipeline (Quotes) and My Rates open; Rate Widget and Email Signature show a lock.",
      markers: [
        { n: 1, kind: "circle", target: "[data-help='account-menu-button']" },
        { n: 2, kind: "circle", target: "[role='menu'] [data-guide='nav:locked:email-signature']" },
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
      markers: [{ n: 1, kind: "box", target: "[data-help='lenders']" }],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
      // R-59: the owner's lenders section is 1128 px at 1440 wide (a1-145), taller than the 900 px view; 1300 fits it
      // with the runner's 80 px of headroom (1208) and 92 px to spare. The phone picture keeps 844 and scrolls to its top.
      height: { desktop: 1300 },
    },
    {
      // R-69 D, R-76: the public checkout with no query (every plan). It reads no session (PathfinderPro
      // src/app/checkout/page.tsx:25-27 @ 4841c1d5), so the Rates run draws the page a visitor sees. Local dev app only.
      id: "pfp.checkout.page",
      persona: "rates",
      path: "/checkout",
      steps: [],
      alt: "The checkout page, listing every plan under the heading Show borrowers the numbers early. You choose Monthly or Yearly and enter your email. The plans sit in three groups: Start here, Check Your Rate and The full workstation.",
      markers: [],
      mask: ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"],
      widths: ["desktop", "phone"],
    },
  ],
} satisfies HelpShotList;
