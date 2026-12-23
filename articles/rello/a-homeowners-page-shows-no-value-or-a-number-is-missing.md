---
# FACTS-RELLO-HELP-261222 HI.6 7 and HI.5 "Why a value or number is missing" (the six causes, in that order). Checked at
# Rello origin/main 9920c58fa: lib/home-insight/figures-allowed.ts:1-25 (no NMLS, no numbers), home-figures.ts:17-20
# (the last known number stays when a read fails), dashboard-words.ts ("—", "can't check right now",
# "Last known"); Property Engine 39fbeb4 src/lib/property-facts/county-value.ts:5-19, :483-487 (one clear county match, low, high and date,
# Box Elder left out; a file's county and parcel number win, else the ones found by address), src/lib/parcel/found-number.ts
# and county-address.ts (#253 f376117c: exactly one single home or none, only when a list is uploaded); The Home Scout 1faa1ddb
# lib/homeowner-hub/figures-words.ts ("Loan info not correct?", its fields, "Last checked", "Value as of").
# States (R-153): Property Engine 39fbeb4 property-facts/county-value.ts:243 and parcel/found-number.ts:52 (by address: Utah
# and Florida only). That Florida and some Idaho counties hold values, and Texas none, rests on Home Insight's note
# 261223-1104Z (production read by that seat, not by this one).
title: A homeowner's page shows no value, or a number is missing
type: troubleshooting
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "9920c58f"
quickAnswer: >-
  Check your NMLS number first. Without it, the page shows no value, equity or loan numbers. We have county values for
  homes in Utah and Florida, and in some Idaho counties. Idaho homes need the county and parcel number. In Utah and
  Florida, the full street address can work too. When we can't find one, we leave it out.
path: [Leads, Home Insight]
shots:
  - id: rallyroo.leads.home-insight-numbers
  - id: rallyroo.profile.business
  - id: rallyroo.lead.contact-address
  - id: rallyroo.homeowner-page.loan
related:
  - add-your-nmls-and-company
  - what-your-homeowner-sees-and-the-monthly-email
  - upload-your-past-borrowers
shortLink: missing-number
---

## What you see

A homeowner's page has no home value, or no {{term:equity}}, balance or rate. On your **Home Insight** tab, the box may show a dash (—) or say **can't check right now**. If only your NMLS number is missing, the tab still shows the numbers.

## Likely causes, in order

1. Your NMLS number isn't saved. Then every page leaves out the value, equity, balance and rate.
2. The home isn't in a place we have county values for. We have county values for homes in Utah and Florida, and in some Idaho counties.
3. Your file didn't have both the county and parcel number. In Idaho, you need both. In Utah and Florida, the address didn't lead to one single home either.
4. We found the home, but no county value we trust for it.
5. Your file had no loan details for them.
6. We couldn't read the number this time.

## Fix it

:::step{title="Find out how many homeowners it affects" shot="rallyroo.leads.home-insight-numbers" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** and choose the **Home Insight** tab. Look down the **Value**, **Equity** and **Rate** columns. If one person is missing a number, start at step 3.
:::

:::step{title="Check your NMLS number" shot="rallyroo.profile.business" goTo="/settings/my-profile/profile?tab=business" guide="tab:profile-business"}
If the pages themselves show no numbers for anyone, open **Settings**, then **My Profile**, then **Business**. Make sure **Your NMLS #**, **Mortgage Company** and **Company NMLS #** are filled in and saved. See [[add-your-nmls-and-company]].
:::

:::step{title="Check where the home is" shot="rallyroo.lead.contact-address"}
<!-- No goTo: the address is on the lead's own record, which has no fixed address in the app. -->
Open the homeowner in **Leads**, then open the **Contact** tab. Read the city and state under **Property Address**. If you don't see **Property Address**, check that your file has the street, city, state and ZIP. We have county values for homes in Utah and Florida, and in some Idaho counties. A home anywhere else has no county value. There is nothing for you to fix.
:::

:::step{title="Check the parcel number"}
We match each home to one county record. County and parcel number are the surest way. The parcel number is the county's own number for the home. When your file has both, we use them. In Utah and Florida, if your file didn't have both, we look for the full street address and ZIP. In Idaho, your file needs both the county and the parcel number. When we can't be sure which home it is, we show no value instead of guessing.

We look when a list is uploaded, not later. To have us look again, upload the homeowner again. In Box Elder County, we leave out the county value for now.
:::

:::step{title="Ask the homeowner about their loan" shot="rallyroo.homeowner-page.loan"}
If the balance or rate is missing, the homeowner can add it. On their page, they press **Loan info not correct?**, fill in what they know and press **Save**.
:::

:::step{title="Wait, if it says can't check right now" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
We couldn't read the number this time. Look again later.
:::

## More about this

:::callout{kind="good-to-know"}
- A home's value can come from county records, with an {{term:as-of date}}. It may also show a low and a high.
- When we don't have the loan balance, we can't show the equity.
- Don't add a home value to your file. We use county records for it.
- For your next upload, include the county and parcel number. If you don't have them, include the full street address with direction, street type, unit number and ZIP. That works for homes in Utah and Florida. Idaho homes need both the county and the parcel number.
- Include the loan amount, interest rate, closing date and loan term too. See [[upload-your-past-borrowers]].
:::
