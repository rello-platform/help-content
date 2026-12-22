---
# FACTS-RELLO-HELP-261222 HI.6 7 and HI.5 "Why a value or number is missing" (the six causes, in that order). Checked at
# Rello origin/main 9920c58fa: lib/home-insight/figures-allowed.ts:1-25 (no NMLS, no numbers), home-figures.ts:17-20
# (the last known number stays when a read fails), dashboard-words.ts ("—", "can't check right now",
# "Last known"); Property Engine 6003380e src/lib/property-facts/county-value.ts:1-20 (Utah, one clear county match, low,
# high and date, by county + parcel number and never the address, Box Elder left out); The Home Scout 1faa1ddb
# lib/homeowner-hub/figures-words.ts ("Loan info not correct?", its fields, "Last checked", "Value as of").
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
  Utah homes only for now, and we find them by county and parcel number. When we can't find one, we leave it out instead of guessing.
path: [Leads, Home Insight]
shots:
  - id: rallyroo.leads.home-insight
    standIn: true
  - id: rallyroo.profile.business
    standIn: true
  - id: rallyroo.lead.record
    standIn: true
  - id: rallyroo.homeowner-page.loan
    standIn: true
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
2. The home isn't in Utah. We have county values for Utah homes only for now.
3. The home is in Utah, but we don't have its county or its parcel number.
4. We have both, but no county value we trust for the home.
5. Your file had no loan details for them.
6. We couldn't read the number this time.

## Fix it

:::step{title="Find out how many homeowners it affects" shot="rallyroo.leads.home-insight" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** and choose the **Home Insight** tab. Look down the **Value**, **Equity** and **Rate** columns. If one person is missing a number, start at step 3.
:::

:::step{title="Check your NMLS number" shot="rallyroo.profile.business" goTo="/settings/my-profile/profile?tab=business" guide="tab:profile-business"}
If the pages themselves show no numbers for anyone, open **Settings**, then **My Profile**, then **Business**. Make sure **Your NMLS #**, **Mortgage Company** and **Company NMLS #** are filled in and saved. See [[add-your-nmls-and-company]].
:::

:::step{title="Check where the home is" shot="rallyroo.lead.record"}
<!-- No goTo: the address is on the lead's own record, which has no fixed address in the app. -->
Open the homeowner in **Leads**, then open the **Contact** tab. Read the city and state under **Property Address**. If you don't see **Property Address**, check that your file has the street, city, state and ZIP. A home outside Utah has no county value for now. There is nothing for you to fix.
:::

:::step{title="Check the parcel number" shot="rallyroo.lead.record"}
We match each home to one county record by its county and its parcel number. The parcel number is the county's own number for the home. If your file had no county or no parcel number, we usually can't find the home's county value. In Box Elder County, we leave out the county value for now.
:::

:::step{title="Ask the homeowner about their loan" shot="rallyroo.homeowner-page.loan"}
If the balance or rate is missing, the homeowner can add it. On their page, they press **Loan info not correct?**, fill in what they know and press **Save**.
:::

:::step{title="Wait, if it says can't check right now" shot="rallyroo.leads.home-insight" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
We couldn't read the number this time. Look again later.
:::

## More about this

:::callout{kind="good-to-know"}
- A home's value can come from county records, with an {{term:as-of date}}. It may also show a low and a high.
- When we don't have the loan balance, we can't show the equity.
- Don't add a home value to your file. We use county records for it.
- For your next upload, include the county and parcel number, and the loan amount, interest rate, closing date and loan term. See [[upload-your-past-borrowers]].
:::
