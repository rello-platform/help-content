---
# FACTS-PFP-HELP-261209 ★5 (§2B My Rates, pay editor, the two turn-on rules). Labels checked at PathfinderPro
# origin/main 3648dc36. goTo is left out: PathfinderPro's data-guide keys carry a colon, which the build refuses
# (wave-1 BLOCKER). The intended keys are in a comment in each step.
title: Turn on your lenders and set how you're paid
type: how-to
topic: rates
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "3648dc36"
quickAnswer: >-
  Your rates come only from the lenders you turn on. Open **My Rates**, press **Add** next to a lender, then pick how
  you're paid for it and press **Save and turn on**. Fill in your sample borrower first, or the lender can't turn on.
path: [Your name, My Rates, Add a lender, Your lenders, Save and turn on]
shots:
  - id: pfp.my-rates.lenders
    standIn: true
  - id: pfp.my-rates.add-lender
    standIn: true
  - id: pfp.my-rates.pay-editor
    standIn: true
video: coming-soon
related:
  - set-the-sample-borrower-behind-your-rates
  - how-the-rates-your-clients-see-are-made
  - get-started-with-rates
  - put-your-rates-on-your-website
shortLink: lenders
---

:::callout{kind="before-you-start"}
- Save your {{term:sample borrower}} first. A lender can't turn on until it is saved. See [[set-the-sample-borrower-behind-your-rates]].
- Know how you are paid by each lender: by the lender, or by the borrower at closing.
:::

## Steps

:::step{title="Open My Rates" shot="pfp.my-rates.lenders"}
<!-- goTo: /dashboard/rates · guide section:lenders -->
Click your name in the top right corner. In the menu, choose **My Rates**.
:::

:::step{title="Add a lender" shot="pfp.my-rates.add-lender"}
<!-- goTo: /dashboard/rates · guide section:lenders -->
Go to **Add a lender**. Type a name in **Search lenders**, then press **Add**. The lender now shows under **Your lenders**.
:::

:::step{title="Open its pay settings" shot="pfp.my-rates.pay-editor"}
<!-- goTo: /dashboard/rates · guide section:comp -->
Under **Your lenders**, press the lender's name. Its pay settings open. A new lender opens them by itself.
:::

:::step{title="Pick how you're paid" shot="pfp.my-rates.pay-editor"}
<!-- goTo: /dashboard/rates · guide section:comp -->
Paid by the lender? Choose **Lender-paid (LPC)** and type your markup in **Markup % (LPC YSP target)**. Paid by the borrower? Choose **Borrower-paid (BPC)** and type your fee in **Fee charged**. For a dollar fee, tick **Dollar amount (uncheck for % of loan)**.
:::

:::step{title="Turn the lender on" shot="pfp.my-rates.pay-editor"}
<!-- goTo: /dashboard/rates · guide section:comp -->
Press **Save and turn on**. The button reads **Saved ✓**. The lender now says **On**, with the time its rates came in.
:::

:::step{title="Add the rest of your lenders" shot="pfp.my-rates.lenders"}
<!-- goTo: /dashboard/rates · guide section:lenders -->
Do the same for each lender you work with. To turn a lender off, press **×** next to its name.
:::

## More about this

:::callout{kind="good-to-know"}
- Turn on every lender you work with. They all compete on every loan, and the one with the lowest cost over 5 years shows.
- You can be {{term:lender-paid}} by some lenders and {{term:borrower-paid}} by others.
- There is no default pay. A lender stays off until you save how you're paid for it.
- The list only has lenders whose {{term:rate sheet|rate sheets}} {{app}} already collects. You never send in a rate sheet yourself.
- Your rates show in your signature, your website widget and your Check Your Rate page, based on your plan.
:::

:::callout{kind="tip"}
- Lender not in the list? Press **Request a lender** under **Add a lender**. It is free.
- **Today's rates**, lower on the page, shows which lender wins each loan, in the **From** column.
:::

:::callout{kind="troubleshooting"}
### It says "Set your comp to turn it on."
Open the lender's pay settings, pick how you're paid, and press **Save and turn on**.

### It says "Fill in the borrower below to turn this lender on."
Your sample borrower isn't saved yet. Fill it in lower on the page and press **Save borrower**. Then turn the lender on again.

### It says my Default Assumptions are missing or incomplete.
That is your sample borrower. The message names what is missing. Fill those in and save. See [[set-the-sample-borrower-behind-your-rates]].

### The lender says "Late."
The lender didn't send a new rate sheet by the end of the next business day. It is only a warning. Your rates keep showing.
:::
