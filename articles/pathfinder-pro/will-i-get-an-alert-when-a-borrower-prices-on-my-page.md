---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 12 ("→ confirm Rello/Home Scout alerts"). Answers only what PathfinderPro's code
# shows at origin/main 1fc4004b: api/intakes/from-spoke/cyr-quote-intake.ts:29-43 (the quote's write path imports no
# mail, text or alert module; its only after-commit call is the Growth note, :214); api/pipeline/quotes/route.ts:13-18
# (the session officer's own quotes); lib/pipeline-quotes.ts:163-166 (newest first, createdAt desc). Same claim as main's
# ★9 (find-the-borrowers-who-priced-a-loan-on-your-page.md :52). Whether the hub or Home Scout sends one is not read:
# listed for the KA. Shown once the borrower gives name, email and phone: ★9 :50.
title: Will I get an alert when a borrower prices on my page?
type: faq
topic: leads-pipeline
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/pipeline, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  {{app}} doesn't send you its own email or text about a new quote. When a borrower gives their name, email and phone
  for their quote details, they show in **Pipeline** under **Quotes**, newest first.
related:
  - find-the-borrowers-who-priced-a-loan-on-your-page
shortLink: faq-quote-alert
---

## More

- Check **Quotes** often.
- On Check Your Rate Team, each loan officer sees the quotes from their own page.
- See [[find-the-borrowers-who-priced-a-loan-on-your-page]] for what each quote shows.
