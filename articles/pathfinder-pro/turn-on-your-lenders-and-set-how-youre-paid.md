---
# FACTS-PFP-HELP-261209 ★5 (§2B My Rates, pay editor, the two turn-on rules). Labels checked at PathfinderPro
# origin/main 3648dc36. Two paths (R-44, HA-260): the account owner and the Signature, Rates and Check Your Rate plans
# get Add a lender / Your lenders / the pay editor; a Check Your Rate Team loan officer gets "Your company's lenders"
# instead (MyRatesSimple.tsx:56-59 showOwnerCards, :127-134; TeamLendersCard.tsx:300-306, :362 needsOwnPay, :422-454,
# :470, :582; HA-264: Use this lender opens the pay form when the company has no pay, with no Set my own pay). The schema has
# no per-section audience, so each path has its own heading. Member steps use section:lenders, which renders for both
# (MyRatesSimple.tsx:115); section:comp is owner-only.
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# Second read (328 amended), PathfinderPro 2c7e09bb: LenderChips.tsx:226, :233; CompStructureEditor.tsx:83, :413-421 (an on lender's button is Save compensation).
title: Turn on your lenders and set how you're paid
type: how-to
topic: rates
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Your rates come only from the lenders you turn on. Open **My Rates**, click **Add** next to a lender, then pick how
  you're paid for it and click **Save and turn on**. A loan officer on a Check Your Rate Team works from **Your
  company's lenders** instead.
path: [Your name, My Rates, Add a lender, Your lenders, Save and turn on]
shots:
  - id: pfp.account-menu.my-rates
  - id: pfp.my-rates.add-lender
  - id: pfp.my-rates.pay-editor
  - id: pfp.my-rates.lenders
  - id: pfp.my-rates.team-lenders
  - id: pfp.my-rates.team-lenders-member
video:
  src: turn-on-your-lenders-and-set-how-youre-paid.mp4
  captions: turn-on-your-lenders-and-set-how-youre-paid.vtt
  poster: turn-on-your-lenders-and-set-how-youre-paid.webp
  section: steps-on-your-own-plan-or-as-a-team-s-owner
  phone:
    src: turn-on-your-lenders-and-set-how-youre-paid-phone.mp4
    poster: turn-on-your-lenders-and-set-how-youre-paid-phone.webp
    madeFrom: "8e6b7f00"
  chapters:
    - id: open-my-rates
      title: "Open My Rates"
      startSeconds: 0
    - id: add-a-lender
      title: "Add a lender"
      startSeconds: 7
    - id: open-its-pay-settings
      title: "Open its pay settings"
      startSeconds: 18
    - id: pick-how-youre-paid
      title: "Pick how you're paid"
      startSeconds: 28
    - id: turn-the-lender-on
      title: "Turn the lender on"
      startSeconds: 46
    - id: add-the-rest-of-your-lenders
      title: "Add the rest of your lenders"
      startSeconds: 64
related:
  - set-the-sample-borrower-behind-your-rates
  - how-the-rates-your-clients-see-are-made
  - get-started-with-check-your-rate-team
  - get-started-with-rates
  - put-your-rates-on-your-website
  - ask-us-to-add-a-lender
shortLink: lenders
---

:::callout{kind="before-you-start"}
- Save your {{term:sample borrower}} first. A lender can't turn on until it is saved. See [[set-the-sample-borrower-behind-your-rates]].
- Know how you are paid by each lender: by the lender, or by the borrower at closing.
- Are you a loan officer on a Check Your Rate Team? Skip to the steps for you below.
:::

## Steps on your own plan, or as a team's owner

These steps are for the Signature, Rates and Check Your Rate plans, and for the owner of a Check Your Rate Team.

