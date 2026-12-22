---
# FACTS-PFP-HELP-261209 H-2 (§2A Style). Labels checked at PathfinderPro origin/main 3648dc36.
# HA-501 (R-47/R-56): a Check Your Rate Team loan officer sees "Your company's lenders" on My Rates
# (MyRatesSimple.tsx:59, :125-133; TeamLendersCard.tsx:302); the member steps are in wave 1 ★5.
title: Choose which loans show in your signature
type: how-to
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "c83804f2"
quickAnswer: >-
  On **Style**, pick 1 to 4 loans under **Loans in the rate line (up to 4)**. **Loan 1** can't be empty. Then choose
  how they show: **Fade** shows one at a time, **Still row** shows them side by side, and **Headline** shows the first
  one large.
path: [Your name, Email Signature, Edit, Style, Loans in the rate line]
shots:
  - id: pfp.email-signature.page
  - id: pfp.email-signature.style-loans
video:
  src: choose-which-loans-show-in-your-signature.mp4
  captions: choose-which-loans-show-in-your-signature.vtt
  poster: choose-which-loans-show-in-your-signature.webp
  chapters:
    - id: open-your-signature
      title: "Open your signature"
      startSeconds: 0
    - id: go-to-style
      title: "Go to Style"
      startSeconds: 16
    - id: pick-your-first-loan
      title: "Pick your first loan"
      startSeconds: 29
    - id: add-up-to-three-more
      title: "Add up to three more"
      startSeconds: 46
    - id: choose-how-the-rate-line-shows
      title: "Choose how the rate line shows"
      startSeconds: 73
related:
  - create-and-design-your-email-signature
  - set-the-sample-borrower-behind-your-rates
  - add-your-signature-to-gmail-outlook-or-apple-mail
shortLink: signature-loans
---

## Steps

:::step{title="Open your signature" shot="pfp.email-signature.page" goTo="/dashboard/email-signature" guide="section:email-signature"}
Choose **Email Signature** from the menu under your name. Press **Edit** on the signature you want to change.
:::

:::step{title="Go to Style" shot="pfp.email-signature.style-loans" goTo="/dashboard/email-signature" guide="section:email-signature"}
Press **Style**. Scroll to **Loans in the rate line (up to 4)**.
:::

:::step{title="Pick your first loan" shot="pfp.email-signature.style-loans" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Loan 1** and choose a loan. Loan 1 can't be empty, so your rate line always shows at least one loan.
:::

:::step{title="Add up to three more" shot="pfp.email-signature.style-loans" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Loan 2**, **Loan 3** and **Loan 4** and choose a loan in each. Leave one at **—** to show nothing there. A loan you picked in one box isn't offered in the others.
:::

:::step{title="Choose how the rate line shows" shot="pfp.email-signature.style-loans" goTo="/dashboard/email-signature" guide="section:email-signature"}
Under **How the rate line shows**, press **Fade**, **Still row** or **Headline**. The **Preview** changes as you press.
:::

## More about this

:::callout{kind="good-to-know"}
- **Fade** shows one loan at a time, fading between them.
- **Still row** shows every loan side by side, with no motion.
- **Headline** shows your first loan large and the others beside it.
- On the {{plan:rates}} plan, the list holds the loans on your Rate Widget. On the {{plan:signature}} plan, it holds every loan type.
- A box left at **—** isn't kept as a gap. The loans below it move up.
- You don't need to copy your signature again after you change its loans or how they show. Emails you already sent pick up the change.
- Each rate is priced for your {{term:Default Assumptions|sample borrower}}. See [[set-the-sample-borrower-behind-your-rates]].
:::

:::callout{kind="troubleshooting"}
### Outlook only shows my first loan.
Desktop Outlook for Windows shows only the first rate, not the fading list. Put the loan you most want seen in **Loan 1**.

### My rate line is gone.
If your rates go 4 days without an update, the line hides until they're current. Check that your lenders are on in **My Rates**. See [[turn-on-your-lenders-and-set-how-youre-paid]]. A loan officer on a Check Your Rate Team sees **Your company's lenders** on **My Rates**. That article has the steps for loan officers.
:::
