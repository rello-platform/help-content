---
# Prompt 356, the ninth guide: no live guide covers My Profile (only the Text alerts phone box is named, in two).
# Read at PathfinderPro 6d75a9ae: settings/page.tsx ProfileTab (the fields), :175-200 (saves half a second after the last change),
# :340-355 (Saving..., Saved, Save failed), the "Phone not changed." note; brokerage/company-identity-wire.ts:39-56 (the owner-only line).
# AUDIT 40 HA-1250, HA-1251: Text alerts phone only when gatewayOrigin is true (api/settings/alert-phone/route.ts:100); Full's menu says Settings (gateway/route-map.ts:478-490).
title: Update your profile
type: how-to
topic: account-settings
plans: [all]
routes: [/dashboard/settings?tab=profile]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  Open **Settings & Billing** (**Settings** on Full PathfinderPro), then the **My Profile** tab. Change what you need,
  such as your name, title or phone. It saves by itself a moment after you stop typing. Only **Text alerts phone**, if
  you see it, has its own **Save** button.
path: [Settings, My Profile]
shots:
  - id: pfp.settings.my-profile
video:
  src: update-your-profile.mp4
  captions: update-your-profile.vtt
  poster: update-your-profile.webp
  phone:
    src: update-your-profile-phone.mp4
    poster: update-your-profile-phone.webp
    madeFrom: "b86f07a8"
  chapters:
    - { id: open-my-profile, title: "Open My Profile", startSeconds: 0 }
    - { id: change-your-details, title: "Change your details", startSeconds: 12 }
    - { id: check-that-it-saved, title: "Check that it saved", startSeconds: 25 }
related:
  - set-your-text-alerts-phone
  - save-your-nmls-and-licensed-states
  - change-the-legal-wording-on-your-signature
shortLink: my-profile
---

## Steps

:::step{title="Open My Profile" shot="pfp.settings.my-profile" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
Click your name, photo or initials in the top right corner and choose **Settings & Billing** (**Settings** on {{term:Full PathfinderPro}}). Choose the **My Profile** tab.
:::

:::step{title="Change your details" shot="pfp.settings.my-profile" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
Type over anything that's wrong. You can change your name, title, phone, licenses, website, tagline, bio and brand colors here.
:::

:::step{title="Check that it saved" shot="pfp.settings.my-profile" goTo="/dashboard/settings?tab=profile" guide="tab:profile"}
Stop typing for a moment. The page says **Saving...**, then **Saved**. Wait for **Saved** before you leave. If a line under the box says "This change will apply shortly.", your change is kept, and we try it again. Come back later and look at the box again.
:::

## More about this

:::callout{kind="good-to-know"}
- **Text alerts phone** doesn't save by itself. Some accounts don't have this box. See [[set-your-text-alerts-phone]].
- **Brokerage License** is your company's NMLS number. Only the account owner can change it.
- To save your NMLS numbers, logo and licensed states for your setup steps, see [[save-your-nmls-and-licensed-states]].
- A new name here doesn't change the legal wording on a signature you've already made. See [[change-the-legal-wording-on-your-signature]].
:::

:::callout{kind="troubleshooting"}
### It says "Save failed."
Check your connection. Then change the box again so it saves.

### It says "Phone not changed."
Read the reason beside it, fix the number and wait for **Saved**.
:::
