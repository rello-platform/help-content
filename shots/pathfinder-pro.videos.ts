/**
 * R-111, R-112: PathfinderPro's help videos, read by `npm run record -- --app pathfinder-pro --article <slug>` (the recorder
 * is scripts/record-core.ts). Growth's three (R-111): Signature, Rates, Check Your Rate, in that order.
 *
 * R-112 (Kelly "yes"): each video is a brand-new account on that plan doing every step of its guide. One persona for the
 * whole video (the company and name never change): megan-signature, megan-rates, megan-cyr, each reset on the throwaway
 * Neon branch before recording so none of its guide's steps is done (Get started at 0; empty licensing; no lender, pay,
 * state, signature or widget; Check Your Rate page off). Every scene is `writes: "local"`: it types the made-up demo
 * values (the NMLS numbers, phone and company the pictures use) and presses the controls its step names, and those
 * writes reach only the local app on that branch and the local Home Scout in its frame. Every other origin stays refused
 * (R-102). The masks are the pictures' masks.
 *
 * Home Scout's frame (licensing and logo; the Rate Widget designer) is the real local Home Scout, over local https
 * (R-95 A-2), with rows for the video's own persona (PathfinderPro's home-scout-rows.ts writer, run on the branch).
 */
import type { HelpVideoList } from "../scripts/record-core.js";

const MASKS = ["[data-help-mask='rate']", "[data-help-mask='date']", "[data-help-mask='count']", "[data-help-mask='time']"];
const HS = "https://localhost:3004";
const IDENTITY = "Licensing and logo editor";
/** Sent by PathfinderPro on every page by itself; neither draws anything. Aborted outside a writes scene. */
const QUIET = ["/api/upsell/event", "/__nextjs_original-stack-frames"];
const DESIGNER = "Rate widget designer";
/** The masks pfp.rate-widget.list uses today (pfp.shots.ts): the preview's "Updated: <today>" and a widget's "Saved <date>". */
const WIDGET_MASKS = [...MASKS, "text=/^Updated: /", "text=/^Saved [A-Z][a-z]{2} [0-9]{1,2}(, [0-9]{4})?$/"];
/**
 * HA-1062: Check Your Rate's "Use your own domain" panel asks Cloudflare again when it opens (a local write here), and
 * the answer it can't get locally draws "Can't check right now (checked 05:38 PM)": the time of the check. PathfinderPro
 * doesn't mark it (CustomDomainPanel.tsx:266, a plain <p>), so the plan masks the line, as the widget's "Updated:" pair.
 * test/record.test.ts holds the CYR step-8 list to it.
 */
/**
 * Prompt 297 (find-the-borrowers…): on the way to Quotes the video passes Home's Check Your Rate card ("Newest: … ·
 * Received <date, time>", GatewayHome.tsx:230) and Pipeline's In-Flight table (Loan amount, Current rate, and "Last
 * touched" as "1m ago", PipelineClient.tsx:1170-1201). Neither carries a data-help-mask, so the plan masks every <time>
 * (ClientTime renders one) and the table's right-aligned figure cells.
 */
const QUOTES_MASKS = [...MASKS, "time", "table td.text-right"];
/**
 * Prompt 297 (copy-todays-rates…): once a lender has rates, Home's "Your rates" card shows the 30yr and 15yr rates
 * (GatewayHome.tsx:141-145, `[data-home-rate] dd`) with no data-help-mask; the plan masks them (DISCOVERED for PathfinderPro).
 */
const HOME_RATES_MASKS = [...MASKS, "[data-home-rate] dd"];
export const DOMAIN_CHECK_MASK = "text=/^Can.t check right now/";
const GO_LIVE_MASKS = [...MASKS, DOMAIN_CHECK_MASK];

/** PathfinderPro's signature Preview: an `<iframe sandbox="" srcdoc>` on no origin of its own, so the masks name it. */
const SIG_PREVIEW = "Your signature, as it will look in an email";
/** Prompt 310: the Rate Check by text form's "Texting setup fee: $29, one time." line (RateCheckTextSection.tsx, `data-texting-setup-fee`) has no data-help-mask; no fee figure is shown unmasked. */
const SETUP_FEE_MASKS = [...MASKS, "[data-texting-setup-fee] strong"];
/**
 * Prompt 313 (R-115 point 1): video 7 opens on Home (/dashboard/scenarios), whose Check Your Rate card prints "Newest: <name> · Received
 * <date, time>" (GatewayHome.tsx CyrCard, `<p data-home-newest>` holding one `<ClientTime>` = one `<time>`). The app does not mark the
 * date and time; a seeded one reads stale the day after, so step 1 masks it. `[data-home-newest] time` matches that one element and
 * nothing else (measured on megan-cyr: 1 of the page's 3 `<time>`; the other two are Recent Calls' rows, below the fold).
 */
const HOME_NEWEST_MASKS = [...SETUP_FEE_MASKS, "[data-home-newest] time"];
/**
 * Prompt 374: the Billing tab. rello-ui's Usage & spend card prints this month's name with no data-help-mask (the shots mask the same
 * line), and these videos open on Home, whose rates and "Newest: ... Received" time are masked as in the plans above.
 */
const BILLING_MASKS = [...HOME_NEWEST_MASKS, "[data-home-rate] dd", "h3:text-is('Usage & spend') + p"];
/** Prompt 377: opens on Home ("Newest: ... Received" date and time, the two rates) and ends on Go Live (the domain check's time). */
const APPLY_LINK_MASKS = [...HOME_NEWEST_MASKS, "[data-home-rate] dd", DOMAIN_CHECK_MASK];

