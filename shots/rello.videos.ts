/**
 * R-111, R-112: Rallyroo's help videos, for `npm run record -- --app rello --article <slug>` (the recorder is
 * scripts/record-core.ts). The first five of the sixteen Home Insight ones (prompts 466, 483): none needs a change in a demo.
 *
 * They are filmed from the same local demo as the pictures (shots/rello.shots.ts says how it runs). One person per video:
 * - A-new is Rowan Pell, on their first day: nothing done yet but a photo. Rebuild the demo's database before each take
 *   (demo.sh db --rebuild, then seed): seeding again does not undo what a take saved.
 *   Setting booking hours and choosing how homeowners book both start with Start scheduling setup, so each needs a new seed.
 * - A is Maren Holloway, set up, with homeowners and an agent they sponsor. The two guides about agents' clients and about
 *   who is looking are for people who are already there, so a first-day account has nothing to show. Neither take saves anything.
 *
 * `writes: "local"` lets typed words and saves reach the demo on this Mac, and nothing else.
 *
 * A wait takes no picture, so each wait for a result is followed by the pointer going to that result (R-158).
 *
 * Rallyroo marks no date or time for the masks, so each scene names them (R-115: a seeded date is masked too).
 * The menu and the tabs are found by the setup guide's own `data-guide` marks. `no mark:` is said beside the ones without.
 */
import type { HelpVideoList } from "../scripts/record-core.js";

const LICENSING = "[data-guide='section:profile-licensing']";
/** The box of states: its hint and placeholder go once a state is in, so it is found by its frame. no mark: */
const STATES = `${LICENSING} div.focus-within\\:ring-2 input`;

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

/** The week in Calendar, on the way to its Settings tab: its dates, the hours beside it and the line at the present time. */
const WEEK_TIMES = [".rbc-toolbar-label", ".rbc-header", ".rbc-time-gutter", ".rbc-current-time-indicator"];
/**
 * no mark: Calendar in the menu, and its Settings tab. The two booking videos start on that tab, and then press both. Opened
 * from another page, the demo's week never finishes loading (it runs for development, which mounts a page twice).
 */
const CALENDAR = "role=link[name='Calendar']";
const CALENDAR_SETTINGS = "role=tab[name='Settings']";
const START_SETUP = "role=button[name='Start scheduling setup']";

const HOURS_TOP = "[data-guide='section:availability-hours']";
const HOURS_CARD = "[data-testid='scheduling-settings-card']";
const HOURS_STATE = "[data-testid='hours-state']";
const ADD_WINDOW = "button[aria-label='Add availability window']";
/** The Add at the bottom of the window, which saves the hours. The other Add in it is for specialties. */
const ADD_AT_THE_BOTTOM = "[role='dialog'] button[type='submit']";

