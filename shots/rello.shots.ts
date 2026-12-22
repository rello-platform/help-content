/**
 * Rallyroo's shot list, read by `npm run shoot -- --app rello --sessions <folder>`. A LOCAL list (scripts/shoot-local.ts):
 * Rello's own scripts/help-demo starts the app, seeds the made-up people and writes the sign-in files; nothing for
 * pictures is in Rello's src/.
 *
 * The people: A is Maren Holloway, a loan officer who is set up. A-part is Nolan Ashgrove, partway through setup. Every
 * name, address, number and company is made up (Rello scripts/help-demo/people.ts).
 *
 * Targets are Rello's `data-guide` marks where a screen has one, then its `data-testid`, then role and name. The ones
 * with no stable mark say `no mark:` beside them: a renamed button breaks those pictures.
 *
 * Two pictures have a made-up answer, given inside the browser (the app never gets the request): the calendar list, which
 * Google would have to answer, and the sign-in link check. Each answer has the shape of the app's own type.
 */
import type { LocalShotList } from "../scripts/shoot-local.js";

const BOTH: ("desktop" | "phone")[] = ["desktop", "phone"];
const HOME_INSIGHT = "/leads?tab=home-insight";

export default {
  app: "rello",
  baseUrl: "http://localhost",
  port: 4390,
  modeProbePath: "/help-shoot-mode",
  signInPath: null,
  localRun: { answerPort: 4391 },
  widths: { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } },
  personas: { owner: "A", partway: "A-part", nobody: "signed-out" },
  // Next's dev badge, the closed setup guide, and the round help button: on every page, and no step is about them.
  hide: ["nextjs-portal", "aside[aria-label='Setup guide']", ".sg-pillbar", ".sg-pill", "[data-help-bubble-launcher]"],
  shots: [
    {
      id: "rallyroo.today.why-these-five",
      persona: "owner",
      path: "/today",
      steps: [{ waitFor: "[data-testid='why-these-five']:visible" }],
      alt: "Today in Rallyroo, with the card that says why these five people are on the list.",
      markers: [{ kind: "box", target: "role=region[name=\"Why these five\"]" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.leads.home-insight",
      persona: "owner",
      path: HOME_INSIGHT,
      steps: [{ waitFor: "text=Priya Lindqvist >> visible=true >> nth=0" }],
      alt: "The Home Insight tab on Leads, with Upload borrowers, Send page invites and the list of homeowners.",
      markers: [
        { n: 1, kind: "box", target: "[data-guide='section:leads-home-insight-upload']" },
        { n: 2, kind: "box", target: "[data-testid='hi-send-invites']" },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.leads.agents-clients",
      persona: "owner",
      path: HOME_INSIGHT,
      steps: [{ click: "[data-testid='hi-whose-agent']" }, { waitFor: "text=Tess Arrowood >> visible=true >> nth=0" }],
      alt: "The Home Insight tab with Agents’ clients pressed. The Whose column names each client's agent.",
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
        { n: 1, kind: "box", target: "[data-testid='hi-view-activity']" },
        { n: 2, kind: "box", target: "[data-testid='hi-activity-view'] li:first-child" },
      ],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.lead.record",
      persona: "owner",
      path: "/leads/helpdemo_a_08",
      steps: [],
      alt: "One homeowner's record, with their email address and home address.",
      markers: [
        // no mark: the address line and the email link in the record's header
        { n: 1, kind: "box", target: "p[title^='650 Copperthorn St']" },
        { n: 2, kind: "box", target: "a[href='mailto:hollis.brandt@mail.example']:has(span.truncate)" },
      ],
      mask: ["div.mt-0\\.5 > p.text-xs:first-child:has(+ span)"],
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
        { n: 1, kind: "box", target: "div:has(> h3 + span.whitespace-nowrap) + p" },
        { n: 2, kind: "box", target: "div:has(> button[aria-label='hollis.brandt@mail.example is the primary email'])" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 1100, phone: 1100 },
    },
    {
      id: "rallyroo.apps.trusted-pros",
      persona: "owner",
      path: "/apps",
      steps: [],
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
      id: "rallyroo.availability.settings",
      persona: "partway",
      path: "/settings/communication/availability",
      steps: [{ waitFor: "text=Hours are a draft" }],
      alt: "Scheduling settings on the Availability tab. The hours are a draft, and Confirm hours is beside them.",
      markers: [
        // no mark: Confirm hours, Time zone and Save settings
        { n: 1, kind: "box", target: "#sched-tz" },
        { n: 2, kind: "box", target: "role=button[name=\"Save settings\"]" },
        { n: 3, kind: "box", target: "role=button[name=\"Confirm hours\"]" },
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
      markers: [{ kind: "box", target: "#dow-select" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.booking-links.checklist",
      persona: "partway",
      path: "/settings/communication/booking-links",
      steps: [{ waitFor: "[data-testid='scheduling-setup-card']" }],
      alt: "The list at the top of Booking links that shows what the booking page still needs.",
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
      alt: "The meeting types on Booking links. One is the default, another can be made the default, and the rest have Switch on beside them.",
      markers: [
        // no mark: each type's own buttons
        { n: 1, kind: "box", target: "button[aria-label='Switch on 10-Minute Call']" },
        { n: 2, kind: "box", target: "button[aria-label='Make Quick 15-Minute Call your default meeting type']" },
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
      persona: "partway",
      path: "/settings/my-profile/profile",
      steps: [],
      alt: "Profile Photo on the Profile tab, with the box where you choose or drop a photo.",
      markers: [{ kind: "box", target: "[data-guide='section:profile-photo']" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.profile.photo-crop",
      persona: "partway",
      path: "/settings/my-profile/profile",
      steps: [{ upload: "[data-guide='section:profile-photo'] [role='button']", file: "shots/fixtures/demo-photo.png" }, { waitFor: "[role='dialog'][aria-label='Crop image']" }],
      alt: "The Crop image window with a drawn portrait in it, the Zoom slider, Cancel and Save.",
      markers: [{ kind: "box", target: "[role='dialog'][aria-label='Crop image'] button:last-of-type" }],
      mask: [],
      widths: BOTH,
    },
    {
      id: "rallyroo.profile.phone-check",
      persona: "partway",
      path: "/settings/my-profile/profile",
      steps: [{ waitFor: "text=Send code" }],
      alt: "Phone on the Profile tab, with a saved mobile number and Send code under it.",
      markers: [{ kind: "box", target: "[data-guide='section:profile-phone']" }],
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
        { n: 1, kind: "box", target: "#phone-verify-code" },
        { n: 2, kind: "box", target: "role=button[name=\"Verify\"]" },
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
      alt: "The Business tab with Mortgage Loan Officer ticked, the company, both NMLS numbers and the state filled in.",
      markers: [
        // no mark: the license tick
        { n: 1, kind: "box", target: "role=checkbox[name=\"Mortgage Loan Officer (MLO)\"]" },
        { n: 2, kind: "box", target: "[data-guide='field:license-company-nmls']" },
        { n: 3, kind: "box", target: "[data-guide='field:license-personal-nmls']" },
        // no mark: the box of states, and Save
        { n: 4, kind: "box", target: "[data-guide='section:profile-licensing'] div.focus-within\\:ring-2" },
        { n: 5, kind: "box", target: "role=button[name=\"Save\"]" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 960, phone: 1240 },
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
      id: "rallyroo.brand.logo",
      persona: "partway",
      path: "/team-settings/brand-tenant/brand",
      steps: [{ upload: "text=Upload primary logo", file: "shots/fixtures/demo-logo.png" }],
      alt: "Brand Identity with a new logo chosen under Primary logo, and Save changes ready to press.",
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
      alt: "Realtor Prospects with Converted pressed, showing the agent you sponsor.",
      markers: [{ kind: "box", target: "role=tab[name=\"Converted\"]" }],
      mask: ["[role='row'] > [role='cell']:nth-child(6)"], // the date they were added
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
      ],
      alt: "The new realtor prospect form with a made-up agent's name, email, license number and license state filled in, and Create realtor prospect at the end.",
      markers: [
        { n: 1, kind: "box", target: "#email" },
        { n: 2, kind: "box", target: "#licenseNumber" },
        { n: 3, kind: "box", target: "#licenseState" },
        // no mark
        { n: 4, kind: "box", target: "role=button[name=\"Create realtor prospect\"]" },
      ],
      mask: [],
      widths: BOTH,
      height: { desktop: 2130, phone: 2430 }, // down to the button the step ends with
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
        { n: 1, kind: "box", target: "#email" },
        { n: 2, kind: "box", target: "button[type='submit']" },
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
  ],
} satisfies LocalShotList;
