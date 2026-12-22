---
# KA R-70 (reach to 27 of 27). Every line checked at PathfinderPro origin/main 4841c1d5 and @rello-platform/upgrade-content
# 8a52b86e (PFP's pin, v0.18.0). Source table: pastebacks/evidence/a3-148/source-table.md.
# Which pages: route-map.ts:117 (pre-approval), :120-122 (events, loan-programs, exports), :130, :144, :153, :162 (the four
# advisors) are `preview` for every gateway plan; :284-292 (preview-cockpit) opens the two cockpit previews. Every one draws
# PreviewLockBannerSlot (LockedBanner variant "page", preview: PreviewLockBannerSlot.tsx:32): CockpitPreview.tsx:52,
# VaCockpitPreview.tsx:37, HecmAdvisorSurface.tsx:57, DscrPreview.tsx:44, BankStatementPreview.tsx:44,
# pre-approval/page.tsx:158, ServerPagePreview.tsx:29.
# Words: banner title upgrade-content pfp.ts:160 ("{feature} is part of Full PathfinderPro."), the note pfp.ts:169
# ("Below is a preview.", locked-copy.ts:75), the hint pfp.ts:205 (PreviewHint.tsx:68). Names: pfp.ts:82-127.
# Full offer (PathfinderPro #1289, these lines checked at 7f27f118): full-pfp-availability.ts:26 (FULL_PFP_AVAILABLE false),
# :40 and :43 (the sentence and the link's words); full-trial.ts:26; locked-copy.ts:87; LockedBanner.tsx:60, :84-98 →
# ComingSoonLockBanner.tsx:125-126 → FullComesWithRallyroo.tsx:44, :53 (a sentence and a link; no button).
# Nothing saved or sent: PreviewProvider.tsx:9-11 (unlisted calls are a 409 with no network, preview-fetch.ts:150);
# route-map.ts:744 (a preview row opens no API: 403).
# Detail pages (events/[eventId], loan-programs/[slug], exports/[id]) send a preview back to the list before any read
# (events/[eventId]/page.tsx:20, loan-programs/[slug]/page.tsx:151, exports/[id]/page.tsx:18).
# Team member (R-47): billing-owner-lines.ts:19 ("Only your account's owner or an admin can change your plan."). No price (R-43).
# Second read (328 amended), PathfinderPro 2c7e09bb: previews read the officer's live rates (gateway/preview/preview-fetch.ts:7-13, :36-42).
title: What a preview page shows
type: explainer
topic: plan-billing
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes:
  - /dashboard/preview/call-workstation
  - /dashboard/preview/quick-quote
  - /dashboard/hecm-advisor
  - /dashboard/va-advisor
  - /dashboard/dscr-advisor
  - /dashboard/bankstatement-advisor
  - /dashboard/pre-approval
  - /dashboard/events
  - /dashboard/events/[eventId]
  - /dashboard/loan-programs
  - /dashboard/loan-programs/[slug]
  - /dashboard/exports
  - /dashboard/exports/[id]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Some tools open as a preview: the real screen, with a made-up borrower. The banner at the top says the tool is part
  of Full PathfinderPro, which isn't in your plan. Where a button would be, it says
  **Full PathfinderPro comes with every Rallyroo plan**, with a **See Rallyroo plans** link.
related:
  - what-each-plan-includes
  - change-your-plan
shortLink: preview
---

## What you see

- A banner at the top says the tool is part of Full PathfinderPro. It ends with **Below is a preview.**
- Under the banner is the tool itself, with a made-up borrower. On some, like MLO Phone Call Workstation and Quick Quote, the rates are live from your own lenders.
- You can look around. Nothing you do on a preview is saved or sent.
- On some previews, when you try to change something, a line says **Start your trial to price your own borrower**.

## Which tools open as a preview

MLO Phone Call Workstation, Quick Quote, HECM Advisor, VA Loan Cockpit, DSCR Advisor, Bank-Statement Advisor,
Pre-Approval Letter, Events, Loan Programs and Exports.

## Why it isn't in your plan

These tools are part of Full PathfinderPro. Signature, Rates, Check Your Rate and Check Your Rate Team don't include
them. See [[what-each-plan-includes]].

## How to get it

Full PathfinderPro isn't sold here. Where the banner would have a button, it says
**Full PathfinderPro comes with every Rallyroo plan**, with a **See Rallyroo plans** link. The link opens in a new tab.
To move to another plan, see [[change-your-plan]]. Only your account's owner or an admin can change the plan.
