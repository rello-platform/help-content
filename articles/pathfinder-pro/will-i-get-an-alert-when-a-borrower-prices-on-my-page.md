---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 12 ("→ confirm Rello/Home Scout alerts"). Answers only what PathfinderPro's code
# shows at origin/main 1fc4004b: api/intakes/from-spoke/cyr-quote-intake.ts:29-43 (the quote's write path imports no
# mail, text or alert module; its only after-commit call is the Growth note, :214); api/pipeline/quotes/route.ts:13-18
# (the session officer's own quotes); lib/pipeline-quotes.ts:163-166 (newest first, createdAt desc). Same claim as main's
# ★9 (find-the-borrowers-who-priced-a-loan-on-your-page.md :52). Whether the hub or Home Scout sends one is not read:
# listed for the KA. Shown once the borrower gives name, email and phone: ★9 :50.
# Checked again at c83804f2 (prompt 328): the app says "you get a text" (upgrade-sales/copy.ts:44) and asks for the number in Text alerts phone (settings/AlertPhoneField.tsx:89-90); the hub sends it.
# "Send me the details" posts to Home Scout's contact door with no `kind`, so it sends signal.tool.contact-form.submitted, not
# text-quote.submitted (Home Scout api/embed/contact/submit/route.ts:228-231, :480 @ 1faa1ddb). The hub's contact-form entry
# is email and text (Rello cta-treatment-config.ts:324-346 @ 9920c58f; KA yes, 261222). No hours: they are the account's setting.
# HA-1081 (audit 32): the list holds 200 (lib/pipeline-quotes.ts:24, :163-166); a text waits for the account's own quiet hours, or isn't sent (Rello
# hotCtaAlert.ts:1100-1116, :1198-1273 @ 9920c58f).
# Second read (328 amended), PathfinderPro 2c7e09bb: a borrower we can't price fills a contact form and leaves no quote
# (Home Scout 1faa1ddb intake.ts:281, :358; embed/contact/submit/route.ts:415-425).
# AUDIT 40 HA-1250: Text alerts phone shows only when gatewayOrigin is true (api/settings/alert-phone/route.ts:100).
title: Will I get an alert when a borrower prices on my page?
type: faq
topic: leads-pipeline
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/pipeline, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Yes, you can get an email and a text when a borrower asks for their quote details. For the text, open **Settings &
  Billing** (**Settings** on Full PathfinderPro), then **My Profile**. If you see **Text alerts phone**, save your
  cell number there. If not, we can text the **Phone** there. Not every quote sends an alert, so check **Quotes**
  often.
related:
  - find-the-borrowers-who-priced-a-loan-on-your-page
  - set-your-text-alerts-phone
shortLink: faq-quote-alert
---

## More

- Not every quote sends an alert, so check **Quotes** often.
- A text may wait until your quiet hours end.
- A borrower who asks for the details of a quote shows in **Pipeline** under **Quotes**. It lists your 200 most recent quotes, newest first.
- On Check Your Rate Team, each loan officer sees the quotes from their own page.
- See [[find-the-borrowers-who-priced-a-loan-on-your-page]] for what each quote shows.
