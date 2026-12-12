---
# FACTS-PFP-HELP-261209 ★9 (§2C "Where the lead goes"). Labels checked at PathfinderPro origin/main 3648dc36.
# FACTS-vs-code: FACTS step 3 "Press Open to work the lead" holds only on Full. On the plans on sale the card shows a
# lock in its place (route-map.ts:429-433 leadOpenFor; PipelineQuotesPanel.tsx:78-96), so this article doesn't say
# Open. Where a new-lead alert comes from is not stated (FACTS §2C: PathfinderPro sends none; owner to confirm).
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
title: Find the borrowers who priced a loan on your page
type: how-to
topic: leads-pipeline
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/pipeline?tab=quotes, /dashboard/pipeline]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "3648dc36"
quickAnswer: >-
  When a borrower asks for their quote details on your Check Your Rate page, they show in **Pipeline** under
  **Quotes**, newest first. Each card shows how to reach them, the loan they priced and every rate they saw.
path: [Your name, Pipeline (Quotes), Quotes]
shots:
  - id: pfp.pipeline.quotes
video:
  src: find-the-borrowers-who-priced-a-loan-on-your-page.mp4
  captions: find-the-borrowers-who-priced-a-loan-on-your-page.vtt
  poster: find-the-borrowers-who-priced-a-loan-on-your-page.webp
  chapters:
    - id: open-pipeline
      title: "Open Pipeline"
      startSeconds: 0
    - id: open-the-quotes-tab
      title: "Open the Quotes tab"
      startSeconds: 19
    - id: read-the-quote
      title: "Read the quote"
      startSeconds: 31
    - id: reach-out
      title: "Reach out"
      startSeconds: 56
related:
  - put-your-check-your-rate-page-live-and-share-it
  - get-started-with-check-your-rate
shortLink: quotes
---

## Steps

:::step{title="Open Pipeline" shot="pfp.pipeline.quotes" goTo="/dashboard/pipeline" guide="tab:quotes"}
Click your name in the top right corner. Choose **Pipeline (Quotes)**. On the {{plan:signature}} and {{plan:rates}} plans it is named **Pipeline**.
:::

:::step{title="Open the Quotes tab" shot="pfp.pipeline.quotes" goTo="/dashboard/pipeline?tab=quotes" guide="tab:quotes"}
Press **Quotes**. Your newest quote is at the top.
:::

:::step{title="Read the quote" shot="pfp.pipeline.quotes" goTo="/dashboard/pipeline?tab=quotes" guide="section:test-quote"}
Each card shows the borrower's name, email and phone, and when it came in. It shows the loan they priced: **Purpose**, **Loan amount**, **Down payment** and **Product**. Then it lists each rate they saw, with its **Rate**, **APR**, **Monthly payment**, **Monthly total**, and **Closing** or **Lender credit**.
:::

:::step{title="Reach out" shot="pfp.pipeline.quotes"}
Call, text or email the borrower with the details on the card.
:::

## More about this

:::callout{kind="good-to-know"}
- A borrower shows here once they give their name, email and phone to get their quote details.
- The same quote never shows twice, even if it is sent again.
- {{app}} doesn't send you its own email or text about a new quote. Check **Quotes** often.
- Borrowers from your page also show under **In-Flight**, in **Check Your Rate quotes**.
:::

:::callout{kind="tip"}
- Try it yourself. With no quotes yet, press **Open my page**. Price a loan and ask for the details. Your test quote shows here.
:::

:::callout{kind="troubleshooting"}
### It says "No quote requests yet."
No borrower has asked for their details yet. Share your page to get your first quote. See [[put-your-check-your-rate-page-live-and-share-it]].

### I don't see Open my page.
That button shows only while your page is on. Switch **Page on** in **Check Your Rate**.
:::
