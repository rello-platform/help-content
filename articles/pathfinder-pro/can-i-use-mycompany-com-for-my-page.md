---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 11. Checked at PathfinderPro origin/main 1fc4004b:
# check-your-rate/custom-domain.ts:4-5 (subdomains only, Kelly R-992), :69 ("Use a subdomain, like rates.yourcompany.com.
# A bare domain like yourcompany.com isn't supported."), :104-105 (the apex refusal); check-your-rate/CustomDomainPanel.tsx:219
# ("Your company's owner account can add one, like rates.yourcompany.com."), :252; editor-pages.ts:72-73
# (EXTRA_PAGE_DOMAIN_NOTE: other pages answer on the main page's domain). R-47 (owner-only): the member line is :219's.
# Second read (328 amended), PathfinderPro 2c7e09bb: the owner's screen adds a domain to the owner's own page only
# (CustomDomainPanel.tsx:106, :184; api/check-your-rate/domain/_shared.ts:55-58).
title: Can I use mycompany.com for my page?
type: faq
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Not the bare domain. Use a subdomain of it, like rates.mycompany.com. A bare domain like mycompany.com isn't
  supported.
related:
  - connect-your-own-domain-to-check-your-rate
  - my-custom-domain-wont-connect
  - put-your-check-your-rate-page-live-and-share-it
shortLink: faq-bare-domain
---

## More

- Your company's owner account adds the domain, under **Use your own domain** on **Go Live**. On Check Your Rate Team, it goes on the owner's own page. A loan officer's page can't have its own domain yet.
- Once it's connected, your other pages answer on the same domain.
- See [[connect-your-own-domain-to-check-your-rate]] for the steps.
- Is it not connecting? See [[my-custom-domain-wont-connect]].
