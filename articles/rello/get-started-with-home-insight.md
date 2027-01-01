---
# FACTS-RELLO-HELP-261222 HI.6 1 (HI.2, HI.3 column A). Checked at Rello origin/main 9920c58fa:
# src/lib/home-insight/guide-steps.ts:118-321 (step titles, order and what each asks for), guide-progress.ts:86-160 (when
# a step is done), src/components/layout/DashboardLayoutClient.tsx:479 (the menu's "Setup guide"),
# settings/my-profile/profile/page.tsx:1381-1660, components/settings/PhoneVerifyPanel.tsx:116-264,
# components/team/brand-white-label/sections/brand-identity-section.tsx:277, :290 (Primary logo, Save changes),
# components/leads/home-insight/HomeInsightLeadsTab.tsx:173 (Upload borrowers). The guide's own buttons: rello-ui
# v2.63.0 SetupGuide.tsx (Take me there, Do this later, Done, next step, Minimize).
# The list's address and county columns: Property Engine ae2de4bb lib/parcel/found-number.ts, county-address.ts:221-257.
# Left out by R-121 point 9: the monthly-limit step.
# States (R-153, prompt 474): Property Engine ae2de4bb property-facts/county-value.ts:381 (which states), :342 (Texas) and
# parcel/found-number.ts:117-199 (by address: Utah, Florida and Texas, not Idaho; :290 it needs the ZIP; :158, :288 a Texas
# county we don't hold isn't looked up). That the values are loaded, Texas in many counties and not in all, rests on Home
# Insight's notes 261223-1104Z, 261224-1036Z and 261224-1038Z (production read by that seat, not by this one).
# AUDIT 62 (HA-1880 to 1882): the address is looked up when we hold no county and number for the home, from this upload or an
# earlier one, and since #269 when they lead to a home at another address: then the home at the address is used, if one is
# found (Property Engine ae2de4bb parcel/found-number.ts:369-393, property-facts/county-value.ts:691-707). Harvest Home a3278b70 src/lib/pe-parcel-client.ts:622-673
# skips a home without street, city, state or ZIP. Nothing here about correcting a number: not proven to replace the old one.
# Prompt 468, read at Rello c4059b64: step 2's first sentence only (settings/my-profile/profile/page.tsx:1589-1595, the box;
# src/lib/billing/tenant-create-core.ts:336-343, sign-up checks it for a loan officer's own account). The rest was not re-read by 468, and
# the county sentences were read at Property Engine ae2de4bb (prompt 474, above).
# Prompt 481, read at Rello 8376d23b: "Set your booking hours" only, its two buttons named Add (settings/communication/
# availability/page.tsx:685, :724-735: the one that saves the hours is in the window's last row). The rest was not re-read.
# Prompt 496, read at Rello 490f7e90 and Harvest Home bbc535d0. "They aren't told until you send it" (quick answer, step 6):
# an upload creates the lead and the default Home Insight plan does not start a Milo-managed series (src/lib/nurture/auto-enroll.ts:2641,
# lib/billing/milo-series-entitlement.ts:39-46), the page invite is sent by hand, and the monthly home email
# (lib/home-insight/flags.ts:87-93) isn't on: change both sentences the day it is (Home Insight KA). The way to each tab:
# app/(dashboard)/settings/page.tsx (Settings opens on My Profile's Profile tab, phone too: no other route; Rello c56cebae),
# settings/my-profile/layout.tsx:16-22, my-profile/profile/page.tsx:154-155.
# Prompt 564, Rello bca3901d6: the buttons, tabs and boxes named in the first six steps were seen on screen on a computer
# while the video was made. What a step says happens afterward, and the rest of the article, was not re-read.
# Prompt 563, Rello d7a78c2a7: the brokerage's sentence only (src/lib/home-insight/dashboard-words.ts homeownerListWords;
# guide-steps.ts GUIDE_ROLE_AUDIENCE and guide-role.ts homeownerListAudience). The rest was not re-read.
# Prompt 647: only the file types, Harvest Home src/components/CsvUploadZone.tsx:228, :469 @ db58f6f5. checkedAt is Rello: the
# rest rests on prompt 644's read of this guide at Rello b48c40e7.
title: Get started with Home Insight
type: getting-started
topic: get-set-up
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/mlo, /broker]
audience: everyone
# Prompt 549, read at Rello 830d80452: only the tip about adding one borrower without a file (HomeInsightLeadsTab.tsx, data-testid hi-add-one, opens /leads/new). The rest was not re-read.
# Prompt 570, 2026-12-29: the county sentences (Maryland's values loaded; by address at Property Engine e7eaa5f3
# lib/parcel/found-number.ts: Utah, Florida, Texas and Maryland, not Idaho; which counties are loaded: Homeowner Data).
# And the brokerage's NMLS sentence (Rello f1321fa5 src/lib/home-insight/figures-allowed.ts canShowHomeFigures).
# The rest was not re-read.
lastChecked: "2027-01-01"
checkedAt: "b48c40e71"
quickAnswer: >-
  Open **Setup guide** in the menu and follow the steps. Add your NMLS number first. Your homeowner pages show no
  value, equity or loan numbers until it's in. Then upload your past borrowers, and each homeowner gets a page. They aren't told until
  you send it.
