/**
 * Rallyroo's shot list, read by `npm run shoot -- --app rello --sessions <folder>`. A LOCAL list (scripts/shoot-local.ts):
 * Rello's own scripts/help-demo starts the app, seeds the made-up people and writes the sign-in files; nothing for
 * pictures is in Rello's src/.
 *
 * The people: A is Maren Holloway, a loan officer who is set up. A-part is Nolan Ashgrove, partway through setup. A-new is
 * Rowan Pell on their first day, for the videos (shots/rello.videos.ts); no picture shows them. Every
 * name, address, number and company is made up (Rello scripts/help-demo/people.ts).
 *
 * Targets are Rello's `data-guide` marks where a screen has one, then its `data-testid`, then role and name. The ones
 * with no stable mark say `no mark:` beside them: a renamed button breaks those pictures.
 *
 * The upload screens are Harvest Home's and the trusted pros are The Oven's. Rello shows both at /apps/<app>, so the same
 * demo takes them, with that app's own scripts/help-demo started beside it.
 *
 * Five pictures have a made-up answer, given inside the browser (the app never gets the request): the calendar list, which
 * Google would have to answer; the texted code; the sign-in link check; and the start of an upload, twice, because a real
 * start hands the work to a background service. Each answer has the shape of the app's own type.
 */
import type { LocalShotList } from "../scripts/shoot-local.js";

const BOTH: ("desktop" | "phone")[] = ["desktop", "phone"];
const HOME_INSIGHT = "/leads?tab=home-insight";
/**
 * Execute by the keyboard: the plan's box starts on its first control, and going back past Close reaches Execute. The same
 * keys at both widths.
 */
const PRESS_EXECUTE = [{ waitFor: "text=/^Execute \\d+ actions?$/" }, { press: "Shift+Tab" }, { press: "Shift+Tab" }, { press: "Enter" }];
/** Where Rello's own Upload borrowers button sends people back to (harvestHomeUploadHref). */
const UPLOAD_RETURN = encodeURIComponent("http://localhost:4390/leads?tab=home-insight");

