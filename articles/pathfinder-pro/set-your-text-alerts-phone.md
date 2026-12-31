---
# Prompt 356. Read at PathfinderPro 6d75a9ae and Rello 2445f7e8. Section D 2 of a1-328's FRESHNESS-LIST.
# settings/AlertPhoneField.tsx:60-130 (the box, Save, Clear, the errors). The saved line names the hub, so it isn't quoted.
# Which number a text goes to: Rello lib/agents/officer-alert-phone.ts (the alert phone, else the public phone).
# Not to the number agents text for a rate check: Rello lib/rate-check/professional-sms.ts:677-682.
# AUDIT 40 HA-1250, HA-1251: the box shows only when the company's gatewayOrigin is true (api/settings/alert-phone/route.ts:100, AlertPhoneSection.tsx:54-77);
# without a private number the text can go to the public phone (Rello officer-alert-phone.ts:46-51). Full's menu says Settings (gateway/route-map.ts:478-490).
title: Set the phone we text when a borrower acts
type: how-to
topic: account-settings
plans: [all]
routes: [/dashboard/settings?tab=profile]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  Open **Settings & Billing** (**Settings** on Full PathfinderPro), then the **My Profile** tab. If you see **Text
  alerts phone**, type your cell number there and click **Save**. We can text you there when a borrower acts.
  Borrowers don't see this number.
path: [My Profile, Text alerts phone]
shots:
  - id: pfp.settings.text-alerts-phone
video:
  src: set-your-text-alerts-phone.mp4
  captions: set-your-text-alerts-phone.vtt
  poster: set-your-text-alerts-phone.webp
  phone:
    src: set-your-text-alerts-phone-phone.mp4
    poster: set-your-text-alerts-phone-phone.webp
    madeFrom: "857109d8"
  chapters:
    - { id: open-my-profile, title: "Open My Profile", startSeconds: 0 }
    - { id: type-your-cell-number, title: "Type your cell number", startSeconds: 12 }
    - { id: save-it, title: "Save it", startSeconds: 35 }
related:
  - will-i-get-an-alert-when-a-borrower-prices-on-my-page
  - turn-on-rate-check-by-text
  - reply-to-a-rate-check
shortLink: text-alerts
---

## Steps

:::step{title="Open My Profile" shot="pfp.settings.text-alerts-phone" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
Click your name, photo or initials in the top right corner and choose **Settings & Billing** (**Settings** on {{term:Full PathfinderPro}}). Choose the **My Profile** tab.
:::

:::step{title="Type your cell number" shot="pfp.settings.text-alerts-phone" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
If you see **Text alerts phone**, type a US cell number with its area code.

Some accounts don't have this box. If yours doesn't, check that **Phone** on the same tab is right. We can text that number. Borrowers can see it too. **Phone** saves by itself. If you don't have the box, skip the next step.
:::

:::step{title="Save it" shot="pfp.settings.text-alerts-phone" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
Click **Save**, under the box. This box doesn't save by itself. When it works, a line under it shows your number with a check mark.
:::

## More about this

:::callout{kind="good-to-know"}
- Each loan officer with a login sets their own number, if they see the box.
- The box can look empty when you come back, even with a number saved. To be sure, type the number and click **Save** again.
- To change the number, type the new one and click **Save**. To take it away, click **Clear**.
- With no number here, we can text the **Phone** on your profile instead.
- Not everything a borrower does sends a text. Check your quotes often. See [[will-i-get-an-alert-when-a-borrower-prices-on-my-page]].
- Do agents text you for rates? Use your own cell here, not the number they text. Alerts can't go to that number.
:::

:::callout{kind="troubleshooting"}
### It says "Enter a US mobile number with area code, like (801) 555-1234."
The number isn't a US number we can use. Check each digit, and type all ten.

### It says it couldn't save.
Click **Try again**.
:::
