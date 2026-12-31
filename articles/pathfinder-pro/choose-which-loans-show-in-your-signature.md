---
# FACTS-PFP-HELP-261209 H-2 (§2A Style). Labels checked at PathfinderPro origin/main 3648dc36.
# HA-501 (R-47/R-56): a Check Your Rate Team loan officer sees "Your company's lenders" on My Rates
# (MyRatesSimple.tsx:59, :125-133; TeamLendersCard.tsx:302); the member steps are in wave 1 ★5.
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: loans that don't fit are left off
# (src/signature/render/rate-views.js:318-385).
# pipeline.js:44-67 (no usable rate: blank); quotes.js:16, :122 (4 days); officer-default-assumption.ts:104-171.
title: Choose which loans show in your signature
type: how-to
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  On **Style**, pick 1 to 4 loans under **Loans in the rate line (up to 4)**. **Loan 1** can't be empty. Then choose
  how they show: **Fade** shows one at a time, **Still row** shows as many as fit side by side, and
  **Headline** shows the first one large.
path: [Your name, Email Signature, Edit, Style, Loans in the rate line]
shots:
  - id: pfp.email-signature.page
  - id: pfp.email-signature.style-loans
  - id: pfp.email-signature.rate-view
video:
  src: choose-which-loans-show-in-your-signature.mp4
  captions: choose-which-loans-show-in-your-signature.vtt
  poster: choose-which-loans-show-in-your-signature.webp
  phone:
    src: choose-which-loans-show-in-your-signature-phone.mp4
    poster: choose-which-loans-show-in-your-signature-phone.webp
    madeFrom: "e4d575c9"
  chapters:
    - id: open-your-signature
      title: "Open your signature"
      startSeconds: 0
    - id: go-to-style
      title: "Go to Style"
      startSeconds: 9
    - id: pick-your-first-loan
      title: "Pick your first loan"
      startSeconds: 15
    - id: add-up-to-three-more
      title: "Add up to three more"
      startSeconds: 25
    - id: choose-how-the-rate-line-shows
      title: "Choose how the rate line shows"
      startSeconds: 39
related:
  - create-and-design-your-email-signature
  - set-the-sample-borrower-behind-your-rates
  - add-your-signature-to-gmail-outlook-or-apple-mail
shortLink: signature-loans
---

## Steps

:::step{title="Open your signature" shot="pfp.email-signature.page" goTo="/dashboard/email-signature" guide="section:email-signature"}
Choose **Email Signature** from the menu under your name, photo or initials. Click **Edit** on the signature you want to change.
:::

:::step{title="Go to Style" shot="pfp.email-signature.style-loans" goTo="/dashboard/email-signature" guide="section:email-signature"}
Click **Style**. Scroll to **Loans in the rate line (up to 4)**.
:::

:::step{title="Pick your first loan" shot="pfp.email-signature.style-loans" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Loan 1** and choose a loan. Loan 1 can't be empty, so your rate line always has at least one loan picked.
:::

:::step{title="Add up to three more" shot="pfp.email-signature.style-loans" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Loan 2**, **Loan 3** and **Loan 4** and choose a loan in each. Leave one at **—** to show nothing there. A loan you picked in one box isn't offered in the others.
:::

:::step{title="Choose how the rate line shows" shot="pfp.email-signature.rate-view" goTo="/dashboard/email-signature" guide="section:email-signature"}
Under **How the rate line shows**, click **Fade**, **Still row** or **Headline**. The **Preview** changes as you click.
:::

## More about this

:::callout{kind="good-to-know"}
- **Fade** shows one loan at a time, fading between them.
- **Still row** shows your loans side by side, with no motion. If they don't all fit, the last ones are left off.
- **Headline** shows your first loan large. Another loan shows beside it only if it fits. In many designs, only the first one shows.
- On the {{plan:rates}} plan, the list holds the loans on your Rate Widget. On the {{plan:signature}} plan, it holds every loan type.
- A box left at **—** isn't kept as a gap. The loans below it move up.
- You don't need to copy your signature again after you change its loans or how they show. Emails you already sent pick up the change.
- Each rate is priced for your {{term:Default Assumptions|sample borrower}} when it fits that loan. If it doesn't fit, we use a standard borrower. On the {{plan:rates}} plan, a loan with its own **Custom Assumptions** uses those. See [[set-the-sample-borrower-behind-your-rates]].
:::

:::callout{kind="troubleshooting"}
### Outlook only shows my first loan.
Desktop Outlook for Windows shows only the first rate, not the fading list. Put the loan you most want seen in **Loan 1**.

### My rate line is gone.
If your rates go more than 4 days without an update, or no lender prices the loans you picked, the line hides until they're current. Check that your lenders are on in **My Rates**. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::