export default {
  app: "rello",
  baseUrl: "http://localhost",
  port: 4390,
  modeProbePath: "/help-shoot-mode",
  signInPath: null,
  localRun: { answerPort: 4391 },
  widths: { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } },
  personas: { owner: "A", partway: "A-part", newcomer: "A-new", nobody: "signed-out" },
  // Next's dev badge, the closed setup guide, and the round help button: on every page, and no step is about them.
  hide: ["nextjs-portal", "aside[aria-label='Setup guide']", ".sg-pillbar", ".sg-pill", "[data-help-bubble-launcher]"],
  shots: [
    {
      id: "rallyroo.today.why-these-five",
      persona: "owner",
      path: "/today",
      steps: [{ waitFor: "[data-testid='why-these-five']:visible" }, { place: "[data-testid='why-these-five']:visible", top: { phone: 16 } }],
      alt: "Today in Rallyroo, with the card that says why these five people are on the list, and the people to reach.",
      markers: [{ kind: "box", target: "role=region[name=\"Why these five\"]" }],
      mask: [],
      widths: BOTH,
      height: { phone: 1688 }, // two screens: the card and all five rows, with their tags
    },
    {
      id: "rallyroo.today.person",
      persona: "owner",
      path: "/today",
      steps: [{ waitFor: "role=link[name='Open lead Priya Lindqvist'] >> visible=true >> nth=0" }],
      alt: "Today in Rallyroo. The first person's name is a link, and the line under it says why they are on the list.",
      // no mark: the name is a link, found by its own label
      markers: [{ kind: "box", target: "role=link[name=\"Open lead Priya Lindqvist\"]" }],
      mask: [],
      widths: BOTH,
      height: { phone: 1282 }, // down to the end of the first person's row, above the bar at the foot
    },
    {
      id: "rallyroo.today.refinanced-tag",
      persona: "owner",
      path: "/today",
      steps: [{ waitFor: "[data-home-insight-reason='REFINANCED_ELSEWHERE']:visible" }],
      alt: "Today in Rallyroo. One person has a tag by the name that says refinanced elsewhere, and a line under it that says what to do.",
      markers: [{ kind: "box", target: "[data-home-insight-reason='REFINANCED_ELSEWHERE']" }],
      mask: [],
      widths: BOTH,
      height: { desktop: 942 }, // down to the end of the third person's row, where the line says what to do
    },
    {
      id: "rallyroo.leads.home-insight",
      persona: "owner",
      path: HOME_INSIGHT,
      steps: [{ waitFor: "text=Priya Lindqvist >> visible=true >> nth=0" }],
      alt: "The Home Insight tab on Leads, with Upload borrowers, Send page invites and the list of homeowners.",
      markers: [
        { kind: "box", target: "[data-guide='section:leads-home-insight-upload']" },
        { kind: "box", target: "[data-testid='hi-send-invites']" },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.leads.invites",
      persona: "owner",
      path: HOME_INSIGHT,
      // A search, so one view holds someone not invited, someone invited and someone signed in. The day an invite went is
      // covered: it ages (R-115).
      steps: [
        { click: "[data-testid='hi-send-invites']" },
        { waitFor: "[data-testid='hi-invites-search']" },
        { fill: "[data-testid='hi-invites-search']", value: "lin" },
        { waitFor: "text=5 homeowners match. 1 not invited yet." },
      ],
      alt: "The Invites list searched by name. One homeowner isn't invited yet and has a Send button. The others have a Resend button, and each row says Signed in or Not yet.",
      markers: [
        { kind: "box", target: "[data-testid='hi-invites-search']" },
        { kind: "box", target: "button[aria-label='Send: Ottoline Greer']" },
        { kind: "box", target: "button[aria-label='Resend: Rosalind Achterberg']" },
        { kind: "box", target: "[data-testid='hi-invite-row']:has(button[aria-label$=': Priya Lindqvist']) > span:nth-child(3) > span" },
      ],
      mask: ["[data-testid='hi-invite-row'] > span:nth-child(2)[style*='foreground']"],
      widths: BOTH,
    },
    {
      id: "rallyroo.leads.home-insight-numbers",
      persona: "owner",
      path: HOME_INSIGHT,
      // The marked columns are the desktop table's. A phone draws a card for each person, with the same things on it.
      steps: [{ waitFor: "text=Priya Lindqvist >> visible=true >> nth=0" }],
      alt: "The homeowners on the Home Insight tab, with each one’s Value, Equity and Rate.",
      markers: [
        { kind: "box", target: "[data-testid='hi-homeowners-table'] th:nth-child(3)" },
        { kind: "box", target: "[data-testid='hi-homeowners-table'] th:nth-child(4)" },
        { kind: "box", target: "[data-testid='hi-homeowners-table'] th:nth-child(5)" },
      ],
      mask: [],
      widths: BOTH,
      height: { phone: 1600 }, // the tabs, and the first two people's cards
      phoneMarks: false,
    },
    {
      id: "rallyroo.leads.home-insight-status",
      persona: "owner",
      path: HOME_INSIGHT,
      // The marked columns are the desktop table's. A phone draws a card for each person, with the same things on it.
      steps: [{ waitFor: "text=Priya Lindqvist >> visible=true >> nth=0" }],
      alt: "The homeowners on the Home Insight tab, with each one’s status and when they last opened their page.",
      markers: [
        { kind: "box", target: "[data-testid='hi-homeowners-table'] th:nth-child(6)" },
        { kind: "box", target: "[data-testid='hi-homeowners-table'] th:nth-child(7)" },
      ],
      mask: [],
      widths: BOTH,
      height: { phone: 1600 }, // the tabs, and the first two people's cards
      phoneMarks: false,
    },
    {
      id: "rallyroo.leads.agents-clients",
      persona: "owner",
      path: HOME_INSIGHT,
      steps: [{ click: "[data-testid='hi-whose-agent']" }, { waitFor: "text=Tess Arrowood >> visible=true >> nth=0" }],
      alt: "The Home Insight tab with Agents’ clients selected. The Whose column names each client's agent.",
      markers: [{ kind: "box", target: "[data-testid='hi-whose-agent']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.leads.page-activity",
      persona: "owner",
      path: HOME_INSIGHT,
      steps: [{ click: "[data-testid='hi-view-activity']" }, { waitFor: "text=Booked a call with you >> visible=true >> nth=0" }],
      alt: "Page activity on the Home Insight tab, a list of what homeowners did and when.",
      markers: [
        { kind: "box", target: "[data-testid='hi-view-activity']" },
        { kind: "box", target: "[data-testid='hi-activity-view'] li:first-child" },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.lead.contact-address",
      persona: "owner",
      path: "/leads/helpdemo_a_08",
      steps: [
        { waitFor: "text=Lead Story" },
        { click: "a[href*='tab=contact'] >> visible=true >> nth=0" },
        { waitFor: "text=Property Address" },
        // The record is wider than a phone (its top buttons don't wrap), so the phone centres low: this heading, not a higher one.
        { click: "role=heading[name='Mailing Address']" },
      ],
      alt: "The Contact tab of one homeowner's record, with their email address under Email Addresses and the street, city and state under Property Address.",
      markers: [
        // no mark: the address line, and the row of the email with the filled star
        { kind: "box", target: "div:has(> h3 + span.whitespace-nowrap) + p" },
        { kind: "box", target: "div:has(> button[aria-label='hollis@mail.example is the primary email'])" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 1100, phone: 1100 },
    },
    {
      id: "rallyroo.leads.add-one",
      persona: "owner",
      path: HOME_INSIGHT,
      steps: [{ waitFor: "text=Priya Lindqvist >> visible=true >> nth=0" }],
      alt: "The Home Insight tab on Leads, with the Add one person button marked.",
      markers: [{ kind: "box", target: "[data-testid='hi-add-one']" }],
      mask: [],
      widths: BOTH,
      height: { phone: 1000 }, // the button, above the bar at the foot
    },
    // Nothing is saved for this one: the form is opened and a "yes" is picked, which brings the address fields.
    {
      id: "rallyroo.lead.add-one-form",
      persona: "owner",
      path: "/leads/new",
      steps: [
        { click: "input[name='homeowner-page'][value='past_client']" },
        { waitFor: "#home-street" },
      ],
      alt: "The Create New Lead form. Under Make them a homeowner page, Yes, they're a past client is picked, and the home address fields are below it.",
      markers: [{ kind: "box", target: "[data-testid='hand-add-question']" }],
      mask: [],
      widths: BOTH,
    },
    // helpdemo_a_31: a made-up person with no homeowner page. helpdemo_a_32: one with a page and no home.
    {
      id: "rallyroo.lead.make-page",
      persona: "owner",
      path: "/leads/helpdemo_a_31",
      steps: [{ waitFor: "section[aria-label='Homeowner page']" }],
      alt: "One person's record. It says they don't have a homeowner page yet, with the Make their page button.",
      // no mark: the card's button, found by its own label
      markers: [{ kind: "box", target: "role=button[name=\"Make their page\"]" }],
      // "Lead since <date>" under the person's name (R-115).
      mask: ["div:has(> h2) + div[class*='mt-0.5'] > p:first-child"],
      widths: BOTH,
    },
    {
      id: "rallyroo.lead.add-address",
      persona: "owner",
      path: "/leads/helpdemo_a_32",
      steps: [{ waitFor: "[data-testid='home-address']" }],
      alt: "One person's record. It says to add their home address so their page can show a value, with the Add address button.",
      // no mark: the card's button, found by its own label
      markers: [{ kind: "box", target: "role=button[name=\"Add address\"]" }],
      // "Lead since <date>" under the person's name (R-115).
      mask: ["div:has(> h2) + div[class*='mt-0.5'] > p:first-child"],
      widths: BOTH,
    },
    {
      id: "rallyroo.apps.trusted-pros",
      persona: "owner",
      path: "/apps",
      // A phone: the section near the foot of the view, so the page's footer is out of it.
      steps: [{ place: "[data-guide='section:apps-the-oven']", top: { phone: 500 } }],
      alt: "The Apps page, with the app that holds your trusted pros marked.",
      markers: [{ kind: "box", target: "[data-guide='section:apps-the-oven']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.availability.hours",
      persona: "partway",
      path: "/settings/communication/availability",
      steps: [],
      alt: "The Availability tab, with the Add window button and the scheduling settings.",
      markers: [{ kind: "box", target: "button[aria-label='Add availability window']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.availability.tab",
      persona: "partway",
      path: "/settings/communication/availability",
      // Prompt 426: the tab is pressed so that its own row scrolls it into view on a phone.
      steps: [{ click: "role=tab[name='Availability']" }, { waitFor: "button[aria-label='Add availability window']" }],
      alt: "The tabs at the top of the page, with Availability chosen.",
      markers: [{ kind: "box", target: "role=tab[name=\"Availability\"]" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.availability.settings",
      persona: "partway",
      path: "/settings/communication/availability",
      steps: [{ waitFor: "text=Hours are a draft" }],
      alt: "Scheduling settings on the Availability tab. The hours are a draft, and Confirm hours is beside them.",
      markers: [
        // no mark: Confirm hours, Time zone and Save settings
        { kind: "box", target: "div:has(> label[for='sched-tz'])" },
        { kind: "box", target: "role=button[name=\"Save settings\"]" },
        { kind: "box", target: "role=button[name=\"Confirm hours\"]" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 1100, phone: 960 },
    },
    {
      id: "rallyroo.availability.add-window",
      persona: "partway",
      path: "/settings/communication/availability",
      steps: [{ click: "button[aria-label='Add availability window']" }, { waitFor: "#dow-select" }],
      alt: "The window for adding hours, with Day of week, Start time, End time and the Add button.",
      markers: [{ kind: "box", target: "div:has(> label[for='dow-select'])" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.booking-links.checklist",
      persona: "partway",
      path: "/settings/communication/booking-links",
      steps: [{ waitFor: "[data-testid='scheduling-setup-card']" }],
      alt: "The list at the top of Booking Links that shows what the booking page still needs.",
      markers: [{ kind: "box", target: "ul[aria-label='Scheduling setup checklist']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.booking-links.list",
      persona: "partway",
      path: "/settings/communication/booking-links",
      // Pressing a type's title does nothing in the app; here it brings both cards whole into view.
      steps: [{ waitFor: "button[aria-label='Switch on 10-Minute Call']" }, { click: "h4:text-is('Quick 15-Minute Call')" }],
      alt: "Booking Links, with Switch on beside a draft meeting type and Make default beside an active one.",
      markers: [
        // no mark: each type's own buttons
        { kind: "box", target: "button[aria-label='Switch on 10-Minute Call']" },
        { kind: "box", target: "button[aria-label='Make Quick 15-Minute Call your default meeting type']" },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.connected-accounts.calendars",
      persona: "owner",
      path: "/settings/my-profile/connected-accounts",
      steps: [],
      alt: "Calendar Sync on Connected Accounts, with Connect Google Calendar and Connect Outlook Calendar.",
      markers: [{ kind: "box", target: "[data-guide='section:calendar-connections']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.connected-accounts.calendar-choices",
      persona: "partway",
      path: "/settings/my-profile/connected-accounts",
      // The shape is Rello's CalendarHealthResult (src/lib/scheduling/calendar-health.ts).
      answer: {
        path: "/api/connected-accounts/helpdemo_calendar_part/health",
        body: {
          status: "ok",
          writeAccess: "verified",
          detail: null,
          grantedScopes: [],
          accountEmail: "nolan.ashgrove@pewterwren.example",
          calendars: [
            { id: "primary", name: "Nolan Ashgrove", primary: true, shared: false, canWrite: true },
            { id: "family", name: "Family", primary: false, shared: false, canWrite: true },
            { id: "office", name: "Office closings", primary: false, shared: true, canWrite: false },
          ],
          checkedAt: "2026-12-22T17:00:00.000Z",
        },
      },
      steps: [{ click: "role=button[name='Check connection']" }, { waitFor: "text=Save calendar choices" }],
      alt: "A connected calendar that says Working, with the list of calendars, Blocks my time, New bookings go here and Save calendar choices.",
      markers: [{ kind: "box", target: "[data-testid='calendar-connection-panel'] fieldset" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.profile.photo",
      // The box with no photo yet: seed the demo with `--no-photo A-part` for this one, and seed it again without it after.
      persona: "partway",
      path: "/settings/my-profile/profile",
      steps: [],
      alt: "Profile Photo on the Profile tab, with the box where you choose or drop a photo.",
      markers: [{ kind: "box", target: "[data-guide='section:profile-photo']" }],
      mask: [],
      widths: BOTH,
      height: { phone: 1150 }, // from the tabs down to the photo box
    },
    {
      id: "rallyroo.profile.photo-crop",
      persona: "partway",
      path: "/settings/my-profile/profile",
      steps: [{ upload: "[data-guide='section:profile-photo'] [role='button']", file: "shots/fixtures/demo-officer.jpg" }, { waitFor: "[role='dialog'][aria-label='Crop image']" }],
      alt: "The Crop image window with a photo in it, the Zoom slider, Cancel and Save.",
      markers: [{ kind: "box", target: "[role='dialog'][aria-label='Crop image'] button:last-of-type" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.profile.phone-check",
      persona: "partway",
      path: "/settings/my-profile/profile",
      steps: [{ waitFor: "text=Send code" }],
      alt: "The Profile tab, with Save at the top of the card, a saved mobile number in Phone and Send code under it.",
      markers: [
        // no mark: this card's own Save (the page has another, for the web address)
        { kind: "box", target: "div:has(+ div > [data-guide='section:profile-photo']) button" },
        { kind: "box", target: "[data-guide='section:profile-phone']" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 736 }, // above the page's own hint text, which names another company
    },
    {
      id: "rallyroo.profile.phone-code",
      persona: "partway",
      path: "/settings/my-profile/profile",
      // Nobody is texted: Send code gets this answer inside the browser and the app never hears of it. The shape is
      // Rello's PhoneVerifyStartResponse (src/app/api/settings/phone/verify/start/route.ts).
      answer: {
        path: "/api/settings/phone/verify/start",
        body: {
          success: true,
          data: { status: "sent", phoneE164: "+18015550107", expiresAt: "2026-12-22T17:10:00.000Z", ttlSeconds: 600, notice: null },
        },
      },
      steps: [{ click: "role=button[name='Send code']" }, { waitFor: "#phone-verify-code" }, { fill: "#phone-verify-code", value: "4821" }],
      alt: "The 4-digit code box under the phone number, with a made-up code typed in and Verify next to it.",
      markers: [
        // no mark: the code box has an id, and Verify has only its name
        { kind: "box", target: "div:has(> label[for='phone-verify-code'])" },
        { kind: "box", target: "role=button[name=\"Verify\"]" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 736 }, // above the page's own hint text, which names another company
    },
    {
      id: "rallyroo.profile.business",
      persona: "owner",
      path: "/settings/my-profile/profile?tab=business",
      steps: [{ fill: "input[placeholder^='UT, ID']", value: "UT" }, { press: "Enter" }],
      alt: "The Business tab with Mortgage Loan Officer checked, the company, both NMLS numbers and the state filled in.",
      markers: [
        // no mark: the license tick
        { kind: "box", target: "role=checkbox[name=\"Mortgage Loan Officer (MLO)\"]" },
        { kind: "box", target: "div:has(> label):has([data-guide='field:license-company-nmls'])" },
        { kind: "box", target: "[data-guide='field:license-personal-nmls']" },
        // no mark: the box of states, and Save
        { kind: "box", target: "[data-guide='section:profile-licensing'] div:has(> label):has(div.focus-within\\:ring-2)" },
        { kind: "box", target: "role=button[name=\"Save\"]" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 960, phone: 1240 },
    },
    {
      id: "rallyroo.profile.business-tab",
      persona: "owner",
      path: "/settings/my-profile/profile?tab=business",
      // Prompt 426: the tab is pressed so that its own row scrolls it into view on a phone.
      steps: [{ click: "[data-guide='tab:profile-business']" }, { waitFor: "[data-guide='section:profile-licensing']" }],
      alt: "My Profile, with the Business tab chosen.",
      markers: [{ kind: "box", target: "[data-guide='tab:profile-business']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.brand.logo-empty",
      persona: "partway",
      path: "/team-settings/brand-tenant/brand",
      steps: [{ waitFor: "text=Upload primary logo" }],
      alt: "Brand Identity with no logo yet, and Upload primary logo under Primary logo.",
      markers: [{ kind: "box", target: "[data-guide='section:brand-logo'] label:has(input[accept*='image/webp'])" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.brand.tab",
      persona: "partway",
      path: "/team-settings/brand-tenant/brand",
      steps: [{ waitFor: "text=Upload primary logo" }],
      alt: "Team Settings, with the Brand & White-Label tab chosen and Brand Identity under it.",
      markers: [{ kind: "box", target: "role=tab[name=\"Brand & White-Label\"]" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.brand.logo",
      persona: "partway",
      path: "/team-settings/brand-tenant/brand",
      steps: [{ upload: "text=Upload primary logo", file: "shots/fixtures/demo-logo.png" }],
      alt: "Brand Identity with a new logo chosen under Primary logo, and Save changes ready to click.",
      markers: [{ kind: "box", target: "role=button[name=\"Save changes\"]" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.team.realtor-prospects",
      persona: "owner",
      path: "/team?tab=realtor-prospects",
      steps: [],
      alt: "Realtor Prospects on the Team page, with Add Realtor Prospect.",
      markers: [{ kind: "box", target: "button[aria-label='Add Realtor Prospect']" }],
      mask: ["[role='row'] > [role='cell']:nth-child(6)"], // the date they were added
      widths: BOTH,
    },
    {
      id: "rallyroo.team.realtor-prospects-converted",
      persona: "owner",
      path: "/team?tab=realtor-prospects",
      steps: [{ click: "[data-guide='section:realtor-prospects-list'] >> role=tab[name='Converted']" }, { waitFor: "text=Tess Arrowood >> visible=true >> nth=0" }],
      alt: "Realtor Prospects with Converted selected, showing the agent you sponsor.",
      markers: [{ kind: "box", target: "role=tab[name=\"Converted\"]" }],
      mask: ["[role='row'] > [role='cell']:nth-child(6)"], // the date they were added
      widths: BOTH,
    },
    {
      id: "rallyroo.team.realtor-prospects-search",
      persona: "owner",
      path: "/team?tab=realtor-prospects",
      steps: [{ click: "[data-guide='section:realtor-prospects-list'] >> role=tab[name='Converted']" }, { waitFor: "text=Tess Arrowood >> visible=true >> nth=0" }],
      alt: "Realtor Prospects with Converted selected, a box to search by name or email, and the agent you sponsor.",
      // no mark: the search box, and the agent's row, which is the link
      markers: [
        { kind: "box", target: "[data-guide='section:realtor-prospects-list'] input[placeholder='Search by name or email']" },
        { kind: "box", target: "[data-guide='section:realtor-prospects-list'] a[aria-label='View Tess Arrowood']" },
      ],
      mask: ["[role='row'] > [role='cell']:nth-child(6)"],
      widths: BOTH,
    },
    {
      id: "rallyroo.realtor-prospect.new",
      persona: "owner",
      path: "/realtor-prospects/new",
      steps: [
        { fill: "#firstName", value: "Harriet" },
        { fill: "#lastName", value: "Bloomfield" },
        { fill: "#email", value: "harriet@copperfinch.example" },
        { fill: "#licenseNumber", value: "0000108-SA00" },
        { select: "#licenseState", value: "UT" },
        { fill: "#brokerage", value: "Copper Finch Realty" },
      ],
      alt: "The new realtor prospect form with a made-up agent's name, email, license number, license state and brokerage filled in, and the Create realtor prospect button at the end.",
      markers: [
        { kind: "box", target: "div:has(> label[for='firstName'])" },
        { kind: "box", target: "div:has(> label[for='lastName'])" },
        { kind: "box", target: "div:has(> label[for='email'])" },
        { kind: "box", target: "div:has(> label[for='licenseNumber'])" },
        { kind: "box", target: "div:has(> label[for='licenseState'])" },
        { kind: "box", target: "div:has(> label[for='brokerage'])" },
        { kind: "box", target: "main form button[type='submit']" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 2115, phone: 2333 }, // down to Create realtor prospect; on a phone, above the bar at the foot
    },
    {
      id: "rallyroo.realtor-prospect.sponsor",
      persona: "owner",
      path: "/realtor-prospects/helpdemo_prospect_2",
      steps: [],
      alt: "An agent's record with the Sponsor button.",
      markers: [{ kind: "box", target: "button[aria-label='Sponsor Quentin Marlowe']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.login.email",
      persona: "nobody",
      path: "/login",
      steps: [{ fill: "#email", value: "maren@juniperbend.example" }],
      alt: "The Rallyroo sign-in page, with the Email address box and Send magic link.",
      markers: [
        { kind: "box", target: "div:has(> label[for='email'])" },
        { kind: "box", target: "button[type='submit']" },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.login.check-email",
      persona: "nobody",
      path: "/login/check-email",
      steps: [{ waitFor: "text=Check your email" }],
      alt: "The page that says Check your email after you ask for a sign-in link.",
      markers: [],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.login.verified",
      persona: "nobody",
      path: "/login/verify?token=made-up",
      answer: { path: "/api/auth/verify", body: { user: { role: "MLO_OWNER" } } },
      steps: [{ waitFor: "text=You're signed in!" }],
      alt: "The page that says You're signed in! before it takes you to your dashboard.",
      markers: [],
      mask: [],
      widths: BOTH,
    },
    // Harvest Home's upload screens. They open inside Rello, at the address Rello's Upload borrowers button uses.
    {
      id: "rallyroo.upload.choose-file",
      persona: "owner",
      path: `/apps/harvest-home/dashboard?uploadType=past_client&returnTo=${UPLOAD_RETURN}`,
      steps: [{ waitFor: "#batch-relationship" }],
      alt: "Upload Your Leads with Past Client Book picked, Past Client as the relationship, and the place to drop your file.",
      markers: [
        { kind: "box", target: "button[aria-label='Past Client Book']" },
        { kind: "box", target: "div:has(> label[for='batch-relationship'])" },
        { kind: "box", target: "label:has(input[type='file'])" },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.upload.plan",
      persona: "owner",
      path: "/apps/harvest-home/dashboard?resume=chelpdemouploadplan000001",
      steps: [{ waitFor: "text=/^Execute \\d+ actions?$/" }],
      alt: "The Execution Plan for a list of 30 people, with every row checked, one row showing a cost, and Execute.",
      markers: [{ kind: "box", target: "role=button[name=\"Execute 4 actions\"]" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.upload.plan-rows",
      persona: "owner",
      path: "/apps/harvest-home/dashboard?resume=chelpdemouploadplan000001",
      steps: [{ waitFor: "text=/^Execute \\d+ actions?$/" }],
      alt: "The Execution Plan for a list of 30 people. Its four rows are each checked, and one shows a cost.",
      // no mark: the box that holds the rows is the one whose fourth child is a row
      markers: [{ kind: "box", target: "[role='dialog'] div:has(> :nth-child(4) [data-testid^='action-target-'])" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.upload.needs-attention",
      persona: "owner",
      path: "/apps/harvest-home/dashboard?resume=chelpdemouploadstop000001",
      answer: { path: "/apps/harvest-home/api/byol/commit", body: { ok: true, queued: true, batchId: "chelpdemouploadstop000001", leadCount: 30, message: "Commit queued. Progress populates as leads are created." } },
      steps: [...PRESS_EXECUTE, { waitFor: "text=Import needs attention" }],
      alt: "Import needs attention, with how many people are saved and the Retry button.",
      markers: [{ kind: "box", target: "role=button[name=\"Retry\"]" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.upload.complete",
      persona: "owner",
      path: `/apps/harvest-home/dashboard?resume=chelpdemouploaddone000001&returnTo=${UPLOAD_RETURN}`,
      answer: { path: "/apps/harvest-home/api/byol/commit", body: { ok: true, queued: true, batchId: "chelpdemouploaddone000001", leadCount: 30, message: "Commit queued. Progress populates as leads are created." } },
      steps: [...PRESS_EXECUTE, { waitFor: "text=Import complete" }],
      alt: "Import complete, with everyone on the list imported and the Back to Rallyroo button.",
      markers: [{ kind: "box", target: "role=link[name=\"Back to Rallyroo\"]" }],
      mask: [],
      widths: BOTH,
    },
    // The Oven's trusted pros, inside Rello.
    {
      id: "rallyroo.trusted-pros.list",
      persona: "owner",
      path: "/apps/the-oven/service-providers",
      steps: [{ waitFor: "text=Bramblequill Plumbing" }],
      alt: "Service Providers with four made-up trusted pros on the list, and the Add provider button.",
      markers: [{ kind: "box", target: "button[aria-label='Add a service provider']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.trusted-pros.add",
      persona: "owner",
      path: "/apps/the-oven/service-providers",
      steps: [
        { click: "button[aria-label='Add a service provider']" },
        { fill: "#sp-name", value: "Marrowgate Landscaping" },
        { click: "#sp-category" },
        { click: "role=option[name='Landscaper']" },
        { fill: "#sp-phone", value: "(801) 555-0165" },
        { fill: "#sp-website", value: "https://marrowgate.example" },
        { fill: "#sp-description", value: "Yard clean-ups, sprinklers and trees." },
      ],
      alt: "The Add service provider box with a made-up landscaper's name, category, phone, website and description filled in.",
      markers: [
        { kind: "box", target: "div:has(> label[for='sp-name'])" },
        { kind: "box", target: "div:has(> label[for='sp-category'])" },
        { kind: "box", target: "div:has(> label[for='sp-phone'])" },
        { kind: "box", target: "[role='dialog'] button[type='submit']" },
      ],
      mask: [],
      widths: BOTH,
    },
  ],
} satisfies LocalShotList;
