---
# FACTS-PFP-HELP-261209 §4.1 H-17 (§1.5, §2C trial). Labels checked at PathfinderPro origin/main 3648dc36
# (locked-features.ts:57,88; lock-button.ts; CyrAddOnOffer.tsx; cyr-addon/shared.ts). Trial words: R-43 ("a free 14-day
# trial the first time you add it"). The lock page and the plans page carry no data-guide key: no goTo there.
# HA-364 (R-51): the stop takes two presses: gateway/CyrAddOnOffer.tsx:836-854 @ 1fc4004b (first press :836, then "Turn off your free trial?" :844,
# "Turn off my trial" :851, "Keep my trial" :854).
title: Start a Check Your Rate free trial on Signature or Rates
type: how-to
topic: check-your-rate
plans: [signature, rates]
routes: [/dashboard/locked/check-your-rate, /dashboard/upgrade, /dashboard/check-your-rate]
audience: owner
lastChecked: "2026-12-10"
checkedAt: "3648dc36"
quickAnswer: >-
  Choose **Check Your Rate** in your menu. It shows a 🔒 on your plan. Press **Start your free 14-day trial**, then
  confirm. You get a free 14-day trial the first time you add it, and nothing is charged today.
path: [Your name, Check Your Rate, Start your free 14-day trial]
shots:
  - id: pfp.locked.check-your-rate
    standIn: true
  - id: pfp.upgrade.signature
    standIn: true
  - id: pfp.upgrade.cyr-confirm
    standIn: true
  - id: pfp.upgrade.cyr-started
    standIn: true
  - id: pfp.cyr.pages-list
    standIn: true
video: coming-soon
related:
  - put-your-check-your-rate-page-live-and-share-it
  - get-started-with-check-your-rate
  - cancel-or-manage-your-billing
  - change-your-plan
shortLink: cyr-trial
---

:::callout{kind="before-you-start"}
- Only your account's owner or an admin can start the trial.
- Have a card ready. If your account doesn't have a card yet, we ask you to add one first.
:::

## Steps

:::step{title="Open Check Your Rate" shot="pfp.locked.check-your-rate"}
Click your name in the top right corner. Choose **Check Your Rate**. On your plan it shows a 🔒.
:::

:::step{title="Go to the trial" shot="pfp.upgrade.signature"}
Press **Start your free 14-day trial**. The plans page opens on the **Check Your Rate** card.
:::

:::step{title="Read the trial terms" shot="pfp.upgrade.cyr-confirm"}
On the card, press **Start your free 14-day trial**. Read the terms under **Start your free trial?**. If there is a box to tick, tick it.
:::

:::step{title="Start the trial" shot="pfp.upgrade.cyr-confirm"}
Press **Start your free 14-day trial** again to confirm.
:::

:::step{title="Add a card if asked" shot="pfp.upgrade.cyr-started"}
If your account has no card, the card page opens. Add your card. You come back to **Your card is saved and your free trial has started. Nothing is charged today.**
:::

:::step{title="Set up your page" shot="pfp.cyr.pages-list" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Choose **Check Your Rate** in your menu again. It opens now. See [[put-your-check-your-rate-page-live-and-share-it]].
:::

## More about this

:::callout{kind="good-to-know"}
- You get a free 14-day trial the first time you add Check Your Rate. After that, the button reads **Add Check Your Rate**.
- The card shows the price after the trial.
- We email you a reminder at least 3 days before your trial ends.
- Check Your Rate is billed on its own, so nothing on your plan changes.
- To stop, press **Turn off my trial** before the trial ends. You find it on the trial card in **Settings & Billing**, under **Billing**. A box asks you to confirm: press **Turn off my trial** again, or **Keep my trial** to go back. You aren't charged, and Check Your Rate stays on until the trial ends.
:::

:::callout{kind="tip"}
- Press **Try it for yourself →** on the card to see a sample page first.
:::

:::callout{kind="troubleshooting"}
### It says only the owner or an admin can start it.
Ask your account owner to start the trial.

### It says no card was added.
Your trial hasn't started, and nothing was charged. Press the button again and add a card.

### It says my free trial is starting.
Wait a minute, then press **Refresh**.
:::
