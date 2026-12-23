---
# FACTS-PFP-HELP-261209 §4.4 T-9 (§2C; gaps list). Checked at PathfinderPro origin/main 1fc4004b: site-config.ts:611-621
# servedEnabled (page on AND add-on trialing/active/past due AND plan not ended AND officer not removed);
# api/public/check-your-rate/site/route.ts:76,94 (60 s cache); CYR/CheckYourRateEditor.tsx:25 ("Not gated on payment"):
# the editor shows no warning when the add-on or plan stops the page (product gap, listed for the KA; no control is
# promised here); settings/BillingTab.tsx:152-157 (owner or admin manages billing); editor-pages.ts (each page has its own Page on and address); page-address.ts:25-38 (old links stop).
# Second read (328 amended), PathfinderPro 2c7e09bb: the Billing tab doesn't say if a plan or add-on is on; the menu does
# (BillingTab.tsx:150-173; route-map.ts:421-424, :613-648); an old address answers Page not found (check-your-rate f22c7230 hosted.js:153).
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: PlanRouteGuard.tsx:35-40.
title: My page says Live but borrowers see it's off
type: troubleshooting
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate, /dashboard/settings?tab=billing]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Changes take about a minute to reach your live page, so wait and reload. Then check the borrower has the right
  page's link, then look at your menu. A 🔒 beside **Check Your Rate**, or the word **Resubscribe**, means your plan or add-on isn't on. The
  editor's Live badge doesn't check your plan.
path: [Your name, Check Your Rate, Edit]
shots:
  - id: pfp.cyr.live-badge
    standIn: true
  - id: pfp.cyr.pages-list-copy-link
    standIn: true
  - id: pfp.account-menu.locked
    standIn: true
  - id: pfp.settings.billing
related:
  - put-your-check-your-rate-page-live-and-share-it
  - my-check-your-rate-page-wont-turn-on
  - get-started-with-check-your-rate-team
  - add-another-check-your-rate-page
  - cancel-or-manage-your-billing
  - start-a-check-your-rate-free-trial-on-signature-or-rates
shortLink: cyr-live-but-off
---

## What you see

Your editor shows **Live**, but a borrower who opens your link sees that your page is off, or that it can't be found.

## Likely causes, in order

1. You switched the page on less than a minute ago. Changes take about a minute to reach the live page.
2. The borrower has a link to a different page. Each page has its own **Page on** switch and its own address.
3. You changed your web address. Links you shared to the old address stop working.
4. Your plan or Check Your Rate add-on isn't active. The page is off for borrowers whatever the switch says.
5. On {{plan:check-your-rate-team}}, the company removed this loan officer. All their pages show as off.

## Fix it

:::step{title="Wait a minute" shot="pfp.cyr.live-badge" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Wait about a minute, then ask the borrower to reload the page.
:::

:::step{title="Check which page is live" shot="pfp.cyr.pages-list-copy-link" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click your name in the top right corner and choose **Check Your Rate**. On your list of pages, check the page the borrower has says **Page on**. Press **Copy link** on that row and send them that link. For how extra pages work, see [[add-another-check-your-rate-page]].
:::

:::step{title="Check your plan" shot="pfp.account-menu.locked" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click your name in the top right corner and look at your menu. A 🔒 beside **Check Your Rate** means it isn't on for your account. **Resubscribe**, or a page that says **Your plan has ended**, means your plan has ended. If you see any of these, contact us.
:::

## On Check Your Rate Team, as a loan officer

:::step{title="Ask your account owner" shot="pfp.settings.billing" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Only your account's owner or an admin manages billing. If waiting a minute and checking your link didn't help, ask your owner to check the plan. If the company removed you from the account, your pages show as off.
:::

## More about this

:::callout{kind="good-to-know"}
- If your Check Your Rate add-on is off, the editor doesn't open. If your plan has ended, the editor may still open and say **Live**. Look for **Resubscribe** in your menu.
- Turning your main page off also stops your borrowers' Rate Watch emails.
- On {{plan:signature}} or {{plan:rates}}, your page needs the Check Your Rate add-on. See [[start-a-check-your-rate-free-trial-on-signature-or-rates]].
:::
