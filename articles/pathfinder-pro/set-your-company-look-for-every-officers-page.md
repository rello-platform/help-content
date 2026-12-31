---
# FACTS-PFP-HELP-261209 §4.1 H-21. Labels checked at PathfinderPro origin/main 3648dc36
# (settings/CompanyLookSection.tsx, a section of the Billing tab per BillingTab.tsx:171 — not "Settings → Company look";
# check-your-rate/company-look.ts:204). The section carries no data-guide key; the Billing tab button's tab:billing does.
title: Set your company look for every officer's page
type: how-to
topic: check-your-rate
plans: [check-your-rate-team]
routes: [/dashboard/settings?tab=billing, /dashboard/check-your-rate]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Open **Settings & Billing**, then the **Billing** tab, and find **Company look**. Set the logo, colors and fonts, then
  click **Save company look**. Every loan officer's Check Your Rate page starts from this look.
path: [Your name, Settings & Billing, Billing, Company look]
shots:
  - id: pfp.settings.billing-tab
  - id: pfp.settings.company-look
video:
  src: set-your-company-look-for-every-officers-page.mp4
  captions: set-your-company-look-for-every-officers-page.vtt
  poster: set-your-company-look-for-every-officers-page.webp
  phone:
    src: set-your-company-look-for-every-officers-page-phone.mp4
    poster: set-your-company-look-for-every-officers-page-phone.webp
    madeFrom: "ae16145e"
  chapters:
    - id: open-billing
      title: "Open Billing"
      startSeconds: 0
    - id: find-company-look
      title: "Find Company look"
      startSeconds: 10
    - id: set-your-logo
      title: "Set your logo"
      startSeconds: 15
    - id: set-colors-and-fonts
      title: "Set colors and fonts"
      startSeconds: 26
    - id: save-it
      title: "Save it"
      startSeconds: 41
related:
  - change-how-your-check-your-rate-page-looks
  - get-started-with-check-your-rate-team
  - choose-locked-or-unlocked-lenders-for-your-team
shortLink: company-look
---

:::callout{kind="before-you-start"}
- Only the account owner can change the company look.
- Put your logo online first. **Logo address** takes a web address that starts with https://, not a file.
:::

## Steps

:::step{title="Open Billing" shot="pfp.settings.billing-tab" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click your name, photo or initials in the top right corner and choose **Settings & Billing**. Click the **Billing** tab.
:::

:::step{title="Find Company look" shot="pfp.settings.company-look" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Scroll down to **Company look**.
:::

:::step{title="Set your logo" shot="pfp.settings.company-look" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
In **Logo address**, type the web address of your logo. Leave it empty to let each officer use their own logo.
:::

:::step{title="Set colors and fonts" shot="pfp.settings.company-look" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Type a **Main color**, **Accent color** and **Button color**, like #1E3A8A. Pick a **Heading font** and a **Body font**. Leave any of these empty to let each page keep its own.
:::

:::step{title="Save it" shot="pfp.settings.company-look" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click **Save company look**. It says **Saved. Every loan officer's page uses it wherever they haven't chosen their own.**
:::

## More about this

:::callout{kind="good-to-know"}
- Anything an officer leaves empty on their page uses the company look. Anything they change is theirs.
- An officer who changed their page can go back to yours. On the **Style** step of their page, they click **Use company look**.
- **Button color** left empty uses each page's main color.
:::

:::callout{kind="troubleshooting"}
### I can see Company look but can't change it.
Only the account owner can change it.

### It says the company look is part of Check Your Rate Team.
It works only on {{plan:check-your-rate-team}}.

### It says "The company look was not saved. Try again."
Click **Save company look** again.

### An officer's page doesn't use my colors.
They chose their own. Ask them to click **Use company look** on **Style**.
:::
