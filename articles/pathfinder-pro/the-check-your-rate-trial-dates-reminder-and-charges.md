---
# FACTS-PFP-HELP-261209 E-7 (§1.5 trial, §2C "The 14-day trial"). Checked at PathfinderPro origin/main 1fc4004b.
# The approved terms block is quoted from gateway/cyr-addon/shared.ts:78-90 (CYR_TRIAL_TERMS_APPROVED), the same words
# as FACTS §1.5. Its [placeholders] are filled on screen (shared.ts:135-146); here they are described, not invented.
# Openers: shared.ts:157 (in the app), :163 (at checkout). Button: shared.ts:58. Card return: shared.ts:33.
# Reminder: 4 days before the end (check-your-rate/trial-reminder.ts:8, 68; gateway/CyrAddOnOffer.tsx:812).
# Turn off: CyrAddOnOffer.tsx:830-851, words shared.ts:169-172. Owner or admin only: CyrAddOnOffer.tsx:26-28.
# "The first time you add it": R-43 (one trial per company). No price is written (R-43 lists none for Check Your Rate).
# Team member (R-47): gateway/billing-owner-lines.ts:18 (cyr), :22 (billing); BillingOwnerNote in BillingTab.tsx:152-157.
# HA-441 (R-55 → R-51): Manage billing opens the portal with only a return address (settings/BillingTab.tsx:79-85); the cancel
# words are R-51's exactly. HA-442 (R-55): Team texting setup at checkout: app/pricing/PricingClient.tsx:437-451
# ("Texting setup, charged now", officers × companyPaidTextingSetup); amount $29 per number from R-43.
# Checked again at c83804f2 (prompt 328): the five terms show for the add-on only (CyrAddOnOffer.tsx:113-131, PricingClient.tsx:416-427); the plans show the one trial line (pricing-rules.ts:417-425). Trial length: R-118.
# Second read (328 amended), PathfinderPro 2c7e09bb: the plan trial is given at checkout, once (Rello 9920c58f plan-checkout-trial.ts:1-11;
# switch/steps.ts:279); the first press opens the terms (CyrAddOnOffer.tsx:419-428); the company always pays the setup on Team
# (login-add-on-keys.ts:57-59).
title: "The Check Your Rate trial: dates, reminder and charges"
type: explainer
topic: plan-billing
plans: [check-your-rate, check-your-rate-team, signature, rates]
routes: [/dashboard/upgrade, /dashboard/settings?tab=billing]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Check Your Rate starts with a free trial, usually 14 days. On Signature or Rates, you get it the first time you add
  Check Your Rate. We email you 4 days before it ends. Cancel through Billing Settings before it ends and you aren't charged.
  Renewals and unused time aren't refunded, except as the law requires.
shots:
  - id: pfp.upgrade.cyr-confirm
  - id: pfp.settings.cyr-trial
related:
  - what-each-plan-includes
  - get-started-with-check-your-rate
  - rate-watch-what-your-borrowers-get
  - what-happens-when-your-plan-ends
shortLink: cyr-trial-dates
---

## When the trial starts

- **On the Check Your Rate plans:** the trial starts when you buy the plan at checkout, if you haven't had a Check Your Rate trial before. If you move to a Check Your Rate plan from another plan, there is no trial. You see what is **Due now** before you confirm. Checkout shows "Free 14-day trial, then" and the price "a month" or "a year".
- **On Signature or Rates:** you get a {{term:Free trial|free trial}} the first time you add Check Your Rate. On the plans page, press **Start your free 14-day trial**. Read the terms, tick the box if there is one, and press **Start your free 14-day trial** again. The terms say: "Your 14-day free trial starts today, and nothing is charged today. If your account doesn't have a card yet, we'll ask you to add one first."

After you add a card, you see: "Your card is saved and your free trial has started. Nothing is charged today." If it says your free trial is starting, wait a minute, then press **Refresh**.

Only your account's owner or an admin can start or turn off the trial. Anyone else sees: "Only your account's owner or an admin can start or turn off Check Your Rate." On Check Your Rate Team, a loan officer asks the account owner.

::figure{image="pfp.upgrade.cyr-confirm" caption="The trial's terms, shown before you start it."}

## The terms, word for word

When you add Check Your Rate to Signature or Rates, the screen shows these terms before you start. Your own dates and price are filled in:

- **Trial:** "Free for 14 days. Your trial ends on" the date and time your trial ends.
- **Price after the trial:** "Unless you cancel before your trial ends, your payment method will be charged" the price shown, "plus applicable tax, and your subscription will renew automatically every" month or year "until you cancel."
- **Reminder:** "We will email you a reminder at least 3 days before your trial ends."
- **Cancellation:** "Cancel anytime through Billing Settings before your trial ends and you will not be charged."
- **Refunds:** "A subscription that converts from this free trial does not get an additional refund period. Renewals and unused time are nonrefundable, except as required by law."

## Dates and the reminder

- The trial is usually 14 days. On Signature or Rates, the screen shows the day and time it ends. On the Check Your Rate plans, the reminder email says when it ends.
- The trial can start a little after you press the button. It never ends earlier than the time shown. Cancel before that time and you aren't charged.
- We email you 4 days before your trial ends. The email says when it ends, the price after the trial and how to cancel.

## Charges

- Nothing is charged for Check Your Rate when the trial starts.
- On {{plan:check-your-rate-team}}, the one-time $29 texting setup for each loan officer's number is charged at checkout. Checkout shows it as "Texting setup, charged now".
- When the trial ends, you are charged the price shown, plus tax, unless you cancelled. Then it renews until you cancel.
- On Signature or Rates, Check Your Rate is billed on its own. Nothing on your plan changes.

## Turn off the trial on Signature or Rates

:::step{title="Open the Billing tab" shot="pfp.settings.cyr-trial" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Open **Settings & Billing** from the menu. On the **Billing** tab, find **Your Check Your Rate free trial**.
:::

:::step{title="Turn it off" shot="pfp.settings.cyr-trial"}
<!-- No goTo: the trial card (gateway/CyrAddOnOffer.tsx, trialOnly on settings/BillingTab.tsx:162) carries no data-guide key @ 1fc4004b. -->
Press **Turn off my trial**. Then press **Turn off my trial** again to confirm, or **Keep my trial** to go back.
:::

You see: "Your trial is turned off. Check Your Rate stays on until" the end date, "then it stops. Nothing is charged."

:::callout{kind="good-to-know"}
- On the Check Your Rate plans, press **Manage billing** on the **Billing** tab before the trial ends. If you see Cancel plan there, use it. If you don't, contact us and we'll cancel it for you. Only your account's owner or an admin sees **Manage billing**. Anyone else sees: "Only your account's owner or an admin can manage billing."
- When Check Your Rate stops, your borrowers' Rate Watch emails stop too. See [[rate-watch-what-your-borrowers-get]].
:::
