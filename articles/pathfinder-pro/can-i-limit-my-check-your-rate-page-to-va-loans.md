---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 10. Checked at PathfinderPro origin/main 1fc4004b:
# check-your-rate/editor-rules.ts:109 (LOANS_INTRO "A loan shows only when your lenders price it for the visitor's
# answers."), :115 ("Check Your Rate prices for all of these loans now."), :123-135 (the list, checked and grayed, nothing
# saved); check-your-rate/CheckYourRateEditor.tsx:2524-2527 ("no list narrows the page: the public read serves `programs`
# and `states` empty"). The screen's own "Coming soon" line (editor-rules.ts:118-121) is a feature promise: not repeated
# here (prompt rule: never promise a feature), listed for the KA.
# Second read (328 amended), PathfinderPro 2c7e09bb: Home Scout 1faa1ddb find-your-rate/refi.ts:259-263; editor-rules.ts:135.
title: Can I limit my Check Your Rate page to VA loans?
type: faq
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Not today. Every Check Your Rate page prices all the loans on its **Loans** step. A loan shows when your lenders price
  it for the visitor's answers, so a VA loan shows after a Yes to the military question. A VA IRRRL
  shows when someone refinancing says they have a VA loan now.
related:
  - what-borrowers-see-on-your-check-your-rate-page
  - put-your-check-your-rate-page-live-and-share-it
  - get-started-with-check-your-rate
shortLink: faq-va-only
---

## More

- The **Loans** step lists every loan your page prices. You can't uncheck one.
- See [[what-borrowers-see-on-your-check-your-rate-page]] for what a visitor answers and sees.
