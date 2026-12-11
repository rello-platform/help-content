---
# FACTS-PFP-HELP-261209 ★1 (§1.3, §1.4). Labels checked at PathfinderPro origin/main 3648dc36.
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
title: Get started with Signature
type: getting-started
topic: email-signature
plans: [signature]
routes: [/dashboard/setup, /dashboard/scenarios]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "3648dc36"
quickAnswer: >-
  Signature puts your name, NMLS and today's live rates in every email you send. After you buy, you land on **Get
  started**. It lists six steps, and each one checks off by itself once its details are saved. Do them in any order,
  then copy your signature into your mail app.
path: [Your name, Get Started, Get set up]
shots:
  - id: pfp.get-started.signature
  - id: pfp.setup.identity
  - id: pfp.my-rates.sample-borrower
  - id: pfp.my-rates.lenders
  - id: pfp.settings.compliance
  - id: pfp.email-signature.page
# R-111: recorded by `npm run record` from shots/pathfinder-pro.videos.ts (one chapter per step; the running time is
# measured from the file by the build).
video:
  src: get-started-with-signature.mp4
  captions: get-started-with-signature.vtt
  poster: get-started-with-signature.webp
  chapters:
    - id: open-get-started
      title: "Open Get started"
      startSeconds: 0
    - id: add-your-licensing-info-and-logo
      title: "Add your licensing info and logo"
      startSeconds: 22
    - id: set-your-sample-borrower
      title: "Set your sample borrower"
      startSeconds: 43
    - id: turn-on-your-lenders
      title: "Turn on your lenders"
      startSeconds: 67
    - id: set-how-youre-paid
      title: "Set how you're paid"
      startSeconds: 81
    - id: confirm-your-licensed-states
      title: "Confirm your licensed states"
      startSeconds: 103
    - id: make-your-signature-and-add-it-to-your-email
      title: "Make your signature and add it to your email"
      startSeconds: 122
related:
  - set-the-sample-borrower-behind-your-rates
  - turn-on-your-lenders-and-set-how-youre-paid
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - how-the-rates-your-clients-see-are-made
shortLink: start-signature
---

:::callout{kind="before-you-start"}
- Have your personal NMLS number and your company's NMLS number.
- Have your logo as a picture file.
- Know which lenders you send loans to.
:::

## Steps

:::step{title="Open Get started" shot="pfp.get-started.signature"}
<!-- No goTo: PathfinderPro marks no data-guide on the Get started page itself; nav:setup exists only while the account menu is open (UserMenu.tsx:287 @ 3648dc36), so on arrival there is nothing to outline. -->
Click your name in the top right corner. In the menu, choose **Get Started**. The card **Get set up** lists your six steps. Press **›** on a step to go to that spot.
:::

:::step{title="Add your licensing info and logo" shot="pfp.setup.identity" goTo="/dashboard/setup/identity" guide="section:identity"}
Open **Add your Licensing Info and Logo**. Type your personal NMLS number and your company NMLS number. Add your logo, then save. Your signature can't show rates without these.
:::

:::step{title="Set your sample borrower" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
Open **Help clients see your best rates**. On **My Rates**, fill in **Loan amount**, **Down payment (%)** and **Credit score**. Then press **Save borrower**. See [[set-the-sample-borrower-behind-your-rates]].
:::

:::step{title="Turn on your lenders" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:lenders"}
Under **Add a lender**, find a lender you work with and press **Add**. Do this for each of your lenders.
:::

:::step{title="Set how you're paid" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:comp"}
Under **Your lenders**, open each lender. Choose **Lender-paid (LPC)** or **Borrower-paid (BPC)**, type your amount, and press **Save and turn on**. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::

:::step{title="Confirm your licensed states" shot="pfp.settings.compliance" goTo="/dashboard/settings/compliance" guide="section:compliance"}
Open **Confirm your licensed states**. Type your **Individual NMLS ID** and tick each state under **Licensed US states**. Press **Save your licensing**.
:::

:::step{title="Make your signature and add it to your email" shot="pfp.email-signature.page" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Email Signature** from the menu and press **New signature**. Work through each tab. On **Add to Email**, press **Copy signature** and paste it into your mail app. See [[add-your-signature-to-gmail-outlook-or-apple-mail]].
:::

## More about this

:::callout{kind="good-to-know"}
- A step checks off by itself when its details are saved. You never tick it.
- The Setup Guide on the side of your screen walks the same steps. Press **Show me where** to see where each one is.
- Everything saves as you go. There is no Save button on the signature screens.
- Your rates update on their own through the day. You copy your signature once.
- On the {{plan:signature}} plan, **Rate Widget** shows a lock. It comes with the {{plan:rates}} plan.
:::

:::callout{kind="tip"}
- Want borrowers to price their own loan on your own web page? You can add {{term:Check Your Rate}}, with a free 14-day trial the first time you add it. It adds two more steps to your list.
:::

:::callout{kind="troubleshooting"}
### A step says it couldn't check.
We couldn't read that step this time. It doesn't mean the step failed. Open the page again in a minute.

### A step says "Still being set up."
We are still getting your account ready. There is nothing for you to do. Check back soon. If it stays that way, contact us.
:::
