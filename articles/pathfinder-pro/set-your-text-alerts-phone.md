---
# Prompt 356. Read at PathfinderPro 6d75a9ae and Rello 2445f7e8. Section D 2 of a1-328's FRESHNESS-LIST.
# settings/AlertPhoneField.tsx:60-130 (the box, Save, Clear, the errors). The saved line names the hub, so it isn't quoted.
# Which number a text goes to: Rello lib/agents/officer-alert-phone.ts (the alert phone, else the public phone).
# Not to the number agents text for a rate check: Rello lib/rate-check/professional-sms.ts:677-682.
title: Set the phone we text when a borrower acts
type: how-to
topic: account-settings
plans: [all]
routes: [/dashboard/settings?tab=profile]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  Open **Settings & Billing**, then the **My Profile** tab. Type your cell number in **Text alerts phone** and press
  **Save**. We can text you there when a borrower acts. Borrowers don't see this number.
path: [Your name, Settings & Billing, My Profile, Text alerts phone]
shots:
  - id: pfp.settings.text-alerts-phone
    standIn: true
video: coming-soon
related:
  - will-i-get-an-alert-when-a-borrower-prices-on-my-page
  - turn-on-rate-check-by-text
  - reply-to-a-rate-check
shortLink: text-alerts
---

## Steps

:::step{title="Open My Profile" shot="pfp.settings.text-alerts-phone" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
Click your name in the top right corner and choose **Settings & Billing**. Choose the **My Profile** tab.
:::

:::step{title="Type your cell number" shot="pfp.settings.text-alerts-phone" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
Find **Text alerts phone**. Type a US cell number with its area code.
:::

:::step{title="Save it" shot="pfp.settings.text-alerts-phone" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
Press **Save**, under the box. This box doesn't save by itself. When it works, a line under it shows your number with a check mark.
:::

## More about this

:::callout{kind="good-to-know"}
- Each loan officer with a login sets their own number.
- The box can look empty when you come back, even with a number saved. To be sure, type the number and press **Save** again.
- To change the number, type the new one and press **Save**. To take it away, press **Clear**.
- With no number here, we can text the **Phone** on your profile instead.
- Not everything a borrower does sends a text. Check your quotes often. See [[will-i-get-an-alert-when-a-borrower-prices-on-my-page]].
- Do agents text you for rates? Use your own cell here, not the number they text. Alerts can't go to that number.
:::

:::callout{kind="troubleshooting"}
### It says "Enter a US mobile number with area code, like (801) 555-1234."
The number isn't a US number we can use. Check each digit, and type all ten.

### It says it couldn't save.
Press **Try again**.
:::
