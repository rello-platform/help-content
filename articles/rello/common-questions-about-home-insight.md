---
# FACTS-RELLO-HELP-261222 HI.6 34. Short answers that point to the other guides: every sentence is one those guides already say.
# The county lookup by number or address: Property Engine 39fbeb4 lib/parcel/found-number.ts, county-address.ts:217-258.
# Left out on purpose (prompt 340): prices, a sale date, a trial length, team accounts, the monthly email.
# States (R-153): Property Engine 39fbeb4 property-facts/county-value.ts:243 and parcel/found-number.ts:52 (by address: Utah
# and Florida only). That Florida and some Idaho counties hold values, and Texas none, rests on Home Insight's note
# 261223-1104Z (production read by that seat, not by this one).
# The last question's two sentences are who-can-see-a-homeowners-information's quick answer (checked at Rello d4ee5a62).
# AUDIT 62 (HA-1880 to 1882): the address is looked up only when we hold no county and number for the home, from this upload
# or an earlier one (Property Engine 39fbeb4 parcel/found-number.ts:205-240); Harvest Home a3278b70 src/lib/pe-parcel-client.ts:622-673
# skips a home without street, city, state or ZIP. Nothing here about correcting a number: not proven to replace the old one.
title: Common questions about Home Insight
type: faq
topic: get-set-up
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/mlo, /broker]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "7a14fc7d"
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

## What does a homeowner see?

Their home's value, equity and loan, when we have them, and homes that sold nearby. Your name is on the page. See [[what-your-homeowner-sees-and-the-monthly-email]].

## Do homeowners need a password?

No. They open their page with a link we email them. It works once and lasts 24 hours. See [[a-homeowner-cant-get-into-their-page]].

## Where do the home values come from?

They can come from county records, brought up to date with a home price index. We have county values for homes in Utah and Florida, and in some Idaho counties. See [[where-a-homes-value-comes-from]].

## Why is there no value on someone's page?

The home may be in a place we have no county values for. Or we couldn't find it in the county's records. In Utah and Florida, we use the county and parcel number we have for the home. If we don't have both, we use its full street address. In Idaho, we need both the county and the parcel number. See [[a-homeowners-page-shows-no-value-or-a-number-is-missing]].

## How do I know who to call?

Look for **Booked a call** under **Status** on the **Home Insight** tab, and call them first. Then open **Today**. It shows who else to call and why. See [[see-whos-looking-and-what-to-do-next]].

## What happens when someone presses Book a call?

You get a request for a call. No time is set yet, so call them and agree on one. See [[see-what-happens-when-a-homeowner-books-you]].

## Can the real estate agents I work with use it too?

Yes. You can sponsor an agent, and their clients get pages too. See [[sponsor-an-agent]].

## Who can see a homeowner's information?

You see every homeowner in your account. An agent you sponsor sees only their own clients: each home's value, equity and rate, and what the client did on their page. See [[who-can-see-a-homeowners-information]].
