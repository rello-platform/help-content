---
# FACTS-PFP-HELP-261209 §4.1 H-19 (§1.5 "Cancel a plan"). Labels checked at PathfinderPro origin/main 3648dc36
# (settings/BillingTab.tsx, RateWatchWarning.tsx:8-12, billing-owner-lines.ts; the "Manage billing" button is rello-ui
# v2.62.0 SpendPanel.tsx:161). What the billing portal offers is set in the payment provider, not in PFP code: FACTS's
# "cards, invoices and canceling" was kept in the first draft; HA-362 / R-51 replaced it: PFP opens the portal with only a
# return address (settings/BillingTab.tsx:79-85), and no code we hold shows the portal's cancel setting, so the article says
# only what the code holds (card, invoices) and R-51's cancel words, exactly.
# Second read (328 amended), PathfinderPro 2c7e09bb: a plan that ends by nonpayment opens no 30 days
# (Rello 9920c58f entitlements/export-window.ts:41-49, :175-190).
title: Cancel or manage your billing
type: how-to
topic: plan-billing
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/settings?tab=billing]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Open **Settings & Billing** and the **Billing** tab. Click **Manage billing** to open your billing page, where you can
  update your card and see invoices. If you see Cancel plan there, use it. If you don't, contact us and we'll cancel it
  for you. Only your account's owner or an admin can do this.
path: [Your name, Settings & Billing, Billing, Manage billing]
shots:
  - id: pfp.settings.billing-tab
  - id: pfp.settings.billing-manage
  - id: pfp.settings.billing
video:
  src: cancel-or-manage-your-billing.mp4
  captions: cancel-or-manage-your-billing.vtt
  poster: cancel-or-manage-your-billing.webp
  phone:
    src: cancel-or-manage-your-billing-phone.mp4
    poster: cancel-or-manage-your-billing-phone.webp
    madeFrom: "255248c4"
  chapters:
    - id: open-billing
      title: "Open Billing"
      startSeconds: 0
    - id: open-your-billing-page
      title: "Open your billing page"
      startSeconds: 9
    - id: make-your-change
      title: "Make your change"
      startSeconds: 14
    - id: come-back
      title: "Come back"
      startSeconds: 30
related:
  - change-your-plan
  - download-your-data
  - start-a-check-your-rate-free-trial-on-signature-or-rates
shortLink: billing
---

:::callout{kind="before-you-start"}
- Only your account's owner or an admin can manage billing.
- Thinking of canceling? Download your data first. See [[download-your-data]].
:::

## Steps

:::step{title="Open Billing" shot="pfp.settings.billing-tab" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click your name, photo or initials in the top right corner and choose **Settings & Billing**. Click the **Billing** tab.
:::

:::step{title="Open your billing page" shot="pfp.settings.billing-manage" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click **Manage billing**. Your billing page opens.
:::

:::step{title="Make your change"}
On your billing page, update your card or see your invoices. Follow the page's steps.

To cancel: if you see **Cancel plan** there, use it. If you don't, contact us and we'll cancel it for you.
:::

:::step{title="Come back" shot="pfp.settings.billing"}
When you are done, use the page's link back. You return to **Billing**.
:::

## More about this

:::callout{kind="good-to-know"}
- If you have Check Your Rate, **Billing** can show how many of your borrowers are on Rate Watch. They stop getting their rate emails when Check Your Rate ends.
- To move to another plan instead, see [[change-your-plan]].
- After you cancel and your plan ends, you can sign in and download your data for 30 days. If your plan ends because a payment wasn't made, you don't get these 30 days, so download your data before then.
- **Billing** also holds your extras, your people and the button to download your data.
:::

:::callout{kind="troubleshooting"}
### I don't see Manage billing.
Only your account's owner or an admin sees it. If you see a line about your account's owner, ask them. If you are the owner and don't see it, reload the page. If it's still missing, contact us.

### It says "Could not open the billing portal. Please try again."
Click **Manage billing** again. If it still fails, contact us.

### It says "We couldn't load your billing usage right now."
Click **Try again**. **Manage billing** shows once your billing loads.
:::
