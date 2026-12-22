---
# FACTS-PFP-HELP-261209 ★10 (§2B "How a rate a client sees is made", points 1–11). Every file FACTS cites for these
# points is unchanged between f2fc9ff5 and 3648dc36 (git diff over src/lib/rate-sheets, src/lib/fees, src/trigger).
# Left out until the PFP owner confirms (FACTS §2B): whether "Pick lender" narrows the public rate, and the state and
# unit-count note. The APR fee amount is left out: fee setup is a Full PathfinderPro screen.
# Checked again at c83804f2 (prompt 328): the reprice line is out (KA, 261222); see what-late-….
# HA-1079, HA-1082, HA-1083 (audit 32): shop-rate-type-admission.ts:36-37 (no sheet APR: passed over), effective-rates.ts:2614-2625
# (picked, no APR), heloc-advertised.ts:181-199 (a line's own words), cross-lender-best.ts:866-893 (lender-paid nearest zero; borrower-paid par, then added).
# Second read (328 amended), PathfinderPro 2c7e09bb: officer-default-assumption.ts:164-171 (blank box), effective-rates.ts:2150-2204 (line), cross-lender-best.ts:714-737
# (who competes), Home Scout 1faa1ddb rate-widget-points.ts:6-9 (widget points), check-your-rate f22c7230
# HA-1093: rate-widget-points.ts:6-9, signature/quotes.js:112-128, find-your-rate/recommendation.ts:326-362 (what each place shows);
# api/embed/rates/route.ts:615-624 (the signature uses the widget's card); quotes.js:116 (no APR: left out); rate-widget-layouts.tsx:376-406 (Assumptions).
# src/signature/quotes.js:16, :122-124 (4 days) and src/browser/app.js:1870-1876 (the page's own words).
title: How the rates your clients see are made
type: explainer
topic: rates
plans: [all]
routes: [/dashboard/rates, /dashboard/rate-widget, /dashboard/email-signature, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Your rates come from the wholesale lenders you turn on. {{app}} collects their rate sheets for you each day. Each
  sheet is priced for your sample borrower, with the lender's price changes and your pay. The lender with the lowest
  cost over 5 years wins. Your signature and your website widget use that lender's prices.
shots:
  - id: pfp.my-rates.lenders
  - id: pfp.my-rates.sample-borrower
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - set-the-sample-borrower-behind-your-rates
  - put-your-rates-on-your-website
  - put-your-check-your-rate-page-live-and-share-it
shortLink: how-rates-work
---

## 1. Your lenders send their prices

{{app}} keeps one shared list of {{term:Wholesale lender|wholesale lenders}}. It collects each lender's {{term:rate sheet}} for you. You don't upload sheets. You turn lenders on.

- By default, sheets are collected three times a day, at 10 a.m., noon and 2 p.m. Mountain time. Some lenders also email their sheets in.
- A sheet stays good for up to 7 days, or until a newer one comes in.

::figure{image="pfp.my-rates.lenders" caption="Your lenders on My Rates. Each one shows when its rates came in."}

## 2. Every price is for one sample borrower

A rate only means something for a certain borrower. {{app}} picks the borrower for each loan type in this order:

1. The borrower you set for that loan type under Custom Assumptions, if every box but DTI is filled in.
2. Your {{term:sample borrower}}, if it fits that loan.
3. The {{term:Standard assumptions|standard borrower}}: a 760 credit score, a $400,000 loan ($1.1 million for jumbo), a main home, a purchase, a single-family home and a 30-day lock. A few loans differ. FHA Streamline and VA IRRRL loans are priced as a refinance. DSCR loans are priced for an investment property.

::figure{image="pfp.my-rates.sample-borrower" caption="Your sample borrower on My Rates."}

## 3. The lender adjusts the price

Each lender adds or takes off {{term:points}} for the credit score, the down payment, the loan size, the home, the loan purpose and the lock length. These are called {{term:LLPA|price adjustments}}. If the credit score is below the lowest score a lender lists, that lender makes no offer.

## 4. Your pay is added

- {{term:Lender-paid}}: your markup is added to the lender's prices, so the rate shown can go up. A cost or a credit can be left over.
- {{term:Borrower-paid}}: the borrower pays your fee at closing. **My Rates** adds the fee to the points. The points your clients see leave it out.
- There is no default pay. A lender can't turn on until you save yours.
- A home equity line is different. Your pay isn't added to it, and its words use a standard $100,000 line, not your sample borrower.

## 5. One rate is picked for each lender

On **My Rates**, how you're paid decides which of a lender's rates is picked:

- {{term:Lender-paid}}: the rate whose final price, with your pay added, is closest to zero points.
- {{term:Borrower-paid}}: **My Rates** starts at the lender's {{term:par}} rate and adds the lender's price changes and your fee as points. Your fee stays out of the points your clients see. So their rate and points can differ from **My Rates**.

Any cost or credit left over shows as points.

What your clients see depends on where they look, whichever way you're paid:

- **Your email signature** shows the rate closest to zero points, of the prices it has for that loan. On the {{plan:rates}} plan, a price you pick for a loan in your Rate Widget is used here too.
- **Your website widget** shows the price you pick under **Points**. Until you change it, that is today's par rate.
- **Your Check Your Rate page** recommends an option from the borrower's answers.

## 6. The best lender wins

Every lender you turned on that can price the loan competes for it. The winner has the lowest total cost over 5 years. Your signature and your website widget use that lender's prices. On your Check Your Rate page, the same lenders and pay are used, but the borrower's own answers take the place of your sample borrower.

## 7. The APR is worked out

For a regular loan, the {{term:APR}} adds in any points shown with the rate, standard loan fees, 15 days of prepaid interest, and mortgage insurance or government fees where they apply.

We don't show your own rate without its APR:

- If a lender's sheet has no APR for a loan, that lender is passed over for it. Another of your lenders can win, or you see the market average, or the loan is left out.
- If a rate is picked and we can't work out its APR, the loan shows "Contact for pricing" on **My Rates** and in your widget. Your email signature leaves that loan out.

A home equity line works another way. Its APR leaves out costs other than interest, and its own words list the fees.

## 8. When none of your lenders price a loan

Your own screens fill in the national {{term:Market average|market average}} for common loan types, marked "Market average." Other loan types, such as DSCR, are left out. It is never your rate, and your website widget never shows it as yours.

## 9. Late sheets

{{term:Late}} means no new sheet came by the end of the next business day. It is only a warning. The lender's last sheet keeps pricing your rates until the 7-day limit. Your email signature hides its rate line sooner, after 4 days without an update.

## 10. What your clients read under a rate

For a regular loan in your signature's rate details or your widget, clients see the rate and APR, the loan it is for and the borrower it is priced for. Then they read: "This is an estimate, not a commitment to lend or a locked rate — terms are subject to change without notice. Your actual rate, points, and terms depend on your application and qualification." If the rate has no points, the word "points" is left out. In your widget, the words at the bottom can also name your company. Clients there press **Assumptions** to read these words. If you turn off **Show "See assumptions" under the rates**, they don't show.

A home equity line has its own words. They name the credit line and its fees. Your Check Your Rate page has its own words too, based on the borrower's answers.

## 11. Every state

No state filter applies. Your lenders are licensed in all states, so your rates show for every state.

:::callout{kind="good-to-know"}
- To change the rates your clients see, change your lenders, your sample borrower or your Custom Assumptions. If you're lender-paid, changing your markup can change them too.
- Turning on more lenders gives more chances for a better rate.
:::

:::callout{kind="troubleshooting"}
### A rate says "Contact for pricing."
There is no rate we can show for that loan right now. Often the borrower for a conventional loan puts less than 20% down, so we can't work out the APR. Fixed second loans show it too, and so can home equity lines. Check the down payment for that loan type. See [[a-rate-says-contact-for-pricing]].

### A rate says "Market average."
No lender you turned on priced that loan type. Turn on a lender that has rates for it, or check the borrower it is priced for. See [[my-rates-show-market-average]].
:::
