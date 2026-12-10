---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 8 (live pricing FAQ). Checked at PathfinderPro origin/main 1fc4004b:
# check-your-rate/WebsiteCodeRow.tsx:3-16 (the code for THIS page; no gate), lib/check-your-rate/editor-pages.ts:195-196
# ("Copy the code for your website" / "Paste it once where you want Check Your Rate on your website…");
# check-your-rate/CheckYourRateEditor.tsx:1796-1806 ("Link to your page": "Text it, post it, or put it behind a button on
# your website."). PathfinderPro sets no frame-ancestors on the page (git grep frame-ancestors: only demo-host.ts).
# Rate Widget (Home Scout's designer, framed by PFP): The-Home-Scout origin/main cc0fae97
# components/admin/widgets/rate-designer/AddToWebsiteStep.tsx:427-433 ("Copy the code for your website", "Paste it once.
# Your rates update by themselves every day."); next.config.ts:22-27 (the /embed/* widget routes are exempt from the frame
# rule: "embed-anywhere product design"). Step name "Add to Website": main's put-your-rates-on-your-website.md.
title: Can I put my rates on more than one website?
type: faq
topic: rates
plans: [rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rate-widget, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  Yes. Paste the same code on each website. For your Rate Widget, copy it on the **Add to Website** step. For Check Your
  Rate, copy it under **Copy the code for your website** on **Go Live**.
related:
  - put-your-rates-on-your-website
  - put-your-check-your-rate-page-live-and-share-it
shortLink: faq-many-sites
---

## More

- Your rates update by themselves on every site that has the code.
- You can also share your Check Your Rate page's link anywhere you can paste one.
