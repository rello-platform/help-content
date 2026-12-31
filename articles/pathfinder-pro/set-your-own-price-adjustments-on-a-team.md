---
# Prompt 356. Read at PathfinderPro 6d75a9ae. Section D 5 of a1-328's FRESHNESS-LIST.
# rates/my-rates-simple/TeamLendersCard.tsx:302-310 (Your company's lenders, the Locked and Unlocked lines), :440-461 (My adjustments,
# Use company settings), :592-606 (types, the count line), :625-760 (the form). Rules: lib/lender-catalog/officer-lender-layer.ts:1-23,
# :200-250 (Unlocked only; own rows replace the company's). A new row has no limits (BLANK_ADJUSTMENT), so it matches every loan
# (lib/rate-sheets/apply-adjustment-stack.ts, null matches all). Plus is cost, minus is credit: the same file's cap rule.
title: Set your own price adjustments on a team
type: how-to
topic: rates
plans: [check-your-rate-team]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  Open **My Rates** and find **Your company's lenders**. On a lender that's on, click **My adjustments**. Change, add or
  remove adjustments, then click **Save my adjustments**. They change only your quotes. Your account owner has to choose
  Unlocked first.
path: [Your name, My Rates, Your company's lenders, My adjustments]
shots:
  - id: pfp.my-rates.team-lenders-member
  - id: pfp.my-rates.my-adjustments
video:
  src: set-your-own-price-adjustments-on-a-team.mp4
  captions: set-your-own-price-adjustments-on-a-team.vtt
  poster: set-your-own-price-adjustments-on-a-team.webp
  phone:
    src: set-your-own-price-adjustments-on-a-team-phone.mp4
    poster: set-your-own-price-adjustments-on-a-team-phone.webp
    madeFrom: "74604e62"
  chapters:
    - { id: open-my-rates, title: "Open My Rates", startSeconds: 0 }
    - { id: press-my-adjustments, title: "Click My adjustments", startSeconds: 9 }
    - { id: change-the-list, title: "Change the list", startSeconds: 21 }
    - { id: save, title: "Save", startSeconds: 39 }
related:
  - whose-rates-show-on-a-team
  - choose-locked-or-unlocked-lenders-for-your-team
  - how-the-rates-your-clients-see-are-made
shortLink: my-adjustments
---

:::callout{kind="before-you-start"}
- This is for loan officers on {{plan:check-your-rate-team}}, not the account owner. The owner's settings are the company's.
- Your team must be **Unlocked**. If it's locked, ask your account owner. See [[choose-locked-or-unlocked-lenders-for-your-team]].
- These adjustments are added on top of the ones on the lender's own rate sheet. You can't change the lender's.
:::

## Steps

:::step{title="Open My Rates" shot="pfp.my-rates.team-lenders-member" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner and choose **My Rates**. Find **Your company's lenders**.
:::

:::step{title="Click My adjustments" shot="pfp.my-rates.team-lenders-member" goTo="/dashboard/rates" guide="section:lenders"}
Click **My adjustments** on the lender. You only see it on a lender that is on for you. The first time, the list starts as a copy of your company's adjustments.
:::

:::step{title="Change the list" shot="pfp.my-rates.my-adjustments" goTo="/dashboard/rates" guide="section:lenders"}
Click **Add adjustment** for a new one, or **Remove** to take one out. For each, pick a **Type**, give it a **Name** and type its **Points**. Points can be from -10 to 10. A plus number adds cost to the loan. A minus number takes cost off.
:::

:::step{title="Save" shot="pfp.my-rates.my-adjustments" goTo="/dashboard/rates" guide="section:lenders"}
Click **Save my adjustments**. The line under the lender's name then shows how many you have, with **(yours)** after it.
:::

## More about this

:::callout{kind="good-to-know"}
- **An adjustment you add isn't limited to one state or one kind of loan.** Picking a **Type** doesn't limit it either. There is one exception. Some lenders waive LLPA costs on HomeReady and Home Possible loans, so a number with the **LLPA** type may not count there.
- Saving keeps your own copy for that lender. If your company changes its adjustments later, yours stay as they are.
- To drop yours, click **My adjustments**, then **Use company adjustments**. **Use company settings** also drops your own pay for that lender, and your choice to use it or not.
- If your owner locks the team again, your adjustments are kept but not used.
:::

:::callout{kind="troubleshooting"}
### I don't see My adjustments.
Your team is locked, or the lender is off for you. Read the line at the top of **Your company's lenders**. If the lender is off, click **Use again** or **Use this lender** first.

### It says "points must be a number from -10 to 10."
Type a number, such as 0.25 or -0.125. Don't add a percent sign.
:::
