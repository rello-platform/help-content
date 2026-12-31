---
# FACTS-PFP-HELP-261209 §4.4 T-3 (§2B point 8). Checked at PathfinderPro origin/main 1fc4004b:
# MRS/TodaysRatesTable.tsx:8,54 (fred_fallback → From "Market average", APR and points "—"), :159 ("Add a lender to show
# your own rates"); api/my/rate-sheets/effective/route.ts:13-23; rate-widget-explainer-copy.ts:5-9;
# apply-adjustment-stack.ts (below the lowest credit band → no offer); MyRatesSimple.tsx:140-145 (Custom Assumptions on
# Rates and Check Your Rate only).
# Second read (328 amended), PathfinderPro 2c7e09bb: a type no lender has rates for is hidden (coverage-visibility.ts:22-24);
# its own saved borrower is kept (officer-default-assumption.ts:164-171); the email copy holds every row (TodaysRatesTable.tsx:73-77).
title: My rates show "Market average"
type: troubleshooting
topic: rates
plans: [all]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  "Market average" means no lender you turned on priced that loan type, so your screen shows the national average
  instead. It is never shown as your rate on your website. Turn on a lender that has rates for that loan type, or check
  the sample borrower it is priced for.
path: [Your name, My Rates, Today's rates]
shots:
  - id: pfp.my-rates.lenders
  - id: pfp.my-rates.add-lender
  - id: pfp.my-rates.sample-borrower
  - id: pfp.my-rates.assumptions-open
  - id: pfp.my-rates.team-lenders
related:
  - how-the-rates-your-clients-see-are-made
  - turn-on-your-lenders-and-set-how-youre-paid
  - set-the-sample-borrower-behind-your-rates
  - give-a-loan-type-its-own-sample-borrower
  - ask-us-to-add-a-lender
  - choose-locked-or-unlocked-lenders-for-your-team
shortLink: market-average
---

## What you see

In **Today's rates**, the **From** column says **Market average**, and APR and points show a dash. If every row says it, the table says **Add a lender to show your own rates**.

## Likely causes

1. You have no lender turned on yet.
2. None of your lenders offers that loan type.
3. Your sample borrower doesn't fit the loan. For example, a credit score below the lowest one the lender prices gets no offer.

## Fix it

These steps are for {{plan:signature}}, {{plan:rates}} and Check Your Rate, and for the account owner on {{plan:check-your-rate-team}}. A Team loan officer doesn't see **Your lenders**: skip to the next section.

:::step{title="Check that your lenders are on" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner and choose **My Rates**. Under **Your lenders**, check that each lender says **On**. If none does, see [[my-lender-wont-turn-on]].
:::

:::step{title="Turn on more lenders" shot="pfp.my-rates.add-lender" goTo="/dashboard/rates" guide="section:lenders"}
Add more lenders and turn them on, so more lenders compete for that loan type. See [[turn-on-your-lenders-and-set-how-youre-paid]]. Is the lender you want missing from the list? See [[ask-us-to-add-a-lender]].
:::

:::step{title="Check your sample borrower" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
Under **Set Your Default Assumptions**, check that the credit score and loan amount make sense for most of your loans. If the loan type has its own borrower under **Custom Assumptions**, check that one instead. See [[set-the-sample-borrower-behind-your-rates]].
:::

:::step{title="Give the loan type its own borrower" shot="pfp.my-rates.assumptions-open" goTo="/dashboard/rates" guide="section:rate-assumptions"}
On {{plan:rates}} and Check Your Rate, scroll to **Custom Assumptions**. Find that loan type and click **Assumptions for this rate**. Give it its own borrower, like a jumbo loan amount, then click **Save**. Is it not in the list? Then none of your lenders has rates for it, so turn on a lender that does. See [[give-a-loan-type-its-own-sample-borrower]].
:::

## On Check Your Rate Team, as a loan officer

:::step{title="Use your company's lenders" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
Find **Your company's lenders**. If you can change your own, click **Use this lender** on one your company doesn't use. If they are locked, ask your owner to turn on more lenders. Your owner can also unlock them. See [[choose-locked-or-unlocked-lenders-for-your-team]].
:::

## More about this

:::callout{kind="good-to-know"}
- The market average is the national average from the Federal Reserve's public data. It is never your rate.
- It shows on your own screens, so you can see the gap. **Copy as email table** copies those rows too, so check them before you send.
- Your website's rate widget never shows the market average as your rate.
:::
