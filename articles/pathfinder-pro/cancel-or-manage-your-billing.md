---
# FACTS-PFP-HELP-261209 §4.1 H-19 (§1.5 "Cancel a plan"). Labels checked at PathfinderPro origin/main 3648dc36
# (settings/BillingTab.tsx, RateWatchWarning.tsx:8-12, billing-owner-lines.ts; the "Manage billing" button is rello-ui
# v2.62.0 SpendPanel.tsx:161). What the billing portal offers is set in the payment provider, not in PFP code: FACTS's
# "cards, invoices and cancelling" is kept, and the difference is listed in the a4-91 paste-back.
title: Cancel or manage your billing
type: how-to
topic: plan-billing
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/settings?tab=billing]
audience: owner
lastChecked: "2026-12-10"
checkedAt: "3648dc36"
quickAnswer: >-
  Open **Settings & Billing** and the **Billing** tab. Press **Manage billing** to open the secure billing portal. There
  you can change your card, see your invoices and cancel. Only your account's owner or an admin can do this.
path: [Your name, Settings & Billing, Billing, Manage billing]
shots:
  - id: pfp.settings.billing
    standIn: true
  - id: pfp.settings.billing-manage
    standIn: true
  - id: pfp.illustration.billing-portal
    standIn: true
video: coming-soon
related:
  - change-your-plan
  - download-your-data
  - start-a-check-your-rate-free-trial-on-signature-or-rates
shortLink: billing
---

:::callout{kind="before-you-start"}
- Only your account's owner or an admin can manage billing.
- Thinking of cancelling? Download your data first. See [[download-your-data]].
:::

## Steps

:::step{title="Open Billing" shot="pfp.settings.billing" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click your name in the top right corner and choose **Settings & Billing**. Press the **Billing** tab.
:::

:::step{title="Open the billing portal" shot="pfp.settings.billing-manage" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Press **Manage billing**. The secure billing portal opens.
:::

:::step{title="Make your change" shot="pfp.illustration.billing-portal"}
In the portal, change your card, see and download your invoices, or cancel your plan. Follow the portal's steps.
:::

:::step{title="Come back" shot="pfp.settings.billing"}
When you are done, use the portal's link back. You return to **Billing**.
:::

## More about this

:::callout{kind="good-to-know"}
- If you have Check Your Rate, **Billing** can show how many of your borrowers are on Rate Watch. They stop getting their rate emails when Check Your Rate ends.
- To move to another plan instead, see [[change-your-plan]].
- After your plan ends, you can sign in and download your data for 30 days.
- **Billing** also holds your extras, your people and the button to download your data.
:::

:::callout{kind="troubleshooting"}
### I don't see Manage billing.
Only your account's owner or an admin sees it. If you see a line about your account's owner, ask them.

### It says "Could not open the billing portal. Please try again."
Press **Manage billing** again. If it still fails, contact us.

### It says "We couldn't load your billing usage right now."
Press **Try again**. **Manage billing** shows once your billing loads.
:::
