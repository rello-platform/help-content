---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 3. Checked at PathfinderPro origin/main 1fc4004b:
# checkout/pricing-rules.ts:58 and :60-74 (Check Your Rate and Check Your Rate Team are plans of their own, mode
# gateway-cyr), :92-100 (/checkout gives them their own group); gateway/route-map.ts:613-625 (the Check Your Rate menu:
# Check Your Rate, Pipeline (Quotes), My Rates; Rate Widget and Email Signature locked, :620-621), :598 and :609 (the
# add-on opens Check Your Rate on Rates and Signature).
# HA-600 (R-65): each inclusion from route-map.ts @ 1fc4004b: Email Signature allows gateway-signature and gateway-rates
# (:230; menus :594, :605); Rate Widget allows gateway-rates only, gateway-signature is "upgrade" (:222; Signature's menu
# carries locked("rate-widget") :605); on Check Your Rate alone both are locked (:620-621).
title: Can I use Check Your Rate without Signature or Rates?
type: faq
topic: check-your-rate
plans: [all]
routes: [/dashboard/upgrade, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  Yes. Check Your Rate is sold as a plan of its own. You can also add it to {{plan:signature}} or {{plan:rates}}.
related:
  - what-each-plan-includes
  - start-a-check-your-rate-free-trial-on-signature-or-rates
  - get-started-with-check-your-rate
  - get-started-with-check-your-rate-team
shortLink: faq-cyr-alone
---

## More

- On its own, Check Your Rate comes with **My Rates** and **Pipeline (Quotes)**. The email signature comes with {{plan:signature}} and {{plan:rates}}. The Rate Widget comes with {{plan:rates}} only. So on Check Your Rate alone, both show with a lock. See [[what-each-plan-includes]].
- See [[get-started-with-check-your-rate]] to set up your page, or [[start-a-check-your-rate-free-trial-on-signature-or-rates]] to add it to your plan.
