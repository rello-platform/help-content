---
# FACTS-PFP-HELP-261209 H-11 (§2B card 3, Today's rates). Labels checked at PathfinderPro origin/main 3648dc36.
# No goTo: Today's rates carries no data-guide key (MyRatesSimple.tsx:136 renders TodaysRatesTable outside the
# section:lenders wrapper, and section:sample-borrower is the card below it), so there is nothing to outline.
title: Copy today's rates into an email
type: how-to
topic: rates
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  On **My Rates**, find **Today's rates** and click **Copy as email table**. It copies a table of each loan with its
  rate, APR, points and the lender it came from. Paste it into any email.
path: [Your name, My Rates, Today's rates, Copy as email table]
shots:
  - id: pfp.account-menu.my-rates
  - id: pfp.my-rates.todays-rates
video:
  src: copy-todays-rates-into-an-email.mp4
  captions: copy-todays-rates-into-an-email.vtt
  poster: copy-todays-rates-into-an-email.webp
  phone:
    src: copy-todays-rates-into-an-email-phone.mp4
    poster: copy-todays-rates-into-an-email-phone.webp
    madeFrom: "189dcd14"
  chapters:
    - id: open-my-rates
      title: "Open My Rates"
      startSeconds: 0
    - id: find-todays-rates
      title: "Find Today's rates"
      startSeconds: 8
    - id: copy-the-table
      title: "Copy the table"
      startSeconds: 17
    - id: paste-it-into-your-email
      title: "Paste it into your email"
      startSeconds: 25
related:
  - how-the-rates-your-clients-see-are-made
  - turn-on-your-lenders-and-set-how-youre-paid
  - put-your-rates-on-your-website
  - create-and-design-your-email-signature
  - make-and-share-a-rates-page
shortLink: copy-rates
# R-47: Today's rates renders for every Check Your Rate Team officer (MyRatesSimple.tsx:136, outside showOwnerCards); a member
# has no Add a lender (MyRatesSimple.tsx:59, :125-133) and sees "Your company's lenders" (TeamLendersCard.tsx:302-312).
---

:::callout{kind="before-you-start"}
- This guide isn't for {{term:Full PathfinderPro}}: its **Rates** page doesn't have this table.
:::

## Steps

:::step{title="Open My Rates" shot="pfp.account-menu.my-rates"}
Click your name, photo or initials in the top right corner. In the menu, choose **My Rates**.
:::

:::step{title="Find Today's rates" shot="pfp.my-rates.todays-rates"}
Scroll to **Today's rates**, below your lenders. It lists each loan with its **Rate**, **APR**, **Points** and **From**.
:::

:::step{title="Copy the table" shot="pfp.my-rates.todays-rates"}
Click **Copy as email table**. A moment later, **Copied** shows beside the button.
:::

:::step{title="Paste it into your email"}
Open your email and paste where you want the rates.
:::

## More about this

:::callout{kind="good-to-know"}
- The copy is plain text: one line per loan, with the loan, rate, APR, points and where it came from.
- **From** names the lender that gave the best rate. **Market average** means no lender of yours priced that loan, so it shows the national average instead. Check those lines before you send.
- **Contact for pricing** means there is no rate we can show for that loan today. See [[a-rate-says-contact-for-pricing]].
- The copy holds only the table. It doesn't add your name or any other wording.
- These are today's rates. They change through the day, so copy them again before each email.
:::

:::callout{kind="tip"}
- Want your rates in every email without copying? On {{plan:signature}} and {{plan:rates}}, your email signature shows them and keeps them current. See [[create-and-design-your-email-signature]].
:::

:::callout{kind="troubleshooting"}
### I don't see Copy as email table.
The button shows only when there are rates to copy. If the card says **No rates to show yet.**, turn on a lender first. See [[turn-on-your-lenders-and-set-how-youre-paid]]. On {{plan:check-your-rate-team}}, a loan officer who isn't the owner sees **Your company's lenders** instead. If your owner unlocked lenders, click **Use this lender** on one. If they are locked, ask your owner which lenders are on.

### It says "Couldn't copy. Try again."
Your browser didn't allow copying. Click the button again.
:::
