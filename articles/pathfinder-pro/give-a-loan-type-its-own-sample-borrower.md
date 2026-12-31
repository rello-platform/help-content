---
# FACTS-PFP-HELP-261209 H-9 (§2B card 5, Custom Assumptions). Labels checked at PathfinderPro origin/main 3648dc36.
# "Pick lender" is left out on purpose: FACTS §2B asks the PFP owner to confirm what it changes before an article says.
# The category tab names come from @rello-platform/rate-types, not PFP, so the article doesn't quote them.
# HA-1080 (audit 32): the warning's own words, RateTypeCoverageSection.tsx:461-463.
# Second read (328 amended), PathfinderPro 2c7e09bb: a row with a blank box is skipped (officer-default-assumption.ts:164-171;
# platform-default-assumption.ts:146-167); Set to Default saves at once (copy-default/route.ts:175-205); no loan types show
# without a lender of the person's own (api/lenders/route.ts:636, :759; RateTypeCoverageSection.tsx:768-800).
title: Give a loan type its own sample borrower
type: how-to
topic: rates
plans: [rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Some loans need their own sample borrower, such as VA, jumbo or DSCR. On **My Rates**, open **Custom Assumptions**,
  pick the loan type, fill in every box under **Assumptions for this rate** and click **Save**. Loan types without one use your default
  where it fits, or the standard one.
path: [Your name, My Rates, Custom Assumptions]
shots:
  - id: pfp.account-menu.my-rates
  - id: pfp.my-rates.custom-assumptions
  - id: pfp.my-rates.assumptions-open
  - id: pfp.my-rates.set-default
  - id: pfp.my-rates.match-all-confirm
video:
  src: give-a-loan-type-its-own-sample-borrower.mp4
  captions: give-a-loan-type-its-own-sample-borrower.vtt
  poster: give-a-loan-type-its-own-sample-borrower.webp
  phone:
    src: give-a-loan-type-its-own-sample-borrower-phone.mp4
    poster: give-a-loan-type-its-own-sample-borrower-phone.webp
    madeFrom: "b25b5a7d"
  chapters:
    - id: open-my-rates
      title: "Open My Rates"
      startSeconds: 0
    - id: find-custom-assumptions
      title: "Find Custom Assumptions"
      startSeconds: 8
    - id: pick-the-loan-type
      title: "Pick the loan type"
      startSeconds: 15
    - id: open-its-assumptions
      title: "Open its assumptions"
      startSeconds: 24
    - id: fill-it-in-and-save
      title: "Fill it in and save"
      startSeconds: 37
    - id: open-set-default
      title: "Open Set Default"
      startSeconds: 55
    - id: match-all-to-it
      title: "Match all to it"
      startSeconds: 66
    - id: confirm
      title: "Confirm"
      startSeconds: 77
related:
  - set-the-sample-borrower-behind-your-rates
  - how-the-rates-your-clients-see-are-made
  - turn-on-your-lenders-and-set-how-youre-paid
shortLink: loan-type-borrower
# R-47: Custom Assumptions renders for every Check Your Rate Team officer (rates/page.tsx:35 gateway-cyr; MyRatesSimple.tsx:140-145,
# outside showOwnerCards); its writes are the officer's own (api/agent/assumptions/[rateType]/route.ts:399, session.agentId).
---

:::callout{kind="before-you-start"}
- Save your main sample borrower and turn on a lender first. The list shows only loan types your lenders have rates for. See [[set-the-sample-borrower-behind-your-rates]].
:::

## Steps

### Set one loan type

:::step{title="Open My Rates" shot="pfp.account-menu.my-rates" goTo="/dashboard/rates" guide="section:rate-assumptions"}
Click your name, photo or initials in the top right corner. In the menu, choose **My Rates**.
:::

:::step{title="Find Custom Assumptions" shot="pfp.my-rates.custom-assumptions" goTo="/dashboard/rates" guide="section:rate-assumptions"}
Scroll down to **Custom Assumptions**, below your sample borrower.
:::

:::step{title="Pick the loan type" shot="pfp.my-rates.custom-assumptions" goTo="/dashboard/rates" guide="section:rate-assumptions"}
Pick the kind of loan: click its tab, or on a phone choose it from the list. Then find the loan type.
:::

:::step{title="Open its assumptions" shot="pfp.my-rates.assumptions-open" goTo="/dashboard/rates" guide="section:rate-assumptions"}
Click **Assumptions for this rate** on that loan type. To start from your default borrower, click **Set to Default**. That saves it for this loan type right away.
:::

:::step{title="Fill it in and save" goTo="/dashboard/rates" guide="section:rate-assumptions"}
Fill in every box to fit this loan's usual borrower. Only **DTI (Debt-to-Income)** can stay blank. If another box is blank, this borrower isn't used. Then click **Save**.
:::

### Copy your default to every loan type

:::step{title="Open Set Default" shot="pfp.my-rates.custom-assumptions" goTo="/dashboard/rates" guide="section:rate-assumptions"}
In **Custom Assumptions**, click **Set Default**. Once a default is saved, it reads **Default set · Set Default**.
:::

:::step{title="Match all to it" shot="pfp.my-rates.set-default" goTo="/dashboard/rates" guide="section:rate-assumptions"}
Click **Match all to Default**. A warning names any loan types your default doesn't fit. Those are skipped.
:::

:::step{title="Confirm" shot="pfp.my-rates.match-all-confirm" goTo="/dashboard/rates" guide="section:rate-assumptions"}
Click **Proceed**. Your default is copied to every loan type it fits. If one of them already had its own values, they are overwritten.
:::

## More about this

:::callout{kind="good-to-know"}
- Click **Assumptions for this rate** to see which borrower a loan type uses. If it has none of its own, a note says if it uses your default or the standard one.
- **Using your default assumptions** means your main sample borrower fits this loan.
- **Your default doesn't fit this loan** means it uses the standard borrower instead. For example, a $400k loan doesn't fit a jumbo loan.
- {{term:Standard assumptions}} are {{app}}'s sample borrower for a loan type you haven't set.
- **Set Default** changes the same default borrower as **Set Your Default Assumptions** on this page.
- On the {{plan:signature}} plan, **Custom Assumptions** isn't on the page.
- On {{plan:check-your-rate-team}}, the account owner can set a borrower for each loan type here. Other loan officers don't see the loan types yet. They can still change their own default borrower.
:::

:::callout{kind="tip"}
- To go back to the default for one loan type, click **Remove** on it. Your browser asks you to confirm. Click **OK**.
:::
