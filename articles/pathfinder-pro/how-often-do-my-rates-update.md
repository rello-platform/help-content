---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 4. Checked at PathfinderPro origin/main 1fc4004b:
# trigger/platform-lender-fetch.ts:66-68 (default "0 10,12,14 * * *", America/Denver, "when a channel doesn't override
# it"), :50-56 (lenders that only email their sheets come in through the inbox instead). FACTS-vs-code: FACTS says "a
# business day"; the cron runs every day, so the article says "a day". The screen line "Rates refresh on their own each
# morning" (rates/my-rates-simple/LenderChips.tsx:196) disagrees with the schedule (FACTS §5.4); not quoted.
# Signature: signature/signature-rules.ts:932-937 (the rate view is images resolved when the email is opened, not
# re-copied). Rate Widget: gateway/rate-widget-explainer-copy.ts:12-13 ("updates by itself every day, so you never touch
# the code again").
# "Some other signature changes do need a new copy": signature/signature-rules.ts:938-946 (RECOPY_FIELDS) @ 1fc4004b.
title: How often do my rates update?
type: faq
topic: rates
plans: [all]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  {{app}} collects your lenders' rate sheets three times a day by default: at 10 a.m., noon and 2 p.m. Mountain time.
  Your email signature and your Rate Widget show the newest rates by themselves. You don't need to copy or paste
  anything again.
related:
  - when-to-copy-your-signature-again
  - how-the-rates-your-clients-see-are-made
  - turn-on-your-lenders-and-set-how-youre-paid
shortLink: faq-rate-updates
---

## More

- Some lenders email their rate sheets in instead, so their rates arrive when the email does.
- See [[how-the-rates-your-clients-see-are-made]] for what happens to a sheet after it comes in.
- Some other signature changes do need a new copy. See [[when-to-copy-your-signature-again]].
