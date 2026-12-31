---
# FACTS-PFP-HELP-261209 §4.1 H-20. Labels checked at PathfinderPro origin/main 3648dc36
# (rates/my-rates-simple/TeamLendersCard.tsx; lender-catalog/officer-lender-layer.ts:47-56, :102 no row = Locked).
# Title: FACTS's "Lock or unlock lenders for your team" starts with "Lock", which HOW_TO_VERBS (src/schema.ts:76)
# refuses; this title keeps the meaning (KA asked in the a4-91 paste-back).
title: Choose locked or unlocked lenders for your team
type: how-to
topic: check-your-rate
plans: [check-your-rate-team]
routes: [/dashboard/rates]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  On **My Rates**, find **Lenders and pricing for your team**. Pick **Locked** so every loan officer uses the company's
  lenders and pricing. Pick **Unlocked** so each officer can change their own. New teams start Locked.
path: [Your name, My Rates, Lenders and pricing for your team]
shots:
  - id: pfp.account-menu.my-rates-team
  - id: pfp.my-rates.team-choice
  - id: pfp.my-rates.team-lenders-member
video:
  src: choose-locked-or-unlocked-lenders-for-your-team.mp4
  captions: choose-locked-or-unlocked-lenders-for-your-team.vtt
  poster: choose-locked-or-unlocked-lenders-for-your-team.webp
  phone:
    src: choose-locked-or-unlocked-lenders-for-your-team-phone.mp4
    poster: choose-locked-or-unlocked-lenders-for-your-team-phone.webp
    madeFrom: "5cb75383"
  chapters:
    - { id: open-my-rates, title: "Open My Rates", startSeconds: 0 }
    - { id: find-the-team-card, title: "Find the team card", startSeconds: 9 }
    - { id: pick-locked-or-unlocked, title: "Pick Locked or Unlocked", startSeconds: 14 }
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - get-started-with-check-your-rate-team
  - how-the-rates-your-clients-see-are-made
  - set-your-own-price-adjustments-on-a-team
shortLink: team-lenders
---

:::callout{kind="before-you-start"}
- Only your company's owner account can make this choice.
- Turn on the company's lenders and set the company's pay first. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::

## Steps

:::step{title="Open My Rates" shot="pfp.account-menu.my-rates-team" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner and choose **My Rates**.
:::

:::step{title="Find the team card" shot="pfp.my-rates.team-choice" goTo="/dashboard/rates" guide="section:lenders"}
Find **Lenders and pricing for your team**.
:::

:::step{title="Pick Locked or Unlocked" shot="pfp.my-rates.team-choice" goTo="/dashboard/rates" guide="section:lenders"}
Pick **Locked** or **Unlocked**. It saves right away and says what changed.
:::

## More about this

:::callout{kind="good-to-know"}
- **Locked**: every loan officer uses the company's lenders and pricing. Only you can change them.
- **Unlocked**: each loan officer starts with the company's lenders and pricing and can change their own. Their changes affect only them.
- A new team starts **Locked**.
- When it is unlocked, officers see **Your company's lenders**. They can click **Stop using** or **Use again** on a lender, and **Set my own pay**. **Use company settings** goes back to the company's.
- You can switch back at any time.

::figure{image="pfp.my-rates.team-lenders-member"}
:::

:::callout{kind="troubleshooting"}
### I don't see the team card.
It shows only on {{plan:check-your-rate-team}}, and only for the owner account.

### It says "Couldn't save the setting. Please try again."
Pick your choice again.

### An officer says they can't change their lenders.
Your team is **Locked**. Pick **Unlocked** if you want them to set their own.
:::
