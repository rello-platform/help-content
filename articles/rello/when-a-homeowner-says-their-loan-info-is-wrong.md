---
# FACTS-RELLO-HELP-261222 HI.6 27. Checked at The Home Scout 1faa1ddb: lib/homeowner-hub/figures-words.ts:82-112,
# components/homeowner-hub/LoanCorrection.tsx. Rello 7a14fc7d: lib/home-insight/loan-corrections.ts:1-24 (recorded, queued,
# applied), homeowner-activity.ts:102-106, dashboard-words.ts (activity, status), today-words.ts:41-42,64-65.
# Prompt 647: a typed monthly payment shows on the homeowner's page, The Home Scout src/lib/homeowner-hub/mortgage-card-slots.ts:14-19,
# figures-words.ts:101 @ 4213e9c7; checkedAt is Rello's version.
title: When a homeowner says their loan info is wrong
type: explainer
topic: daily-work
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight, /today]
audience: everyone
lastChecked: "2027-01-01"
checkedAt: "b48c40e7"
quickAnswer: >-
  They can fix it themselves. On their page, they click **Loan info not correct?**, fill in what they know and click **Save**.
  You see **Updated their loan** in **Page activity**. Ask what changed when you call.
shots:
  - id: rallyroo.homeowner-page.loan
  - id: rallyroo.homeowner-page.loan-fix
related:
  - a-homeowner-refinanced-with-someone-else
  - see-whos-looking-and-what-to-do-next
  - a-homeowners-page-shows-no-value-or-a-number-is-missing
shortLink: loan-info-wrong
---

## What to tell your homeowner

Ask them to open their page and find their mortgage details. Then:

1. Click **Loan info not correct?**
2. Fill in what they know: **Balance**, **Rate (%)**, **Monthly payment** or **Lender**. They can leave the rest blank.
3. Click **Save**.

::figure{image="rallyroo.homeowner-page.loan"}

::figure{image="rallyroo.homeowner-page.loan-fix"}

A saved change usually shows right away. If they type a monthly payment, it shows on their page. It isn't shown on yours.

## How you find out

- On **Leads**, open the **Home Insight** tab and click **Page activity**. It says **Updated their loan** beside their name.
- On **Today**, they may have the tag **loan updated**.

## What to do next

Open the homeowner and look at their loan. Then call them and ask what changed. A new balance changes their {{term:equity}}, and a new rate changes whether a new loan could save them money.

If they told you they have a new loan with another lender, see [[a-homeowner-refinanced-with-someone-else]].

## If they can't fix it

- If the link isn't on their page, ask them to open the page again later. You won't see the link yourself when you preview a page.
- If it says "Not saved. Try again.", ask them to click **Try again**. If it keeps saying that, message us.
- If they can't open their page at all, see [[a-homeowner-cant-get-into-their-page]].
