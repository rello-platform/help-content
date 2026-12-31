---
# FACTS-PFP-HELP-261209 ★6 (§2B card 4, AssumedBorrowerCard). Labels checked at PathfinderPro origin/main 3648dc36.
# The suggested 780 credit score is the one the plan screens show (FACTS §5 item 1: other screens differ; the PFP owner
# settles it).
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# Second read (328 amended), PathfinderPro 2c7e09bb: a type with its own borrower, or that this one doesn't fit, uses another
# (officer-default-assumption.ts:104-122, :164-171); an officer on an Unlocked team needs only pay (api/lenders/team route.ts:106-119).
title: Set the sample borrower behind your rates
type: how-to
topic: rates
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rates, /dashboard/setup]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Your rates are priced for a sample borrower, and clients see that borrower's details under the rate. On **My Rates**,
  fill in the loan amount, down payment and credit score, check the other details, and click **Save borrower**. On your
  own plan, or as a team's owner, you need this before any lender can turn on.
path: [Your name, My Rates, Set Your Default Assumptions, Save borrower]
shots:
  - id: pfp.account-menu.my-rates
  - id: pfp.my-rates.sample-borrower
video:
  src: set-the-sample-borrower-behind-your-rates.mp4
  captions: set-the-sample-borrower-behind-your-rates.vtt
  poster: set-the-sample-borrower-behind-your-rates.webp
  phone:
    src: set-the-sample-borrower-behind-your-rates-phone.mp4
    poster: set-the-sample-borrower-behind-your-rates-phone.webp
    madeFrom: "9d19b28c"
  chapters:
    - id: open-my-rates
      title: "Open My Rates"
      startSeconds: 0
    - id: find-your-sample-borrower
      title: "Find your sample borrower"
      startSeconds: 8
    - id: type-the-loan-amount
      title: "Type the loan amount"
      startSeconds: 17
    - id: type-the-down-payment
      title: "Type the down payment"
      startSeconds: 25
    - id: type-the-credit-score
      title: "Type the credit score"
      startSeconds: 33
    - id: check-the-other-details
      title: "Check the other details"
      startSeconds: 41
    - id: save-it
      title: "Save it"
      startSeconds: 54
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - how-the-rates-your-clients-see-are-made
  - get-started-with-signature
  - get-started-with-rates
  - give-a-loan-type-its-own-sample-borrower
shortLink: sample-borrower
---

:::callout{kind="before-you-start"}
- Think about the buyer most of your clients look like: how much they borrow, how much they put down, and their credit score.
:::

## Steps

:::step{title="Open My Rates" shot="pfp.account-menu.my-rates" goTo="/dashboard/rates" guide="section:sample-borrower"}
Click your name, photo or initials in the top right corner. In the menu, choose **My Rates**.
:::

:::step{title="Find your sample borrower" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
Scroll down to **Set Your Default Assumptions (Used for Email Signature)**. On the {{plan:check-your-rate}} plans it is named **Set Your Default Assumptions**.
:::

:::step{title="Type the loan amount" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
In **Loan amount**, type the loan size most of your buyers have. The screen suggests $400k.
:::

:::step{title="Type the down payment" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
In **Down payment (%)**, type the share of the price the buyer pays up front. The screen suggests 25.
:::

:::step{title="Type the credit score" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
In **Credit score**, type a score. The screen suggests 780.
:::

:::step{title="Check the other details" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
Under **Other details**, check **Occupancy**, **Purpose**, **Property type** and **Rate lock**. They start as a main home, a purchase, a single-family home and a 30-day lock.
:::

:::step{title="Save it" goTo="/dashboard/rates" guide="section:sample-borrower"}
Click **Save borrower**. If a line says **Still needed:**, fill in what it names and click **Save borrower** again.
:::

## More about this

:::callout{kind="good-to-know"}
- Clients see these details under each rate priced for this borrower. A strong borrower shows a better rate.
- If the lender pays you, the rate shown costs about zero {{term:points}}. If the borrower pays you, **My Rates** adds your fee to the points. The points your clients see leave it out.
- Loan types that have no borrower of their own use this one too, where it fits. For example, a $400k loan doesn't fit a jumbo loan, so jumbo uses a standard borrower instead.
- On your own plan, or as a team's owner, your lenders can't turn on until this is saved.
:::

:::callout{kind="tip"}
- On the {{plan:rates}} and {{plan:check-your-rate}} plans, you can give a loan type its own borrower under **Custom Assumptions**, lower on the page. This helps for VA, jumbo and other loans.
:::

:::callout{kind="troubleshooting"}
### My lender still won't turn on.
Look for a **Still needed:** line under your sample borrower. Fill in each item it names and click **Save borrower**. Then turn the lender on again. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::
