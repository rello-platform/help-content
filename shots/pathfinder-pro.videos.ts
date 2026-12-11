/**
 * R-111: PathfinderPro's help videos, read by `npm run record -- --app pathfinder-pro --article <slug>` (the recorder is
 * scripts/record-core.ts). Growth's three first (R-111): get-started-with-signature is the only one so far.
 *
 * One scene per article step, in order, each on the persona and page the step's picture is taken on (shots/
 * pathfinder-pro.shots.ts), so the video shows what the pictures show:
 *   - megan-signature (Canyon Ridge Home Loans, the Signature plan) for the Get started card, the rows it opens, the
 *     lender list and Email Signature;
 *   - megan-rates for the two states that persona alone has: Home Scout's licensing editor in its frame (seeded for
 *     megan-rates only, PathfinderPro scripts/help-demo/home-scout-rows.ts HOME_SCOUT_SEED_PERSONAS; an --https run beside
 *     a local Home Scout, R-95 A-2), and a lender turned on with no pay saved, whose pay form says "Save and turn on"
 *     (R-91 b). megan-signature's lenders all have pay saved, so theirs says "Save compensation".
 * Every control that saves (Save changes, Save borrower, Add, Save and turn on, Save your licensing, New signature, Copy
 * signature) is pointed at, never pressed: the runner lets no write out (R-111: no new requests), and a press would
 * draw a failure a real person never sees. Clicks only open menus, links, rows and tabs.
 *
 * The poster is the Get started card. Growth asked for a still on Copy signature, but the demo seed marks
 * megan-signature's only signature copied (R-91 h), so that button reads Copy again in every true frame (the same block
 * as the pictures' pfp.email-signature.copy-panel, HA-1020). Move `poster` to step 7's last action once the seed draws a
 * first copy.
 */
import type { HelpVideoList } from "../scripts/record-core.js";

const MASKS = ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"];

export default {
  app: "pathfinder-pro",
  videos: [
    {
      article: "get-started-with-signature",
      // Sent by PathfinderPro on every page by itself and aborted by the fence; neither draws anything.
      quiet: ["/api/upsell/event", "/__nextjs_original-stack-frames"],
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: MASKS,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/setup']", say: true },
            { point: "[data-help='get-started-list']", say: true, poster: true },
            { point: "[data-help='get-started-list'] a[href^='/dashboard/setup/identity']", say: true },
          ],
        },
        {
          step: 2,
          persona: "rates",
          path: "/dashboard/setup/identity",
          extraOrigin: "https://localhost:3004",
          mask: MASKS,
          actions: [
            { hold: 0.4, say: true },
            { waitFor: "iframe[title='Licensing and logo editor']" },
            { hold: 0.4, say: true },
            { frame: "Licensing and logo editor", point: { role: "textbox", name: "Your NMLS number" }, say: true },
            { frame: "Licensing and logo editor", scrollTo: { role: "button", name: "Save changes" }, align: "end" },
            { frame: "Licensing and logo editor", point: { role: "button", name: "Save changes" }, say: true },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/setup",
          mask: MASKS,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/rates?setup-step=sample-borrower']", say: true },
            { scrollTo: "[data-help='sample-borrower']" },
            { point: "[data-help='sample-borrower'] input >> nth=0" },
            { point: "[data-help='sample-borrower'] input >> nth=1" },
            { point: "[data-help='sample-borrower'] input >> nth=2", say: true },
            { point: "[data-help='sample-borrower'] button:has-text('Save borrower')", say: true },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-add-lender']" },
            { point: "button[aria-label='Add Granite Arch Lending']", say: true },
          ],
        },
        {
          step: 5,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='comp']" },
            { point: "[data-help='comp'] button:has-text('Granite Arch Lending')", say: true },
            { point: "[data-help='comp'] input[type='radio'] >> nth=0" },
            { point: "[data-help='comp'] input[type='radio'] >> nth=1" },
            { point: "[data-help='comp'] input:not([type='radio']) >> nth=0", say: true },
            { point: "[data-help='comp'] button:has-text('Save and turn on')", say: true },
          ],
        },
        {
          step: 6,
          persona: "signature",
          path: "/dashboard/setup",
          mask: MASKS,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/settings/compliance']", say: true },
            { point: "#ind-nmls" },
            { point: "input[aria-label='License Utah']", say: true },
            { scrollTo: "button:has-text('Save your licensing')" },
            { point: "button:has-text('Save your licensing')", say: true },
          ],
        },
        {
          step: 7,
          persona: "signature",
          path: "/dashboard/setup",
          mask: MASKS,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href='/dashboard/email-signature']" },
            { point: "[data-help='email-signature'] button:has-text('New signature')", say: true },
            { click: "[data-help='email-signature-row-edit']" },
            { click: "[data-help='email-signature-tab-style']", say: true },
            { click: "[data-help='email-signature-tab-buttons']" },
            { click: "[data-help='email-signature-tab-wording']" },
            { click: "[data-help='email-signature-tab-banner']" },
            { click: "[data-help='email-signature-tab-add']" },
            { point: "[data-help='email-signature-add-to-email'] button >> nth=0", say: true },
          ],
        },
      ],
    },
  ],
} satisfies HelpVideoList;
