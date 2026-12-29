/**
 * R-111, R-112: Rallyroo's help videos, for `npm run record -- --app rello --article <slug>` (the recorder is
 * scripts/record-core.ts). All sixteen Home Insight ones (prompts 466, 483, 487, 490, 536): two have one value set in the demo
 * before a take, said below.
 *
 * They are filmed from the same local demo as the pictures (shots/rello.shots.ts says how it runs). One person per video:
 * - A-new is Rowan Pell, on their first day: nothing done yet but a photo. Rebuild the demo's database before each take
 *   (demo.sh db --rebuild, then seed): seeding again does not undo what a take saved.
 *   Setting booking hours and choosing how homeowners book both start with Start scheduling setup, so each needs a new seed.
 * - A is Maren Holloway, set up, with homeowners and an agent they sponsor. The two guides about agents' clients and about
 *   who is looking are for people who are already there, so a first-day account has nothing to show. Neither take saves anything.
 * - A-part is Nolan Ashgrove, partway through setup, with a calendar on the list: connect-your-calendar goes on from there.
 * add-your-photo needs Rowan without a photo: seed with --no-photo A-new.
 *
 * Videos 6 to 10 have made-up answers, for what can't happen on this Mac: a picture put into storage, a texted code, a link from
 * an email, a list of calendars from Google. Each has the fields of the app's own answer when the thing works; the lines beside it
 * are Rello's, at 5736ce465. Three things differ in all of them: the recorder answers with status 200 always, a picture lies on the
 * demo's own address and not on the storage's, and ids are made up. The app has saved nothing that was only answered.
 *
 * Videos 11 to 13 are from two demos: The Oven's and Harvest Home's inside Rallyroo, and The Home Scout's at its own address. The three are
 * Maren's; the homeowner in the last one is Priya Lindqvist, the same made-up person in both demos.
 *
 * Videos 14 to 16 (the lines beside them are Rello's, at 13c2e92a4; 16's were read again at 6862b1a7b): sponsor-an-agent and get-started-with-home-insight are Rowan's,
 * each on a new seed, the second with --no-photo A-new. send-your-homeowners-their-pages is Maren's; its one Send is answered here.
 * get-started-with-home-insight is the film about the setup guide, so it alone shows the guide the shot list hides (`unhide`).
 * For add-your-nmls-and-company and get-started-with-home-insight, Rowan's brokerage in the local demo is set to Silver Maple
 * Mortgage before the take, and the license boxes are empty.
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
/** The box under the upload that gives a price per lead. No help states a price. */
const PRICE_BOX = "p:has-text('Free intelligence')";
/** Every line that ends in the day and time of a call. Celeste's has neither, so theirs is the one the viewer reads. */
const CALL_TIME = "p:has-text('Booked a call on their page')";
const CELESTE = "role=link[name='Open lead Celeste Okonjo']";
/** The line with the year at the foot of every signed-in page. The footer's code reads the year from the clock. */
const FOOTER_YEAR = "p:has-text('Rallyroo. All rights reserved.')";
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
/** The top of the menu's way to a person's own profile. */
const PROFILE = "/settings/my-profile/profile";
const PHOTO = "[data-guide='section:profile-photo']";
const CROP = "role=dialog[name='Crop image']";
/** no mark: Zoom, in the crop window. */
const ZOOM = "input[type='range'][aria-label='Zoom level']";
const PHONE = "[data-guide='section:profile-phone']";
/** no mark: the Save at the top of the card with the photo and the phone (the page has another, for the web address). */
const PROFILE_SAVE = `div:has(+ div > ${PHOTO}) button`;
/** no mark: the box under Phone that says where its check stands. */
const PHONE_CHECK = "[aria-label='Verify your phone']";

const BRAND = "/team-settings/brand-tenant/brand";
const LOGO = "[data-guide='section:brand-logo']";
const LOGO_PICTURE = `${LOGO} img[alt='Primary logo preview']`;

const ACCOUNTS = "/settings/my-profile/connected-accounts";
const CALENDARS = "[data-guide='section:calendar-connections']";
const CALENDAR_LIST = "[data-testid='calendar-connection-panel'] fieldset";
/** Pictures put into storage lie here in a film: the app wants a whole address (agents/me/settings/route.ts:52). */
const DEMO = "http://localhost:4390";

/**
 * What Check connection answers for a Google account that gave both permissions: CalendarHealthResult, calendar-health.ts:52,
 * filled in at :495, sent as it is by connected-accounts/[id]/health/route.ts:38. A Google calendar has its owner's address
 * as the id of the main one, and that is the account's address too (calendar-health.ts, the Google branch).
 */
const NOLAN = "nolan.ashgrove@pewterwren.example";
const FAMILY = "family@calendars.example";
const CLIENT_CALLS = "client-calls@calendars.example";
const CALENDAR_HEALTH = {
  status: "ok",
  writeAccess: "verified",
  detail: null,
  // GOOGLE_REQUIRED_SCOPES, calendar-provider.ts
  grantedScopes: ["https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/calendar.readonly"],
  accountEmail: NOLAN,
  // ProviderCalendar, as listGoogleCalendars makes it: a calendar somebody shared to read only can't take bookings.
  calendars: [
    { id: NOLAN, name: "Nolan Ashgrove", primary: true, canWrite: true, shared: false },
    { id: CLIENT_CALLS, name: "Client calls", primary: false, canWrite: true, shared: false },
    { id: FAMILY, name: "Family", primary: false, canWrite: true, shared: false },
    { id: "office-closings@calendars.example", name: "Office closings", primary: false, canWrite: false, shared: true },
  ],
  checkedAt: "2026-12-22T17:00:00.000Z",
};

