---
# FACTS-RELLO-HELP-261222 HI.6 4 (HI.4). Checked at The Home Scout origin/main 1faa1ddb: app/(owner)/[agentSlug]/home/
# page.tsx:321-611 (the order of the page), components/homeowner-hub/HubTopBar.tsx (logo, name, "Your lender", NMLS #,
# text and call; initials, not the photo), PropertySnapshot.tsx:112-147, MortgageFiguresCard.tsx, RefiPanel.tsx:161,
# RecentlySold.tsx:56, ServiceProviders.tsx:623, CareTip.tsx:83, CtaAccordion.tsx:238, LocalEventsCard.tsx:96,
# lib/homeowner-hub/email-settings-words.ts (every word of the email card), HubBookingPanel.tsx, home/auth/page.tsx:207.
# Property Engine 6003380e county-value.ts (Utah, low, high, date). Rello 9920c58fa YourHomeownerPagesCard.tsx:440-487
# (Preview a page). Prompt 333: the guide doesn't say the monthly email links to the page.
title: What your homeowner sees, and the monthly email
type: explainer
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/mlo, /broker]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "9920c58f"
quickAnswer: >-
  Each homeowner has a private page with their home's value, equity, loan and nearby sales, under your name. They can
  also get a monthly home email, and they choose how often it comes. To see a page yourself, open a homeowner in
  **Leads** and press **Preview Hub**.
related:
  - send-your-homeowners-their-pages
  - a-homeowners-page-shows-no-value-or-a-number-is-missing
  - see-what-happens-when-a-homeowner-books-you
shortLink: homeowner-view
---

## See a page yourself

On your dashboard, find the card **Your homeowner pages** and press **Preview a page**. The button shows after you send your first invite. Before that, open a homeowner in **Leads** who has an email, and press **Preview Hub**. **Preview a page** opens one homeowner's page in a new tab. Your look doesn't count as a visit, and no booking you try there is sent.

## The top of the page

Your logo and company sit on the left. On a computer, your name and {{term:NMLS number}} sit on the right. If your phone number is saved, there's a button to text you and one to call you. Your homeowner can also make the words on the page bigger.

Below that, the page greets them by first name.

## Their home and their loan

- **Estimated value.** It comes from county records, with a low, a high and the date it's from. We have values for Utah homes only for now.
- **Your equity.** What's left after paying off the loan.
- **Mortgage summary.** Their rate, balance, term and lender, when we have them. If something is wrong, they press **Loan info not correct?** and fix it.
- **You could save by refinancing.** This shows only when today's rates look better than theirs.

If we don't have a number, we leave it out. See [[a-homeowners-page-shows-no-value-or-a-number-is-missing]].

## The rest of the page

- **Recently sold near you**: homes that sold close by.
- **Who to call**: your {{term:trusted pros}}, sorted by trade.
- **This season at home**: a tip for looking after the house.
- **Common questions every homeowner asks**: press one to open it. This is where they find the button to book a call with you.
- **In your neighborhood**: local events and places.

A part with nothing to show may be left out, so two pages can look different.

## The monthly home email

Near the bottom is a card called **Your monthly home email**. It tells the homeowner what the email covers: their home's value and equity, what's selling nearby, local news and articles, and a fun fact about the area.

Under **How often?**, they pick one:

- Weekly
- Every 2 weeks
- Monthly
- Every 3 months

Then they press **Save**. Until they pick, the card says **Our usual schedule**.

## How a homeowner stops the email

They press **Unsubscribe from this email** on the same card. It stops this email only. Their page still works, and any other email you send them isn't affected.

If they change their mind, they press **Resubscribe**. We email them a link to confirm it.

## How they sign in

There is no password. Your invite has a link that opens their page. Later, they can go to the page, type their email and press **Send sign-in link**. Each link works once and lasts 24 hours.

:::callout{kind="good-to-know"}
- Each page is private. A homeowner sees only their own home.
- The button to book a call shows only when you have a {{term:meeting type}} switched on. See [[see-what-happens-when-a-homeowner-books-you]].
:::
