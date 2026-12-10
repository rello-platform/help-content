---
# FACTS-PFP-HELP-261209 H-10 (§2B "Request a lender"). Labels checked at PathfinderPro origin/main 3648dc36.
# Free today: LENDER_CHARGE_ON = false (lender-onboarding/charge-switch.ts:22), so the button reads "Request a lender" and
# no price is read. Overlaps ★5's tip (turn-on-your-lenders-and-set-how-youre-paid): the two link to each other.
title: Ask us to add a lender
type: how-to
topic: rates
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "3648dc36"
quickAnswer: >-
  Lender not in the list? On **My Rates**, under **Add a lender**, press **Request a lender**. Tell us the lender's
  name and where its rate sheets come from, then press **Send request**. Sending a request costs nothing today. Track it
  under **Your lender requests**.
path: [Your name, My Rates, Add a lender, Request a lender]
shots:
  - id: pfp.my-rates.add-lender
    standIn: true
  - id: pfp.my-rates.request-lender
    standIn: true
  - id: pfp.my-rates.lender-requests
    standIn: true
video: coming-soon
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - how-the-rates-your-clients-see-are-made
shortLink: request-lender
---

:::callout{kind="before-you-start"}
- Search for the lender under **Add a lender** first. If it's there, add it instead. See [[turn-on-your-lenders-and-set-how-youre-paid]].
- Know the email address or web domain the lender's rate sheets come from.
:::

## Steps

:::step{title="Open My Rates" shot="pfp.my-rates.add-lender" goTo="/dashboard/rates" guide="section:lenders"}
Click your name in the top right corner. In the menu, choose **My Rates**.
:::

:::step{title="Open the request form" shot="pfp.my-rates.add-lender" goTo="/dashboard/rates" guide="section:lenders"}
Under **Add a lender**, below **More lenders coming soon**, press **Request a lender**.
:::

:::step{title="Name the lender" shot="pfp.my-rates.request-lender" goTo="/dashboard/rates" guide="section:lenders"}
In **Lender name**, type the lender's name.
:::

:::step{title="Say where its rate sheets come from" shot="pfp.my-rates.request-lender" goTo="/dashboard/rates" guide="section:lenders"}
In **Email address or domain the rate sheets come from**, type the address the sheets are sent from, or the lender's web domain.
:::

:::step{title="Add a sample sheet if you have one" shot="pfp.my-rates.request-lender" goTo="/dashboard/rates" guide="section:lenders"}
Under **Sample rate sheet (optional: PDF or Excel, 5 MB at most)**, add a recent rate sheet. Add anything else we should know in **Notes (optional)**.
:::

:::step{title="Send it" shot="pfp.my-rates.request-lender" goTo="/dashboard/rates" guide="section:lenders"}
Press **Send request**. You see **Thank you! We will investigate adding this lender.**
:::

:::step{title="Check on it" shot="pfp.my-rates.lender-requests" goTo="/dashboard/rates" guide="section:lenders"}
Your request shows under **Your lender requests**, below the button.
:::

## More about this

:::callout{kind="good-to-know"}
- **Checking this lender** means we're looking into getting its rate sheets.
- **Added: find it in the picker** means it's ready. Search for it under **Add a lender** and press **Add**.
- **We can't add this lender** comes with the reason.
- Once it's added, set how you're paid for it to turn it on. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::
