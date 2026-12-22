/**
 * The screens of a homeowner's page in Rallyroo's guides, read by
 * `npm run shoot -- --app rello --from home-scout --sessions <folder>`. The Home Scout draws that page, so this LOCAL list
 * (scripts/shoot-local.ts) is shot from its demo: The-Home-Scout's own scripts/help-demo starts it, seeds the made-up
 * people and writes the sign-in file. The pictures go to images/rello/ with the rest.
 *
 * The person: Priya Lindqvist, whose loan officer is Maren Holloway. Both are in the other list's pictures too, with the
 * same numbers. Every name, address, number and company is made up (The-Home-Scout scripts/help-demo/people.ts).
 *
 * Targets are The Home Scout's own `data-hub-…` marks where the page has one, then role and name (`no mark:` beside them: a
 * reworded button breaks those pictures).
 *
 * One picture has a made-up answer, given inside the browser: the request for a call. The app never gets it.
 */
import type { LocalShotList } from "../scripts/shoot-local.js";

const BOTH: ("desktop" | "phone")[] = ["desktop", "phone"];
const PAGE = "/demo-mlo/home";
/** The bar at the top of the page stays there: 78 px on a computer, 135 on a phone. What a step names goes below it. */
const DRAWN = { waitFor: "section[aria-label='Your home at a glance']" };

const TALK = "button[aria-expanded]:has-text('Want to talk something through with Maren?')";
const LOAN = { place: "[data-hub-loan-correction]", top: { desktop: 675, phone: 640 } };

export default {
  app: "rello",
  baseUrl: "http://localhost",
  port: 4396,
  modeProbePath: "/help-shoot-mode",
  signInPath: null,
  localRun: { answerPort: 4397, servedBy: "home-scout" },
  widths: { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } },
  personas: { homeowner: "homeowner", nobody: "signed-out" },
  // Next's dev badge.
  hide: ["nextjs-portal"],
  shots: [
    {
      id: "rallyroo.homeowner-page.sign-in",
      persona: "nobody",
      path: `${PAGE}/auth`,
      steps: [],
      alt: "The sign-in page for a homeowner's page, with a box for their email address and the Send sign-in link button.",
      markers: [
        // no mark: the one field and the one button on the page
        { n: 1, kind: "box", target: 'role=textbox[name="Email address"]' },
        { n: 2, kind: "box", target: 'role=button[name="Send sign-in link"]' },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.homeowner-page.value",
      persona: "homeowner",
      path: PAGE,
      steps: [DRAWN, { place: "section[aria-label='Your home at a glance'] h2", top: { desktop: 345, phone: 200 } }],
      alt: "The top of a homeowner's page. Under What it's worth are the home's value, a low and a high, and the date the value is for.",
      // no mark: the first of the two figures beside the drawing of the home (the second is Your equity)
      markers: [{ kind: "box", target: "section[aria-label='Your home at a glance'] div.flex-wrap > div:first-child" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.homeowner-page.loan",
      persona: "homeowner",
      path: PAGE,
      steps: [DRAWN, LOAN],
      alt: "The mortgage details on a homeowner's page, with the Loan info not correct? link.",
      markers: [{ kind: "box", target: "[data-hub-loan-correction]" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.homeowner-page.loan-fix",
      persona: "homeowner",
      path: PAGE,
      steps: [DRAWN, LOAN, { click: "[data-hub-loan-correction]" }, { waitFor: "[role='dialog'] input[name='balance']" }],
      alt: "The window that opens from Loan info not correct?, with boxes for the balance, rate, monthly payment and lender, and the Save button.",
      markers: [
        { n: 1, kind: "box", target: "[role='dialog'] div:has(> input[name='balance'])" },
        { n: 2, kind: "box", target: "[role='dialog'] div:has(> input[name='rate'])" },
        { n: 3, kind: "box", target: "[role='dialog'] div:has(> input[name='monthlyPayment'])" },
        { n: 4, kind: "box", target: "[role='dialog'] div:has(> input[name='lender'])" },
        { n: 5, kind: "box", target: "[role='dialog'] button[type='submit']" },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.homeowner-page.book-a-call",
      persona: "homeowner",
      path: PAGE,
      // The answer takes the place of the Book a call with Maren button they pressed.
      steps: [DRAWN, { click: TALK }, { click: 'role=button[name="Book a call with Maren"]' }, { waitFor: "[data-hub-booking-done]" }, { place: TALK, top: { desktop: 150, phone: 150 } }],
      // On a phone the answer is below what happens next, so its picture is taller than the rest.
      height: { phone: 1080 },
      answer: { path: "/api/homeowner-hub/book-a-call", body: { ok: true } },
      alt: "A question on a homeowner's page, Want to talk something through with Maren?, open after they asked for a call. It says Call requested, and that they'll be in touch to confirm a time.",
      markers: [
        { n: 1, kind: "box", target: "button[aria-expanded='true']" },
        { n: 2, kind: "box", target: "[data-hub-booking-done] div:has(> h2)" },
      ],
      mask: [],
      widths: BOTH,
    },
  ],
} satisfies LocalShotList;
