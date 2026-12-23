---
# FACTS-RELLO-HELP-261222 HI.6 32. Checked at Property Engine 6003380e: lib/valuation/county-indexed.ts:6-8 (the county's market
# value, the Tax Commission ratio, the FHFA index move, the date, the range), Property Engine 39fbeb4
# lib/property-facts/county-value.ts:5-19, :483-487 (one county record, Box Elder left out), lib/parcel/county-address.ts:217-258
# and found-number.ts (by address when a file lacks county or number); Rello 6154c206 home-figures.ts:573-576 (the uploaded
# value only when there is no county one). Prompt 340: never "nationwide" or "updated monthly".
# States (R-153): Property Engine 39fbeb4 property-facts/county-value.ts:243 and parcel/found-number.ts:52 (by address: Utah
# and Florida only). That Florida and some Idaho counties hold values, and Texas none, rests on Home Insight's note
# 261223-1104Z (production read by that seat, not by this one).
# AUDIT 62 (HA-1880 to 1882): the address is looked up only when we hold no county and number for the home, from this upload
# or an earlier one (Property Engine 39fbeb4 parcel/found-number.ts:205-240); Harvest Home a3278b70 src/lib/pe-parcel-client.ts:622-673
# skips a home without street, city, state or ZIP. Nothing here about correcting a number: not proven to replace the old one.
title: Where a home's value comes from
type: explainer
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "7a14fc7d"
quickAnswer: >-
  It can come from county records, brought up to date with a home price index. A county value has a low, a high and a date.
  It's an estimate, not an appraisal. We have county values for homes in Utah and Florida, and in some Idaho counties.
shots:
  - id: rallyroo.homeowner-page.value
related:
  - a-homeowners-page-shows-no-value-or-a-number-is-missing
  - what-your-homeowner-sees-and-the-monthly-email
  - upload-your-past-borrowers
shortLink: home-value
---

## How we work it out

1. We find the home in the county's records by its county and parcel number. The parcel number is the county's own number for the home. In Utah and Florida, if we don't have both, we can use its full street address. In Idaho, we need both.
2. We start with the market value in that record.
3. We adjust it, because county values can sit below or above real sale prices.
4. We bring it up to date with a home price index. An index tracks how home prices in an area go up and down.

## What the page shows

- **The value**, as one number.
- **The low and the high.** They show how far off the value could be. This is the {{term:value range}}.
- **The date.** This is the day the value is for, not the day you're looking. See {{term:as-of date}}.

::figure{image="rallyroo.homeowner-page.value"}

## What it isn't

It isn't an appraisal. No one visited the home, so the value doesn't know about a new kitchen or an old roof. Don't use it for a loan decision.

## When there's no value

We have no county value when:

- the home isn't in a place we have county values for
- the home is in Idaho, and we don't have both the county and the parcel number
- the home is in Utah or Florida, we don't have both, and the address didn't lead to one single home
- the county and parcel number don't lead to one single home
- the county's record has no value we can use
- the home is in Box Elder County

If your file has a column for the home's value, that number can show instead, with no low and no high. Leave home values out of your file. See [[a-homeowners-page-shows-no-value-or-a-number-is-missing]].

## If a homeowner says it's too high or too low

Tell them it's an estimate, and point to the low and the high, if they show. For a real number, they need an appraisal or an agent who knows the area.