path: [Menu, Setup guide]
shots:
  - id: rallyroo.profile.business
  - id: rallyroo.profile.photo
  - id: rallyroo.brand.logo
  - id: rallyroo.profile.phone-check
  - id: rallyroo.leads.home-insight
  - id: rallyroo.availability.hours
  - id: rallyroo.booking-links.list
  - id: rallyroo.connected-accounts.calendars
  - id: rallyroo.team.realtor-prospects
  - id: rallyroo.apps.trusted-pros
video:
  src: get-started-with-home-insight.mp4
  captions: get-started-with-home-insight.vtt
  poster: get-started-with-home-insight.webp
  section: steps
  phone:
    src: get-started-with-home-insight-phone.mp4
    poster: get-started-with-home-insight-phone.webp
    madeFrom: "7b214da6"
  chapters:
    - { id: open-the-setup-guide, title: "Open the Setup guide", startSeconds: 0 }
    - { id: add-your-nmls-and-company, title: "Add your NMLS and company", startSeconds: 18 }
    - { id: add-your-photo, title: "Add your photo", startSeconds: 46 }
    - { id: add-your-logo, title: "Add your logo", startSeconds: 59 }
    - { id: get-texts-when-a-homeowner-books, title: "Get texts when a homeowner books", startSeconds: 74 }
    - { id: upload-your-past-borrowers, title: "Upload your past borrowers", startSeconds: 92 }
related:
  - add-your-nmls-and-company
  - upload-your-past-borrowers
  - send-your-homeowners-their-pages
  - what-your-homeowner-sees-and-the-monthly-email
shortLink: start-home-insight
---

:::callout{kind="before-you-start"}
- Have your own {{term:NMLS number}} and your company's.
- Have a photo of you and your logo as picture files.
- Have a list of your past borrowers as a .csv or Excel file, with each home's street address, city, state and ZIP. Add the county and parcel number if you have them. We have county values for many homes in Utah, Florida and Maryland, in many Texas counties, and in a few Idaho counties. In Utah, Florida, Texas and Maryland, we can also use the full street address. In Idaho, we need both the county and the parcel number for a county value.
- Keep your phone near you. We text it a code.
- If you run a brokerage, your upload button says **Upload past clients**.
- If you run a brokerage, your pages don't wait for your own NMLS number.
:::

## Steps

:::step{title="Open the Setup guide"}
<!-- No goTo: the Setup guide opens from the menu on any screen; the menu item carries no data-guide key. -->
In the menu, click **Setup guide**. If you see **Get set up**, click it. The guide shows one step at a time. Click **Take me there** and it marks what to click next. Click that, and keep going until you reach the part to fill in.
:::

:::step{title="Add your NMLS and company" shot="rallyroo.profile.business" goTo="/settings/my-profile/profile?tab=business" guide="tab:profile-business"}
Open **Settings** in the menu, then the **Business** tab. Make sure **Mortgage Loan Officer (MLO)** is checked. Fill in **Your NMLS #**, **Mortgage Company** and **Company NMLS #**, then click **Save**. Do this one first. Until it's in, your pages show no value, equity, loan or rate. See [[add-your-nmls-and-company]].
:::

