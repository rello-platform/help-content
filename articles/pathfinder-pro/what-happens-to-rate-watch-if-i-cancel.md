---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 13 (live pricing FAQ). Checked at PathfinderPro origin/main 1fc4004b:
# settings/RateWatchWarning.tsx:8-11 ("…stop getting their rate emails when Check Your Rate ends.", with the count when
# it can be read), :14-17 (informs only); settings/BillingTab.tsx:158-159 (shown on the Billing tab); api/check-your-rate/route.ts:558-563
# (switching the MAIN page off arms the Rate Watch end; an extra page ends nothing).
# R-47 (Billing): gateway/billing-owner-lines.ts:22 ("Only your account's owner or an admin can manage billing."),
# settings/BillingTab.tsx:152-157.
title: What happens to Rate Watch if I cancel?
type: faq
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/settings?tab=billing, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Your borrowers on Rate Watch stop getting their rate emails when Check Your Rate ends. Before you cancel, the
  **Billing** tab tells you how many borrowers are on it. On Check Your Rate Team, that counts the whole company's
  borrowers, not only yours.
related:
  - rate-watch-what-your-borrowers-get
  - cancel-or-manage-your-billing
  - find-the-borrowers-who-priced-a-loan-on-your-page
  - my-page-says-live-but-borrowers-see-its-off
shortLink: faq-rate-watch-cancel
---

## More

- See [[rate-watch-what-your-borrowers-get]] for what your borrowers get while it runs.
- Switching your main Check Your Rate page off ends Rate Watch too. Switching off another page doesn't.
- Only your account's owner or an admin can manage billing. On Check Your Rate Team, as a loan officer, ask your owner. See [[cancel-or-manage-your-billing]].
