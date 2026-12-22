---
# FACTS-PFP-HELP-261209 E-8 (§1.5 "After a plan ends"; §2A rate-line plan effect). Checked at PathfinderPro origin/main
# 1fc4004b. Page: app/(dashboard)/plan-ended/page.tsx:3-10; words components/export-only/words.ts:5-16; what still
# works: lib/auth/export-only.ts:1-31. Menu: gateway/route-map.ts:628-633 (lapsed). Download: data-export/words.ts:6-15,
# settings/DataExportSection.tsx:112-116. Signature: signature/public-signature-read.ts:11-12 (rate line blank, the rest
# kept). Website rates: gateway/rates-serve-plan.ts:10-11. Check Your Rate page: check-your-rate/site-config.ts:615-620.
# Rate Watch: check-your-rate/rate-watch-end.ts:6-8. LEFT OUT: what happens after the 30 days (decided outside
# PathfinderPro, which never times the window: export-only.ts:6-8).
# Team member (R-47): download owner/admin (data-export/words.ts); start a plan owner/admin (billing-owner-lines.ts:19, 22).
# HA-445 (R-55): ZIP explained in the same words as wave 2b's download-your-data (#10 @ 5bb79b07).
# Checked again at c83804f2 (prompt 328): no menu in the 30 days (export-only/ExportOnlyShell.tsx) and no plans on Billing (ExportOnlyBilling.tsx).
# Second read (328 amended), PathfinderPro 2c7e09bb: a plan that ends by nonpayment opens no 30 days
# (Rello 9920c58f entitlements/export-window.ts:41-49, :175-190).
# PlanRouteGuard.tsx:35-40 (Billing and help still open).
title: What happens when your plan ends
type: explainer
topic: plan-billing
plans: [all]
routes: [/plan-ended]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  For 30 days after you cancel and your plan ends, you can sign in to download your data and see Billing. Your signature's rate line
  goes blank, and the rest of the signature stays. Your Check Your Rate page goes off. To start a plan again, press
  **Billing** on that page, or contact us.
shots:
  - id: pfp.plan-ended
related:
  - what-each-plan-includes
  - the-check-your-rate-trial-dates-reminder-and-charges
  - rate-watch-what-your-borrowers-get
shortLink: plan-ended
---

## For 30 days you can still sign in

If your plan ends because a payment wasn't made, you don't get these 30 days. Download your data before then.

After you cancel and your plan ends, you have 30 days in the {{term:Plan ended|plan-ended}} window. Almost every page in {{app}} takes you to one page: **Your plan has ended**. Only Billing and help still open. The page says: "You can sign in and download your {{app}} data until" a date, shown in your time zone.

On that page you can:

- **Download my data.** You get one ZIP file, with a spreadsheet (CSV) for each kind of record and a README that explains each file.
- **Open Billing.** "Billing has your invoices and payment details, and you can start a plan again there."

There is no menu in these 30 days. At the top of the page you see only the app's name and **Sign out**.

::figure{image="pfp.plan-ended" caption="Your plan has ended: the date you can download until, Download my data and Billing."}

## What your clients see

- **Your email signature:** the rate line goes blank. Your name, photo, buttons and the rest of the signature stay.
- **Your website widget:** {{app}} stops sending it your rates.
- **Your Check Your Rate page:** it goes off for borrowers.
- **Rate Watch:** when Check Your Rate ends, your borrowers stop getting their rate emails. See [[rate-watch-what-your-borrowers-get]].

## Get your data or start again

:::step{title="Download your data" shot="pfp.plan-ended"}
<!-- No goTo: /plan-ended carries no data-guide key @ 1fc4004b. -->
On **Your plan has ended**, press **Download my data**. Check your browser's downloads for the ZIP file. A ZIP file packs many files into one. Open it, often with a double-click, to see them.
:::

:::step{title="Start a plan again" shot="pfp.plan-ended"}
<!-- No goTo: as above. -->
Press **Billing**, then **Manage billing** to open your billing page. If you don't see a way to start a plan there, contact us.
:::

:::callout{kind="good-to-know"}
- Only your account's owner or an admin can download your account's data, or start a plan again. On Check Your Rate Team, a loan officer asks the account owner.
- If your data is larger than one download can hold, nothing is downloaded. Contact us.
:::
