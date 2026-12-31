---
# FACTS-PFP-HELP-261209 H-10 (§2B "Request a lender"). Labels checked at PathfinderPro origin/main 3648dc36.
# Free today: LENDER_CHARGE_ON = false (lender-onboarding/charge-switch.ts:22), so the button reads "Request a lender" and
# no price is read. Overlaps ★5's tip (turn-on-your-lenders-and-set-how-youre-paid): the two link to each other.
# HA-341 (R-44/R-47): on Check Your Rate Team a loan officer who isn't the owner gets no Add a lender or Request a lender
# (MyRatesSimple.tsx:59, :125-133 showOwnerCards; TeamLendersCard.tsx:131, :302-312 "Your company's lenders"), so they ask
# the owner. Close: SubmitNewLenderModal.tsx:217-218. No-reason decline: lender-onboarding/statuses.ts:76-79.
title: Ask us to add a lender
type: how-to
topic: rates
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Lender not in the list? On **My Rates**, under **Add a lender**, click **Request a lender**. Tell us the lender's
  name and where its rate sheets come from, then click **Send request**. Sending a request costs nothing today. Track it
  under **Your lender requests**. On Check Your Rate Team, loan officers ask their account owner.
path: [Your name, My Rates, Add a lender, Request a lender]
shots:
  - id: pfp.account-menu.my-rates
  - id: pfp.my-rates.add-lender
  - id: pfp.my-rates.request-lender
  - id: pfp.my-rates.lender-requests
  - id: pfp.my-rates.team-lenders
video:
  src: ask-us-to-add-a-lender.mp4
  captions: ask-us-to-add-a-lender.vtt
  poster: ask-us-to-add-a-lender.webp
  section: steps
  phone:
    src: ask-us-to-add-a-lender-phone.mp4
    poster: ask-us-to-add-a-lender-phone.webp
    madeFrom: "16b3f613"
  chapters:
    - id: open-my-rates
      title: "Open My Rates"
      startSeconds: 0
    - id: open-the-request-form
      title: "Open the request form"
      startSeconds: 9
    - id: name-the-lender
      title: "Name the lender"
      startSeconds: 17
    - id: say-where-its-rate-sheets-come-from
      title: "Say where its rate sheets come from"
      startSeconds: 23
    - id: add-a-sample-sheet-if-you-have-one
      title: "Add a sample sheet if you have one"
      startSeconds: 33
    - id: send-it
      title: "Send it"
      startSeconds: 47
    - id: check-on-it
      title: "Check on it"
      startSeconds: 55
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - how-the-rates-your-clients-see-are-made
shortLink: request-lender
---

:::callout{kind="before-you-start"}
- Search for the lender under **Add a lender** first. If it's there, add it instead. See [[turn-on-your-lenders-and-set-how-youre-paid]].
- Know the email address or web domain the lender's rate sheets come from. A web domain is the end of its web address, like lendername.com.
- On {{plan:check-your-rate-team}}, only the account's owner can request a lender. Loan officers see **Your company's lenders** instead: see the last section.
:::

## Steps

:::step{title="Open My Rates" shot="pfp.account-menu.my-rates" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner. In the menu, choose **My Rates**.
:::

:::step{title="Open the request form" shot="pfp.my-rates.add-lender" goTo="/dashboard/rates" guide="section:lenders"}
Under **Add a lender**, below **More lenders coming soon**, click **Request a lender**.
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
Click **Send request**. You see **Thank you! We will investigate adding this lender.**
:::

:::step{title="Check on it" shot="pfp.my-rates.lender-requests" goTo="/dashboard/rates" guide="section:lenders"}
Click **Close**. Your request shows under **Your lender requests**, below the button.
:::

## On Check Your Rate Team, as a loan officer

:::step{title="Ask your account owner" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
On **My Rates** you see **Your company's lenders**, with no **Add a lender** or **Request a lender**. Ask your account's owner to request the lender. Once they add it and turn it on, it shows in your company's list.
:::

## More about this

:::callout{kind="good-to-know"}
- **Checking this lender** means we're looking into getting its rate sheets.
- **Added: find it in the picker** means it's ready. Search for it under **Add a lender** and click **Add**.
- **We can't add this lender** shows the reason when we have one.
- Once it's added, set how you're paid for it to turn it on. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::
