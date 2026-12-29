---
# FACTS-RELLO-HELP-261222 HI.6 4 (HI.4). Checked at The Home Scout origin/main 1faa1ddb: app/(owner)/[agentSlug]/home/
# page.tsx:321-611 (the order of the page), components/homeowner-hub/HubTopBar.tsx (logo, name, "Your lender", NMLS #,
# text and call; the person's photo, initials only when there is none: HubTopBar.tsx:19,93 at c276a043), PropertySnapshot.tsx:112-147, MortgageFiguresCard.tsx, RefiPanel.tsx:161,
# RecentlySold.tsx:56, ServiceProviders.tsx:623, CareTip.tsx:83, CtaAccordion.tsx:238, LocalEventsCard.tsx:96,
# HubBookingPanel.tsx, home/auth/page.tsx:207.
# Property Engine ae2de4bb county-value.ts (low, high, date). Rello 9920c58fa YourHomeownerPagesCard.tsx:440-487
# (Preview a page). The email parts are held until the Home Insight KA says it is live.
# States (R-153, prompt 474): Property Engine ae2de4bb property-facts/county-value.ts:381 (which states), :342 (Texas) and
# parcel/found-number.ts:117-199 (by address: Utah, Florida and Texas, not Idaho; :290 it needs the ZIP; :158, :288 a Texas
# county we don't hold isn't looked up). That the values are loaded, Texas in many counties and not in all, rests on Home
# Insight's notes 261223-1104Z, 261224-1036Z and 261224-1038Z (production read by that seat, not by this one).
title: What your homeowner sees
type: explainer
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/mlo, /broker]
audience: everyone
# Prompt 570, 2026-12-29: the county sentences (Maryland's values loaded; by address at Property Engine e7eaa5f3
# lib/parcel/found-number.ts: Utah, Florida, Texas and Maryland, not Idaho; which counties are loaded: Homeowner Data).
# The rest was not re-read.
lastChecked: "2026-12-24"
checkedAt: "ae2de4bb"
quickAnswer: >-
  Each homeowner has a page with their home's value, equity, loan and nearby sales, under your name. To see a page
  yourself, open a homeowner in **Leads** and click **Preview Hub**.
related:
  - send-your-homeowners-their-pages
  - a-homeowners-page-shows-no-value-or-a-number-is-missing
  - see-what-happens-when-a-homeowner-books-you
shortLink: homeowner-view
---

## See a page yourself

On your dashboard, find the card **Your homeowner pages** and click **Preview a page**. The button shows after you send your first invite. Before that, open a homeowner in **Leads** who has an email, and click **Preview Hub**. **Preview a page** opens one homeowner's page in a new tab. Your look doesn't count as a visit, and no booking you try there is sent.

## The top of the page

Your logo and company sit on the left. On a computer, your name and {{term:NMLS number}} sit on the right. If your phone number is saved, there's a button to text you and one to call you. Your homeowner can also make the words on the page bigger.

Below that, the page greets them by first name.

## Their home and their loan

- **Estimated value.** It can come from county records, with the date it's from. It may also show a low and a high. We have county values for many homes in Utah, Florida and Maryland, in many Texas counties, and in a few Idaho counties.
- **Your equity.** What's left after paying off the loan.
- **Mortgage summary.** Their rate, balance, term and lender, when we have them. If the balance, rate or lender is wrong, they click **Loan info not correct?** and fix it.
- **You could save by refinancing.** This shows when we can figure out monthly savings.

If we don't have a number, we leave it out. See [[a-homeowners-page-shows-no-value-or-a-number-is-missing]].

## The rest of the page

- **Recently sold near you**: homes that sold close by.
- **Who to call**: your {{term:trusted pros}}, sorted by trade.
- **This season at home**: a tip for taking care of the house.
- **Common questions every homeowner asks**: click one to open it. This is where they find the button to book a call with you.
- **In your neighborhood**: local events and places.

A part with nothing to show may be left out, so two pages can look different.

## How they sign in

There is no password. Your invite has a link that opens their page. Later, they can go to the page, type their email and click **Send sign-in link**. Each link works once and lasts 24 hours.

:::callout{kind="good-to-know"}
- A homeowner sees only their own home.
- The button to book a call shows only when you have a {{term:meeting type}} switched on. See [[see-what-happens-when-a-homeowner-books-you]].
:::