:::step{title="Open My Rates" shot="pfp.account-menu.my-rates" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner. In the menu, choose **My Rates**.
:::

:::step{title="Add a lender" shot="pfp.my-rates.add-lender" goTo="/dashboard/rates" guide="section:lenders"}
Go to **Add a lender**. Type a name in **Search lenders**, then click **Add**. The lender now shows under **Your lenders**.
:::

:::step{title="Open its pay settings" shot="pfp.my-rates.pay-editor" goTo="/dashboard/rates" guide="section:comp"}
Under **Your lenders**, click the lender's name. Its pay settings open. A new lender opens them by itself.
:::

:::step{title="Pick how you're paid" shot="pfp.my-rates.pay-editor" goTo="/dashboard/rates" guide="section:comp"}
Paid by the lender? Choose **Lender-paid (LPC)** and type your markup in **Markup % (LPC YSP target)**. Paid by the borrower? Choose **Borrower-paid (BPC)** and type your fee in **Fee charged**. For a dollar fee, check **Dollar amount (uncheck for % of loan)**.
:::

:::step{title="Turn the lender on" goTo="/dashboard/rates" guide="section:comp"}
Click **Save and turn on**. The button reads **Saved ✓**, and the lender now says **On**. Next to it you may see **Updated** with a time, **Rates in**, or **No rates yet** until its first rate sheet arrives. Sometimes there is no time line at all.
:::

:::step{title="Add the rest of your lenders" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:lenders"}
Do the same for each lender you work with. To turn a lender off, click **×** next to its name.
:::

## Steps as a loan officer on a Check Your Rate Team

Your company owner picks the lenders and pay. Your My Rates page shows **Your company's lenders** in place of **Add a lender** and **Your lenders**.

:::step{title="Open My Rates" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner. In the menu, choose **My Rates**. Find **Your company's lenders**.
:::

:::step{title="See if your team is locked" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
Read the line at the top of the card. If it says your company owner has locked lenders and pricing, you use the company's settings. There is nothing for you to change. You can stop here.
:::

:::step{title="Choose which lenders you use" shot="pfp.my-rates.team-lenders-member" goTo="/dashboard/rates" guide="section:lenders"}
If your team is unlocked, click **Stop using** next to a lender you don't want for your quotes. Click **Use again** to bring it back. Under **Lenders your company doesn't use**, click **Use this lender** to add one for yourself. If your company has no pay for that lender, a pay form opens instead. Fill it in as in the next step.
:::

:::step{title="Set your own pay" goTo="/dashboard/rates" guide="section:lenders"}
Did **Use this lender** open a pay form? Then your company has no pay for that lender, and the form is ready to fill in. For any other lender, click **Set my own pay** next to it. Under **How you're paid**, pick **Lender-paid** or **Borrower-paid**, then type your markup or fee. Click **Save pay and use this lender** if the form opened from **Use this lender**. Otherwise click **Save my pay**.
:::

:::step{title="Go back to the company's settings" goTo="/dashboard/rates" guide="section:lenders"}
Changed your mind? Click **Use company settings** next to that lender.
:::

## More about this

:::callout{kind="good-to-know"}
- Turn on every lender you work with. They compete on every loan type they price, and the one with the lowest cost over 5 years shows.
- You can be {{term:lender-paid}} by some lenders and {{term:borrower-paid}} by others.
- There is no default pay. A lender stays off until you save how you're paid for it.
- The list only has lenders whose {{term:rate sheet|rate sheets}} {{app}} already collects. You never send in a rate sheet yourself.
- On a Check Your Rate Team, a loan officer's changes affect only that loan officer. The company's lenders don't change.
- Your rates show in your signature, your website widget and your Check Your Rate page, based on your plan.
:::

:::callout{kind="tip"}
- Lender not in the list? Click **Request a lender** under **Add a lender**. It is free.
- **Today's rates**, lower on the page, shows which lender wins each loan, in the **From** column.
:::

:::callout{kind="troubleshooting"}
### I don't see Add a lender or Your lenders.
You are a loan officer on a Check Your Rate Team. Only the account owner sees them. Use **Your company's lenders** and the steps for loan officers above.

### It says "Off · set your pay to turn it on" or "Set your comp to turn it on."
Its pay settings are already open. Pick how you're paid and type your amount. Click **Save and turn on**, or **Save compensation** if the button says that.

### It says "Fill in the borrower below to turn this lender on."
Your sample borrower isn't saved yet. Fill it in lower on the page and click **Save borrower**. Then turn the lender on again.

### It says my Default Assumptions are missing or incomplete.
That is your sample borrower. The message names what is missing. Fill those in and save. See [[set-the-sample-borrower-behind-your-rates]].

### The lender says "Yesterday's sheet" or "Last sheet" and a date.
The lender is late. It didn't send a new rate sheet by the end of the next business day. It is only a warning. Its last sheet keeps pricing your rates for up to 7 days.
:::
