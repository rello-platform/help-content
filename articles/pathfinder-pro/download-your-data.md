---
# FACTS-PFP-HELP-261209 §4.1 H-22 (§1.5 "After a plan ends"). Labels checked at PathfinderPro origin/main 3648dc36
# (settings/DataExportSection.tsx:112, lib/data-export/words.ts, components/export-only/words.ts, plan-ended/page.tsx).
# /plan-ended carries no data-guide key: no goTo there.
# Second read (328 amended), PathfinderPro 2c7e09bb: a plan that ends by nonpayment opens no 30 days
# (Rello 9920c58f entitlements/export-window.ts:41-49, :175-190).
title: Download your data
type: how-to
topic: account-settings
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/settings?tab=billing, /plan-ended]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Open **Settings & Billing**, then the **Billing** tab. Under **Your data**, click **Download my data**. You get one ZIP
  file, with a spreadsheet for each kind of record. After you cancel and your plan ends, you can still download it for 30 days.
path: [Your name, Settings & Billing, Billing, Your data]
shots:
  - id: pfp.settings.billing-tab
  - id: pfp.settings.data-export
  - id: pfp.plan-ended
video:
  src: download-your-data.mp4
  captions: download-your-data.vtt
  poster: download-your-data.webp
  section: steps
  phone:
    src: download-your-data-phone.mp4
    poster: download-your-data-phone.webp
    madeFrom: "22f01af2"
  chapters:
    - id: open-billing
      title: "Open Billing"
      startSeconds: 0
    - id: find-your-data
      title: "Find Your data"
      startSeconds: 9
    - id: download-it
      title: "Download it"
      startSeconds: 14
    - id: open-the-zip-file
      title: "Open the ZIP file"
      startSeconds: 22
related:
  - cancel-or-manage-your-billing
  - change-your-plan
shortLink: download-data
---

:::callout{kind="before-you-start"}
- Only your account's owner or an admin can download your account's data.
:::

## Steps

:::step{title="Open Billing" shot="pfp.settings.billing-tab" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click your name, photo or initials in the top right corner and choose **Settings & Billing**. Click the **Billing** tab.
:::

:::step{title="Find Your data" shot="pfp.settings.data-export" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Scroll down to **Your data**.
:::

:::step{title="Download it" shot="pfp.settings.data-export" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click **Download my data**. It says **Preparing your download…**, then your download starts.
:::

:::step{title="Open the ZIP file" shot="pfp.settings.data-export"}
Find the ZIP file in your browser's downloads. A ZIP file packs many files into one. Open it, often with a double-click, to see them. Inside is a spreadsheet (CSV) for each kind of record, and a README: a short file that explains each one.
:::

## After your plan ends

:::step{title="Sign in" shot="pfp.plan-ended"}
Sign in as usual. You see **Your plan has ended**, with the last day you can download.
:::

:::step{title="Download it" shot="pfp.plan-ended"}
Click **Download my data**.
:::

## More about this

:::callout{kind="good-to-know"}
- While you have a plan, you can download your data at any time.
- After you cancel and your plan ends, you have 30 days to sign in and download it. If your plan ends because a payment wasn't made, you don't get these 30 days, so download your data before then.
- To start a plan again, click **Billing** on that page, then **Manage billing**. If you don't see a way to start one there, contact us.
:::

:::callout{kind="troubleshooting"}
### It says my data export is already being prepared.
Wait for that download, or try again in a minute.

### It says my export didn't finish.
Nothing was downloaded. Click **Download my data** again.

### It says my data is larger than one download can hold.
Contact us, and we'll help you get it.

### It says only the owner or an admin can download it.
Ask your account owner.
:::