const SETUP_CARD = "[data-testid='scheduling-setup-card']";
const LINKS_TOP = "[data-guide='section:booking-links-list']";
const TEN_MINUTES = "h4:text-is('10-Minute Call')";
/** Off the picture (R-156): the tabs between the list at the top and the meeting types. No step is about them. */
const LINK_TABS = "[aria-label='Booking-link scope']";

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
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { waitFor: LICENSING },
            { point: "[data-guide='field:license-company-nmls']", say: true },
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
            { press: "Enter" },
            { type: "ID", into: STATES, say: true },
            { press: "Enter" },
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
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { scrollTo: "[data-guide='tab:profile-business']" },
            { click: "role=button[name=\"Save\"]" },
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
          mask: [CALL_TIME, PROSPECT_ADDED],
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
            { point: "role=heading[name='Tess Arrowood']" },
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
            { point: "role=heading[name='Celeste Okonjo']" },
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
    {
      article: "set-your-booking-hours",
      scenes: [
        {
          step: 1,
          persona: "newcomer",
          path: "/calendar?tab=settings",
          mask: WEEK_TIMES,
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: CALENDAR, say: true },
            { click: CALENDAR_SETTINGS },
            { click: "role=link[name=/^Availability/]" },
            { waitFor: START_SETUP },
            { click: START_SETUP, say: true },
            { waitFor: HOURS_STATE },
            { point: "role=button[name='Confirm hours']", say: true },
          ],
        },
        {
          step: 2,
          persona: "newcomer",
          path: "/settings/communication/availability",
          mask: [],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { scrollTo: HOURS_CARD },
            { point: "#sched-tz", say: true },
            { click: "#sched-notice", say: true },
            { click: "role=option[name='1 day']" },
            { point: "#sched-buf-before", say: true },
            { point: "#sched-buf-after" },
            { click: "role=button[name='Save settings']", say: true },
            { waitFor: "text=Scheduling settings saved." },
            { point: "text=Scheduling settings saved." },
          ],
        },
        {
          step: 3,
          persona: "newcomer",
          path: "/settings/communication/availability",
          mask: [],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { scrollTo: HOURS_TOP },
            { click: ADD_WINDOW, say: true },
            { waitFor: "#dow-select" },
            { click: "#dow-select", say: true },
            { click: "role=option[name='Monday']" },
            // The window opens with 09:00 and 17:00 filled in.
            { point: "#start-time" },
            { point: "#end-time" },
            { click: ADD_AT_THE_BOTTOM },
            { waitFor: "button[aria-label='Edit availability 09:00-17:00']" },
            { scrollTo: "h3:text-is('Sunday')" },
            { point: "button[aria-label='Edit availability 09:00-17:00']", poster: true },
            // Each day has an Add of its own, which opens the same window on that day.
            { point: "button[aria-label='Add availability for Tuesday']", say: true },
            { point: "button[aria-label='Add availability for Monday']", say: true },
          ],
        },
        {
          step: 4,
          persona: "newcomer",
          path: "/settings/communication/availability",
          mask: [],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { scrollTo: HOURS_TOP },
            { point: HOURS_STATE, say: true },
            { click: "role=button[name='Confirm hours']", say: true },
            { waitFor: `${HOURS_STATE}:has-text('Hours confirmed')` },
            { point: HOURS_STATE, say: true },
          ],
        },
      ],
    },
    {
      article: "choose-how-homeowners-book-you",
      scenes: [
        {
          step: 1,
          persona: "newcomer",
          path: "/calendar?tab=settings",
          mask: WEEK_TIMES,
          hide: [LINK_TABS],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: CALENDAR, say: true },
            { click: CALENDAR_SETTINGS },
            { click: "role=link[name=/^Booking links/]" },
            { waitFor: START_SETUP },
            { click: START_SETUP, say: true },
            { waitFor: "ul[aria-label='Scheduling setup checklist']" },
            { waitFor: TEN_MINUTES },
            { scrollTo: LINKS_TOP, say: true },
            { point: TEN_MINUTES },
            { scrollTo: SETUP_CARD },
            { point: "li[data-item='hours_confirmed'] p >> nth=0", say: true },
            { hold: 0.4, say: true },
          ],
        },
        {
          step: 2,
          persona: "newcomer",
          path: "/settings/communication/booking-links",
          mask: [],
          hide: [LINK_TABS],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { scrollTo: LINKS_TOP },
            { point: TEN_MINUTES, say: true },
            { click: "button[aria-label='Switch on 10-Minute Call']", say: true },
            { waitFor: "button[aria-label='Make 10-Minute Call your default meeting type']" },
            { point: "button[aria-label='Make 10-Minute Call your default meeting type']" },
          ],
        },
        {
          step: 3,
          persona: "newcomer",
          path: "/settings/communication/booking-links",
          mask: [],
          hide: [LINK_TABS],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: TEN_MINUTES, say: true },
            { hold: 0.4, say: true },
            { click: "button[aria-label='Make 10-Minute Call your default meeting type']", say: true },
            { waitFor: "main >> text=/^Default$/" },
            { point: "main >> text=/^Default$/", say: true, poster: true },
            { scrollTo: SETUP_CARD },
            { point: "button[aria-label='Copy your default scheduling link']", say: true },
          ],
        },
        {
          step: 4,
          persona: "newcomer",
          path: "/settings/communication/booking-links",
          mask: [],
          hide: [LINK_TABS],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "li[data-item='hours'] p >> nth=0", say: true },
            { click: "li[data-item='hours'] a:text-is('Go there')", say: true },
            { waitFor: ADD_WINDOW },
            { point: ADD_WINDOW },
          ],
        },
      ],
    },
  ],
} satisfies HelpVideoList;
