---
# FACTS-PFP-HELP-261209 ★9 (§2C "Where the lead goes"). Labels checked at PathfinderPro origin/main 3648dc36.
# FACTS-vs-code: FACTS step 3 "Press Open to work the lead" holds only on Full. On the plans on sale the card shows a
# lock in its place (route-map.ts:429-433 leadOpenFor; PipelineQuotesPanel.tsx:78-96), so this article doesn't say
# Open. Where a new-lead alert comes from is not stated (FACTS §2C: PathfinderPro sends none; owner to confirm).
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# Checked again at c83804f2 (prompt 328): the text to the officer: upgrade-sales/copy.ts:44, settings/AlertPhoneField.tsx:89-90; Check Your Rate quotes is a choice in the Any source filter (PipelineClient.tsx:679-695).
# HA-1081 (audit 32): the list holds 200, newest first (lib/pipeline-quotes.ts:24, :163-166).
# Second read (328 amended), PathfinderPro 2c7e09bb: check-your-rate f22c7230 details-handler.js:147, :230-257, :379-381;
# PipelineQuotesPanel.tsx:117-140, :229; api/pipeline/quotes/route.ts:24-32.
# AUDIT 40 HA-1250: Text alerts phone shows only when gatewayOrigin is true (api/settings/alert-phone/route.ts:100).
title: Find the borrowers who priced a loan on your page
type: how-to
topic: leads-pipeline
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/pipeline?tab=quotes, /dashboard/pipeline]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  When a borrower asks for their quote details on your Check Your Rate page, they show in **Pipeline** under
  **Quotes**, newest first. Each card shows how to reach them, the loan they priced and the rates for the
  loan type they chose.
path: [Pipeline, Quotes]
shots:
  - id: pfp.account-menu.pipeline
  - id: pfp.pipeline.quotes
video:
  src: find-the-borrowers-who-priced-a-loan-on-your-page.mp4
  captions: find-the-borrowers-who-priced-a-loan-on-your-page.vtt
  poster: find-the-borrowers-who-priced-a-loan-on-your-page.webp
  phone:
    src: find-the-borrowers-who-priced-a-loan-on-your-page-phone.mp4
    poster: find-the-borrowers-who-priced-a-loan-on-your-page-phone.webp
    madeFrom: "4b221255"
  chapters:
    - id: open-pipeline
      title: "Open Pipeline"
      startSeconds: 0
    - id: open-the-quotes-tab
      title: "Open the Quotes tab"
      startSeconds: 9
    - id: read-the-quote
      title: "Read the quote"
      startSeconds: 18
    - id: reach-out
      title: "Reach out"
      startSeconds: 39
related:
  - put-your-check-your-rate-page-live-and-share-it
  - get-started-with-check-your-rate
  - set-your-text-alerts-phone
shortLink: quotes
---

## Steps

:::step{title="Open Pipeline" shot="pfp.account-menu.pipeline" goTo="/dashboard/pipeline" guide="tab:quotes"}
Click your name, photo or initials in the top right corner. Choose **Pipeline (Quotes)**, or **Pipeline** on {{plan:signature}}, {{plan:rates}} and {{term:Full PathfinderPro}}.
:::

:::step{title="Open the Quotes tab" shot="pfp.pipeline.quotes" goTo="/dashboard/pipeline?tab=quotes" guide="tab:quotes"}
Click **Quotes**. Your newest quote is at the top. The tab lists your 200 most recent quotes.
:::

:::step{title="Read the quote" shot="pfp.pipeline.quotes" goTo="/dashboard/pipeline?tab=quotes" guide="section:test-quote"}
Each card shows the borrower's name, email and phone, and when it came in. It shows the loan they priced: **Purpose**, **Loan amount**, **Down payment** and **Product**. Then it lists the rates for the loan type they chose, each with its **Rate**, **APR**, **Monthly payment**, **Monthly total**, and **Closing** or **Lender credit**. A figure we don't have is left out.
:::

:::step{title="Reach out" shot="pfp.pipeline.quotes"}
Call, text or email the borrower with the details on the card.
:::

## More about this

:::callout{kind="good-to-know"}
- A borrower shows here once they give their name, email and phone to get their quote details.
- If a borrower asks again, you may see a second card for them.
- You can get an email and a text when a borrower asks for their details. The text can go to your **Text alerts phone**, if you have that box and saved a number in it. If not, it can go to the **Phone** on your profile. Look in **Settings & Billing** (**Settings** on {{term:Full PathfinderPro}}), on the **My Profile** tab. Not every quote sends an alert, so check **Quotes** often.
- Borrowers from your page also show under **In-Flight**. To see only them, choose **Check Your Rate quotes** in the **Any source** menu.
:::

:::callout{kind="tip"}
- Try it yourself. With no quotes yet, click **Open my page**. Price a loan and ask for the details. Your test quote shows here.
:::

:::callout{kind="troubleshooting"}
### It says "No quote requests yet."
No borrower has asked for their details yet. Share your page to get your first quote. See [[put-your-check-your-rate-page-live-and-share-it]].

### I don't see Open my page.
That button shows only while you have no quotes yet and your main page is on. If you have no quotes, switch **Page on** for your main page in **Check Your Rate**.
:::
