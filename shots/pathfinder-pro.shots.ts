/**
 * PathfinderPro's shot list (platform spec §4.6), read by `npm run shoot -- --app pathfinder-pro`.
 *
 * Every marker target is a stable hook PathfinderPro ships (`data-help="<name>"`, its src/lib/help-shoot/star-shots.ts,
 * HELP CENTER U-1) or the menu's own markup. Masks: the runner covers every `[data-help-mask]` element (rate, date,
 * count, time; R-27) on every shot; the list below names the kinds this screen has, for the reader.
 *
 * Not here yet (stand-ins in put-your-rates-on-your-website.md): pfp.rate-widget.list, .loans, .look, .buttons and
 * .add-to-website target the Rate Widget page, which has no data-help hook on PathfinderPro main (aae67e78); each is
 * added here when PathfinderPro adds its hooks. pfp.illustration.paste-code is a drawing, not a screen.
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
  ],
} satisfies HelpShotList;
