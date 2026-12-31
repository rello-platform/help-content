---
# FACTS-PFP-HELP-261209 §4.4 T-4 (§2A "Where the rate line comes from"). Checked at PathfinderPro origin/main 1fc4004b:
# ES/EmailSignatureScreen.tsx:48 (the 4-day line), ES/LoanSlots.tsx:79, gateway/rates-serve-plan.ts:1-25 (plan ended or
# Check Your Rate alone → no figure), signature/public-signature-read.ts:12-26 (the account's shared rate source; unset →
# blank line), MRS/board2-shared.tsx:61-80 (freshness words). The 4-day blanking happens in the signature service
# (FACTS INFERRED), so this article quotes only the screen's own sentence.
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: quotes.js:16, :122; pipeline.js:44-67; platform-lender-fetch.ts:229;
# board2-shared.tsx:63-82; route-map.ts:643-648 (the Billing tab doesn't say if a plan is active).
title: The rate line disappeared from my signature
type: troubleshooting
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature, /dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Your signature hides its rate line when your rates go more than 4 days without an update, or when your plan has
  ended. It comes back by itself once your rates are current. Check your lenders on My Rates, then your plan.
path: [Your name, My Rates, Your lenders]
shots:
  - id: pfp.my-rates.lenders
  - id: pfp.plan-ended
  - id: pfp.email-signature.preview
related:
  - how-the-rates-your-clients-see-are-made
  - turn-on-your-lenders-and-set-how-youre-paid
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - choose-which-loans-show-in-your-signature
  - cancel-or-manage-your-billing
shortLink: rate-line-gone
---

## What you see

Your emails still show your signature, but the line with your rates is gone.

## Likely causes

1. Your rates went more than 4 days without an update. The line hides until they are current again.
2. Your plan has ended. The rate line goes blank when a plan ends.
3. The signature belongs to a loan officer who doesn't sign in. Every signature on your account shows the account's rates, so if those are missing, every signature's rate line is blank.

## Fix it

:::step{title="Check your lenders" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner and choose **My Rates**. Under **Your lenders**, read the line under each lender. An old **Last sheet** date means that lender's rates are old.
:::

:::step{title="Get current rates" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:lenders"}
Turn on another lender whose sheets are current. If no lender is on, see [[my-lender-wont-turn-on]].
:::

:::step{title="Check your plan" shot="pfp.plan-ended" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
If you see a page that says **Your plan has ended**, or **Resubscribe** in your menu, your plan has ended. See [[what-happens-when-your-plan-ends]].
:::

:::step{title="Look at your signature" shot="pfp.email-signature.preview" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Email Signature** and check the preview. When your rates are current, the rate line comes back in emails by itself. You don't need to copy the signature again.
:::

## More about this

:::callout{kind="good-to-know"}
- Keep at least one loan in your rate line. See [[choose-which-loans-show-in-your-signature]].
- Your rates update on their own when a lender's new sheet comes in, during the day.
- A sheet can price your rates in {{app}} for up to 7 days, but your signature hides its rate line after 4.
:::

:::callout{kind="troubleshooting"}
### My lenders are on and current, and the line is still gone.
Wait a few minutes. Gmail keeps a copy of images for a few minutes, so a change can take a little while to show. Then check the loans you picked on **Style**. A loan none of your lenders prices is left out. If none of them has a rate, the line is blank. If it is still gone the next day, contact us.
:::
