---
# FACTS-PFP-HELP-261209 §4.4 T-2 (§2B). Checked at PathfinderPro origin/main 1fc4004b: MRS/TodaysRatesTable.tsx:36-70
# (withheld row → "Contact for pricing"; comp_unconfigured → From "Set comp for <lender>"); effective-rates.ts:155-195
# (reasons comp_unconfigured, disclosure_unavailable, apr_unavailable); rate-type-program-map.ts:291-292 (HELOC and
# second-lien types always withheld). HA-421 (R-54): a lender with no pay saved has its pay form already open below its
# name under Your lenders, and the name is not a button then (LenderChips.tsx:224, :245, :283-292).
# FACTS's "no current sheet" and "no price at your lock length" causes are not
# withheld reasons in code: those fall through to Market average (T-3), so they are not written here.
# Checked again at c83804f2 (prompt 328): the APR is missing for a conventional loan above 80% loan-to-value (advertised-row-apr-basis.ts:132-140); second loans held back (rate-type-program-map.ts:302); second-lien HELOCs serve when complete (effective-rates.ts:2118-2226).
# HA-1078 (audit 32): a loan type's own saved borrower is kept when the default changes (officer-default-assumption.ts:164-171).
# HA-1079: Market average rows do show a rate with no APR (TodaysRatesTable.tsx:55-57); apr_unavailable is the picked rate's (effective-rates.ts:2614-2625).
# HA-1082: first-lien lines never compose; a second-lien line serves only with its full text (effective-rates.ts:2118-2226).
# Second read (328 amended), PathfinderPro 2c7e09bb: a lender with no pay is off and isn't priced (lender-catalog/tenant-lender-config.ts:508-516;
# effective-rates-context-platform.ts:379-380). A team loan officer who isn't the owner sees no loan types under Custom
# Assumptions (api/lenders/route.ts:636, :759; RateTypeCoverageSection.tsx:797-800).
title: A rate says "Contact for pricing"
type: troubleshooting
topic: rates
plans: [all]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  "Contact for pricing" means there is no rate we can show for that loan type right now. Most often we
  can't figure out the APR for your sample borrower. That happens with a conventional loan with less than
  20% down. Fixed second loans show it too, and so can home equity lines.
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

1. We picked a lender's rate, but we can't figure out its APR for that loan type's sample borrower. We don't show your own rate without its APR. This happens with a conventional loan with less than 20% down.
2. It is a fixed second loan or a home equity line (HELOC). A fixed second loan and a first-lien line always show **Contact for pricing**. A second-lien line shows a rate only when we can make its full disclosure.
3. A lender's pay isn't saved. This is rare, because a lender with no pay stays off. If it happens, the **From** column says **Set comp for** and the lender's name.

## Fix it

These steps are for {{plan:signature}}, {{plan:rates}} and Check Your Rate, and for the account owner on {{plan:check-your-rate-team}}. A Team loan officer doesn't see **Your lenders**: skip to the next section.

:::step{title="Read the From column" shot="pfp.my-rates.todays-rates" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner and choose **My Rates**. In **Today's rates**, find the row and read its **From** column.
:::

:::step{title="Set the lender's pay" shot="pfp.my-rates.lender-not-on" goTo="/dashboard/rates" guide="section:lenders"}
If it says **Set comp for** a lender, find that lender under **Your lenders**. Its pay form is already open below its name. Fill in your pay and save it. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::

:::step{title="Check your down payment" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
If the **From** column shows only a lender's name, check how much that loan type's borrower puts down. A conventional loan with less than 20% down can't show an APR here.

- On every plan but {{plan:signature}}, look at the loan type first. Under **Custom Assumptions**, find it and click **Assumptions for this rate**. If it has its own borrower, set **LTV (Loan-to-Value)** to 80 or less and click **Save**.
- If it uses your default, or you're on {{plan:signature}}, set **Down payment (%)** to 20 or more on your sample borrower. Then click **Save borrower**.
:::

## On Check Your Rate Team, as a loan officer

:::step{title="Use your company's lenders" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
Find **Your company's lenders**. If you can change your own, click **Set my own pay** or **Use this lender**. If they are locked, ask your owner to set the pay or turn on more lenders. Your owner can also unlock them. See [[choose-locked-or-unlocked-lenders-for-your-team]].

If **From** shows only a lender's name, set **Down payment (%)** to 20 or more on your own sample borrower. Then click **Save borrower**.
:::

## More about this

:::callout{kind="good-to-know"}
- A fixed second loan or a first-lien home equity line can't show a rate today, whatever you change.
- Rates change during the day. A row can price again after the lender's next sheet.
:::

:::callout{kind="troubleshooting"}
### It says Market average instead.
That is a different case: no lender of yours priced that loan type. See [[my-rates-show-market-average]].
:::