/** The Oven's card on Apps, and Service Providers in its menu, which is a rail of icons until the pointer is on it. no mark: the second */
const OVEN_CARD = "[data-guide='section:apps-the-oven']";
const OVEN_PROS = "a[href='/apps/the-oven/service-providers'] >> visible=true";

/** Harvest Home's upload screen as Upload borrowers opens it, with the way back on this Mac. */
const UPLOAD = `/apps/harvest-home/dashboard?uploadType=past_client&returnTo=${encodeURIComponent("http://localhost:4390/leads?tab=home-insight")}`;
/** Execute, with the number of rows that are ticked. */
const EXECUTE = "role=button[name=/^Execute \\d+ actions?$/]";

/** Priya Lindqvist, who asked for a call: their Status on Home Insight, and that request in Page activity. */
const PRIYA_STATUS = "[data-testid='hi-homeowners-table'] tr:has-text('Priya Lindqvist') td:nth-child(7)";
const PRIYA_BOOKED = "[data-testid='hi-activity-view'] li:has-text('Priya Lindqvist'):has-text('Booked a call with you') >> nth=0";
/** The question on Priya's own page that has the button. */
const HUB_TALK = "button[aria-expanded]:has-text('Want to talk something through with Maren?')";

const TEN_MINUTES = "h4:text-is('10-Minute Call')";
/** Off the picture (R-156): the tabs between the list at the top and the meeting types. No step is about them. */
const LINK_TABS = "[aria-label='Which booking links to show']";

/** The made-up agent of the pictures, whom Rowan adds and sponsors. */
const HARRIET = `${PROSPECTS} >> a[aria-label='View Harriet Bloomfield']`;
/** The line above an agent's record after Sponsor (ConvertedNotice.tsx:109). */
const NOW_SPONSORED = "[role='status']:has-text('Harriet Bloomfield is now sponsored. We sent them')";

/** Invites: the day an invite went, on each row, as in the picture of this screen. */
const INVITED_WHEN = "[data-testid='hi-invite-row'] > span:nth-child(2)[style*='foreground']";
/** A person's row in Invites, found by their button, which says Send or Resend before the name. */
const inviteRow = (name: string) => `[data-testid='hi-invite-row']:has(button[aria-label$=': ${name}'])`;
/** What Page says on that row. */
const invitePage = (name: string) => `${inviteRow(name)} > span:nth-child(3) > span`;

