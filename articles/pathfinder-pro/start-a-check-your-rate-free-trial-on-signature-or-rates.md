---
# FACTS-PFP-HELP-261209 §4.1 H-17 (§1.5, §2C trial). Labels checked at PathfinderPro origin/main 3648dc36
# (locked-features.ts:57,88; lock-button.ts; CyrAddOnOffer.tsx; cyr-addon/shared.ts). Trial words: R-43 ("a free 14-day
# trial the first time you add it"). The lock page and the plans page carry no data-guide key: no goTo there.
# HA-364 (R-51): the stop takes two presses: gateway/CyrAddOnOffer.tsx:836-854 @ 1fc4004b (first press :836, then "Turn off your free trial?" :844,
# "Turn off my trial" :851, "Keep my trial" :854).
# R-114 (prompt 310): step 4's second sentence is the card-on-file outcome, read at PathfinderPro f0c767c0: "Check Your Rate is on. Your
# free trial runs until <date>." cyr-addon/service.ts:141; the terms under it (Price after the trial, Reminder, Cancellation)
# cyr-addon/shared.ts:81-85, drawn by CyrAddOnOffer.tsx:517-524. The same words and labels are at 3648dc36 (service.ts:139, shared.ts:81-85).
title: Start a Check Your Rate free trial on Signature or Rates
type: how-to
topic: check-your-rate
plans: [signature, rates]
routes: [/dashboard/locked/check-your-rate, /dashboard/upgrade, /dashboard/check-your-rate]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Choose **Check Your Rate** in your menu. It shows a 🔒 on your plan. Click **Start your free 14-day trial**, then
  confirm. You get a free trial the first time you add it, and nothing is charged today. The trial is usually 14 days,
  and the screen shows the day it ends.
path: [Your name, Check Your Rate, Start your free 14-day trial]
shots:
  - id: pfp.locked.check-your-rate
  - id: pfp.upgrade.signature
  - id: pfp.upgrade.cyr-confirm
  - id: pfp.upgrade.cyr-started
  - id: pfp.account-menu.check-your-rate
video:
  src: start-a-check-your-rate-free-trial-on-signature-or-rates.mp4
  captions: start-a-check-your-rate-free-trial-on-signature-or-rates.vtt
  poster: start-a-check-your-rate-free-trial-on-signature-or-rates.webp
  phone:
    src: start-a-check-your-rate-free-trial-on-signature-or-rates-phone.mp4
    poster: start-a-check-your-rate-free-trial-on-signature-or-rates-phone.webp
    madeFrom: "6b135573"
  chapters:
    - id: open-check-your-rate
      title: "Open Check Your Rate"
      startSeconds: 0
    - id: go-to-the-trial
      title: "Go to the trial"
      startSeconds: 9
    - id: read-the-trial-terms
      title: "Read the trial terms"
      startSeconds: 17
    - id: start-the-trial
      title: "Start the trial"
      startSeconds: 29
    - id: add-a-card-if-asked
      title: "Add a card if asked"
      startSeconds: 45
    - id: set-up-your-page
      title: "Set up your page"
      startSeconds: 56
related:
  - put-your-check-your-rate-page-live-and-share-it
  - get-started-with-check-your-rate
  - cancel-or-manage-your-billing
  - change-your-plan
  - add-your-closing-costs
shortLink: cyr-trial
---

:::callout{kind="before-you-start"}
- Only your account's owner or an admin can start the trial.
- Have a card ready. If your account doesn't have a card yet, we ask you to add one first.
:::

## Steps

:::step{title="Open Check Your Rate" shot="pfp.locked.check-your-rate"}
Click your name, photo or initials in the top right corner. Choose **Check Your Rate**. On your plan it shows a 🔒.
:::

:::step{title="Go to the trial" shot="pfp.upgrade.signature"}
Click **Start your free 14-day trial**. The plans page opens on the **Check Your Rate** card.
:::

:::step{title="Read the trial terms" shot="pfp.upgrade.cyr-confirm"}
On the card, click **Start your free 14-day trial**. Read the terms under **Start your free trial?**. If there is a box to check, check it.
:::

:::step{title="Start the trial" shot="pfp.upgrade.cyr-confirm"}
Click **Start your free 14-day trial** again to confirm. If your account already has a card, the card then says **Check Your Rate is on. Your free trial runs until** the date your trial runs until, and lists the price after the trial, your reminder and how to cancel.
:::

:::step{title="Add a card if asked" shot="pfp.upgrade.cyr-started"}
If your account has no card, the card page opens. Add your card. You come back to **Your card is saved and your free trial has started. Nothing is charged today.**
:::

:::step{title="Set up your page" shot="pfp.account-menu.check-your-rate" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Choose **Check Your Rate** in your menu again. It opens now. See [[put-your-check-your-rate-page-live-and-share-it]].
:::

## More about this

:::callout{kind="good-to-know"}
- You get a free trial the first time you add Check Your Rate. The trial is usually 14 days, and the screen shows the day it ends. After that, the button reads **Add Check Your Rate**.
- The card shows the price after the trial.
- We email you a reminder at least 3 days before your trial ends.
- Check Your Rate is billed on its own, so nothing on your plan changes.
- To stop, click **Turn off my trial** before the trial ends. You find it on the trial card in **Settings & Billing**, under **Billing**. A box asks you to confirm: click **Turn off my trial** again, or **Keep my trial** to go back. You aren't charged, and Check Your Rate stays on until the trial ends.
:::

:::callout{kind="tip"}
- Click **Try it for yourself →** on the card to see a sample page first.
:::

:::callout{kind="troubleshooting"}
### It says only the owner or an admin can start it.
Ask your account owner to start the trial.

### It says no card was added.
Your trial hasn't started, and nothing was charged. Click the button again and add a card.

### It says my free trial is starting.
Wait a minute, then click **Refresh**.
:::
