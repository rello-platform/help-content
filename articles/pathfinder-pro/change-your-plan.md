---
# FACTS-PFP-HELP-261209 §4.1 H-18 (§1.5 "Change plan"). Labels checked at PathfinderPro origin/main 3648dc36
# (UpgradeSalesPage.tsx, PlanSwitchPanel.tsx, plan-switch/outcome.ts:156-178, billing-owner-lines.ts). The plans page
# carries no data-guide key: no goTo.
# HA-602 (R-65): the unused-time credit line (FACTS §1.5 / PFP-GATEWAY spec §4.10) is gone: PathfinderPro shows the
# billing preview's own lines as sent, never computed (PlanSwitchPanel.tsx:7-10), each line and its Total (:215-228), Due
# now when sent (:233-237), and only the confirm sends the change (:756-790) @ 1fc4004b.
# HA-364 (R-51): with requiresConfirmation the terms box is not on the preview (components/gateway/PlanSwitchPanel.tsx:739-740)
# but inside the Review and confirm dialog (:315-326, opened by :774); Confirm the change stays off until it is checked (:336-339) @ 1fc4004b.
# Second read (328 amended), PathfinderPro 2c7e09bb: UpgradeSalesPage.tsx:188-202, :668-675; Rello 9920c58f billing/switch/plan.ts:57-58, :418
# (no switch during a plan's own trial).
title: Change your plan
type: how-to
topic: plan-billing
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/upgrade]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Open the plans page and click **Switch to** the plan you want. You see the exact price, **Total** and **Due now**,
  before anything changes. Only your account's owner or an admin can change the plan.
path: [Upgrade, Switch to]
shots:
  - id: pfp.upgrade.signature
  - id: pfp.upgrade.rates-card
  - id: pfp.upgrade.change-your-plan
  - id: pfp.upgrade.plan-preview
  - id: pfp.upgrade.plan-confirm
video:
  src: change-your-plan.mp4
  captions: change-your-plan.vtt
  poster: change-your-plan.webp
  phone:
    src: change-your-plan-phone.mp4
    poster: change-your-plan-phone.webp
    madeFrom: "10e78f6c"
  chapters:
    - id: open-the-plans-page
      title: "Open the plans page"
      startSeconds: 0
    - id: find-the-plan-you-want
      title: "Find the plan you want"
      startSeconds: 10
    - id: add-a-discount-code
      title: "Add a discount code"
      startSeconds: 21
    - id: see-the-price
      title: "See the price"
      startSeconds: 29
    - id: agree-to-the-terms
      title: "Agree to the terms"
      startSeconds: 40
    - id: confirm-the-change
      title: "Confirm the change"
      startSeconds: 50
related:
  - cancel-or-manage-your-billing
  - start-a-check-your-rate-free-trial-on-signature-or-rates
  - get-started-with-rates
  - get-started-with-signature
shortLink: change-plan
---

:::callout{kind="before-you-start"}
- Only your account's owner or an admin can change the plan.
- Have your discount code ready, if you have one.
:::

## Steps

:::step{title="Open the plans page" shot="pfp.upgrade.signature"}
Click **Upgrade** at the top of the screen. If you don't see it, open **My Rates** from your menu and click **Compare plans** at the bottom.
:::

:::step{title="Find the plan you want" shot="pfp.upgrade.change-your-plan"}
**Rates** and **Email signature** have their own cards if they aren't in your plan yet. Every other plan is under **Change your plan**, lower on the page.
:::

:::step{title="Add a discount code" shot="pfp.upgrade.rates-card"}
If you have a code, type it in **Discount code**. You can skip this.
:::

:::step{title="See the price" shot="pfp.upgrade.plan-preview"}
Click **Switch to** and the plan's name. Nothing changes yet. You see the lines of your new bill, the **Total** and what is **Due now**.
:::

:::step{title="Agree to the terms" shot="pfp.upgrade.plan-preview"}
If there is a box to check, read the terms and check the box. On some changes the box shows only after **Review and confirm**, in the next step.
:::

:::step{title="Confirm the change" shot="pfp.upgrade.plan-confirm"}
Click **Switch to** and the plan's name again. If it shows **Review and confirm** instead, click it and check the details. If there is a box to check there, read the terms and check the box. Then click **Confirm the change**. When it is done, it says **Your plan has changed.**
:::

## More about this

:::callout{kind="good-to-know"}
- You see the exact amounts before you confirm: each line of your new bill, the **Total** and what is **Due now**.
- If you change the discount code after seeing the price, click **Check the price** to see it again.
- Click **Back** to choose another plan. Nothing changes until you confirm.
- Your bill and card are in **Settings & Billing**. See [[cancel-or-manage-your-billing]].
:::

:::callout{kind="troubleshooting"}
### It says only the owner or an admin can change the plan.
Ask your account owner to change it.

### It says "Your plan can't be changed yet."
If your Check Your Rate plan is still in its free trial, you can change plans once it ends, or cancel the trial. Otherwise, read the line under the message.

### It says "Your plan is changing. Refresh in a moment."
Your change is going through. Wait a moment, then reload the page.

### It says "Remove members first."
Your new plan has room for fewer people. Remove people under **People** in **Settings & Billing**, then try again.

### It says "The price changed since you looked. Here is the new one."
Read the new price. Then confirm again if you still want the change.
:::
