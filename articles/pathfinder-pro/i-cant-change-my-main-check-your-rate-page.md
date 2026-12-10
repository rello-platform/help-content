---
# FACTS-PFP-HELP-261209 §4.4 T-14 (§2C gaps). Checked at PathfinderPro origin/main 1fc4004b: editor-pages.ts:58-59
# (MAIN_PAGE_NO_DELETE, shown under ⋯ on the main page's row, PagesList.tsx:420-431), page-store.ts:235-236 (the API's
# "Make another page your main page first, or switch this one off." — no control does that: PATCH takes only name and
# pagePath, api/check-your-rate/pages/[id]/route.ts:11; product gap for the KA, never promised here), route.ts:558-565
# (turning the main page off ends Rate Watch).
title: I can't change my main Check Your Rate page
type: troubleshooting
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  Your main page can't be deleted, and you can't make another page your main page. It is the page at /check-your-rate/,
  and your texted quotes point to it. You can change its look and words, or switch it off.
path: [Your name, Check Your Rate, Edit]
shots:
  - id: pfp.cyr.pages-list
    standIn: true
  - id: pfp.cyr.page-on
    standIn: true
related:
  - put-your-check-your-rate-page-live-and-share-it
  - my-page-says-live-but-borrowers-see-its-off
  - add-another-check-your-rate-page
  - change-how-your-check-your-rate-page-looks
shortLink: cyr-main-page
---

## What you see

On your list of pages, the main page's **⋯** menu has no Delete. It says your main page can't be deleted, because it is the page at /check-your-rate/ and your texted quotes point to it.

## Why

1. Your main page holds your web address and your own domain.
2. Texted rate quotes link to it.
3. There is no way yet to make a different page your main page.

## What you can do today

:::step{title="Change it instead" shot="pfp.cyr.pages-list" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click your name in the top right corner and choose **Check Your Rate**. Press **Edit** on your main page and change its words, look or loans. See [[change-how-your-check-your-rate-page-looks]].
:::

:::step{title="Or switch it off" shot="pfp.cyr.page-on" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
To stop borrowers using it, switch **Page on** off. Your other pages keep their own switches.
:::

## More about this

:::callout{kind="good-to-know"}
- Switching your main page off ends your borrowers' Rate Watch emails.
- Want a page for one kind of buyer? Add another page instead of changing your main one. See [[add-another-check-your-rate-page]].
:::