export default {
  app: "pathfinder-pro",
  videos: [
    {
      article: "get-started-with-signature",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/setup']", say: true },
            { point: "[data-help='get-started-list']", say: true },
            { point: "[data-help='get-started-list'] a[href^='/dashboard/setup/identity']", say: true },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/setup",
          extraOrigin: HS,
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/setup/identity']", say: true },
            { waitFor: "iframe[title='Licensing and logo editor']" },
            // The company NMLS is already the seed's 2045871: typing a change to it is sent up to Rello, which a local run
            // can't reach, so it is pointed at, not retyped (BLOCKER in a1-284: PathfinderPro's Rello double).
            { frame: IDENTITY, type: "1987452", into: { role: "textbox", name: "Your NMLS number" } },
            { frame: IDENTITY, point: { role: "textbox", name: "Company NMLS number" }, say: true },
            { frame: IDENTITY, scrollTo: { role: "button", name: "Choose a logo" } },
            { frame: IDENTITY, upload: "shots/fixtures/demo-company-logo.png", into: { role: "button", name: "Choose a logo" } },
            { frame: IDENTITY, click: { role: "button", name: "Save" } },
            { frame: IDENTITY, scrollTo: { role: "button", name: "Save changes" }, align: "end" },
            { frame: IDENTITY, click: { role: "button", name: "Save changes" }, say: true },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/rates?setup-step=sample-borrower']", say: true },
            { scrollTo: "[data-help='sample-borrower']" },
            { type: "400000", into: "[data-help='sample-borrower'] input >> nth=0" },
            { type: "25", into: "[data-help='sample-borrower'] input >> nth=1" },
            { type: "780", into: "[data-help='sample-borrower'] input >> nth=2", say: true },
            { click: "[data-help='sample-borrower'] button:has-text('Save borrower')", say: true },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-add-lender']" },
            { click: "button[aria-label='Add Granite Arch Lending']", say: true },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='comp']" },
            // The lender just added opens with its pay form (Off · set your pay to turn it on).
            { point: "[data-help='my-rates-first-lender']", say: true },
            { click: "[data-help='my-rates-pay-editor'] input[value='LPC']" },
            { type: "2", into: "[data-help='my-rates-pay-editor'] input[type='number']" },
            { click: "[data-help='my-rates-pay-editor'] button:has-text('Save and turn on')", say: true },
          ],
        },
        {
          step: 6,
          persona: "signature",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/settings/compliance']", say: true },
            { type: "1987452", into: "#ind-nmls" },
            { click: "input[aria-label='License Utah']", say: true },
            { scrollTo: "button:has-text('Save your licensing')" },
            { click: "button:has-text('Save your licensing')", say: true },
          ],
        },
        {
          step: 7,
          persona: "signature",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href='/dashboard/email-signature']", say: true },
            { click: "[data-help='email-signature'] button:has-text('New signature')" },
            { click: "[data-help='email-signature-tab-style']", say: true },
            { click: "[data-help='email-signature-tab-buttons']" },
            { click: "[data-help='email-signature-tab-wording']" },
            { click: "[data-help='email-signature-tab-banner']" },
            { click: "[data-help='email-signature-tab-add']" },
            // Growth's still (R-112 point 4): the step's own button, Copy signature, before it is pressed.
            { point: "[data-help='email-signature-add-to-email'] button:has-text('Copy signature')", poster: true },
            { click: "[data-help='email-signature-add-to-email'] button:has-text('Copy signature')", say: true },
          ],
        },
      ],
    },
    {
      // R-112: megan-rates as a brand-new Rates account. Get started reads "1 of 8 done" at the start, not 0: PathfinderPro
      // counts "Set assumptions for any rate" done while no lender has brought a loan type (setup-progress.ts:511-518).
      // Recorded in the order the data allows, not 1→9: step 4's Custom Assumptions lists loan types only once a lender
      // is on and has rates, so 5 and 6 are recorded first, then the made-up rate sheet (rate-sheets.ts, as in the last
      // shoot), then 4, 7, 8, 9. The video still plays 1→9.
      article: "get-started-with-rates",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/setup']", say: true },
            { point: "[data-help='get-started-list']", say: true },
            { point: "[data-help='get-started-list'] a[href^='/dashboard/setup/identity']", say: true },
          ],
        },
        {
          step: 2,
          persona: "rates",
          path: "/dashboard/setup",
          extraOrigin: HS,
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/setup/identity']", say: true },
            { waitFor: "iframe[title='Licensing and logo editor']" },
            // As in the Signature video: the company NMLS is the seed's 2045871, pointed at, not retyped (KA ruling 286 item 1).
            { frame: IDENTITY, type: "1987452", into: { role: "textbox", name: "Your NMLS number" } },
            { frame: IDENTITY, point: { role: "textbox", name: "Company NMLS number" }, say: true },
            { frame: IDENTITY, scrollTo: { role: "button", name: "Choose a logo" } },
            { frame: IDENTITY, upload: "shots/fixtures/demo-company-logo.png", into: { role: "button", name: "Choose a logo" } },
            { frame: IDENTITY, click: { role: "button", name: "Save" } },
            { frame: IDENTITY, scrollTo: { role: "button", name: "Save changes" }, align: "end" },
            { frame: IDENTITY, click: { role: "button", name: "Save changes" } },
          ],
        },
        {
          step: 3,
          persona: "rates",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/rates?setup-step=sample-borrower']", say: true },
            { scrollTo: "[data-help='sample-borrower']" },
            { type: "400000", into: "[data-help='sample-borrower'] input >> nth=0" },
            { type: "20", into: "[data-help='sample-borrower'] input >> nth=1" },
            { type: "760", into: "[data-help='sample-borrower'] input >> nth=2", say: true },
            { click: "[data-help='sample-borrower'] button:has-text('Save borrower')", say: true },
          ],
        },
        {
          step: 4,
          persona: "rates",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/rates?setup-step=rate-assumptions']", say: true },
            { scrollTo: "[data-help='my-rates-custom-assumptions']" },
            { click: "[data-help='my-rates-custom-assumptions'] button[aria-label='Expand assumptions for 30-Year Fixed']" },
            { type: "760", into: "[data-help='my-rates-custom-assumptions'] input[placeholder='740']" },
            { type: "400000", into: "[data-help='my-rates-custom-assumptions'] input[placeholder='$0']" },
            { type: "80", into: "[data-help='my-rates-custom-assumptions'] input[placeholder='80']" },
            // DTI 36: the made-up sheet's profile (rate-sheets-core.ts); without it the sheet prices nothing.
            { type: "36", into: "[data-help='my-rates-custom-assumptions'] input[placeholder='43']" },
            { click: "[data-help='my-rates-custom-assumptions'] button:text-is('Save')", say: true },
            { scrollTo: "[data-help='my-rates-set-default-open']" },
            { click: "[data-help='my-rates-set-default-open']" },
            { type: "36", into: "[data-help='my-rates-set-default'] input[placeholder='43']" },
            { click: "[data-help='my-rates-set-default'] button:has-text('Match all to Default')" },
            { click: "[data-help='my-rates-set-default'] button:has-text('Proceed')", say: true },
          ],
        },
        {
          step: 5,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-add-lender']" },
            { click: "button[aria-label='Add Granite Arch Lending']", say: true },
          ],
        },
        {
          step: 6,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='comp']" },
            { point: "[data-help='my-rates-first-lender']", say: true },
            { click: "[data-help='my-rates-pay-editor'] input[value='LPC']" },
            { type: "2", into: "[data-help='my-rates-pay-editor'] input[type='number']" },
            { click: "[data-help='my-rates-pay-editor'] button:has-text('Save and turn on')", say: true },
          ],
        },
        {
          step: 7,
          persona: "rates",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/settings/compliance']", say: true },
            { type: "1987452", into: "#ind-nmls" },
            { click: "input[aria-label='License Utah']", say: true },
            { scrollTo: "button:has-text('Save your licensing')" },
            { click: "button:has-text('Save your licensing')", say: true },
          ],
        },
        {
          step: 8,
          persona: "rates",
          path: "/dashboard/setup",
          extraOrigin: HS,
          mask: WIDGET_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href='/dashboard/rate-widget']", say: true },
            { waitFor: "iframe[title='Rate widget designer']" },
            { frame: DESIGNER, click: { role: "button", name: "+ New rate widget" }, say: true },
            { frame: DESIGNER, click: { role: "button", name: "Look" } },
            { frame: DESIGNER, click: { role: "button", name: "Colors" } },
            { frame: DESIGNER, click: { role: "button", name: "Buttons" } },
            { frame: DESIGNER, click: { role: "button", name: "Add to Website" } },
            { frame: DESIGNER, scrollTo: { role: "button", name: "Copy code" } },
            // Growth's still is the widget running on a sample website. There is no local sample website, and the local
            // Home Scout can't price the preview (it reads rates through Rello, a refused port here), so the still is the
            // step's own button, Copy code, before it is pressed, and the scene ends on the last real step (KA ruling 286).
            { frame: DESIGNER, point: { role: "button", name: "Copy code" }, poster: true, say: true },
            { frame: DESIGNER, click: { role: "button", name: "Copy code" }, say: true },
          ],
        },
        {
          step: 9,
          persona: "rates",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href='/dashboard/email-signature']", say: true },
            { click: "[data-help='email-signature'] button:has-text('New signature')" },
            { click: "[data-help='email-signature-tab-style']", say: true },
            { click: "[data-help='email-signature-tab-buttons']" },
            { click: "[data-help='email-signature-tab-wording']" },
            { click: "[data-help='email-signature-tab-banner']" },
            { click: "[data-help='email-signature-tab-add']" },
            { click: "[data-help='email-signature-add-to-email'] button:has-text('Copy signature')", say: true },
          ],
        },
      ],
    },

    {
      // R-112: megan-cyr as a brand-new Check Your Rate account, recorded 1→9 in order. Get started reads "1 of 8 done" at
      // the start, as for Rates (setup-progress.ts:511-518).
      article: "get-started-with-check-your-rate",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyr",
          path: "/dashboard/scenarios",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/setup']", say: true },
            { point: "[data-help='get-started-list']", say: true },
            { point: "[data-help='get-started-list'] a[href^='/dashboard/setup/identity']", say: true },
          ],
        },
        {
          step: 2,
          persona: "cyr",
          path: "/dashboard/setup",
          extraOrigin: HS,
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/setup/identity']", say: true },
            { waitFor: "iframe[title='Licensing and logo editor']" },
            // As in the Signature video: the company NMLS is the seed's 2045871, pointed at, not retyped (KA ruling 286 item 1).
            { frame: IDENTITY, type: "1987452", into: { role: "textbox", name: "Your NMLS number" } },
            { frame: IDENTITY, point: { role: "textbox", name: "Company NMLS number" }, say: true },
            { frame: IDENTITY, scrollTo: { role: "button", name: "Choose a logo" } },
            { frame: IDENTITY, upload: "shots/fixtures/demo-company-logo.png", into: { role: "button", name: "Choose a logo" } },
            { frame: IDENTITY, click: { role: "button", name: "Save" } },
            { frame: IDENTITY, scrollTo: { role: "button", name: "Save changes" }, align: "end" },
            { frame: IDENTITY, click: { role: "button", name: "Save changes" }, say: true },
          ],
        },
        {
          step: 3,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/rates?setup-step=sample-borrower']", say: true },
            { scrollTo: "[data-help='sample-borrower']" },
            { type: "400000", into: "[data-help='sample-borrower'] input >> nth=0" },
            { type: "20", into: "[data-help='sample-borrower'] input >> nth=1" },
            { type: "760", into: "[data-help='sample-borrower'] input >> nth=2", say: true },
            { click: "[data-help='sample-borrower'] button:has-text('Save borrower')", say: true },
          ],
        },
        {
          step: 4,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/rates?setup-step=rate-assumptions']", say: true },
            // A brand-new account has no lender on yet, so Custom Assumptions lists no loan type to open and save (the
            // made-up rate sheet is loaded for the Rates persona only). The step points at what the page shows (a1-284).
            { scrollTo: "[data-help='my-rates-custom-assumptions']" },
            { point: "[data-help='my-rates-custom-assumptions']", say: true },
            { point: "[data-help='my-rates-set-default-open']", say: true },
          ],
        },
        {
          step: 5,
          persona: "cyr",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-add-lender']" },
            { click: "button[aria-label='Add Granite Arch Lending']", say: true },
          ],
        },
        {
          step: 6,
          persona: "cyr",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='comp']" },
            { point: "[data-help='my-rates-first-lender']", say: true },
            { click: "[data-help='my-rates-pay-editor'] input[value='LPC']" },
            { type: "2", into: "[data-help='my-rates-pay-editor'] input[type='number']" },
            { click: "[data-help='my-rates-pay-editor'] button:has-text('Save and turn on')", say: true },
          ],
        },
        {
          step: 7,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/settings/compliance']", say: true },
            { type: "1987452", into: "#ind-nmls" },
            { click: "input[aria-label='License Utah']", say: true },
            { scrollTo: "button:has-text('Save your licensing')" },
            { click: "button:has-text('Save your licensing')", say: true },
          ],
        },
        {
          step: 8,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: GO_LIVE_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href='/dashboard/check-your-rate']", say: true },
            { click: "[data-help='cyr-main-page-edit']" },
            { click: "[data-help='cyr-step-words']" },
            { click: "[data-help='cyr-step-style']" },
            { click: "#cyr-tab-loans" },
            { click: "[data-help='cyr-step-go-live']", say: true },
            { click: "[data-help='cyr-page-on-switch']", say: true },
            // Growth's still: Go Live with the page on.
            { point: "[data-help='cyr-page-on-switch']", poster: true },
            { scrollTo: "[data-help='cyr-share-it']" },
            { point: "[data-help='cyr-share-it']", say: true },
          ],
        },
        {
          step: 9,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            // The borrower's page is served by the Check Your Rate engine (a Cloudflare Worker reading
            // /api/public/check-your-rate/site), which a local recording doesn't run, and this account has no rates to
            // price, so no test quote can be sent. The scene shows only what is real: the step's own row, then Pipeline's
            // Quotes tab, empty (KA ruling 286 item 2; a1-284 BLOCKER).
            { hold: 0.4, say: true },
            { point: "[data-help='get-started-list'] a[href^='/dashboard/pipeline?tab=quotes']", say: true },
            { hold: 1.5, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href^='/dashboard/pipeline']", say: true },
            { waitFor: "[data-help='pipeline-quotes-tab']" },
            { click: "[data-help='pipeline-quotes-tab']" },
            { point: "[data-help='pipeline-quotes-panel']", say: true },
          ],
        },
      ],
    },
    {
      // Prompt 292, Growth's first (the "Identity fix"): megan-cyr reset on the throwaway branch (no personal NMLS at Home
      // Scout or in PathfinderPro, no licensed state, its Check Your Rate page off and unable to turn on). The video ends on
      // the article's last step, "Saved. Your licensing is up to date." Steps 3 to 5 type, tick and save on one form, so
      // each continues the page the last left (`continues`): the typed NMLS is saved by step 5, as for the person doing it.
      article: "save-your-nmls-and-licensed-states",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyr",
          path: "/dashboard/scenarios",
          extraOrigin: HS,
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href='/dashboard/setup']", say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/setup/identity']", say: true },
            { waitFor: "iframe[title='Licensing and logo editor']" },
            { frame: IDENTITY, point: { role: "textbox", name: "Your NMLS number" }, say: true },
            { frame: IDENTITY, type: "1987452", into: { role: "textbox", name: "Your NMLS number" } },
            // The company NMLS is the seed's 2045871, pointed at, not retyped (KA ruling 286 item 1).
            { frame: IDENTITY, point: { role: "textbox", name: "Company NMLS number" } },
            { frame: IDENTITY, scrollTo: { role: "button", name: "Choose a logo" } },
            { frame: IDENTITY, upload: "shots/fixtures/demo-company-logo.png", into: { role: "button", name: "Choose a logo" } },
            { frame: IDENTITY, click: { role: "button", name: "Save" } },
            { frame: IDENTITY, scrollTo: { role: "button", name: "Save changes" }, align: "end" },
            { frame: IDENTITY, click: { role: "button", name: "Save changes" } },
            { hold: 1.2 },
          ],
        },
        {
          step: 2,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='get-started-list'] a[href^='/dashboard/settings/compliance']", say: true },
            { click: "[data-help='get-started-list'] a[href^='/dashboard/settings/compliance']" },
            { waitFor: "#ind-nmls" },
            { point: "h2:has-text('Your licensing')", say: true },
          ],
        },
        {
          step: 3,
          persona: "cyr",
          path: "/dashboard/settings/compliance",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "1987452", into: "#ind-nmls", say: true },
          ],
        },
        {
          step: 4,
          persona: "cyr",
          path: "/dashboard/settings/compliance",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "legend:has-text('Licensed states')" },
            { click: "input[aria-label='License Utah']", say: true },
          ],
        },
        {
          step: 5,
          persona: "cyr",
          path: "/dashboard/settings/compliance",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "button:has-text('Save your licensing')" },
            { click: "button:has-text('Save your licensing')", say: true },
            { waitFor: "text=Saved. Your licensing is up to date." },
            // Pointed at the button beside it, so the pointer doesn't cover the words.
            { point: "button:has-text('Save your licensing')", say: true, poster: true },
            { hold: 1.5 },
          ],
        },
      ],
    },
    {
      // Prompt 292, Growth's third: megan-signature reset on the throwaway branch (no sample borrower saved). One page for
      // the whole video: steps 2 to 7 continue step 1's, so the three typed values are saved together in step 7.
      article: "set-the-sample-borrower-behind-your-rates",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/rates']", say: true },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='sample-borrower']" },
            { point: "#my-rates-borrower", say: true },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='sample-borrower'] input >> nth=0", say: true },
            { type: "400000", into: "[data-help='sample-borrower'] input >> nth=0" },
            // "The screen suggests …": the card's own line names the suggestion.
            { point: "[data-help='sample-borrower'] [data-default-assumptions-line]", say: true },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='sample-borrower'] input >> nth=1", say: true },
            { type: "25", into: "[data-help='sample-borrower'] input >> nth=1" },
            // "The screen suggests …": the card's own line names the suggestion.
            { point: "[data-help='sample-borrower'] [data-default-assumptions-line]", say: true },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='sample-borrower'] input >> nth=2", say: true },
            { type: "780", into: "[data-help='sample-borrower'] input >> nth=2" },
            // "The screen suggests …": the card's own line names the suggestion.
            { point: "[data-help='sample-borrower'] [data-default-assumptions-line]", say: true },
          ],
        },
        {
          step: 6,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='sample-borrower'] [data-detail='occupancy']", say: true },
            { point: "[data-help='sample-borrower'] [data-detail='purpose']" },
            { point: "[data-help='sample-borrower'] [data-detail='propertyType']" },
            { point: "[data-help='sample-borrower'] [data-detail='lockPeriodDays']", say: true },
          ],
        },
        {
          step: 7,
          persona: "signature",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='sample-borrower'] button:has-text('Save borrower')", say: true },
            { waitFor: "[data-help='sample-borrower'] [role='status']:text-is('Saved')" },
            // Pointed at the button beside it, so the pointer doesn't cover "Saved".
            { point: "[data-help='sample-borrower'] button:has-text('Save borrower')", say: true, poster: true },
            { hold: 1.5 },
          ],
        },
      ],
    },
    {
      // Growth #2 (R-113): the owner's section only (steps 1-6); a team loan officer's steps keep their written guide.
      // megan-rates as seeded: its sample borrower saved (the before-you-start), no lender, no pay (prompt 293 C). The
      // made-up lenders and the markup (1) are the pictures' (pfp.my-rates.pay-editor). Steps 2-5 continue step 1's page.
      article: "turn-on-your-lenders-and-set-how-youre-paid",
      section: "steps-on-your-own-plan-or-as-a-team-s-owner",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/rates']", say: true },
          ],
        },
        {
          step: 2,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-add-lender']" },
            { point: "[data-help='my-rates-add-lender'] h2", say: true },
            { point: "[data-help='my-rates-add-lender'] input[type='search']", say: true },
            { type: "Alder", into: "[data-help='my-rates-add-lender'] input[type='search']" },
            { click: "button[aria-label='Add Alder Ridge Lending']" },
            { scrollTo: "[data-help='comp']" },
            { point: "[data-help='my-rates-first-lender']", say: true },
          ],
        },
        {
          step: 3,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // A new lender's pay settings are already open, so its name is pointed at, not pressed (it would close them).
            { point: "[data-help='my-rates-first-lender']", say: true },
            { point: "[data-help='my-rates-pay-editor']", say: true },
            { hold: 0.6, say: true },
          ],
        },
        {
          step: 4,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='my-rates-pay-editor'] label:has(input[value='LPC'])", say: true },
            { click: "[data-help='my-rates-pay-editor'] input[value='LPC']", say: true },
            { type: "1", into: "[data-help='my-rates-pay-editor'] input[type='number']" },
            { point: "[data-help='my-rates-pay-editor'] label:has(input[value='BPC'])", say: true },
            { hold: 0.6, say: true },
            { hold: 0.6, say: true },
          ],
        },
        {
          step: 5,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='my-rates-pay-editor'] button:has-text('Save and turn on')", say: true },
            { waitFor: "[data-help='my-rates-pay-editor'] button:has-text('Saved')" },
            // The pointer goes to the lender's row, beside its "On" line, never over the words it names.
            { point: "[data-help='my-rates-first-lender']", say: true },
            { hold: 0.6, say: true },
            { hold: 0.6, say: true },
          ],
        },
        {
          // Step 6 loads My Rates afresh: nothing typed carries over from step 5 (it saved), and on a long continued page
          // the local next dev reloaded it mid-save (takes 2-4 of prompt 293, a document GET in the server log), which
          // dropped the second lender's turn-on.
          step: 6,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-add-lender']" },
            { point: "[data-help='my-rates-add-lender'] input[type='search']", say: true },
            { type: "Desert", into: "[data-help='my-rates-add-lender'] input[type='search']" },
            { click: "button[aria-label='Add Desert Willow Mortgage Co.']" },
            { scrollTo: "[data-help='comp']" },
            { type: "1", into: "li[data-lender-chip]:has-text('Desert Willow Mortgage Co.') input[type='number']" },
            { click: "li[data-lender-chip]:has-text('Desert Willow Mortgage Co.') button:has-text('Save and turn on')" },
            { waitFor: "li[data-lender-chip]:has-text('Desert Willow Mortgage Co.') [data-chip-on]" },
            { hold: 1.5 },
            { scrollTo: "[data-help='comp']" },
            // × is pointed at, never pressed: the end shot is both lenders on.
            { point: "button[aria-label='Turn Alder Ridge Lending off']", say: true },
            // End shot and poster (Growth: the lenders listed as on, with the pay saved): the pointer rests on the card's
            // heading, so both "On" lines and the second lender's saved pay are clear.
            { point: "[data-help='comp'] h2", poster: true },
            { hold: 2 },
          ],
        },
      ],
    },
    {
      // Growth #6 (prompt 297): megan-cyr (Check Your Rate) as seeded, with its two made-up quote requests (Jordan Ellis,
      // Priya Nakamura; rows.ts). Step 3 names each card's phone, and the seed writes none, so the two quotes were given
      // made-up phones in the 555-0100..0199 fiction range on the throwaway branch only (documented in the a1-297 report).
      // Nothing is saved: the steps read. Every figure on a card (purpose, amount, down payment, product, each rate) and
      // the received time are masked, as pfp.pipeline.quotes. End shot and poster: the list of borrowers.
      article: "find-the-borrowers-who-priced-a-loan-on-your-page",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyr",
          path: "/dashboard/scenarios",
          mask: QUOTES_MASKS,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/pipeline']", say: true },
            { hold: 1.2, say: true },
            { click: "[role='menu'] a[href='/dashboard/pipeline']" },
            { waitFor: "[data-help='pipeline-quotes-tab']" },
          ],
        },
        {
          step: 2,
          persona: "cyr",
          path: "/dashboard/pipeline",
          mask: QUOTES_MASKS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='pipeline-quotes-tab']", say: true },
            { waitFor: "[data-testid='pipeline-quote'] >> nth=0" },
            { point: "[data-testid='pipeline-quote'] h3 >> nth=0", say: true },
          ],
        },
        {
          step: 3,
          persona: "cyr",
          path: "/dashboard/pipeline?tab=quotes",
          mask: QUOTES_MASKS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='pipeline-quote'] header p.break-all >> nth=0", say: true },
            { point: "[data-testid='pipeline-quote'] dl[aria-label='Quoted scenario'] >> nth=0", say: true },
            { point: "[data-testid='pipeline-quote'] ul[aria-label='Rates the borrower saw'] >> nth=0", say: true },
          ],
        },
        {
          step: 4,
          persona: "cyr",
          path: "/dashboard/pipeline?tab=quotes",
          mask: QUOTES_MASKS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='pipeline-quote'] header p.break-all >> nth=0", say: true },
            // End shot and poster (Growth: the list of borrowers, made-up names): the pointer rests on the Quotes heading.
            { point: "[data-help='pipeline-quotes-panel'] h1", poster: true },
            { hold: 2 },
          ],
        },
      ],
    },
    {
      // Growth #5 (prompt 297): megan-rates with today's rates to copy, made as pfp.my-rates.todays-rates is: three made-up
      // lenders turned on through the app's own routes (turn-on-lenders.ts; plus Granite Arch added with no pay), then the
      // committed made-up sheet (rate-sheets.ts, fixtures/rate-sheet-261210.json). Every rate, APR and points cell is
      // masked (data-help-mask="rate"), as is the rate strip. Copy as email table writes to the clipboard only (step 3
      // is a writes scene so the browser may; nothing is saved). Step 4 is done in the reader's own email, outside the app:
      // the video holds on the table just copied and never opens a mail client. Poster: step 3's "Copied" beside the
      // button (Growth: the copied block), not step 4's frame, for that reason.
      article: "copy-todays-rates-into-an-email",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/rates']", say: true },
          ],
        },
        {
          step: 2,
          persona: "rates",
          path: "/dashboard/rates",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-todays-rates']", say: true },
            { point: "[data-help='my-rates-todays-rates'] thead", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "rates",
          path: "/dashboard/rates",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='my-rates-todays-rates'] button:has-text('Copy as email table')" },
            { click: "[data-help='my-rates-todays-rates'] button:has-text('Copy as email table')", say: true },
            { waitFor: "[data-help='my-rates-todays-rates'] [role='status']:has-text('Copied')" },
            { point: "[data-help='my-rates-todays-rates'] [role='status']", say: true, poster: true },
          ],
        },
        {
          step: 4,
          persona: "rates",
          path: "/dashboard/rates",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // End shot: the table just copied.
            { point: "[data-help='my-rates-todays-rates'] tbody", say: true },
            { hold: 1.5 },
          ],
        },
      ],
    },
    {
      // Growth #4 (prompt 306): megan-signature as a brand-new account. Its one signature is made by the app's own "New
      // signature" route on the throwaway branch after the seed's copied one is deleted: 30-year only, no rate view chosen,
      // never copied. The Preview is the shoot's stand-in (made-up figures, every one masked); it is in maskFrames. In
      // Fade it draws the first loan only, so it changes at Loan 1 and at the view presses, not at Loans 2 to 4. End shot
      // and poster: the Preview showing the four chosen loans in a still row.
      article: "choose-which-loans-show-in-your-signature",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href='/dashboard/email-signature']", say: true },
            { click: "[data-help='email-signature-row-edit']", say: true },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='email-signature-tab-style']", say: true },
            { scrollTo: "[data-help='email-signature-loans']", say: true },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-testid='loan-slot-1']" },
            { click: "[data-testid='loan-slot-1-option-RATE_15YR_FIXED']", say: true },
            { frame: SIG_PREVIEW, point: { text: "15-Year Fixed" }, say: true },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-testid='loan-slot-2']" },
            { click: "[data-testid='loan-slot-2-option-RATE_30YR_FIXED']" },
            { click: "[data-testid='loan-slot-3']" },
            { click: "[data-testid='loan-slot-3-option-RATE_FHA_30YR']", say: true },
            { click: "[data-testid='loan-slot-4']" },
            // The "—" choice is pointed at, never pressed: the end shot is four loans.
            { point: "[data-testid='loan-slot-4-option-none']", say: true },
            { click: "[data-testid='loan-slot-4-option-RATE_VA_30YR']", say: true },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='email-signature-rate-view']" },
            { click: "[data-testid='rate-view-headline']", say: true },
            { hold: 1.2 },
            { click: "[data-testid='rate-view-fade']" },
            { hold: 1.2 },
            { click: "[data-testid='rate-view-still']", say: true },
            // End shot and poster (Growth): the Preview with the four chosen loans; the pointer rests off the figures.
            { point: "text=as it looks in an email", poster: true },
            { hold: 2 },
          ],
        },
      ],
    },
    {
      // Prompt 310, Growth's list item 7: megan-cyr as a brand-new account (no Rate Check by text row; its Check Your Rate
      // page is on), on the throwaway branch. The form is the Sole proprietorship one (no EIN question), so step 3 types
      // the made-up details and step 4 ticks the fee. PathfinderPro #1324 answers the Submit locally, in a shoot only: the
      // card then reads "Sent to the carriers" (the end shot and poster). The Texting setup fee's figure is not marked by the
      // app (RateCheckTextSection.tsx, `data-texting-setup-fee`), so the plan masks that line.
      article: "turn-on-rate-check-by-text",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyr",
          path: "/dashboard/scenarios",
          mask: HOME_NEWEST_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/check-your-rate']", say: true },
            { click: "[data-help='cyr-main-page-edit']" },
            { click: "#cyr-tab-text", say: true },
          ],
        },
        {
          step: 2,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: SETUP_FEE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='cyr-rate-check-turn-on']", say: true },
          ],
        },
        {
          step: 3,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: SETUP_FEE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-rate-check-form']", say: true },
            { type: "Sole proprietorship", into: "select[name='business.businessType']", say: true },
            { type: "Megan", into: "input[name='soleProprietor.firstName']", say: true },
            { type: "Whitaker", into: "input[name='soleProprietor.lastName']" },
            { type: "Red Rock Mortgage Studio", into: "input[name='soleProprietor.brandName']" },
            { type: "megan@redrockmortgage.example", into: "input[name='soleProprietor.email']" },
            { type: "4355550119", into: "input[name='soleProprietor.phone']", say: true },
            { type: "4355550120", into: "input[name='soleProprietor.mobilePhone']" },
            { type: "86 W Tabernacle St", into: "input[name='soleProprietor.address.street']" },
            { type: "St. George", into: "input[name='soleProprietor.address.city']" },
            { type: "UT", into: "input[name='soleProprietor.address.region']" },
            { type: "84770", into: "input[name='soleProprietor.address.postalCode']", say: true },
          ],
        },
        {
          step: 4,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: SETUP_FEE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='cyr-rate-check-fee']" },
            { point: "[data-help='cyr-rate-check-fee']", say: true },
            { click: "[data-help='cyr-rate-check-fee'] input[type='checkbox']", say: true },
          ],
        },
        {
          step: 5,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: SETUP_FEE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='cyr-rate-check-form'] button[type='submit']", say: true },
            { waitFor: "[data-help='cyr-rate-check-status']" },
          ],
        },
        {
          step: 6,
          persona: "cyr",
          path: "/dashboard/check-your-rate?tab=text",
          mask: SETUP_FEE_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='cyr-rate-check-status']" },
            { point: "[data-help='cyr-rate-check-status']", say: true },
            // End shot and poster (Growth): the setting on, "Sent to the carriers". The pointer rests on the status box.
            { point: "[data-help='cyr-rate-check-status']", poster: true },
            { hold: 2 },
          ],
        },
      ],
    },
    {
      // Prompt 310, Growth's list item 8 (R-114): megan-signature, an owner with a card on file, on the throwaway branch
      // (no Check Your Rate add-on yet). PathfinderPro #1324 answers the trial start locally, in a shoot only. Step 4 shows the
      // card's "Check Your Rate is on. Your free trial runs until <date>." (the date is masked); step 5's words are unchanged
      // and its scene holds on the same screen (no card page opens for an owner with a card, R-114 point 1). The price after
      // the trial ($99/$990) stays unmasked, as the plans page prints it on every card (R-114 point 3).
      article: "start-a-check-your-rate-free-trial-on-signature-or-rates",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a[href='/dashboard/locked/check-your-rate']", say: true },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/locked/check-your-rate",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "a:has-text('Start your free 14-day trial') >> nth=0", say: true },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/upgrade",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='upgrade-cyr-start']", say: true },
            { waitFor: "[data-help='upgrade-cyr-confirm']" },
            { point: "[data-help='upgrade-cyr-confirm']", say: true },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/upgrade",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='upgrade-cyr-confirm'] button:has-text('Start your free 14-day trial')", say: true },
            { waitFor: "[data-testid='cyr-offer-done']" },
            { scrollTo: "[data-testid='cyr-offer-done']" },
            { point: "[data-testid='cyr-offer-done'] a", say: true },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/upgrade",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // Step 5's screen is step 4's: an owner with a card on file sees no card page (R-114). End shot and poster
            // (Growth): "Check Your Rate is on. Your free trial runs until …"; the pointer rests on the link under it.
            { point: "[data-testid='cyr-offer-done'] a", poster: true, say: true },
            { hold: 2 },
          ],
        },
        {
          step: 6,
          persona: "signature",
          path: "/dashboard/upgrade",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { click: "[role='menu'] a:has-text('Check Your Rate') >> nth=0", say: true },
          ],
        },
      ],
    },
    {
      // Prompt 310, Growth's list item 9: megan-signature, a made-up current-signature screenshot and made-up notes (no
      // real person's signature: shots/fixtures/demo-current-signature.png is drawn art with initials, not a photo).
      // PathfinderPro #1324 answers the charge locally, in a shoot only. The signature Preview shows from the Edit press on,
      // so every scene names it in maskFrames. End shot and poster: "✓ Request sent. We charged $123. …", amount masked.
      article: "have-us-match-your-current-signature-design",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { click: "[role='menu'] a[href='/dashboard/email-signature']", say: true },
            { click: "[data-help='email-signature-row-edit']", say: true },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='email-signature-tab-design']", say: true },
            { scrollTo: "[data-help='email-signature-match-my-design']" },
            { point: "[data-testid='match-my-design-price']", say: true },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='email-signature-match-my-design-open']", say: true },
            { waitFor: "[data-help='email-signature-match-my-design-form']" },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { upload: "shots/fixtures/demo-current-signature.png", into: "[data-testid='match-my-design-pick']", say: true },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "Keep the round photo, the serif name and the teal line at the top.", into: "[data-testid='match-my-design-notes']", say: true },
          ],
        },
        {
          step: 6,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // The terms box loads a moment after the form opens: wait for the checkbox before pressing it.
            { waitFor: "[data-help='email-signature-match-my-design-form'] input[type='checkbox']" },
            { click: "[data-help='email-signature-match-my-design-form'] input[type='checkbox']", say: true },
          ],
        },
        {
          step: 7,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-testid='match-my-design-send']", say: true },
            { waitFor: "[data-testid='match-my-design-status']" },
            { scrollTo: "[data-testid='match-my-design-status']" },
            // End shot and poster (Growth): the card's "✓ Request sent. We charged …"; the pointer rests on the card's heading.
            { point: "[data-help='email-signature-match-my-design'] h2 >> nth=0", poster: true },
            { hold: 2 },
          ],
        },
      ],
    },
    {
      // Prompt 370, Growth's order 12-22 no. 1: megan-cyr as a brand-new account on the throwaway branch (page off, no web address, no
      // own domain, no borrower yet). Page on asks Home Scout for the personal NMLS (go-live-nmls.ts), so it is recorded in an
      // --https run with the local Home Scout, though no scene frames it. It opens on Get started, not Home: Home's Check Your Rate
      // card says "Your page is live" for a page that is still off.
      article: "put-your-check-your-rate-page-live-and-share-it",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: GO_LIVE_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { point: "[role='menu'] a[href='/dashboard/check-your-rate']", say: true },
            { click: "[role='menu'] a[href='/dashboard/check-your-rate']" },
            { point: "[data-help='cyr-main-page-edit']", say: true },
            { click: "[data-help='cyr-main-page-edit']" },
          ],
        },
        {
          step: 2,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-step-go-live']", say: true },
            { click: "[data-help='cyr-step-go-live']" },
          ],
        },
        {
          step: 3,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='cyr-address-input']", say: true },
            { type: "megan-whitaker", into: "[data-testid='cyr-address-input']", say: true },
            { waitFor: "[data-testid='cyr-address-line']:has-text('is available')" },
            { point: "[data-help='cyr-web-address'] button:has-text('Save')", say: true },
            { click: "[data-help='cyr-web-address'] button:has-text('Save')" },
            { waitFor: "[data-testid='cyr-address-line']:has-text('Saved')" },
            { hold: 1.5 },
          ],
        },
        {
          step: 4,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-page-on-switch']", say: true },
            { click: "[data-help='cyr-page-on-switch']" },
            { waitFor: "[data-help='cyr-page-on-switch'][aria-checked='true']" },
            { point: "text=/^Live$/", say: true },
          ],
        },
        {
          step: 5,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // One scroll shows all of it: Page on (the Ready to quote card's), Copy link, the QR code and Copy code.
            { scrollTo: "[data-help='cyr-web-address']" },
            { point: "#cyr-share-h", say: true },
            // End shot and poster (Growth): Page on switched on, with Copy link and the QR code in view. It is taken before the press,
            // while the button still reads Copy link.
            { point: "[data-help='cyr-share-it'] button:has-text('Copy link')", say: true, poster: true },
            { click: "[data-help='cyr-share-it'] button:has-text('Copy link')" },
            { point: "[data-help='cyr-share-it'] button:has-text('Download PNG')", say: true },
            { point: "[data-help='cyr-share-it'] button:has-text('Copy code')", say: true },
            { click: "[data-help='cyr-share-it'] button:has-text('Copy code')" },
            { hold: 2 },
          ],
        },
      ],
    },
    {
      // Prompt 370, Growth's order 12-22 no. 4: megan-signature with her signature made and never copied (the guide's own "make your
      // signature first"), on the throwaway branch. Pasting is in another company's app, so steps 3 to 5 show PathfinderPro's own Gmail,
      // Outlook and Apple Mail steps, with the pointer on the line each caption reads. The signature Preview is on no origin of its own: every scene names it.
      article: "add-your-signature-to-gmail-outlook-or-apple-mail",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { point: "[role='menu'] a[href='/dashboard/email-signature']", say: true },
            { click: "[role='menu'] a[href='/dashboard/email-signature']" },
            { point: "[data-help='email-signature-row-edit']", say: true },
            { click: "[data-help='email-signature-row-edit']" },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='email-signature-tab-add']", say: true },
            { click: "[data-help='email-signature-tab-add']" },
            { point: "[data-help='email-signature-add-to-email'] button:has-text('Copy signature')", say: true },
            { click: "[data-help='email-signature-add-to-email'] button:has-text('Copy signature')" },
            { waitFor: "[data-testid='copy-copied']" },
            // Poster (Growth): Add to Email after Copy signature is pressed.
            { point: "[data-testid='copy-copied']", say: true, poster: true },
            { point: "[data-help='email-signature-add-to-email'] button:has-text('Copy again')", say: true },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='email-signature-add-to-email'] [role='tab']:text-is('Gmail')" },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=0", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=0", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=1", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=2", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=3", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=3", say: true },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='email-signature-add-to-email'] [role='tab']:text-is('Outlook')" },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=0", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=0", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=1", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=2", say: true },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/email-signature",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='email-signature-add-to-email'] [role='tab']:text-is('Apple Mail')" },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=0", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=0", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=1", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=2", say: true },
            { point: "[data-help='email-signature-add-to-email'] ol[role='tabpanel'] li >> nth=3", say: true },
          ],
        },
      ],
    },
    {
      // Prompt 370, Growth's order 12-22 no. 3: megan-cyr with her page live and its look untouched, on the throwaway branch. The Logo
      // box takes a web address and the runner lets no outside picture in, so the made-up Red Rock logo is stored in the local
      // Home Scout and typed as the address Home Scout gives an uploaded logo (LOCAL_COPIES answers it from the local app: --https).
      // Body font is a native list, whose choices a page picture never shows: the video points at it. The preview's sample 7.000%
      // is the app's fixed sample art (CyrPreview.tsx:172), shown as R-115 point 2 allows.
      article: "change-how-your-check-your-rate-page-looks",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: GO_LIVE_MASKS,
          writes: "local",
          extraOrigin: HS,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { point: "[role='menu'] a[href='/dashboard/check-your-rate']", say: true },
            { click: "[role='menu'] a[href='/dashboard/check-your-rate']" },
            { point: "[data-help='cyr-main-page-edit']", say: true },
            { click: "[data-help='cyr-main-page-edit']" },
          ],
        },
        {
          step: 2,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          extraOrigin: HS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-step-words']", say: true },
            { click: "[data-help='cyr-step-words']" },
            { type: "See your rate today", into: "#cyr-copy-copyTitle", say: true },
            { scrollTo: "[data-help='cyr-editor-words'] :text-is('Progress bar')" },
            { point: "[data-help='cyr-editor-words'] :text-is('Progress bar')", say: true },
            { click: "[data-help='cyr-editor-words'] :text-is('Dots')" },
            { hold: 1.5 },
          ],
        },
        {
          step: 3,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          extraOrigin: HS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='cyr-step-style']" },
            { point: "[data-help='cyr-step-style']", say: true },
            { click: "[data-help='cyr-step-style']" },
            { point: "#cyr-logo", say: true },
            { type: "https://thehomescout.app/api/public/identity-logo/redrockmortgagelogo1.png", into: "#cyr-logo" },
            // The guide's four lines about an empty box: the pointer rests on the words under the box.
            { waitFor: "[data-help='cyr-style-logo'] img[alt='Your logo']" },
            { point: "#cyr-logo-help", say: true },
            { hold: 0.5, say: true },
            { hold: 0.5, say: true },
            { hold: 0.5, say: true },
          ],
        },
        {
          step: 4,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          extraOrigin: HS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "button[aria-label='Forest']", say: true },
            { click: "button[aria-label='Forest']" },
            { point: "button[aria-label='Amber']", say: true },
            { click: "button[aria-label='Amber']" },
            { click: "button[aria-label='Button Forest']" },
          ],
        },
        {
          step: 5,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          extraOrigin: HS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-cyr-field='headingFont'] button:text-is('Poppins')", say: true },
            { click: "[data-cyr-field='headingFont'] button:text-is('Poppins')" },
            { point: "#cyr-body-font" },
            { hold: 1 },
          ],
        },
        {
          step: 6,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          extraOrigin: HS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='cyr-style-header-links']" },
            { point: "[data-help='cyr-style-header-links'] button:has-text('Add link')", say: true },
            { click: "[data-help='cyr-style-header-links'] button:has-text('Add link')" },
            { type: "About", into: "input[aria-label='Link 1 label']", say: true },
            { type: "www.redrockmortgage.example/about", into: "input[aria-label='Link 1 address']" },
            { point: "[data-help='cyr-style-header-links'] button:has-text('Add link')", say: true },
          ],
        },
        {
          step: 7,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          extraOrigin: HS,
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='cyr-style-logo']" },
            // End shot and poster (Growth): the page preview with the new logo and colors.
            { point: "#cyr-prev-h", say: true, poster: true },
            { hold: 2, say: true },
          ],
        },
      ],
    },
    {
      // Prompt 370, Growth's order 12-22 no. 9: megan-cyr with one live main page and no other page, on the throwaway branch. The video shows
      // where Duplicate is and makes a blank page, as step 2 does.
      article: "add-another-check-your-rate-page",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: GO_LIVE_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { point: "[role='menu'] a[href='/dashboard/check-your-rate']", say: true },
            { click: "[role='menu'] a[href='/dashboard/check-your-rate']" },
            // The heading's box runs past its words, so the pointer rests on the list itself.
            { point: "text=/check-your-rate\\/$/", say: true },
          ],
        },
        {
          step: 2,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "button:has-text('New page')", say: true },
            { click: "[data-help='cyr-main-page-more']", say: true },
            { point: "[data-help='cyr-main-page-more-menu'] button:has-text('Duplicate')" },
            { hold: 1.5 },
            { click: "button:has-text('New page')" },
            { waitFor: "[data-help='cyr-editor-words']" },
            { point: "[data-help='cyr-step-words']", say: true },
          ],
        },
        {
          step: 3,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-step-words']", say: true },
            { type: "Check your VA rate", into: "#cyr-copy-copyTitle" },
            { click: "[data-help='cyr-step-style']" },
            { hold: 1 },
            { click: "#cyr-tab-loans" },
            { hold: 1, say: true },
          ],
        },
        {
          step: 4,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-step-go-live']", say: true },
            { click: "[data-help='cyr-step-go-live']" },
            { type: "va", into: "#cyr-page-path", say: true },
            { point: "#cyr-page-path-help", say: true },
            { point: "[data-help='cyr-page-address'] button:has-text('Save')", say: true },
            { click: "[data-help='cyr-page-address'] button:has-text('Save')" },
            { waitFor: "[data-testid='cyr-page-path-msg']:has-text('Saved')" },
            { hold: 1.5 },
          ],
        },
        {
          step: 5,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-page-on-switch']", say: true },
            { click: "[data-help='cyr-page-on-switch']" },
            { waitFor: "[data-help='cyr-page-on-switch'][aria-checked='true']" },
            { hold: 1.5 },
            // End shot and poster (Growth): the list of pages with the second page.
            { click: "[data-testid='cyr-all-pages']" },
            { waitFor: "[data-help='cyr-extra-page-edit']" },
            { point: "text=/check-your-rate\\/va\\/$/", poster: true },
            { hold: 2.5 },
          ],
        },
      ],
    },
    {
      // Prompt 370, Growth's order 12-22 no. 10: megan-cyr with her page live and no domain, on the throwaway branch. The domain typed is the
      // guide's own example: the app refuses made-up endings such as .example. The local run holds no Cloudflare key, so it stays at
      // "Waiting for your DNS record"; Check now is pointed at, never pressed. The record is on screen to the end, never shown as connected.
      article: "connect-your-own-domain-to-check-your-rate",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyr",
          path: "/dashboard/setup",
          mask: GO_LIVE_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']" },
            { point: "[role='menu'] a[href='/dashboard/check-your-rate']", say: true },
            { click: "[role='menu'] a[href='/dashboard/check-your-rate']" },
            { point: "[data-help='cyr-main-page-edit']", say: true },
            { click: "[data-help='cyr-main-page-edit']" },
          ],
        },
        {
          step: 2,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-step-go-live']", say: true },
            { click: "[data-help='cyr-step-go-live']" },
            { scrollTo: "[data-help='cyr-domain']" },
            // Headings and lines here run past their words, so the pointer rests on the card's own box, then on the status's mark.
            { point: "#cyr-domain-hostname", say: true },
          ],
        },
        {
          step: 3,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "rates.yourcompany.com", into: "#cyr-domain-hostname", say: true },
            { point: "[data-help='cyr-domain'] button:has-text('Add domain')", say: true },
            { click: "[data-help='cyr-domain'] button:has-text('Add domain')" },
            { waitFor: "[data-help='cyr-domain'] dl" },
            { hold: 1.5 },
          ],
        },
        {
          step: 4,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='cyr-domain']" },
            { point: "[data-help='cyr-domain'] :text('Add this record where')", say: true },
            // End shot and poster (Growth): the CNAME record to add.
            { point: "[data-help='cyr-domain'] dl code:text-is('CNAME')", say: true, poster: true },
            { point: "[data-help='cyr-domain'] dl code:text-is('rates')" },
            { hold: 1 },
            { point: "[data-help='cyr-domain'] dl code:text-is('domains.pathfinder-pro.app')" },
            { hold: 1, say: true },
          ],
        },
        {
          step: 5,
          persona: "cyr",
          path: "/dashboard/check-your-rate",
          mask: GO_LIVE_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-domain'] p:has-text('Waiting for your DNS record') > span", say: true },
            { hold: 0.5, say: true },
            { point: "[data-help='cyr-domain'] :text('We check for you')", say: true },
            { point: "[data-help='cyr-domain'] button:has-text('Check now')", say: true },
            { hold: 1.5 },
          ],
        },
      ],
    },
    {
      // Prompt 370, Growth's order 12-22 no. 8 (R-113): the owner's section only. megan-rates with no lender request, on the throwaway
      // branch; the request is a row there and nothing leaves this Mac. The sample sheet is optional, so its box is pointed at, not filled.
      article: "ask-us-to-add-a-lender",
      section: "steps",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "rates",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/rates']", say: true },
            { click: "[role='menu'] a[href='/dashboard/rates']" },
            { waitFor: "[data-help='my-rates-request-lender-open']" },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-add-lender']" },
            { point: "[data-help='my-rates-request-lender-open']", say: true },
            { hold: 1 },
            { click: "[data-help='my-rates-request-lender-open']" },
            { waitFor: "[data-help='my-rates-request-lender']" },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "Copper Finch Lending", into: "[data-help='my-rates-request-lender'] input[placeholder=\"The lender's company name\"]", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 4,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "rates@copperfinch.example", into: "[data-help='my-rates-request-lender'] input[placeholder='The address their rate sheets come from']", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 5,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='my-rates-request-lender'] label:has-text('Sample rate sheet')", say: true },
            { type: "Sheets arrive every weekday.", into: "[data-help='my-rates-request-lender'] textarea", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 6,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='my-rates-request-lender'] button:has-text('Send request')", say: true },
            { click: "[data-help='my-rates-request-lender'] button:has-text('Send request')" },
            { waitFor: "[data-help='my-rates-request-lender'] [data-request-sent]" },
            { point: "[data-help='my-rates-request-lender'] [data-request-sent]", say: true },
            { hold: 1, say: true },
          ],
        },
        {
          step: 7,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='my-rates-request-lender'] button:text-is('Close')", say: true },
            { click: "[data-help='my-rates-request-lender'] button:text-is('Close')" },
            { waitFor: "[data-help='my-rates-lender-requests'] li" },
            // End shot and poster (Growth): the request under Your lender requests.
            { point: "[data-help='my-rates-lender-requests'] li :text-is('Copper Finch Lending')", say: true, poster: true },
            { hold: 2.5 },
          ],
        },
      ],
    },
    {
      // Prompt 370, Growth's order 12-22 no. 7: megan-rates with the made-up lenders and sheets, a saved default borrower (DTI 36, the
      // sheets' own profile) and no loan type with its own values, on the throwaway branch. Rates and counts stay under the app's own masks.
      article: "give-a-loan-type-its-own-sample-borrower",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "rates",
          path: "/dashboard/setup",
          mask: MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/rates']", say: true },
            { click: "[role='menu'] a[href='/dashboard/rates']" },
            { waitFor: "[data-help='my-rates-custom-assumptions'] [role='tab'] >> nth=0" },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-custom-assumptions']" },
            { point: "[data-help='my-rates-custom-assumptions'] [data-custom-assumptions-line]", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='my-rates-custom-assumptions'] [role='tab']:has-text('Government')", say: true },
            { point: "[data-help='my-rates-custom-assumptions'] :text-is('VA 30-Year')", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 4,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-custom-assumptions'] :text-is('VA 30-Year')" },
            { click: "[data-help='my-rates-custom-assumptions'] button[aria-label$='assumptions for VA 30-Year']", say: true },
            { point: "[data-help='my-rates-custom-assumptions'] button:text-is('Set to Default')", say: true },
            { click: "[data-help='my-rates-custom-assumptions'] button:text-is('Set to Default')" },
            { waitFor: "[data-help='my-rates-custom-assumptions'] span:text-is('Saved')" },
            { point: "[data-help='my-rates-custom-assumptions'] span:text-is('Saved')", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 5,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "720", into: "[data-help='my-rates-custom-assumptions'] input[placeholder='740']", say: true },
            { type: "450000", into: "[data-help='my-rates-custom-assumptions'] input[placeholder='$0']" },
            { type: "100", into: "[data-help='my-rates-custom-assumptions'] input[placeholder='80']" },
            { type: "41", into: "[data-help='my-rates-custom-assumptions'] input[placeholder='43']", say: true },
            { hold: 1, say: true },
            { point: "[data-help='my-rates-custom-assumptions'] button:text-is('Save')", say: true },
            { click: "[data-help='my-rates-custom-assumptions'] button:text-is('Save')" },
            { hold: 1 },
            { waitFor: "[data-help='my-rates-custom-assumptions'] span:text-is('Saved')" },
            // End shot and poster (Growth): the loan type with its own saved assumptions.
            { point: "[data-help='my-rates-custom-assumptions'] span:text-is('Saved')", poster: true },
            { hold: 1.5 },
          ],
        },
        {
          step: 6,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='my-rates-custom-assumptions']" },
            { point: "[data-help='my-rates-set-default-open']", say: true },
            { hold: 1, say: true },
            { click: "[data-help='my-rates-set-default-open']" },
            { waitFor: "[data-help='my-rates-set-default']" },
            { hold: 1.5 },
          ],
        },
        {
          step: 7,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='my-rates-set-default'] button:has-text('Match all to Default')", say: true },
            { click: "[data-help='my-rates-set-default'] button:has-text('Match all to Default')" },
            { point: "[data-help='my-rates-set-default'] [data-match-all-warning]", say: true },
            { hold: 1, say: true },
          ],
        },
        {
          step: 8,
          persona: "rates",
          path: "/dashboard/rates",
          mask: MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='my-rates-set-default'] button:has-text('Proceed')", say: true },
            { click: "[data-help='my-rates-set-default'] button:has-text('Proceed')" },
            { point: "[data-help='my-rates-set-default-open']", say: true },
            { hold: 1, say: true },
            { hold: 1 },
          ],
        },
      ],
    },
    {
      // Prompt 374 no. 1: megan-signature with one signature, never copied, on the throwaway branch. The copy ("Default 02") is the one renamed
      // and the one asked about: Delete is pointed at and Keep it is pressed, so Growth's end shot, the list with the renamed copy, is still true
      // at the end. "Saved today, 7:40 AM" is under the app's own mask; the preview's rate is masked in its frame.
      article: "duplicate-rename-or-delete-a-signature",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/email-signature']", say: true },
            { click: "[role='menu'] a[href='/dashboard/email-signature']" },
            { waitFor: "[data-testid='signature-list']" },
            { point: "[data-testid='signature-list'] h2", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "button[aria-label='More for Default 1']", say: true },
            { click: "button[aria-label='More for Default 1']" },
            { click: "[role='group'][aria-label='More for Default 1'] button:text-is('Duplicate')" },
            { waitFor: "[data-help='email-signature-top-card']" },
            { point: "[data-help='email-signature-top-card'] input >> nth=-1", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "button:has-text('All signatures')" },
            { waitFor: "button[aria-label='Edit Default 02']" },
            { point: "button[aria-label='Edit Default 02']", say: true },
            { click: "button[aria-label='Edit Default 02']" },
            { waitFor: "[data-help='email-signature-top-card']" },
            { hold: 1 },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "Past clients", into: "[data-help='email-signature-top-card'] input >> nth=-1", say: true },
            { point: "[data-help='email-signature-top-card'] :text-is('All changes saved')", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "button:has-text('All signatures')" },
            { waitFor: "button[aria-label='More for Past clients']" },
            // End shot and poster (Growth): the list with the renamed copy.
            { point: "[data-testid='signature-list'] li :text-is('Past clients')", poster: true },
            { point: "button[aria-label='More for Past clients']", say: true },
            { click: "button[aria-label='More for Past clients']" },
            { click: "[role='group'][aria-label='More for Past clients'] button:text-is('Delete')" },
            { waitFor: "[data-testid^='row-delete-confirm-']" },
            { hold: 1 },
          ],
        },
        {
          step: 6,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid^='row-delete-question-']", say: true },
            { point: "[data-testid^='row-delete-confirm-']", say: true },
            { hold: 2.5 },
            { point: "[data-testid^='row-delete-keep-']" },
            { click: "[data-testid^='row-delete-keep-']" },
            { point: "[data-testid='signature-list'] li :text-is('Past clients')" },
            { hold: 1.5 },
          ],
        },
      ],
    },
    {
      // Prompt 374 no. 3: megan-signature on Signature, looking at Rates. The prices are the public list prices (R-115); each line's date is under
      // the app's own mask. Confirm the change is pointed at and never pressed: nothing is bought, here or anywhere.
      article: "change-your-plan",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { point: "a[href='/dashboard/upgrade']", say: true },
            { hold: 1, say: true },
            { click: "a[href='/dashboard/upgrade']" },
            { waitFor: "[data-help='upgrade-plan-switch-rates']" },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "h2:text-is('Rates'), h3:text-is('Rates')" },
            { point: "h2:text-is('Rates'), h3:text-is('Rates')", say: true },
            { scrollTo: "h2:text-is('Change your plan'), h3:text-is('Change your plan')" },
            { point: "h2:text-is('Change your plan'), h3:text-is('Change your plan')", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "h2:text-is('Rates'), h3:text-is('Rates')" },
            { point: "label:has-text('Discount code') >> nth=0", say: true },
            { hold: 1, say: true },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='upgrade-plan-switch-rates']", say: true },
            { click: "[data-help='upgrade-plan-switch-rates']" },
            { waitFor: "[data-help='upgrade-plan-preview']" },
            { hold: 1, say: true },
            // End shot and poster (Growth): the price screen with Total and Due now, before confirming.
            { point: "[data-help='upgrade-plan-preview'] :text-is('Due now')", say: true, poster: true },
            { hold: 1 },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 1, say: true },
            { point: "[data-help='upgrade-plan-review']", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 6,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 1, say: true },
            { hold: 1, say: true },
            { click: "[data-help='upgrade-plan-review']" },
            { waitFor: "[data-help='upgrade-plan-confirm']" },
            { point: "[data-help='upgrade-plan-confirm'] :text-is('Total')" },
            { hold: 1, say: true },
            { point: "[data-help='upgrade-plan-confirm'] button:has-text('Confirm the change')", say: true },
            { hold: 1, say: true },
            { hold: 1 },
          ],
        },
      ],
    },
    {
      // Prompt 374 no. 2: the Check Your Rate Team owner with no company look saved, on the throwaway branch. The logo address is made up
      // (.example) and the page only keeps its text: nothing is fetched from it. The two fonts are native lists, which a recording can't show
      // open; they are pointed at and left empty, as the step allows.
      article: "set-your-company-look-for-every-officers-page",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "cyrTeamOwner",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/settings?tab=billing']" },
            { click: "[role='menu'] a[href='/dashboard/settings?tab=billing']" },
            { waitFor: "[data-help='settings-company-look']" },
            { point: "[role='tab']:text-is('Billing')", say: true },
            { click: "[role='tab']:text-is('Billing')" },
            { waitFor: "[data-help='settings-company-look']" },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "cyrTeamOwner",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='settings-company-look'] h3" },
            { point: "[data-help='settings-company-look'] h3", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "cyrTeamOwner",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "https://www.wasatchteam.example/logo.png", into: "[data-help='settings-company-look'] input#logo-address", say: true },
            { hold: 1, say: true },
            { hold: 1 },
          ],
        },
        {
          step: 4,
          persona: "cyrTeamOwner",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "#1E3A8A", into: "[data-help='settings-company-look'] input#main-color", say: true },
            { type: "#B45309", into: "[data-help='settings-company-look'] input#accent-color" },
            { type: "#166534", into: "[data-help='settings-company-look'] input#button-color" },
            { point: "[data-help='settings-company-look'] label:text-is('Heading font')", say: true },
            { point: "[data-help='settings-company-look'] label:text-is('Body font')" },
            { hold: 1, say: true },
            { hold: 1 },
          ],
        },
        {
          step: 5,
          persona: "cyrTeamOwner",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='settings-company-look'] button:has-text('Save company look')", say: true },
            { click: "[data-help='settings-company-look'] button:has-text('Save company look')" },
            { waitFor: "[data-testid='company-look-note']" },
            // End shot and poster (Growth): Company look saved.
            { point: "[data-testid='company-look-note']", say: true, poster: true },
            { hold: 2 },
          ],
        },
      ],
    },
    {
      // Prompt 374 no. 5: megan-rates. The first Steps section only (R-113). The ZIP is made by the local demo and goes with the run; the last
      // step's file is outside the app, so the section's own line about the CSV files and the README is pointed at while it is read.
      article: "download-your-data",
      section: "steps",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/settings?tab=billing']" },
            { click: "[role='menu'] a[href='/dashboard/settings?tab=billing']" },
            { waitFor: "[data-help='settings-data-export']" },
            { point: "[role='tab']:text-is('Billing')", say: true },
            { click: "[role='tab']:text-is('Billing')" },
            { waitFor: "[data-help='settings-data-export']" },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: "[data-help='settings-data-export'] h3" },
            { point: "[data-help='settings-data-export'] h3", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='data-export-button']", say: true },
            { click: "[data-testid='data-export-button']" },
            { hold: 0.5, say: true },
            { waitFor: "[data-testid='data-export-done']" },
            // End shot and poster (Growth): Your data with the download ready.
            { point: "[data-testid='data-export-done']", poster: true },
            { hold: 1 },
          ],
        },
        {
          step: 4,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 1, say: true },
            { hold: 1, say: true },
            { hold: 1, say: true },
            { point: "[data-help='settings-data-export'] p >> nth=0", say: true },
            { hold: 1 },
          ],
        },
      ],
    },
    {
      // Prompt 374 no. 4: megan-rates. Manage billing is pointed at and never pressed: it opens the payment provider's page, which no video shows.
      // Steps 2 and 3 rest on the button while their words are read; for "You return to Billing." the pointer moves to the Billing tab (R-131).
      article: "cancel-or-manage-your-billing",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/settings?tab=billing']" },
            { click: "[role='menu'] a[href='/dashboard/settings?tab=billing']" },
            { waitFor: "button:has-text('Manage billing')" },
            { point: "[role='tab']:text-is('Billing')", say: true },
            { click: "[role='tab']:text-is('Billing')" },
            { waitFor: "button:has-text('Manage billing')" },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // End shot and poster (Growth): the Billing tab with Manage billing in view.
            { point: "button:has-text('Manage billing')", say: true, poster: true },
            { hold: 0.3, say: true },
          ],
        },
        {
          step: 3,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 0.3, say: true },
            { hold: 0.3, say: true },
            { hold: 0.3, say: true },
            { hold: 0.3, say: true },
          ],
        },
        {
          step: 4,
          persona: "rates",
          path: "/dashboard/scenarios",
          mask: BILLING_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 0.3, say: true },
            { point: "[role='tab']:text-is('Billing')", say: true },
            { hold: 1 },
          ],
        },
      ],
    },
    {
      // Prompt 377 no. 4: the account with no apply-now link (megan-no-apply-link), put back by a new seed run. The save is the real one, on the
      // throwaway branch, and Ready to quote reads the saved link back (PathfinderPro saved-apply-link.ts). The address is made up (.example).
      article: "add-your-apply-now-link-to-check-your-rate",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "noApplyLink",
          path: "/dashboard/scenarios",
          mask: APPLY_LINK_MASKS,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/check-your-rate']" },
            { click: "[role='menu'] a[href='/dashboard/check-your-rate']" },
            { waitFor: "[data-help='cyr-main-page-edit']" },
            { point: "[data-help='cyr-main-page-edit']", say: true },
            { click: "[data-help='cyr-main-page-edit']" },
            { waitFor: "[data-help='cyr-step-go-live']" },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "noApplyLink",
          path: "/dashboard/scenarios",
          mask: APPLY_LINK_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-step-go-live']", say: true },
            { click: "[data-help='cyr-step-go-live']" },
            { waitFor: "[data-help='cyr-apply-link']" },
            { scrollTo: "#cyr-ready-title" },
            { point: "#cyr-ready-title", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "noApplyLink",
          path: "/dashboard/scenarios",
          mask: APPLY_LINK_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='cyr-apply-link'] input", say: true },
            { type: "apply.segolilyhomeloans.example", into: "[data-help='cyr-apply-link'] input" },
            { hold: 1, say: true },
            { point: "[data-help='cyr-apply-link'] button:text-is('Save')", say: true },
            { click: "[data-help='cyr-apply-link'] button:text-is('Save')" },
          ],
        },
        {
          step: 4,
          persona: "noApplyLink",
          path: "/dashboard/scenarios",
          mask: APPLY_LINK_MASKS,
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 1, say: true },
            { waitFor: "button:text-is('Change')" },
            // End shot and poster: the Ready to quote card with the link saved.
            { point: "button:text-is('Change')", say: true, poster: true },
            { hold: 1.5 },
          ],
        },
      ],
    },
    {
      // Prompt 377 no. 5: megan-signature with one signature, copied once and with no button. Its Preview is the shoot's stand-in, which draws the
      // button as the real signature host does (PathfinderPro demo-signature-extras.ts). 801-555-0142 is the demo's made-up number.
      article: "add-a-call-text-or-booking-button",
      quiet: QUIET,
      scenes: [
        {
          step: 1,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-help='account-menu-button']", say: true },
            { point: "[role='menu'] a[href='/dashboard/email-signature']" },
            { click: "[role='menu'] a[href='/dashboard/email-signature']" },
            { waitFor: "[data-help='email-signature-row-edit']" },
            { point: "[data-help='email-signature-row-edit']", say: true },
            { click: "[data-help='email-signature-row-edit']" },
            { waitFor: "[data-help='email-signature-tab-buttons']" },
            { hold: 1 },
          ],
        },
        {
          step: 2,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-help='email-signature-tab-buttons']", say: true },
            { click: "[data-help='email-signature-tab-buttons']" },
            { waitFor: "[data-testid='button-card-1']" },
            { point: "[data-testid='button-card-1'] span:text-is('Button 1')", say: true },
            { hold: 1 },
          ],
        },
        {
          step: 3,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='button1-label']", say: true },
            { type: "Call me", into: "[data-testid='button1-label']" },
            { hold: 1, say: true },
            { hold: 1 },
          ],
        },
        {
          step: 4,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='button1-url']", say: true },
            { type: "tel:801-555-0142", into: "[data-testid='button1-url']" },
            { hold: 1, say: true },
            { hold: 1, say: true },
            { hold: 1 },
          ],
        },
        {
          step: 5,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='button1-hint']", say: true },
            // End shot and poster: the Preview with the new button.
            { point: "[data-testid='signature-preview']", poster: true },
            { hold: 1, say: true },
            { hold: 1 },
          ],
        },
        {
          step: 6,
          persona: "signature",
          path: "/dashboard/scenarios",
          mask: HOME_RATES_MASKS,
          maskFrames: [SIG_PREVIEW],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 0.5, say: true },
            { click: "[data-help='email-signature-tab-add']" },
            { waitFor: "[data-help='email-signature-add-to-email'] button:text-is('Copy again')" },
            { point: "[data-help='email-signature-add-to-email'] button:text-is('Copy again')", say: true },
            { click: "[data-help='email-signature-add-to-email'] button:text-is('Copy again')" },
            { hold: 2 },
          ],
        },
      ],
    },
  ],
} satisfies HelpVideoList;
