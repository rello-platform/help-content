---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 16. Checked at PathfinderPro origin/main 1fc4004b:
# api/signature/[id]/design-request/route.ts:27-29 (owner or admin only to order; a non-owner gets 403 not_owner before
# anything is written or charged); signature/match-my-design-owner.ts:15-17 (the refusal is the billing line, word for
# word) → gateway/billing-owner-lines.ts:22 ("Only your account's owner or an admin can manage billing.");
# email-signature/MatchMyDesign.tsx:143-146 (the line replaces the button). FACTS-vs-code: FACTS H-6 says "one request
# per company". The service allows one OPEN request per account (signature/design-request.ts:815-817 openOnAccount by
# tenantId; :985-987 refuses a second, 409 open_request); route.ts:36's "per signature" comment is stale (HA-601, R-65).
# This FAQ doesn't repeat the limit.
# R-47: Check Your Rate plans don't include Email Signature (gateway/route-map.ts:621).
title: Can a teammate order Match my design?
type: faq
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  No. Only your account's owner or an admin can order **Match my design**. Anyone else sees "Only your account's owner
  or an admin can manage billing." in place of the button. Ask your owner or an admin to send it.
related:
  - have-us-match-your-current-signature-design
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - get-started-with-signature
shortLink: faq-match-design-who
---

## More

- See [[have-us-match-your-current-signature-design]] for how the owner or an admin sends a request.
- Check Your Rate plans don't include the email signature, so a Check Your Rate Team loan officer doesn't see **Match my design**.
