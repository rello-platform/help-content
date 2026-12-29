---
# FACTS-RELLO-HELP-261222 HI.6 34. Short answers that point to the other guides: every sentence is one those guides already say.
# The county lookup by number or address: Property Engine ae2de4bb lib/parcel/found-number.ts, county-address.ts:221-257.
# Left out on purpose (prompt 340): prices, a sale date, a trial length, team accounts, the monthly email.
# States (R-153, prompt 474): Property Engine ae2de4bb property-facts/county-value.ts:381 (which states), :342 (Texas) and
# parcel/found-number.ts:117-199 (by address: Utah, Florida and Texas, not Idaho; :290 it needs the ZIP; :158, :288 a Texas
# county we don't hold isn't looked up). That the values are loaded, Texas in many counties and not in all, rests on Home
# Insight's notes 261223-1104Z, 261224-1036Z and 261224-1038Z (production read by that seat, not by this one).
# AUDIT 62 (HA-1880 to 1882): the address is looked up when we hold no county and number for the home, from this upload or an
# earlier one, and since #269 when they lead to a home at another address: then the home at the address is used, if one is
# found (Property Engine ae2de4bb parcel/found-number.ts:369-393, property-facts/county-value.ts:691-707). Harvest Home a3278b70 src/lib/pe-parcel-client.ts:622-673
# skips a home without street, city, state or ZIP. Nothing here about correcting a number: not proven to replace the old one.
title: Common questions about Home Insight
type: faq
topic: get-set-up
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/mlo, /broker]
audience: everyone
# Prompt 549, read at Rello 830d80452: only the question "Can I add one person without a file?" (HomeInsightLeadsTab.tsx, data-testid hi-add-one, opens /leads/new). The rest was not re-read.
# Prompt 570, 2026-12-29: the county sentences (Maryland's values loaded; by address at Property Engine e7eaa5f3
# lib/parcel/found-number.ts: Utah, Florida, Texas and Maryland, not Idaho; which counties are loaded: Homeowner Data).
# The rest was not re-read.
lastChecked: "2026-12-27"
checkedAt: "830d80452"
quickAnswer: >-
  Home Insight gives each of your past borrowers a page about their home, with your name on it. You upload your list,
  send the pages, and see who's looking. Here are short answers to what people ask most.
related:
  - get-started-with-home-insight
  - what-your-homeowner-sees-and-the-monthly-email
  - see-whos-looking-and-what-to-do-next
shortLink: common-questions
---

## What should I do first?

Save your NMLS number. Until it's in, your homeowner pages show no value, equity or loan numbers. Then follow [[get-started-with-home-insight]].

## Do my homeowners hear about their page when I upload them?

No. You send each one when you're ready. See [[send-your-homeowners-their-pages]].

## Can I add one person without a file?

Yes. On the **Home Insight** tab, press **Add one person**. See [[add-one-homeowner-by-hand]].

## What does a homeowner see?

Their home's value, equity and loan, when we have them, and homes that sold nearby. Your name is on the page. See [[what-your-homeowner-sees-and-the-monthly-email]].

## Do homeowners need a password?

No. They open their page with a link we email them. It works once and lasts 24 hours. See [[a-homeowner-cant-get-into-their-page]].

## Where do the home values come from?

They can come from county records, brought up to date with a home price index. We have county values for many homes in Utah, Florida and Maryland, in many Texas counties, and in a few Idaho counties. See [[where-a-homes-value-comes-from]].

## Why is there no value on someone's page?

The home may be in a place we have no county values for. Or we couldn't find it in the county's records. In Utah, Florida, Texas and Maryland, we start with the county and parcel number we have for the home. If we don't have both, we can use its full street address. In Idaho, we need both the county and the parcel number. See [[a-homeowners-page-shows-no-value-or-a-number-is-missing]].

## How do I know who to call?

Look for **Booked a call** under **Status** on the **Home Insight** tab, and call them first. Then open **Today**. It shows who else to call and why. See [[see-whos-looking-and-what-to-do-next]].

## What happens when someone presses Book a call?

You get a request for a call. No time is set yet, so call them and agree on one. See [[see-what-happens-when-a-homeowner-books-you]].

## Can the real estate agents I work with use it too?

Yes. You can sponsor an agent, and their clients get pages too. See [[sponsor-an-agent]].
