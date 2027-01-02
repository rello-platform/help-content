---
# FACTS-PFP-HELP-261209 E-9 (§2C "What the borrower sees"). Checked at PathfinderPro origin/main 1fc4004b.
# The borrower page is drawn outside PathfinderPro (check-your-rate/CyrPreview.tsx:3-6), so this article says only what
# PathfinderPro sends it and receives back. Look: check-your-rate/site-config.ts:289-309 (default words) and the editor's
# Titles & Paragraph and Style steps. Questions: api/intakes/from-spoke/cyr-quote-mapping.ts:5-30 (the answers PathfinderPro
# receives; no co-borrower, gift funds or second loan). Options: lib/pipeline-quotes.ts:34-38, 98-108. States:
# check-your-rate/readiness.ts:94-95. Cache: api/public/check-your-rate/site/route.ts:76, 94. Preview: CyrPreview.tsx:4.
# LEFT OUT (the page's own words are not in PathfinderPro): the question wording, the consent and disclosure text, and
# what the page says when it is off. "No credit check" is quoted only as the editor's default paragraph.
# Team member (R-47): company look settings/CompanyLookSection.tsx:1-10 (owner edits, others read-only); page field wins;
# "Use company look" check-your-rate/CheckYourRateEditor.tsx:2146.
# Second read (328 amended), PathfinderPro 2c7e09bb: Home Scout 1faa1ddb find-your-rate: intake.ts:281, :358, :366-380, programs.ts:40-50,
# nonqm.ts:125-142; site-config.ts:297-298; check-your-rate f22c7230 pair-results.js:219-230 (one monthly figure).
# Prompt 394, PathfinderPro 8e550d47: the state wording in a quote's small print, check-your-rate 359a09f6 src/ui/state-wording.js:48-54, pair-results.js:427.
# Prompt 647: standard fees under the saved ones, PathfinderPro src/lib/fees/assemble-closing-costs.ts:741-760 @ f4d7072e; partial total,
# check-your-rate src/content/copy.js:976-978 @ 665df922; the link's words, PathfinderPro src/lib/gateway/identity-editor-link.ts:61-67 @ f4d7072e.
# Prompt 650: each cost counted once, PathfinderPro src/lib/fees/assemble-closing-costs.ts:762-848 @ f4d7072e.
title: What borrowers see on your Check Your Rate page
type: explainer
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate]
audience: everyone
lastChecked: "2027-01-01"
checkedAt: "f4d7072e"
quickAnswer: >-
  Borrowers answer a few questions about the loan they want. Then most see real prices from your lenders, with your
  pay, each with an APR. To get the details, they give their name, email and phone, and the quote lands in your
  Pipeline. Your page quotes in every state.
shots:
  - id: pfp.pipeline.quotes
  - id: pfp.cyr.pages-list-open-page
related:
  - put-your-check-your-rate-page-live-and-share-it
  - find-the-borrowers-who-priced-a-loan-on-your-page
  - how-the-rates-your-clients-see-are-made
  - rate-watch-what-your-borrowers-get
shortLink: borrower-view
---

## Your look and your words

The page shows what you set in the editor: your title, your top paragraph, the card's title and words, your logo (or your company name), your colors and your fonts.

- On Check Your Rate Team, each loan officer has their own page. It starts from the **Company look**: the logo, colors and fonts your account owner sets. Anything you set on your own page wins. **Use company look** goes back to the company's.
- Until you change it, your top paragraph begins: "Sick of seeing generic rates? Get one that's specific to you and your buying needs, with no credit check." Two more sentences follow.

## The questions

Borrowers say whether they want to buy or refinance. Then they give:

- the price and down payment, or for a refinance, the home's value, what they owe, and any cash out;
- the ZIP code, how they'll use the home, and the kind of home;
- a credit range, not an exact score;
- how they show their income, and how long they think they'll keep the loan;
- if it will be their main home, whether they or their spouse served in the military.

They are never asked about a co-borrower, gift funds or a second loan.

If the credit is below 550, or the building has 5 or more units, the page shows a contact form instead of prices.

## The prices

The page uses the same lenders and pay as your other rates. The borrower's own answers take the place of your sample borrower. See [[how-the-rates-your-clients-see-are-made]].

A quote can show more than one option, such as a lower cost now or a lower monthly payment. Each option shows:

- the rate and the {{term:APR}};
- one monthly payment, before property taxes and homeowners insurance;
- what that rate costs at closing, or the lender credit it gives;
- the loan term.

Under the options, the page also shows **Estimated closing costs**: fees like the appraisal, title and settlement. It uses the fees you saved. Standard fees fill the gaps where we have them, and each cost is counted once. If a cost has no figure yet, the total leaves it out and the page names it. To enter your own, open **Settings & Billing** (**Settings** on {{term:Full PathfinderPro}}), choose the **Costs & Defaults** tab, and click **Open →** beside **Closing costs**. On Check Your Rate Team, the account owner's fees are used on every page. See [[add-your-closing-costs]].

Your page quotes in every state. The states you turn on under **State advertising disclosures**, in **Add your Licensing Info and Logo** (**Licensing & contact** on {{term:Full PathfinderPro}}), don't change that. They add the state's advertising wording to a quote, once, in the small print below the prices. To see which quotes show it, read [[turn-on-a-states-advertising-wording]].

## When they ask for the details

To get the details, the borrower gives a name, email and phone. The quote then lands in **Pipeline (Quotes)**, or **Pipeline** on {{plan:signature}}, {{plan:rates}} and {{term:Full PathfinderPro}}, under **Quotes**. See [[find-the-borrowers-who-priced-a-loan-on-your-page]].

::figure{image="pfp.pipeline.quotes" caption="A borrower's quote in Pipeline, under Quotes."}

## See it for yourself

:::step{title="Open your page" shot="pfp.cyr.pages-list-open-page" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Open **Check Your Rate** from the menu. On your main page's row, click **Open page**. Price a loan the way a borrower would.
:::

:::callout{kind="good-to-know"}
- The **Live preview** in the editor shows your page's look with sample numbers. Open your page to see real prices.
- A change you make reaches your live page in about a minute.
- Your page shows to borrowers only while **Page on** is switched on.
:::