/** The setup guide, as the shot list's `hide` has it: only the video about it shows it. */
const GUIDE = "aside[aria-label='Setup guide']";
/** The name of the step the guide is at. */
const GUIDE_AT = `${GUIDE} h3`;
/** A step in the guide's own list. */
const guideStep = (title: string) => `${GUIDE} li button:has-text('${title}')`;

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
          mask: [FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [CALL_TIME, PROSPECT_ADDED, FOOTER_YEAR],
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
          mask: [PROSPECT_ADDED, AGENT_WHEN, FOOTER_YEAR],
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
          mask: [AGENT_WHEN, LAST_OPENED, FOOTER_YEAR],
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
          mask: [LAST_OPENED, CALL_TIME, FOOTER_YEAR],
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
          mask: [CALL_TIME, ...RECORD_DATES, FOOTER_YEAR],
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
          mask: [...RECORD_DATES, LAST_OPENED, FOOTER_YEAR],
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
          mask: [LAST_OPENED, ACTIVITY_WHEN, FOOTER_YEAR],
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
          mask: [...WEEK_TIMES, FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [...WEEK_TIMES, FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
          mask: [FOOTER_YEAR],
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
    {
      article: "add-your-photo",
      scenes: [
        {
          step: 1,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:settings']", say: true },
            { click: "[data-guide='tab:settings-my-profile']" },
            { click: "[data-guide='tab:profile-profile']" },
            { point: `${PHOTO} >> text=/^Profile Photo$/`, say: true },
          ],
        },
        {
          step: 2,
          persona: "newcomer",
          path: PROFILE,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // no mark: the box, which is a button by its role
            { upload: "shots/fixtures/demo-rowan-photo.jpg", into: `${PHOTO} [role='button']`, say: true },
            { waitFor: CROP },
          ],
        },
        {
          // Zoom goes up and back down: the words say bigger or smaller, and what is then saved is the photo as it was picked,
          // so the made-up picture is that same file.
          step: 3,
          persona: "newcomer",
          path: PROFILE,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          answers: [
            // uploads/presign/route.ts:80. The page reads uploadUrl and publicUrl (ImageUploadField.tsx:167).
            {
              method: "POST",
              path: "/api/uploads/presign",
              times: 1,
              body: {
                uploadUrl: `${DEMO}/api/made-up/rowan-photo-upload.jpg`,
                key: "avatars/made-up/rowan-photo.jpg",
                publicUrl: `${DEMO}/api/made-up/rowan-photo.jpg`,
                receipt: "made-up",
              },
            },
            // The storage's own answer has no body, and the page only looks whether it went well (ImageUploadField.tsx:170-178).
            { method: "PUT", path: "/api/made-up/rowan-photo-upload.jpg", times: 1, body: {} },
            { method: "GET", path: "/api/made-up/rowan-photo.jpg", times: 1, file: "shots/fixtures/demo-rowan-photo.jpg" },
          ],
          shown: `${PHOTO} img[alt='Profile Photo']`,
          actions: [
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { point: "[data-testid='cropper']", say: true },
            { slide: ZOOM, to: 1.5, say: true },
            { slide: ZOOM, to: 1 },
            { click: `${CROP} >> role=button[name='Save']`, say: true },
            { waitFor: `${PHOTO} img[alt='Profile Photo']` },
            { point: `${PHOTO} img[alt='Profile Photo']`, poster: true },
          ],
        },
      ],
    },
    {
      article: "add-your-logo",
      scenes: [
        {
          step: 1,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:team-settings']", say: true },
            // no mark: Brand & Tenant
            { click: "role=tab[name='Brand & Tenant']" },
            { click: "[data-guide='tab:team-settings-brand']" },
            { waitFor: "text=Upload primary logo" },
            { hold: 0.4, say: true },
          ],
        },
        {
          step: 2,
          persona: "newcomer",
          path: BRAND,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "role=tab[name='Brand Identity']", say: true },
            { upload: "shots/fixtures/demo-silver-maple-logo.png", into: "text=Upload primary logo", say: true },
            { waitFor: LOGO_PICTURE },
            { point: `${LOGO} label:text-is('Replace')`, say: true },
          ],
        },
        {
          // The picture goes to the storage when Save changes is pressed, not when it is picked, so the answers are here.
          step: 3,
          persona: "newcomer",
          path: BRAND,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          answers: [
            // TeamUploadAssetResponse, branding/upload-asset/route.ts:22, sent at :94. The save after it is the demo's own.
            {
              method: "POST",
              path: "/api/team/brand-whitelabel/branding/upload-asset",
              times: 1,
              body: { url: `${DEMO}/api/made-up/silver-maple-logo.png`, key: "branding/made-up/silver-maple-logo.png", assetType: "logo" },
            },
            { method: "GET", path: "/api/made-up/silver-maple-logo.png", times: 1, file: "shots/fixtures/demo-silver-maple-logo.png" },
          ],
          // The button says Saved for 2 seconds (brand-identity-section.tsx:217), so nothing moves after the press: the picture of
          // the press itself has it, with the pointer on it, or the take fails.
          shown: "role=button[name='Saved']",
          actions: [
            { hold: 0.4, say: true },
            { point: LOGO_PICTURE, say: true },
            // Not pressed. It is there only until the logo is saved.
            { point: `${LOGO} button:text-is('Cancel')`, say: true },
            { click: "role=button[name='Save changes']", say: true },
            { hold: 0.4, say: true, poster: true },
          ],
        },
      ],
    },
    {
      article: "get-texts-when-a-homeowner-books",
      scenes: [
        {
          step: 1,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:settings']", say: true },
            { click: "[data-guide='tab:settings-my-profile']" },
            { click: "[data-guide='tab:profile-profile']" },
            { point: PHONE_CHECK, say: true },
            { type: "8015550104", into: `${PHONE} input[aria-label='Phone']`, say: true },
            { click: PROFILE_SAVE },
            { waitFor: `${PHONE_CHECK} >> role=button[name='Send code']` },
            { point: `${PHONE_CHECK} >> text=/^\\s*Not verified yet/` },
          ],
        },
        {
          step: 2,
          persona: "newcomer",
          path: PROFILE,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          answers: [
            // PhoneVerifyStartData, settings/phone/verify/start/route.ts:9, sent at :83 in the envelope of api-envelope.ts:62.
            {
              method: "POST",
              path: "/api/settings/phone/verify/start",
              times: 1,
              body: { success: true, data: { status: "sent", phoneE164: "+18015550104", expiresAt: "2026-12-22T17:10:00.000Z", ttlSeconds: 600, notice: null } },
            },
          ],
          shown: "#phone-verify-code",
          actions: [
            { hold: 0.4, say: true },
            { click: `${PHONE_CHECK} >> role=button[name='Send code']`, say: true },
            { waitFor: "#phone-verify-code" },
            { point: `${PHONE_CHECK} [role='status']`, say: true },
            { hold: 0.4, say: true },
          ],
        },
        {
          step: 3,
          persona: "newcomer",
          path: PROFILE,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          answers: [
            // PhoneVerifyConfirmData, settings/phone/verify/confirm/route.ts:14, sent at :50.
            {
              method: "POST",
              path: "/api/settings/phone/verify/confirm",
              times: 1,
              body: { success: true, data: { phoneE164: "+18015550104", verifiedAt: "2026-12-22T17:01:00.000Z" } },
            },
          ],
          shown: `${PHONE_CHECK} >> text=/^\\s*Verified\\s*$/`,
          actions: [
            { hold: 0.4, say: true },
            { type: "4821", into: "#phone-verify-code", say: true },
            { click: `${PHONE_CHECK} >> role=button[name='Verify']` },
            { waitFor: `${PHONE_CHECK} >> text=/^\\s*Verified\\s*$/` },
            { point: `${PHONE_CHECK} >> text=/^\\s*Verified\\s*$/`, say: true, poster: true },
          ],
        },
      ],
    },
    {
      article: "sign-in-with-an-email-link",
      scenes: [
        {
          step: 1,
          persona: "nobody",
          path: "/login",
          mask: [],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { type: "rowan.pell@silvermaple.example", into: "#email", say: true },
            { click: "role=button[name='Send magic link']", say: true },
            { waitFor: "role=heading[name='Check your email']" },
            { point: "role=heading[name='Check your email']" },
          ],
        },
        {
          // The mail app isn't shown (R-131): the pointer rests on the page's own words.
          step: 2,
          persona: "nobody",
          path: "/login/check-email",
          mask: [],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "role=heading[name='Check your email']", say: true },
            { hold: 0.4, say: true },
          ],
        },
        {
          // The same person, with the sign-in the real answer would have set as a cookie, so the page goes on to their own dashboard
          // as it says. It stays for a second and a half (login/verify/page.tsx:52): the first picture has it, and both captions
          // start on that picture. The first wait fails the scene if the page had gone on by then.
          step: 3,
          persona: "newcomer",
          path: "/login/verify?token=made-up",
          mask: [FOOTER_YEAR],
          writes: "local",
          answers: [
            // auth/verify/route.ts:52, with the account as magic-link.ts:239-261 gives it.
            {
              method: "POST",
              path: "/api/auth/verify",
              times: 1,
              body: {
                success: true,
                user: {
                  id: "made-up-user",
                  email: "rowan.pell@silvermaple.example",
                  firstName: "Rowan",
                  lastName: "Pell",
                  role: "MLO_OWNER",
                  tenant: { id: "made-up-account", name: "Silver Maple Mortgage", type: "mlo", slug: "" },
                },
              },
            },
          ],
          shown: 'text="MLO Command Center" >> visible=true',
          actions: [
            { waitFor: "role=heading[name=\"You're signed in!\"]" },
            { hold: 0.4, say: true, poster: true },
            { hold: 0.4, say: true },
            // The dashboard's cards load one by one, and no picture is taken of a page that is still changing: their last words.
            { waitFor: "text=/\\d+ of \\d+ done/" },
            { waitFor: "text=No favorable rate movement this week" },
            { waitFor: "text=No scored leads yet." },
            { waitFor: "text=No past clients yet." },
            { waitFor: "text=No agent data available" },
            { point: 'text="MLO Command Center" >> visible=true' },
            { hold: 2 },
          ],
        },
      ],
    },
    {
      article: "connect-your-calendar",
      scenes: [
        {
          step: 1,
          persona: "partway",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:settings']", say: true },
            { click: "[data-guide='tab:settings-my-profile']" },
            { click: "[data-guide='tab:my-profile-connected-accounts']" },
            { waitFor: `${CALENDARS} >> text=Primary Calendar` },
            { scrollTo: CALENDARS },
            { point: "h3:text-is('Calendar Sync')", say: true },
          ],
        },
        {
          // Google's and Microsoft's own pages aren't shown (R-131): the pointer rests on + Outlook, the kind that isn't listed.
          step: 2,
          persona: "partway",
          path: ACCOUNTS,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: `${CALENDARS} >> text=Primary Calendar`, say: true },
            { hold: 0.4, say: true },
            { point: "role=button[name='+ Outlook']", say: true },
            { hold: 0.4, say: true },
          ],
        },
        {
          step: 3,
          persona: "partway",
          path: ACCOUNTS,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          answers: [{ method: "POST", path: "/api/connected-accounts/helpdemo_calendar_part/health", times: 1, body: CALENDAR_HEALTH }],
          shown: CALENDAR_LIST,
          actions: [
            { hold: 0.4, say: true },
            { click: "role=button[name='Check connection']", say: true },
            { waitFor: CALENDAR_LIST },
            { point: "[data-testid='calendar-health']:has-text('Working')", say: true },
            { point: `${CALENDAR_LIST} >> text=/^Your calendars$/` },
          ],
        },
        {
          step: 4,
          persona: "partway",
          path: ACCOUNTS,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          answers: [
            // connected-accounts/[id]/calendars/route.ts:133: what was chosen, and the check it made first. The page's own list has
            // the main calendar on it from the start, then each one in the order it was ticked.
            {
              method: "PUT",
              path: "/api/connected-accounts/helpdemo_calendar_part/calendars",
              times: 1,
              body: { conflictCalendarIds: [NOLAN, CLIENT_CALLS, FAMILY], writeCalendarId: CLIENT_CALLS, health: CALENDAR_HEALTH },
            },
          ],
          shown: 'text="Calendar choices saved."',
          actions: [
            { hold: 0.4, say: true },
            { click: "input[aria-label='Client calls blocks my time']", say: true },
            { click: "input[aria-label='Family blocks my time']" },
            { click: "input[aria-label='New bookings go to Client calls']", say: true, poster: true },
            { click: "role=button[name='Save calendar choices']", say: true },
            { waitFor: 'text="Calendar choices saved."' },
            { point: 'text="Calendar choices saved."' },
          ],
        },
      ],
    },
    {
      // Two demos: Rallyroo's, and The Oven's inside it (scripts/help-demo in The Oven's repository, `demo.sh pros`).
      article: "add-your-trusted-pros",
      scenes: [
        {
          step: 1,
          persona: "owner",
          demo: "the-oven",
          path: "/today",
          mask: [CALL_TIME, FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:apps']", say: true },
            { waitFor: OVEN_CARD },
            { click: OVEN_CARD, say: true },
            { waitFor: OVEN_PROS },
            { click: OVEN_PROS, say: true },
            { waitFor: "text=Bramblequill Plumbing" },
            { point: "role=heading[name='Service Providers']" },
          ],
        },
        {
          step: 2,
          persona: "owner",
          demo: "the-oven",
          path: "/apps/the-oven/service-providers",
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "button[aria-label='Add a service provider']", say: true },
            { waitFor: "#sp-name" },
            { point: "role=heading[name='Add service provider']", say: true },
          ],
        },
        {
          step: 3,
          persona: "owner",
          demo: "the-oven",
          path: "/apps/the-oven/service-providers",
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { type: "Marrowgate Landscaping", into: "#sp-name", say: true },
            { click: "#sp-category", say: true },
            { click: "role=option[name='Landscaper']" },
            { type: "(801) 555-0165", into: "#sp-phone", say: true },
            { type: "https://marrowgate.example", into: "#sp-website", say: true },
            { type: "Yard clean-ups, sprinklers and trees.", into: "#sp-description" },
          ],
        },
        {
          step: 4,
          persona: "owner",
          demo: "the-oven",
          path: "/apps/the-oven/service-providers",
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[role='dialog'] button[type='submit']", say: true },
            { waitFor: "role=heading[name='Marrowgate Landscaping']" },
            { point: "role=heading[name='Marrowgate Landscaping']", say: true, poster: true },
            { point: "button[aria-label='Add a service provider']", say: true },
          ],
        },
      ],
    },
    {
      // Two demos: Rallyroo's, and Harvest Home's inside it. The file is Harvest Home's own made-up list (scripts/help-demo/borrowers.ts
      // there), the same 30 people Rallyroo's demo counts as Maren's borrowers. The upload and its plan are real. Execute is answered here,
      // and the rows a finished import leaves are then written for that same upload, by the demo's own finishedSql, when step 5 is kept.
      article: "upload-your-past-borrowers",
      scenes: [
        {
          step: 1,
          persona: "owner",
          demo: "harvest-home",
          path: "/today",
          mask: [CALL_TIME, LAST_OPENED, PRICE_BOX, FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:leads']", say: true },
            { click: "[data-guide='tab:leads-home-insight']" },
            { waitFor: "[data-testid='hi-homeowners-table']" },
            { click: "[data-testid='hi-upload-link']", say: true },
            { waitFor: "#batch-relationship" },
            { point: "role=heading[name='Upload Your Leads']", say: true },
          ],
        },
        {
          // The same screen, opened with the way back to this Mac: the button in Rallyroo gives it the live address.
          step: 2,
          persona: "owner",
          demo: "harvest-home",
          path: UPLOAD,
          mask: [PRICE_BOX, FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { point: "button[aria-label='Past Client Book']", say: true },
            { hold: 0.4, say: true },
            { point: "#batch-relationship", say: true },
          ],
        },
        {
          step: 3,
          persona: "owner",
          demo: "harvest-home",
          path: UPLOAD,
          mask: [PRICE_BOX, FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { upload: "shots/fixtures/past-borrowers.csv", into: "label:has(input[type='file'])", say: true },
            { waitFor: EXECUTE },
            { point: "role=heading[name='Execution Plan']" },
          ],
        },
        {
          step: 4,
          persona: "owner",
          demo: "harvest-home",
          path: UPLOAD,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='action-target-monitor_signals']", say: true },
            { hold: 0.4, say: true },
            { point: "[data-testid='action-target-skip_trace']", say: true },
            { point: "text=/^Up to \\$/", say: true, poster: true },
            // The paid look-up. The row under it follows it, and goes off with it.
            { click: "[data-testid='action-target-skip_trace']", say: true },
            { point: "[data-testid='action-target-monitor_signals']", say: true },
            { hold: 0.4, say: true },
          ],
        },
        {
          step: 5,
          persona: "owner",
          demo: "harvest-home",
          path: UPLOAD,
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          answers: [
            // byol/commit/route.ts:354. The app's own has the upload's id, which is new in every take; the page doesn't read it.
            {
              method: "POST",
              path: "/apps/harvest-home/api/byol/commit",
              times: 1,
              body: { ok: true, queued: true, batchId: "made-up-upload", leadCount: 30, message: "Commit queued. Progress populates as leads are created." },
            },
          ],
          shown: "role=heading[name='Working on your leads']",
          actions: [
            { hold: 0.4, say: true },
            { point: EXECUTE, say: true },
            { hold: 0.4, say: true },
            { click: EXECUTE },
            { waitFor: "text=/^Committing 0 of 30 leads/" },
            { point: "role=heading[name='Working on your leads']", say: true },
            { point: "role=button[name=/^Close — keeps running/]", say: true },
          ],
        },
        {
          step: 6,
          persona: "owner",
          demo: "harvest-home",
          path: UPLOAD,
          mask: [LAST_OPENED, FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { waitFor: "role=heading[name='Import complete']" },
            { point: "role=heading[name='Import complete']" },
            { click: "role=link[name='Back to Rallyroo']", say: true },
            { waitFor: "[data-testid='hi-homeowners-table']" },
            { point: "[data-guide='tab:leads-home-insight']", say: true },
          ],
        },
      ],
    },
    {
      // Two demos: Rallyroo's, and The Home Scout's own (its page, its address and Priya are in shots/rello.home-scout.shots.ts).
      // Maren's one meeting type is switched off through the app before a take, so that the first step can switch it on.
      article: "see-what-happens-when-a-homeowner-books-you",
      scenes: [
        {
          step: 1,
          persona: "owner",
          demo: "rello",
          path: "/calendar?tab=settings",
          mask: [...WEEK_TIMES, FOOTER_YEAR],
          hide: [LINK_TABS],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: CALENDAR, say: true },
            { click: CALENDAR_SETTINGS },
            { click: "role=link[name=/^Booking links/]" },
            { waitFor: "button[aria-label='Switch on Intro call']" },
            { click: "button[aria-label='Switch on Intro call']", say: true },
            { waitFor: "button[aria-label='Disable Intro call']" },
            { point: "h4:text-is('Intro call')" },
            { hold: 0.4, say: true },
          ],
        },
        {
          // The homeowner's own page, as the KA allowed (R-154). Home Scout would pass the request on to Rallyroo, so it is answered here.
          step: 2,
          persona: "homeowner",
          demo: "home-scout",
          path: "/demo-mlo/home",
          // The day of the home's value, in three places.
          mask: ["[data-hub-value-as-of]"],
          writes: "local",
          // The-Home-Scout d3da3d81, api/homeowner-hub/book-a-call/route.ts:129.
          answers: [{ method: "POST", path: "/api/homeowner-hub/book-a-call", times: 1, body: { outcome: "sent" } }],
          shown: "[data-hub-booking-done]",
          actions: [
            { waitFor: "section[aria-label='Your home at a glance']" },
            { hold: 0.4, say: true },
            { click: HUB_TALK, say: true },
            { click: "role=button[name='Book a call with Maren']" },
            { waitFor: "[data-hub-booking-done]" },
            { point: "[data-hub-booking-done] h2", say: true, poster: true },
          ],
        },
        {
          // The demo's bell has no such alert, so the pointer is on Status while the words speak of alerts.
          step: 3,
          persona: "owner",
          demo: "rello",
          path: "/leads?tab=home-insight",
          mask: [LAST_OPENED, FOOTER_YEAR],
          writes: "local",
          actions: [
            { waitFor: PRIYA_STATUS },
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { point: "[data-testid='hi-homeowners-table'] th:nth-child(7)", say: true },
            { point: PRIYA_STATUS, say: true },
          ],
        },
        {
          step: 4,
          persona: "owner",
          demo: "rello",
          path: "/leads?tab=home-insight",
          mask: [LAST_OPENED, ACTIVITY_WHEN, ...RECORD_DATES, FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-testid='hi-view-activity']", say: true },
            { waitFor: PRIYA_BOOKED },
            { point: `${PRIYA_BOOKED} >> text=Booked a call with you`, say: true },
            { click: `${PRIYA_BOOKED} >> a` },
            { waitFor: "text=Lead Story" },
            { point: "a[href^='tel:']:has-text('555-0110') >> nth=0", say: true },
          ],
        },
      ],
    },
    {
      // Rowan's list is empty at the start. The agent they add is the pictures' made-up one. The record's address is new in every take, so
      // each step goes on from the page before it.
      article: "sponsor-an-agent",
      scenes: [
        {
          step: 1,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:team']", say: true },
            { click: "[data-guide='tab:team-realtor-prospects']" },
            // RealtorProspectsContent.tsx:178
            { waitFor: "button[aria-label='Add Realtor Prospect']" },
            { click: "button[aria-label='Add Realtor Prospect']", say: true },
            { waitFor: "#firstName" },
          ],
        },
        {
          step: 2,
          persona: "newcomer",
          path: "/realtor-prospects/new",
          mask: [AGENT_WHEN, FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // no mark: the form's fields, by their ids (NewRealtorProspectForm.tsx:395-535)
            { type: "Harriet", into: "#firstName", say: true },
            { type: "Bloomfield", into: "#lastName" },
            { type: "harriet@copperfinch.example", into: "#email" },
            { type: "0000108-SA00", into: "#licenseNumber", say: true },
            // The state is the browser's own list, which takes the letters as they are typed.
            { type: "UT", into: "#licenseState" },
            { type: "Copper Finch Realty", into: "#brokerage" },
            { point: "main form button[type='submit']", say: true },
            { click: "main form button[type='submit']", say: true },
            { waitFor: "role=heading[name='Harriet Bloomfield']" },
            { point: "role=heading[name='Harriet Bloomfield']", say: true },
          ],
        },
        {
          step: 3,
          persona: "newcomer",
          path: "/team?tab=realtor-prospects",
          mask: [PROSPECT_ADDED, AGENT_WHEN, FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            // ConvertButton.tsx:191
            { click: "button[aria-label='Sponsor Harriet Bloomfield']", say: true },
            { waitFor: NOW_SPONSORED },
            { point: NOW_SPONSORED, say: true, poster: true },
            { click: "[data-guide='nav:team']", say: true },
            { click: "[data-guide='tab:team-realtor-prospects']" },
            { click: `${PROSPECTS} >> role=tab[name='Converted']` },
            { waitFor: HARRIET },
            { type: "Harriet", into: `${PROSPECTS} input[placeholder='Search by name or email']`, say: true },
            { waitFor: HARRIET },
            { point: HARRIET },
          ],
        },
        {
          // The email itself isn't shown (R-131): the pointer rests on the address it goes to, on their record.
          step: 4,
          persona: "newcomer",
          path: "/team?tab=realtor-prospects",
          mask: [PROSPECT_ADDED, AGENT_WHEN, FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: HARRIET },
            { waitFor: "role=heading[name='Harriet Bloomfield']" },
            { point: "main header >> text=harriet@copperfinch.example", say: true },
            { hold: 0.4, say: true },
          ],
        },
      ],
    },
    {
      // Maren's homeowners. One search finds five people: one not invited, some invited, two signed in (Priya Lindqvist and
      // Yvette Collingwood). It stays as it is after Send: a new search reads the list again, and the answer below was never saved.
      article: "send-your-homeowners-their-pages",
      scenes: [
        {
          step: 1,
          persona: "owner",
          path: "/today",
          mask: [CALL_TIME, LAST_OPENED, INVITED_WHEN, FOOTER_YEAR],
          writes: "local",
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:leads']", say: true },
            { click: "[data-guide='tab:leads-home-insight']" },
            { waitFor: "[data-testid='hi-homeowners-table']" },
            { click: "[data-testid='hi-send-invites']", say: true },
            { waitFor: "[data-testid='hi-invite-row'] >> nth=0" },
            { point: "[data-guide='tab:leads-home-insight-invites']", say: true },
          ],
        },
        {
          step: 2,
          persona: "owner",
          path: "/leads?tab=home-insight",
          mask: [INVITED_WHEN, FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: "[data-testid='hi-invite-row'] >> nth=0", say: true },
            { type: "lin", into: "[data-testid='hi-invites-search']", say: true },
            { waitFor: "text=5 homeowners match. 1 not invited yet." },
            { point: `${inviteRow("Ottoline Greer")} a`, say: true },
            // Show more is there above 50 rows only (InvitesView.tsx), so the pointer rests under the names.
            { point: "text=5 homeowners match. 1 not invited yet.", say: true },
            { point: invitePage("Priya Lindqvist"), say: true, poster: true },
          ],
        },
        {
          // Sent to nobody: the demo has no Home Scout to make the link, so the answer is made up.
          step: 3,
          persona: "owner",
          path: "/leads?tab=home-insight",
          mask: [INVITED_WHEN, FOOTER_YEAR],
          writes: "local",
          continues: true,
          answers: [
            // SendHubLinkResponse, leads/[id]/send-hub-link/route.ts, filled in as issue-magic-link.ts returns it for a first invite.
            {
              method: "POST",
              path: "/api/leads/helpdemo_a_29/send-hub-link",
              times: 1,
              body: { success: true, data: { ok: true, magicLinkSent: true, alreadyInvited: false, invitedAt: "2026-12-22T17:00:00.000Z" } },
            },
          ],
          shown: `${inviteRow("Ottoline Greer")} >> button:text-is('Sent')`,
          actions: [
            { hold: 0.4, say: true },
            { click: "button[aria-label='Send: Ottoline Greer']", say: true },
            { waitFor: `${inviteRow("Ottoline Greer")} >> button:text-is('Sent')` },
            { point: `${inviteRow("Ottoline Greer")} >> button:text-is('Sent')`, say: true },
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { point: invitePage("Priya Lindqvist"), say: true },
          ],
        },
        {
          // Resend isn't pressed: this is a few days later, and the pointer shows where it is.
          step: 4,
          persona: "owner",
          path: "/leads?tab=home-insight",
          mask: [INVITED_WHEN, FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { point: invitePage("Priya Lindqvist"), say: true },
            { point: invitePage("Rosalind Achterberg"), say: true },
            { point: "button[aria-label='Resend: Rosalind Achterberg']" },
          ],
        },
      ],
    },
    {
      // The section "Steps" only (R-154). Steps 2 to 5 start on a new page, where the guide is at the step it was left at;
      // in 3 and 4 the step is opened by its name in the guide's list, which is the step's own title. From step 5 on the guide is small.
      // When a save has ended, the guide reads its steps again and ticks the step by itself; it stays on that step until another is
      // opened. Each tick is waited for.
      article: "get-started-with-home-insight",
      section: "steps",
      unhide: [GUIDE, ".sg-pill"],
      scenes: [
        {
          step: 1,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          actions: [
            { waitFor: GUIDE },
            { hold: 0.4, say: true },
            // no mark: Setup guide in the menu (DashboardLayoutClient.tsx:487)
            { click: "role=button[name='Setup guide']", say: true },
            { click: `${GUIDE} >> role=button[name='Get set up']`, say: true },
            { waitFor: `${GUIDE_AT}:has-text('Add your NMLS and company')` },
            { point: GUIDE_AT, say: true, poster: true },
            { click: `${GUIDE} >> role=button[name='Take me there']`, say: true },
            { click: "[data-guide='nav:settings']", say: true },
            { click: "[data-guide='tab:profile-business']" },
            { waitFor: `${LICENSING}[data-setup-guide-active='fill']` },
            { point: "[data-guide='field:license-personal-nmls'] input" },
          ],
        },
        {
          step: 2,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          actions: [
            { waitFor: `${GUIDE_AT}:has-text('Add your NMLS and company')` },
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:settings']", say: true },
            { click: "[data-guide='tab:profile-business']" },
            { waitFor: LICENSING },
            // Already ticked. A press would ask to remove the license, so the pointer rests on it.
            { point: "role=checkbox[name=\"Mortgage Loan Officer (MLO)\"]", say: true },
            { type: "9999000104", into: "[data-guide='field:license-personal-nmls'] input", say: true },
            { type: "Silver Maple Mortgage", into: `${LICENSING} input[placeholder='Big Star Mortgage']` },
            { type: "9999000103", into: "[data-guide='field:license-company-nmls']" },
            { scrollTo: "[data-guide='tab:profile-business']" },
            { click: "role=button[name=\"Save\"]" },
            { waitFor: 'text="Saved"' },
            { point: 'text="Saved"' },
            { waitFor: `${guideStep("Add your NMLS and company")}[data-status='done']` },
            { point: guideStep("Add your NMLS and company"), say: true },
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
          ],
        },
        {
          step: 3,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          answers: [
            // uploads/presign/route.ts:80. The page reads uploadUrl and publicUrl (ImageUploadField.tsx:167).
            {
              method: "POST",
              path: "/api/uploads/presign",
              times: 1,
              body: {
                uploadUrl: `${DEMO}/api/made-up/rowan-photo-upload.jpg`,
                key: "avatars/made-up/rowan-photo.jpg",
                publicUrl: `${DEMO}/api/made-up/rowan-photo.jpg`,
                receipt: "made-up",
              },
            },
            // The storage's own answer has no body, and the page only looks whether it went well (ImageUploadField.tsx:170-178).
            { method: "PUT", path: "/api/made-up/rowan-photo-upload.jpg", times: 1, body: {} },
            { method: "GET", path: "/api/made-up/rowan-photo.jpg", times: 1, file: "shots/fixtures/demo-rowan-photo.jpg" },
          ],
          shown: `${PHOTO} img[alt='Profile Photo']`,
          actions: [
            { waitFor: guideStep("Add your photo") },
            { click: guideStep("Add your photo"), say: true },
            { click: "[data-guide='nav:settings']", say: true },
            { waitFor: PHOTO },
            { point: "[data-guide='tab:profile-profile']", say: true },
            { upload: "shots/fixtures/demo-rowan-photo.jpg", into: `${PHOTO} [role='button']`, say: true },
            { waitFor: CROP },
            { point: "[data-testid='cropper']" },
            { click: `${CROP} >> role=button[name='Save']`, say: true },
            { waitFor: `${PHOTO} img[alt='Profile Photo']` },
            { point: `${PHOTO} img[alt='Profile Photo']` },
            { waitFor: `${guideStep("Add your photo")}[data-status='done']` },
            { point: guideStep("Add your photo") },
          ],
        },
        {
          step: 4,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          answers: [
            // TeamUploadAssetResponse, branding/upload-asset/route.ts:22, sent at :94. The save after it is the demo's own.
            {
              method: "POST",
              path: "/api/team/brand-whitelabel/branding/upload-asset",
              times: 1,
              body: { url: `${DEMO}/api/made-up/silver-maple-logo.png`, key: "branding/made-up/silver-maple-logo.png", assetType: "logo" },
            },
            { method: "GET", path: "/api/made-up/silver-maple-logo.png", times: 1, file: "shots/fixtures/demo-silver-maple-logo.png" },
          ],
          shown: LOGO_PICTURE,
          actions: [
            { waitFor: guideStep("Add your logo") },
            { click: guideStep("Add your logo"), say: true },
            { point: "[data-guide='nav:team-settings']" },
            { hold: 0.6 },
            { click: "[data-guide='nav:team-settings']", say: true },
            { click: "role=tab[name='Brand & Tenant']" },
            { click: "[data-guide='tab:team-settings-brand']" },
            { waitFor: "text=Upload primary logo" },
            { upload: "shots/fixtures/demo-silver-maple-logo.png", into: "text=Upload primary logo", say: true },
            { waitFor: LOGO_PICTURE },
            { click: "role=button[name='Save changes']" },
            { hold: 0.4, say: true },
            { waitFor: `${guideStep("Add your logo")}[data-status='done']` },
            { point: guideStep("Add your logo") },
            { hold: 0.4 },
          ],
        },
        {
          // Both answers about the phone are made up and nothing of them is saved, so the guide's own list couldn't tick this step: the
          // guide is made small first, with its own Minimize.
          step: 5,
          persona: "newcomer",
          path: "/today",
          mask: [FOOTER_YEAR],
          writes: "local",
          answers: [
            // PhoneVerifyStartData, settings/phone/verify/start/route.ts:9, sent at :83 in the envelope of api-envelope.ts:62.
            {
              method: "POST",
              path: "/api/settings/phone/verify/start",
              times: 1,
              body: { success: true, data: { status: "sent", phoneE164: "+18015550104", expiresAt: "2026-12-22T17:10:00.000Z", ttlSeconds: 600, notice: null } },
            },
            // PhoneVerifyConfirmData, settings/phone/verify/confirm/route.ts:14, sent at :50.
            {
              method: "POST",
              path: "/api/settings/phone/verify/confirm",
              times: 1,
              body: { success: true, data: { phoneE164: "+18015550104", verifiedAt: "2026-12-22T17:01:00.000Z" } },
            },
            // The two pictures of steps 3 and 4: nothing of them is stored, so a new page asks for them again.
            { method: "GET", path: "/api/made-up/silver-maple-logo.png", times: 1, file: "shots/fixtures/demo-silver-maple-logo.png" },
            { method: "GET", path: "/api/made-up/rowan-photo.jpg", times: 1, file: "shots/fixtures/demo-rowan-photo.jpg" },
          ],
          shown: `${PHONE_CHECK} >> text=/^\\s*Verified\\s*$/`,
          actions: [
            { waitFor: guideStep("Get texts when a homeowner books") },
            { point: guideStep("Get texts when a homeowner books"), say: true },
            { click: `${GUIDE} >> role=button[name='Minimize']` },
            { click: "[data-guide='nav:settings']", say: true },
            { waitFor: PHOTO },
            { point: "[data-guide='tab:profile-profile']", say: true },
            { type: "8015550104", into: `${PHONE} input[aria-label='Phone']`, say: true },
            { click: PROFILE_SAVE },
            { waitFor: `${PHONE_CHECK} >> role=button[name='Send code']` },
            { click: `${PHONE_CHECK} >> role=button[name='Send code']`, say: true },
            { waitFor: "#phone-verify-code" },
            { point: `${PHONE_CHECK} [role='status']`, say: true },
            { type: "4821", into: "#phone-verify-code", say: true },
            { click: `${PHONE_CHECK} >> role=button[name='Verify']` },
            { waitFor: `${PHONE_CHECK} >> text=/^\\s*Verified\\s*$/` },
            { point: `${PHONE_CHECK} >> text=/^\\s*Verified\\s*$/` },
          ],
        },
        {
          // Goes on from step 5's page, so the guide stays small. Upload borrowers isn't pressed: it opens another app, which has a film of its own.
          step: 6,
          persona: "newcomer",
          path: "/leads?tab=home-insight",
          mask: [FOOTER_YEAR],
          writes: "local",
          continues: true,
          actions: [
            { hold: 0.4, say: true },
            { click: "[data-guide='nav:leads']", say: true },
            { click: "[data-guide='tab:leads-home-insight']" },
            { waitFor: "[data-testid='hi-upload-link']" },
            { point: "[data-testid='hi-upload-link']" },
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
            { point: "[data-testid='hi-send-invites']", say: true },
            { hold: 0.4, say: true },
            { hold: 0.4, say: true },
          ],
        },
      ],
    },
  ],
} satisfies HelpVideoList;
