---
# KA R-70 (reach to 27 of 27): Refi Radar as the code shows it today. Checked at PathfinderPro origin/main 4841c1d5 and
# @rello-platform/upgrade-content 8a52b86e (v0.18.0). Source table: pastebacks/evidence/a3-148/source-table.md.
# Not on sale: refi-radar/availability.ts:26 (REFI_RADAR_AVAILABLE false). Menu: route-map.ts:583, :589, :595, :606, :622
# (a 🔒 item for full, Rates, Signature and Check Your Rate plans; lapsed has none). The item opens /dashboard/locked/refi-radar
# (locked-features.ts:58). /dashboard/refi-radar sends every plan there
# (refi-radar/layout.tsx:18-21). The page: h1 = the name (locked/[slug]/page.tsx:68), the banner (:70) titled
# availability.ts:35 ("Refi Radar is coming soon.", locked-copy.ts:74), its body the value sentence (upgrade-content
# pfp.ts:137-138) plus "Below is a preview." (add-on-preview-seams.ts:13, locked-copy.ts:75); "Coming soon" in place of the
# button (locked-features.ts:85, locked-copy.ts:86, ComingSoonLockBanner.tsx:118). The sample: AddOnLockPreview (:71),
# three invented clients (locked-preview-samples.ts:12, :63, :74, :85).
# Adding it: extras/service.ts:527-529 refuses with availability.ts:29. No date and no feature promise beyond the page's own
# value sentence (R-70).
# Second read (328 amended), PathfinderPro 2c7e09bb: no button can add it (gateway/extras/service.ts:388-390; UpgradeSalesPage.tsx:486-497).
title: Why does Refi Radar say Coming soon?
type: faq
topic: plan-billing
plans: [all]
routes: [/dashboard/refi-radar, /dashboard/locked/refi-radar]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Refi Radar isn't available yet, so no plan can add it. Its menu item has a 🔒. It opens a page that says
  **Refi Radar is coming soon.** (with **Coming soon** where a button would be).
related:
  - what-each-plan-includes
shortLink: faq-refi-radar
---

## More

- The page says what Refi Radar is for: "Upload your past clients and see which ones today's rates could help."
- Under that is a preview with three made-up past clients. None of them are yours.
- A link to Refi Radar opens this page too.
- There is no button to add it yet. On the plans page, its card says **Coming soon**.
