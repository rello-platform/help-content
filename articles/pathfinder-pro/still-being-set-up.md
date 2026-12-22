---
# FACTS-PFP-HELP-261209 §4.4 T-12. Checked at PathfinderPro origin/main 1fc4004b: gateway/hs-embed.ts:374-377 (heading,
# detail, can't-check words), setup-steps.ts:27-29 (Get started step words), signature/signature-service.ts:54
# (SETTING_UP_MESSAGE), gateway/setup-not-finished.ts:19, :26-31 (SETUP_GRACE_MS = 15 minutes → T-11's words after that).
# HA-420 (R-54): the 15 minutes apply only where the code checks them: the identity / Rate Widget embed pages
# (hs-embed.ts:433, HsEmbedPage.tsx:71-74), Get started and the Setup Guide (setup-progress.ts:643,
# setup-not-finished.ts:13-14). Email Signature has no such check: signature-service.ts:483 answers "setting-up" with
# SETTING_UP_MESSAGE for as long as Home Scout has no agent (api/signature/route.ts:26), and
# email-signature/EmailSignatureScreen.tsx:306-310 shows only that line, with no Try again or Contact us.
# Second read (328 amended), PathfinderPro 2c7e09bb: setup-steps.ts:122-124; hs-embed.ts:361.
title: "\"Still being set up\""
type: troubleshooting
topic: account-settings
plans: [all]
routes: [/dashboard/setup, /dashboard/setup/identity, /dashboard/rate-widget, /dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  We're finishing your account. There's nothing you need to do: check back in a few minutes. If it isn't
  ready 15 minutes after you bought, the message changes to say it didn't finish setting up: press Try again or contact us. Email Signature keeps its message: reload it later, and if it stays, contact us.
path: [Your name, Get Started]
shots:
  - id: pfp.setup.still-setting-up
  - id: pfp.get-started.rates
related:
  - your-account-didnt-finish-setting-up
  - get-started-with-signature
  - get-started-with-rates
shortLink: still-setting-up
---

## What you see

Soon after you buy, a page or a step says **Still being set up**, with **We're finishing your account. Check back soon. There's nothing you need to do.** On **Email Signature** it says **Your profile is still being set up. Try again in a minute.**, with no buttons.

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
If it isn't ready 15 minutes after you bought, **Your licensing and logo** and **Rate Widget** say **Your account didn't finish setting up**. On **Get started**, the step says **Didn't finish setting up. Open it to try again or contact us**. Then follow [[your-account-didnt-finish-setting-up]].
:::

:::step{title="If Email Signature still says it" goTo="/dashboard/email-signature" guide="section:email-signature"}
**Email Signature** doesn't change after 15 minutes. It shows the same line until your profile is ready. Reload the page later. If it still says the same thing, contact us.
:::

## More about this

:::callout{kind="good-to-know"}
- On **Get started**, a step that says it couldn't be checked is a different thing: we couldn't read it this time. Reload the page.
- If a page says it couldn't load, nothing was changed. Try again in a minute.
:::
