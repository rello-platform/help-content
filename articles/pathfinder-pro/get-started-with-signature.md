---
# FACTS-PFP-HELP-261209 ★1 (§1.3, §1.4). Labels checked at PathfinderPro origin/main 3648dc36.
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# Checked again at c83804f2 (prompt 328): six steps, nine with Check Your Rate added (setup-progress.ts:205-212). The list hides while the Setup Guide is open (GuideOpenNotice.tsx:21-63). Trial length: R-118.
# Second read (328 amended), PathfinderPro 2c7e09bb: Set up Check Your Rate waits for Page on and the test quote for a quote
# (setup-progress.ts:673-679).
# Second read (328 amended), PathfinderPro 2c7e09bb: a loan type the default doesn't fit keeps the step open
# (rate-assumption-coverage.ts:73-120); a new lender's pay form is already open (LenderChips.tsx:229, :250).
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: a photo or logo uploads only on Save in its window
# (ImageUpload.tsx:295-318; rello-ui 2.69.0 ImageCropUpload.tsx:138-141).
title: Get started with Signature
type: getting-started
topic: email-signature
plans: [signature]
routes: [/dashboard/setup, /dashboard/scenarios]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Signature puts your name, NMLS and today's live rates in every email you send. After you buy, you land on **Get
  started**. It lists six steps, and each one checks off by itself once it's done. Save your sample
  borrower before you turn on a lender. Then copy your signature into your mail app.
path: [Your name, Get Started, Get set up]
shots:
  - id: pfp.get-started.signature
  - id: pfp.setup.identity
  - id: pfp.setup.identity-nmls
  - id: pfp.setup.identity-logo
  - id: pfp.my-rates.sample-borrower
  - id: pfp.my-rates.add-lender
  - id: pfp.my-rates.lenders
  - id: pfp.settings.compliance
  - id: pfp.email-signature.page
# R-111: recorded by `npm run record` from shots/pathfinder-pro.videos.ts (one chapter per step; the running time is
# measured from the file by the build).
video:
  src: get-started-with-signature.mp4
  captions: get-started-with-signature.vtt
  poster: get-started-with-signature.webp
  phone:
    src: get-started-with-signature-phone.mp4
    poster: get-started-with-signature-phone.webp
    madeFrom: "b519b183"
  chapters:
    - id: open-get-started
      title: "Open Get started"
      startSeconds: 0
    - id: add-your-licensing-info-and-logo
      title: "Add your licensing info and logo"
      startSeconds: 18
    - id: set-your-sample-borrower
      title: "Set your sample borrower"
      startSeconds: 38
    - id: turn-on-your-lenders
      title: "Turn on your lenders"
      startSeconds: 55
    - id: set-how-youre-paid
      title: "Set how you're paid"
      startSeconds: 64
    - id: confirm-your-licensed-states
      title: "Confirm your licensed states"
      startSeconds: 79
    - id: make-your-signature-and-add-it-to-your-email
      title: "Make your signature and add it to your email"
      startSeconds: 91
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
Click your name, photo or initials in the top right corner. In the menu, choose **Get Started**. The card **Get set up** lists your six steps. If the page says your steps are in the guide, click **Show the list here** to see the card. Click a step's name to go to that spot.
:::

:::step{title="Add your licensing info and logo" shot="pfp.setup.identity-nmls" goTo="/dashboard/setup/identity" guide="section:identity"}
Open **Add your Licensing Info and Logo**. Type your personal NMLS number and your company NMLS number. Add your logo, then save. Your signature won't copy without both NMLS numbers. The step checks off once both numbers and your logo are saved.

::figure{image="pfp.setup.identity-logo"}

::figure{image="pfp.setup.identity"}
:::

:::step{title="Set your sample borrower" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
Open **Help clients see your best rates**. On **My Rates**, fill in **Loan amount**, **Down payment (%)** and **Credit score**. Then click **Save borrower**. See [[set-the-sample-borrower-behind-your-rates]].
:::

:::step{title="Turn on your lenders" shot="pfp.my-rates.add-lender" goTo="/dashboard/rates" guide="section:lenders"}
Under **Add a lender**, find a lender you work with and click **Add**. Do this for each of your lenders.
:::

:::step{title="Set how you're paid" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:comp"}
Under **Your lenders**, each new lender's pay form is already open. Choose **Lender-paid (LPC)** or **Borrower-paid (BPC)**, type your amount, and click **Save and turn on**. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::

:::step{title="Confirm your licensed states" shot="pfp.settings.compliance" goTo="/dashboard/settings/compliance" guide="section:compliance"}
Open **Confirm your licensed states**. Type your **Individual NMLS ID** and check the box for each state under **Licensed states**. Click **Save your licensing**.
:::

:::step{title="Make your signature and add it to your email" shot="pfp.email-signature.page" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Email Signature** from the menu and click **New signature**. Work through each tab. On **Add to Email**, click **Copy signature** and paste it into your mail app. See [[add-your-signature-to-gmail-outlook-or-apple-mail]].
:::

## More about this

:::callout{kind="good-to-know"}
- A step checks off by itself when it's done. You never check it off yourself.
- The Setup Guide on the side of your screen walks the same steps. Click **Show me where** to see where each one is.
- Your signature saves as you go. A new photo or logo saves when you click **Save** in its window. The other steps save when you click their save button.
- Your rates update on their own. You don't need to copy your signature again when they change.
- On the {{plan:signature}} plan, **Rate Widget** shows a lock. It comes with the {{plan:rates}} plan.
:::

:::callout{kind="tip"}
- Want borrowers to price their own loan on your own web page? You can add {{term:Check Your Rate}}. The first time you add it, it starts with a free trial. The trial is usually 14 days, and the screen shows the day it ends. It adds three more steps to your list: your closing costs, your page, and a test quote.
:::

:::callout{kind="troubleshooting"}
### A step says it couldn't check.
We couldn't read that step this time. It doesn't mean the step failed. Open the page again in a minute.

### A step says "Still being set up."
We are still getting your account ready. There is nothing for you to do. Check back soon. If it stays that way, contact us.
:::
