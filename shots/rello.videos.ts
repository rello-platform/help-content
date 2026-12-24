/**
 * R-111, R-112: Rallyroo's help videos, for `npm run record -- --app rello --article <slug>` (the recorder is
 * scripts/record-core.ts). The first three of the sixteen Home Insight ones (prompt 466): none needs a change in a demo.
 *
 * They are filmed from the same local demo as the pictures (shots/rello.shots.ts says how it runs). One person per video:
 * - A-new is Rowan Pell, on their first day: nothing done yet but a photo. Rebuild the demo's database before each take
 *   (demo.sh db --rebuild, then seed): seeding again does not undo what a take saved.
 * - A is Maren Holloway, set up, with homeowners and an agent they sponsor. These two guides are about people who are
 *   already there, so a first-day account has nothing to show. Neither take saves anything.
 *
 * `writes: "local"` lets typed words and saves reach the demo on this Mac, and nothing else.
 *
 * Rallyroo marks no date or time for the masks, so each scene names them (R-115: a seeded date is masked too).
 * The menu and the tabs are found by the setup guide's own `data-guide` marks. `no mark:` is said beside the ones without.
 */
import type { HelpVideoList } from "../scripts/record-core.js";

const LICENSING = "[data-guide='section:profile-licensing']";
/** The box of states: its hint and placeholder go once a state is in, so it is found by its frame. no mark: */
const STATES = `${LICENSING} div.focus-within\\:ring-2 input`;
/** A click here leaves the box of states, which adds the state typed in it, as Enter does. */
const STATES_HINT = `${LICENSING} >> text=States where you originate loans`;

const PROSPECTS = "[data-guide='section:realtor-prospects-list']";
/** The day an agent was added. */
const PROSPECT_ADDED = "[role='row'] > [role='cell']:nth-child(6)";
/** When, in the activity on an agent's record. */
const AGENT_WHEN = "main ul > li > div > span + span";
/** Last opened, in the list of homeowners. */
const LAST_OPENED = "[data-testid='hi-homeowners-table'] td:nth-child(6)";
/** When, in Page activity. */
const ACTIVITY_WHEN = "[data-testid='hi-activity-view'] li > span:last-child";

/** On Today, the line under a name that says why they are on the list. no mark: */
const todayLine = (name: string) => `div:has(> div > a[aria-label='Open lead ${name}']) > p.leading-relaxed`;
/** Every line that ends in the day and time of a call. Celeste's has neither, so theirs is the one the viewer reads. */
const CALL_TIME = "p:has-text('Booked a call on their page')";
const CELESTE = "role=link[name='Open lead Celeste Okonjo']";
/** On a homeowner's record: the day they were added, when each thing happened, and the day of their invite or last visit. */
const RECORD_DATES = ["p:has-text('Lead since')", "p.truncate + p", "text=/^(Last visit|Sent) /"];

