---
# FACTS-PFP-HELP-261209 E-6 (§2C Rate Watch). Checked at PathfinderPro origin/main 1fc4004b.
# Included: checkout/pricing-rules.ts:89 ("Rate Watch included"); gateway/CyrAddOnOffer.tsx:91 ("Rate Watch keeps them
# with you."); logo: gateway/hs-embed.ts:360. Ends: check-your-rate/rate-watch-end.ts:1-12 (add-on cancelled; main page
# switched off), api/check-your-rate/route.ts:558-565 (main page only, S-30). Billing line: settings/RateWatchWarning.tsx:8-12.
# LEFT OUT (not in PathfinderPro's code; the emails are sent by another app): how often the emails go, what they say,
# and how a borrower joins or leaves. The plan card's "every 14 days, and right away if their rate moves more than 0.25%"
# is the live pricing page's line, not PathfinderPro's, so it is not repeated here (→ KA).
# Team member (R-47): page-off ends Rate Watch for that agent only (api/check-your-rate/route.ts:558-565, armCyrRateWatchEndAgent
# with session.agentId); cancel is owner/admin (gateway/billing-owner-lines.ts:18, 22; settings/BillingTab.tsx:152-157).
# Second read (328 amended), PathfinderPro 2c7e09bb: the count is the whole company's (rate-watch-warning.ts:28-41; Home Scout 1faa1ddb cyr-end.ts:145-167).
title: "Rate Watch: what your borrowers get"
type: explainer
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate, /dashboard/settings?tab=billing]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Rate Watch sends your borrowers emails about their rate, so they keep coming back to you. It comes with Check Your
  Rate. It stops when Check Your Rate ends, or when you switch your main page off. Billing shows how many borrowers
  are on it. On a team, that counts the whole company's borrowers.
shots:
  - id: pfp.settings.rate-watch
  - id: pfp.cyr.page-on
related:
  - put-your-check-your-rate-page-live-and-share-it
  - what-borrowers-see-on-your-check-your-rate-page
  - what-happens-when-your-plan-ends
shortLink: rate-watch
---

## What it is

{{term:Rate Watch}} sends emails about their rate to the borrowers on it. It helps keep them with you. It is included with Check Your Rate.

- Your logo goes at the top of your Rate Watch emails. It comes from **Add your Licensing Info and Logo**.

## When it stops

Rate Watch ends for your borrowers when:

- **Check Your Rate ends.** For example, you cancel it, or you turn off your free trial and the trial runs out.
- **You switch your main page off.** Switching **Page on** off on your {{term:Main page|main page}} ends Rate Watch for your borrowers. Switching off an extra page doesn't. On Check Your Rate Team, each loan officer has their own page. Switching yours off ends Rate Watch only for your own borrowers.

::figure{image="pfp.cyr.page-on" caption="The Page on switch in the Check Your Rate editor. Switching it off on your main page ends Rate Watch."}

## See how many borrowers are on it

Open **Settings & Billing** from the menu. Near **Manage billing**, the **Billing** tab says how many of your borrowers are on Rate Watch right now. Then it says: "They stop getting their rate emails when Check Your Rate ends."

- On Check Your Rate Team, the number counts every loan officer's borrowers, not only yours.
- If the number can't be read, the line has no number.
- The line only tells you. It never stops you from changing your plan.
- Only your account's owner or an admin can cancel Check Your Rate. On a team, loan officers see the line but can't cancel.

::figure{image="pfp.settings.rate-watch" caption="The Billing tab, with how many of your borrowers are on Rate Watch."}

:::callout{kind="good-to-know"}
- The editor doesn't ask before you switch your main page off. Think about your Rate Watch borrowers first.
:::