:::step{title="Add your photo" shot="rallyroo.profile.photo" goTo="/settings/my-profile/profile" guide="section:profile-photo"}
Open **Settings** in the menu. You start on the **Profile** tab. Choose a photo of you and crop it. Then click **Save**.
:::

:::step{title="Add your logo" shot="rallyroo.brand.logo" goTo="/team-settings/brand-tenant/brand" guide="section:brand-logo"}
In **Team Settings**, open **Brand & Tenant**, then **Brand & White-Label**. Add your logo under **Primary logo** and click **Save changes**. It sits at the top of every homeowner page.
:::

:::step{title="Get texts when a homeowner books" shot="rallyroo.profile.phone-check" goTo="/settings/my-profile/profile" guide="section:profile-phone"}
Open **Settings** in the menu. You start on the **Profile** tab. Type your mobile number in **Phone** and click **Save**. Click **Send code**. We text you 4 digits. Type them in and click **Verify**.
:::

:::step{title="Upload your past borrowers" shot="rallyroo.leads.home-insight" goTo="/leads?tab=home-insight" guide="section:leads-home-insight-upload"}
Go to **Leads**, open the **Home Insight** tab and click **Upload borrowers**. Each homeowner in your file gets their own page. See [[upload-your-past-borrowers]]. Your homeowners aren't told about their page yet. You send it when you're ready. See [[send-your-homeowners-their-pages]].
:::

## When you have more time

These steps are marked **Optional**. Click **Do this later** on any of them and come back when you like.

:::step{title="Set your booking hours" shot="rallyroo.availability.hours" goTo="/settings/communication/availability" guide="section:availability-hours"}
Open **Calendar** in the menu, then its **Settings** tab, then **Availability**. If you see **Start scheduling setup**, click it first. Then click **Add window**, pick a day, set the start and end, and click **Add** at the bottom. Do that for each day you take calls. Then click **Confirm hours**. Your booking page offers no times until you do.
:::

:::step{title="Choose how homeowners book you" shot="rallyroo.booking-links.list" goTo="/settings/communication/booking-links" guide="section:booking-links-list"}
Open **Calendar** in the menu, then its **Settings** tab, then **Booking Links**. Click **Switch on** beside one {{term:meeting type}}. If the list is empty, click **Start scheduling setup** in the step above first. Without one, your homeowner pages have no button to book a call. They show **Call** and **Text** if you've saved your phone number.
:::

:::step{title="Connect your calendar" shot="rallyroo.connected-accounts.calendars" goTo="/settings/my-profile/connected-accounts" guide="section:calendar-connections"}
Open **Settings** in the menu, then **Connected Accounts**. Click **Connect Google Calendar** or **Connect Outlook Calendar** and sign in. This keeps your booking page from offering a time when you're busy.
:::

:::step{title="Sponsor your first agent" shot="rallyroo.team.realtor-prospects" goTo="/team?tab=realtor-prospects" guide="section:realtor-prospects-list"}
Bring in a real estate agent you work with. Their clients get pages too. See [[sponsor-an-agent]].
:::

:::step{title="Add your trusted pros" shot="rallyroo.apps.trusted-pros" goTo="/apps" guide="section:apps-the-oven"}
In the menu, click **Apps**. Open **The Oven**, then open **Service Providers**. Add one local pro with a phone number, like a plumber or a roofer. Your {{term:trusted pros}} show on every homeowner page.
:::

## More about this

:::callout{kind="good-to-know"}
- A step is marked done when its details are saved. You never check it off yourself.
- **Still needed** lists what a step is waiting for.
- Click **Minimize** to put the guide away. Open it again from the menu.
- Nothing is locked while you set up. You can use every screen in your plan.
:::

:::callout{kind="tip"}
- To add one borrower without a file, click **Add one person** on the **Home Insight** tab. See [[add-one-homeowner-by-hand]].
- Once your borrowers are in, look at a page yourself. Open a homeowner in **Leads** who has an email, and click **Preview Hub**. See [[what-your-homeowner-sees-and-the-monthly-email]].
:::

:::callout{kind="troubleshooting"}
### It says we couldn't check a step.
We couldn't read that step this time. Your details are safe. Click **Retry**.

### The phone step won't finish.
The number has to be saved before we can text it. Click **Save** first, then **Send code**. A code works for 10 minutes. Click **Resend** for a new one.
:::