export default {
  app: "rello",
  videos: [
    {
      article: "add-your-nmls-and-company",
      scenes: [
        {
          step: 1,
          persona: "newcomer",
          path: "/today",
          mask: [],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:settings']", say: true },
            { click: "[data-guide='tab:settings-my-profile']" },
            { click: "[data-guide='tab:profile-business']" },
          ],
        },
        {
          step: 2,
          persona: "newcomer",
          path: "/settings/my-profile/profile?tab=business",
          mask: [],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // no mark: the license tick. A new account's is already on, and a press would ask to remove the license, so the
            // pointer rests on it.
            { point: "role=checkbox[name=\"Mortgage Loan Officer (MLO)\"]", say: true },
            { waitFor: LICENSING },
            { point: "[data-guide='field:license-company-nmls']", say: true },
            { hold: 0.4, say: true },
          ],
        },
        {
          step: 3,
          persona: "newcomer",
          path: "/settings/my-profile/profile?tab=business",
          mask: [],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // no mark: Mortgage Company
            { type: "Silver Maple Mortgage", into: `${LICENSING} input[placeholder='Big Star Mortgage']`, say: true },
            { type: "9999000103", into: "[data-guide='field:license-company-nmls']" },
            { type: "9999000104", into: "[data-guide='field:license-personal-nmls'] input" },
            { point: `${LICENSING} >> text=Compliance display`, say: true, poster: true },
          ],
        },
        {
          step: 4,
          persona: "newcomer",
          path: "/settings/my-profile/profile?tab=business",
          mask: [],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "UT", into: STATES, say: true },
            { click: STATES_HINT },
            { type: "ID", into: STATES, say: true },
            { click: STATES_HINT },
          ],
        },
        {
          step: 5,
          persona: "newcomer",
          path: "/settings/my-profile/profile?tab=business",
          mask: [],
          writes: "local",
          continues: true,
          actions: [
            { scrollTo: "[data-guide='tab:profile-business']", say: true },
            { click: "role=button[name=\"Save\"]", say: true },
            { waitFor: 'text="Saved"' },
            { point: 'text="Saved"', say: true },
          ],
        },
      ],
    },
    {
      article: "see-the-agents-you-sponsor-and-their-clients",
      scenes: [
        {
          step: 1,
          persona: "owner",
          path: "/today",
          mask: [PROSPECT_ADDED],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:team']", say: true },
            { click: "[data-guide='tab:team-realtor-prospects']" },
            { click: `${PROSPECTS} >> role=tab[name='Converted']`, say: true },
            { waitFor: `${PROSPECTS} >> a[aria-label='View Tess Arrowood']` },
            { point: `${PROSPECTS} >> a[aria-label='View Tess Arrowood']` },
          ],
        },
        {
          step: 2,
          persona: "owner",
          path: "/team?tab=realtor-prospects",
          mask: [PROSPECT_ADDED, AGENT_WHEN],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "Tess", into: `${PROSPECTS} input[placeholder='Search by name or email']`, say: true },
            { waitFor: `${PROSPECTS} >> a[aria-label='View Tess Arrowood']` },
            { click: `${PROSPECTS} >> a[aria-label='View Tess Arrowood']`, say: true },
            { waitFor: "role=heading[name='Tess Arrowood']" },
          ],
        },
        {
          step: 3,
          persona: "owner",
          path: "/leads?tab=home-insight",
          mask: [AGENT_WHEN, LAST_OPENED],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:leads']", say: true },
            { click: "[data-guide='tab:leads-home-insight']" },
            { waitFor: "[data-testid='hi-whose-agent']" },
            { click: "[data-testid='hi-whose-agent']", say: true },
            { waitFor: "[data-testid='hi-homeowners-table'] >> text=Tess Arrowood >> nth=0" },
            { point: "[data-testid='hi-homeowners-table'] th:nth-child(8)", say: true, poster: true },
          ],
        },
      ],
    },
    {
      article: "see-whos-looking-and-what-to-do-next",
      scenes: [
        {
          step: 1,
          persona: "owner",
          path: "/leads?tab=home-insight",
          mask: [LAST_OPENED, CALL_TIME],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            // no mark: Today in the menu (the phone's bar has one too, hidden at this width, so it is found by its role)
            { click: "role=link[name='Today']", say: true },
            { waitFor: "role=region[name=\"Why these five\"]" },
            { point: "role=link[name='Open lead Priya Lindqvist']", say: true },
            { point: "[data-home-insight-reason='LOAN_UPDATED']", say: true },
            { point: "role=region[name=\"Why these five\"]", say: true, poster: true },
          ],
        },
        {
          // The words say to press the name, then to read the line under it. That line is on Today, so the pointer rests on
          // the name and on the line first, and the press comes last.
          step: 2,
          persona: "owner",
          path: "/today",
          mask: [CALL_TIME, ...RECORD_DATES],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: CELESTE, say: true },
            { point: `${todayLine("Celeste Okonjo")} >> nth=0`, say: true },
            { hold: 0.4, say: true },
            { click: CELESTE },
            { waitFor: "text=Lead Story" },
          ],
        },
        {
          step: 3,
          persona: "owner",
          path: "/leads?tab=home-insight",
          mask: [...RECORD_DATES, LAST_OPENED],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:leads']", say: true },
            { click: "[data-guide='tab:leads-home-insight']" },
            { waitFor: "[data-testid='hi-homeowners-table'] >> text=Priya Lindqvist" },
            { point: "[data-testid='hi-homeowners-table'] th:nth-child(6)", say: true },
            { point: "[data-testid='hi-homeowners-table'] th:nth-child(7)", say: true },
          ],
        },
        {
          step: 4,
          persona: "owner",
          path: "/leads?tab=home-insight",
          mask: [LAST_OPENED, ACTIVITY_WHEN],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-testid='hi-view-activity']", say: true },
            { waitFor: "[data-testid='hi-activity-view']" },
            { point: "[data-testid='hi-activity-view'] li >> nth=0", say: true },
          ],
        },
      ],
    },
  ],
} satisfies HelpVideoList;
