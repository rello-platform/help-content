---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 9 ("→ owner to confirm"). Answers only what the code shows at PathfinderPro
# origin/main 1fc4004b: check-your-rate/CheckYourRateEditor.tsx:1842-1847 (Go Live's "WordPress plugin" row,
# LockedButton "Get the plugin: locked"); check-your-rate/WebsiteCodeRow.tsx:174 ("Copy code"),
# editor-pages.ts:195 ("Copy the code for your website"). FACTS-vs-code: FACTS says "the option shows as locked" for the Rate Widget too.
# The Rate Widget designer is Home Scout's (The-Home-Scout origin/main cc0fae97): its "WordPress plugin" row with "Get
# the plugin" renders only when ENABLE_CRAWLABLE_RATE_EMBED is on (rate-designer/AddToWebsiteStep.tsx:459-475;
# app/(pfp-embed)/pfp-embed/designer/page.tsx:18-21). Production's value is not in code and was not read (UNMEASURED),
# so the article says "if that row shows". The Rates card's "WordPress plugin" bullet → PFP owner / Rallyroo KA.
title: Is there a WordPress plugin?
type: faq
topic: rates
plans: [rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rate-widget, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  Not for Check Your Rate: its **WordPress plugin** row on **Go Live** shows a lock. Press **Copy code** under **Copy
  the code for your website** and paste the code into a WordPress page instead.
related:
  - put-your-rates-on-your-website
  - put-your-check-your-rate-page-live-and-share-it
shortLink: faq-wordpress
---

## More

- For your Rate Widget, look on its **Add to Website** step. If a **WordPress plugin** row shows **Get the plugin**, you can use it. If not, copy the code and paste it.
- See [[put-your-rates-on-your-website]] for the Rate Widget's steps.
