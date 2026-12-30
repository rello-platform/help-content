---
# FACTS-PFP-HELP-261209 E-4 (§2B My Rates cards; "How a rate a client sees is made" points 7-9). Checked at
# PathfinderPro origin/main 1fc4004b. Chip lines: rates/my-rates-simple/board2-shared.tsx:61-80 (freshnessLine).
# Table rows: my-rates-simple/TodaysRatesTable.tsx:36-64 (toDisplayRow), :152, :159. Late rule:
# rate-sheets/tenant-lender-freshness.ts:20-33; 30-minute reprice window: rate-sheets/freshness-states.ts:4; 7-day limit
# then the market average: freshness-states.ts:8. Code vs FACTS: a late lender's chip names the sheet's day
# ("Yesterday's sheet", "Last sheet <date>") and reads "Late" only when that day can't be read.
# Team member (R-47): chip lines live in LenderChips (owner-only, MyRatesSimple.tsx:56-59, 127-134); a member sees
# TeamLendersCard and TodaysRatesTable (MyRatesSimple.tsx:126, 136); member edits only when Unlocked (TeamLendersCard.tsx:315).
# HA-443 (R-55): "Rates in" = fresh with no valid time, or received_time_unknown (pricing exists, its receipt time doesn't):
# board2-shared.tsx:66-67, 76-77; tenant-lender-freshness.ts:35-39, 75-81 @ 1fc4004b.
# Checked again at c83804f2 (prompt 328): the reprice words are out (KA, 261222). Only the retired per-tenant path sets
# that state (rate-sheets/ingest.ts:2820); the platform path has no writer (rate-sheet-freshness-aging.ts:54-62). The id
# and address stay as they are.
# HA-1079 (audit 32): the picked rate's APR (effective-rates.ts:2614-2625); a Market average row shows a rate with no APR.
# Second read (328 amended), PathfinderPro 2c7e09bb: an officer's buttons are Use this lender, Use again and Set my own pay (TeamLendersCard.tsx:424-447).
# Second read (328 amended), PathfinderPro 2c7e09bb: a lender with no pay is off (tenant-lender-config.ts:508-516);
# the signature's own limit is 4 days (check-your-rate f22c7230 src/signature/quotes.js:16, :122-124).
title: What "Late", "Market average" and "Contact for pricing" mean
type: explainer
topic: rates
plans: [all]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Late is a warning: no new rate sheet came in, but your rates still show. "Market average" fills in when no lender of yours prices a common loan type.
  "Contact for pricing" means there is no usable price right now.
shots:
  - id: pfp.my-rates.lenders
  - id: pfp.my-rates.todays-rates
related:
  - how-the-rates-your-clients-see-are-made
  - turn-on-your-lenders-and-set-how-youre-paid
  - lender-paid-or-borrower-paid-which-to-choose
shortLink: rate-status
---

You see these words on **My Rates**: under each lender in **Your lenders**, and in the **Today's rates** table. A loan officer on Check Your Rate Team sees only **Today's rates**.

::figure{image="pfp.my-rates.lenders" caption="Your lenders on My Rates. The line under each lender says how fresh its rates are."}

## Under each lender

- **"Updated"** and a time: the lender's {{term:rate sheet}} is current. The time is when it came in.
- **"Rates in":** the lender has rates. It doesn't say when its sheet came in, so it doesn't mean a sheet came today.
- **"Yesterday's sheet"** or **"Last sheet"** and a date: the lender is {{term:Late}}. No new sheet came by the end of the next business day.
- **"No rates yet":** this lender hasn't sent a sheet yet.

Late is only a warning. The lender's last sheet keeps pricing your rates for up to 7 days. Your email signature hides its rate line sooner, after 4 days without an update. After that, the lender's rates stop showing until a new sheet comes in.

## In Today's rates

::figure{image="pfp.my-rates.todays-rates" caption="Today's rates on My Rates. The From column names the lender, or says Market average."}

- **"Market average"** in **From**: no lender you turned on priced this loan type. Loan types with no national average, such as DSCR, are left out of the table. The row shows the national {{term:Market average|market average}} instead. It is never your rate, and your website widget never shows it as yours. Its APR and points show "—".
- **"Contact for pricing"** in **Rate**: there is no usable price for this loan type right now. No rate shows for it.
- **"Set comp for"** and a lender's name in **From**: that lender has no pay saved. Save its pay to show a rate.

## Why a loan says "Contact for pricing"

{{app}} won't show a rate it can't stand behind. Common reasons:

- We picked a lender's rate, but we can't figure out its {{term:APR}}. We don't show your own rate without one.
- The loan is a fixed second mortgage, or a home equity line {{app}} can't show the full disclosure for.
- A lender has no pay saved. This is rare, because a lender with no pay stays off.

## On Check Your Rate Team

A loan officer on a team doesn't see **Your lenders**, so there is no line under each lender. They see **Your company's lenders** and **Today's rates**, with the same words in the table.

- If your owner chose **Locked**, ask your account owner about a "Market average", "Contact for pricing" or "Set comp for" row. Only the owner changes the company's lenders and pay.
- If your owner chose **Unlocked**, you can click **Use this lender** on one your company doesn't use, or **Set my own pay**, under **Your company's lenders**. See [[lender-paid-or-borrower-paid-which-to-choose]].

:::callout{kind="troubleshooting"}
### Every row says "Market average".
None of your lenders is on, or none prices these loans. You also see **Add a lender to show your own rates**. Turn on more lenders. See [[turn-on-your-lenders-and-set-how-youre-paid]]. On a team, a loan officer asks the account owner. If the team is Unlocked, they can also click **Use this lender** under **Your company's lenders**.

### A lender has been late for days.
Its last sheet prices your rates for up to 7 days. Other lenders you turned on keep competing. If one lender stays late, turning on more lenders keeps your rates showing. On a team, the owner turns on the company's lenders.
:::
