---
# FACTS-PFP-HELP-261209 §4.4 T-12. Checked at PathfinderPro origin/main 1fc4004b: gateway/hs-embed.ts:374-377 (heading,
# detail, can't-check words), setup-steps.ts:27-29 (Get started step words), signature/signature-service.ts:54
# (SETTING_UP_MESSAGE), gateway/setup-not-finished.ts:19 (SETUP_GRACE_MS = 15 minutes → T-11's words after that).
title: "\"Still being set up\""
type: troubleshooting
topic: account-settings
plans: [all]
routes: [/dashboard/setup, /dashboard/setup/identity, /dashboard/rate-widget, /dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  We're finishing your account. There's nothing you need to do: check back in a few minutes. If you still see it 15
  minutes after you bought, the page changes to "Your account didn't finish setting up". Then press Try again or contact
  us.
path: [Your name, Get Started]
shots:
  - id: pfp.setup.still-setting-up
    standIn: true
  - id: pfp.get-started.rates
    standIn: true
related:
  - your-account-didnt-finish-setting-up
  - get-started-with-signature
  - get-started-with-rates
shortLink: still-setting-up
---

## What you see

Soon after you buy, a page or a step says **Still being set up**, with **We're finishing your account. Check back soon. There's nothing you need to do.** On **Email Signature** it says **Your profile is still being set up. Try again in a minute.**

## Likely cause

Your account is new. We connect a few parts of it in the first minutes after you buy.

## Fix it

:::step{title="Wait a few minutes" shot="pfp.setup.still-setting-up" goTo="/dashboard/setup/identity" guide="section:identity"}
Work on another step in the meantime, like your lenders or your sample borrower.
:::

:::step{title="Reload the page" shot="pfp.setup.still-setting-up" goTo="/dashboard/setup/identity" guide="section:identity"}
After a few minutes, reload the page. When it's ready, the page opens as usual.
:::

:::step{title="If it changes" shot="pfp.setup.still-setting-up"}
If the page says **Your account didn't finish setting up**, follow [[your-account-didnt-finish-setting-up]].
:::

## More about this

:::callout{kind="good-to-know"}
- On **Get started**, a step that says it couldn't be checked is a different thing: we couldn't read it this time. Reload the page.
- If a page says it couldn't load, nothing was changed. Try again in a minute.
:::
