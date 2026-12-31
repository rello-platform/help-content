---
# FACTS-PFP-HELP-261209 §4.4 T-6 (§2A Style, Known limits). Checked at PathfinderPro origin/main 1fc4004b:
# ES/CopyPanel.tsx:95 (the Outlook known limit), ES/SignatureEditor.tsx:163-167, :1729 ("How the rate line shows":
# Fade / Still row / Headline), signature-rules.ts:932-946 (the rate view is not a re-copy field).
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: loans that don't fit are left off
# (src/signature/render/rate-views.js:318-385).
title: Outlook shows only one rate
type: troubleshooting
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Desktop Outlook for Windows shows only the first rate of a fading rate line. To show more than one loan, choose **Still row**
  under **How the rate line shows** on the Style step. You don't need to copy your signature again.
path: [Your name, Email Signature, Style, How the rate line shows]
shots:
  - id: pfp.email-signature.page
  - id: pfp.email-signature.rate-view
related:
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - the-rate-line-disappeared-from-my-signature
  - create-and-design-your-email-signature
shortLink: outlook-one-rate
---

## What you see

In desktop Outlook on Windows, your signature shows one rate. Other mail apps show your rates one after another.

## Likely cause

Your rate line is set to **Fade**, which shows one loan at a time. Desktop Outlook for Windows can't play the fade, so it shows only the first loan.

## Fix it

:::step{title="Open your signature" shot="pfp.email-signature.page" goTo="/dashboard/email-signature" guide="section:email-signature"}
Click your name, photo or initials in the top right corner and choose **Email Signature**. Click **Edit** on your signature.
:::

:::step{title="Go to Style" shot="pfp.email-signature.rate-view" goTo="/dashboard/email-signature" guide="section:email-signature"}
Click the **Style** step. Scroll to **How the rate line shows**.
:::

:::step{title="Choose Still row" shot="pfp.email-signature.rate-view" goTo="/dashboard/email-signature" guide="section:email-signature"}
Choose **Still row**. It shows your loans side by side, with no motion. If they don't all fit, the last ones are left off, so put the ones you most want seen first. It saves by itself.
:::

## More about this

:::callout{kind="good-to-know"}
- You don't need to copy your signature again. The change reaches emails you already set up.
- **Headline** is the third choice: your first loan large. In many designs, only that one shows.
- The choice applies in every mail app, not only Outlook.
- For the other choices on the Style step, see [[create-and-design-your-email-signature]].
:::
