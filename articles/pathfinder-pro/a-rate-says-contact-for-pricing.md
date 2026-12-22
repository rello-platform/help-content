---
# FACTS-PFP-HELP-261209 §4.4 T-2 (§2B). Checked at PathfinderPro origin/main 1fc4004b: MRS/TodaysRatesTable.tsx:36-70
# (withheld row → "Contact for pricing"; comp_unconfigured → From "Set comp for <lender>"); effective-rates.ts:155-195
# (reasons comp_unconfigured, disclosure_unavailable, apr_unavailable); rate-type-program-map.ts:291-292 (HELOC and
# second-lien types always withheld). HA-421 (R-54): a lender with no pay saved has its pay form already open below its
# name under Your lenders, and the name is not a button then (LenderChips.tsx:224, :245, :283-292).
# FACTS's "no current sheet" and "no price at your lock length" causes are not
# withheld reasons in code: those fall through to Market average (T-3), so they are not written here.
# Checked again at c83804f2 (prompt 328): the APR is missing for a conventional loan above 80% loan-to-value (advertised-row-apr-basis.ts:132-140); second loans held back (rate-type-program-map.ts:302); second-lien HELOCs serve when complete (effective-rates.ts:2118-2226).
title: A rate says "Contact for pricing"
type: troubleshooting
topic: rates
plans: [all]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "c83804f2"
quickAnswer: >-
  "Contact for pricing" means there is no rate we can show for that loan type right now. Most often a lender's pay
  isn't set, or we can't work out the APR for your sample borrower. That happens with a conventional loan with less than
  20% down. Second loans and most HELOCs show it too.
path: [Your name, My Rates, Today's rates]
shots:
  - id: pfp.my-rates.todays-rates
  - id: pfp.my-rates.sample-borrower
  - id: pfp.my-rates.team-lenders
  - id: pfp.my-rates.lender-not-on
related:
  - how-the-rates-your-clients-see-are-made
  - turn-on-your-lenders-and-set-how-youre-paid
  - my-lender-wont-turn-on
  - choose-locked-or-unlocked-lenders-for-your-team
shortLink: contact-for-pricing
---

## What you see

In **Today's rates** on **My Rates**, a loan shows **Contact for pricing** where the rate should be, with no APR and no points.

## Likely causes

1. The lender that would price it has no pay saved. Then the **From** column says **Set comp for** and the lender's name.
2. We can't work out the APR for that loan and your sample borrower. {{app}} never shows a rate without its APR. This happens most with a conventional loan with less than 20% down.
3. It is a second loan or a HELOC. A fixed second loan always shows **Contact for pricing**. A HELOC shows it unless we have the details the ad rules ask for from that lender.

## Fix it

These steps are for {{plan:signature}}, {{plan:rates}} and Check Your Rate, and for the account owner on {{plan:check-your-rate-team}}. A Team loan officer doesn't see **Your lenders**: skip to the next section.

:::step{title="Read the From column" shot="pfp.my-rates.todays-rates" goTo="/dashboard/rates" guide="section:lenders"}
Click your name in the top right corner and choose **My Rates**. In **Today's rates**, find the row and read its **From** column.
:::

:::step{title="Set the lender's pay" shot="pfp.my-rates.lender-not-on" goTo="/dashboard/rates" guide="section:lenders"}
If it says **Set comp for** a lender, find that lender under **Your lenders**. Its pay form is already open below its name. Fill in your pay and save it. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::

:::step{title="Check your down payment" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
If the **From** column shows only a lender's name, look at **Down payment (%)** on your sample borrower. A conventional loan with less than 20% down can't show an APR here. Type 20 or more, press **Save borrower**, then look again.
:::

## On Check Your Rate Team, as a loan officer

:::step{title="Use your company's lenders" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
Find **Your company's lenders**. If you can change your own, press **Set my own pay** or **Use this lender**. If they are locked, ask your owner to set the pay or turn on more lenders. Your owner can also unlock them. See [[choose-locked-or-unlocked-lenders-for-your-team]].
:::

## More about this

:::callout{kind="good-to-know"}
- A fixed second loan can't show a rate today, whatever you change. Most HELOCs can't either.
- Rates change during the day. A row can price again after the lender's next sheet.
:::

:::callout{kind="troubleshooting"}
### It says Market average instead.
That is a different case: no lender of yours priced that loan type. See [[my-rates-show-market-average]].
:::
