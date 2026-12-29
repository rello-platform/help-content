---
# FACTS-RELLO-HELP-261222 HI.6 7 and HI.5 "Why a value or number is missing" (the six causes, in that order). Checked at
# Rello origin/main 9920c58fa: lib/home-insight/figures-allowed.ts:1-25 (no NMLS, no numbers), home-figures.ts:17-20
# (the last known number stays when a read fails), dashboard-words.ts ("—", "can't check right now",
# "Last known"); Property Engine ae2de4bb src/lib/property-facts/county-value.ts:5-27, :681-707 (one clear county match, low, high and date,
# Box Elder left out; a file's county and parcel number come first, else the ones found by address), src/lib/parcel/found-number.ts
# and county-address.ts (#253 f376117c: exactly one single home or none, only when a list is uploaded); The Home Scout 1faa1ddb
# lib/homeowner-hub/figures-words.ts ("Loan info not correct?", its fields, "Last checked", "Value as of").
# States (R-153, prompt 474): Property Engine ae2de4bb property-facts/county-value.ts:381 (which states), :342 (Texas) and
# parcel/found-number.ts:117-199 (by address: Utah, Florida and Texas, not Idaho; :290 it needs the ZIP; :158, :288 a Texas
# county we don't hold isn't looked up). That the values are loaded, Texas in many counties and not in all, rests on Home
# Insight's notes 261223-1104Z, 261224-1036Z and 261224-1038Z (production read by that seat, not by this one).
# AUDIT 62 (HA-1880 to 1882): the address is looked up when we hold no county and number for the home, from this upload or an
# earlier one, and since #269 when they lead to a home at another address: then the home at the address is used, if one is
# found (Property Engine ae2de4bb parcel/found-number.ts:369-393, property-facts/county-value.ts:691-707). Harvest Home a3278b70 src/lib/pe-parcel-client.ts:622-673
# skips a home without street, city, state or ZIP. Nothing here about correcting a number: not proven to replace the old one.
# Prompt 496: the county is still left out (Property Engine 3c75dfec property-facts/county-value.ts:10), and a phone shows
# Value, Equity and Rate on a card per person, not in columns (Rello 490f7e90
# components/leads/home-insight/HomeownersView.tsx:332-334, :395-433). The rest was not re-read by 496.
title: A homeowner's page shows no value, or a number is missing
type: troubleshooting
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
# Prompt 549, read at Rello 830d80452 (#3560), Harvest Home dc5902c, Property Engine 6347954: only step 3's Property Address
# sentences and step 4's second paragraph. HomeownerPageCard.tsx, HomeAddressPart.tsx:26, :125; home-address/route.ts:52-72
# (offered only with a page made and no home); Property Engine parcel/upsert.ts:934 (the lookup runs at every save of a home).
# The rest was not re-read.
# Prompt 570, 2026-12-29: the county sentences (Maryland's values loaded; by address at Property Engine e7eaa5f3
# lib/parcel/found-number.ts: Utah, Florida, Texas and Maryland, not Idaho; which counties are loaded: Homeowner Data).
# The rest was not re-read.
lastChecked: "2026-12-27"
checkedAt: "830d80452"
quickAnswer: >-
  Check your NMLS number first. Without it, the page shows no value, equity or loan numbers. We have county values for
  many homes in Utah, Florida and Maryland, in many Texas counties, and in a few Idaho counties. We find them by county
  and parcel number, or by street address in Utah, Florida, Texas and Maryland. Otherwise we show none.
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
2. The home isn't in a place we have county values for.
3. We don't have both the county and the parcel number for the home. In Utah, Florida, Texas and Maryland, the address didn't lead to one single home either.
4. We found the home, but no county value we trust for it.
5. Your file had no loan details for them.
6. We couldn't read the number this time.

## Fix it

:::step{title="Find out how many homeowners it affects" shot="rallyroo.leads.home-insight-numbers" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** and choose the **Home Insight** tab. Check each person's **Value**, **Equity** and **Rate**. If one person is missing a number, start at step 3.
:::

:::step{title="Check your NMLS number" shot="rallyroo.profile.business" goTo="/settings/my-profile/profile?tab=business" guide="tab:profile-business"}
If the pages themselves show no numbers for anyone, open **Settings**, then **My Profile**, then **Business**. Make sure **Your NMLS #**, **Mortgage Company** and **Company NMLS #** are filled in and saved. See [[add-your-nmls-and-company]].
:::

:::step{title="Check where the home is" shot="rallyroo.lead.contact-address"}
<!-- No goTo: the address is on the lead's own record, which has no fixed address in the app. -->
Open the homeowner in **Leads**, then open the **Contact** tab. Read the city and state under **Property Address**. If you don't see **Property Address**, we may have no home for them. If their lead page says "Add their home address so their page can show a value.", press **Add address**. If not, check that your file has the street, city, state and ZIP. We have county values for many homes in Utah, Florida and Maryland, in many Texas counties, and in a few Idaho counties. A home anywhere else has no county value. In Idaho, those are Bannock, Bonner, Canyon and Nez Perce counties. We don't have county values for Ada County (Boise) or Travis County (Austin). There is nothing for you to fix.
:::

:::step{title="Check the parcel number"}
We match each home to one county record. County and parcel number are the surest way. The parcel number is the county's own number for the home. When we have both, we start with them. They can come from an earlier upload. In Utah, Florida, Texas and Maryland, if we don't have both, we can look for the full street address and ZIP. In Idaho, we need both. When we can't find one single home, we leave out the county value.

We look when a home is saved, by upload or by hand, not later. If their home is there and we don't have both, upload the homeowner again to have us look again. You can't change a home that's already there from their lead page. In Box Elder County, we leave out the county value.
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
- For every home in your next upload, put in the street address, city, two-letter state and ZIP. Include the direction and street type, like 123 S Maple St, and any unit number.
- Add the county and the parcel number if you have them. Idaho homes need both for a county value.
- Include the loan amount, interest rate, closing date and loan term too. See [[upload-your-past-borrowers]].
:::
