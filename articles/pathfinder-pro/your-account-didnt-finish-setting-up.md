---
# FACTS-PFP-HELP-261209 §4.4 T-11 (§3a). Checked at PathfinderPro origin/main 1fc4004b: gateway/setup-not-finished.ts:19,
# :39-44, :52-55 (heading, detail, step note, guide lines; 15-minute grace), components/gateway/HsEmbedPage.tsx:44-84 and
# HsEmbedFrame.tsx:140-149 (Try again, Contact us; the data-guide wrapper renders in every state), buyer-error-copy.ts:42,45
# (billing and plan-change lines), settings/BillingTab.tsx:152-157 (owner or admin manages billing). Support line per R-15: "contact us" (the support address is not quoted: it carries the
# platform domain, which the build refuses).
title: "\"Your account didn't finish setting up\""
type: troubleshooting
topic: account-settings
plans: [all]
routes: [/dashboard/setup/identity, /dashboard/rate-widget, /dashboard/setup, /dashboard/settings?tab=billing, /dashboard/upgrade]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  Something on our side didn't finish setting up your account, so that part can't open yet. Press **Try again**. If you
  still see the message, contact us and we'll finish it for you.
path: [Your name, Get Started]
shots:
  - id: pfp.setup.not-finished
    standIn: true
  - id: pfp.get-started.rates
    standIn: true
related:
  - still-being-set-up
  - get-started-with-signature
  - get-started-with-rates
  - get-started-with-check-your-rate
  - cancel-or-manage-your-billing
  - change-your-plan
shortLink: setup-not-finished
---

## What you see

A page says **Your account didn't finish setting up**, with **Try again** and **Contact us**. You may also see:

- On **Get started**, a step says **Didn't finish setting up. Open it to try again or contact us**.
- In **Billing**, it says billing isn't available yet.
- On the plans page, it says your plan can't be changed yet.

## Likely cause

Your account was bought more than 15 minutes ago, and one part of it still isn't connected on our side. It won't finish by waiting.

## Fix it

:::step{title="Press Try again" shot="pfp.setup.not-finished" goTo="/dashboard/setup/identity" guide="section:identity"}
On the page with the message, press **Try again**. It checks again and changes nothing, so you can press it more than once.
:::

:::step{title="Contact us" shot="pfp.setup.not-finished" goTo="/dashboard/setup/identity" guide="section:identity"}
If you still see the message, press **Contact us** and tell us which page shows it. We'll finish it for you.
:::

## More about this

:::callout{kind="good-to-know"}
- On {{plan:check-your-rate-team}}, your account's owner or an admin manages billing. If you're a loan officer and see the message on **Billing** or the plans page, tell your owner. Anyone can press **Contact us**.
- In the first 15 minutes after you buy, these pages say **Still being set up** instead. See [[still-being-set-up]].
- Billing and plan changes open once setup finishes. See [[cancel-or-manage-your-billing]] and [[change-your-plan]].
:::
