---
# FACTS-PFP-HELP-261209 ★2 (§1.3, §1.4). Labels checked at PathfinderPro origin/main 3648dc36.
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# Checked again at c83804f2 (prompt 328): eight steps, eleven with Check Your Rate added (setup-progress.ts:205-212). Lenders need a saved sample borrower (lender-activation-gate.ts:33-83). The website step reads a saved widget (setup-progress.ts:519-533).
# HA-1080 (audit 32): Match all to Default only opens the warning; Proceed copies (RateTypeCoverageSection.tsx:242-275, :448-475).
# Second read (328 amended), PathfinderPro 2c7e09bb: Set up Check Your Rate waits for Page on and the test quote for a quote
# (setup-progress.ts:673-679).
# An empty box saves a blank row that isn't used (AssumptionsForm.tsx:94-95, :190-209; rate-assumption-coverage.ts:73-81).
# Second read (328 amended), PathfinderPro 2c7e09bb: a loan type the default doesn't fit keeps the step open
# (rate-assumption-coverage.ts:73-120); a new lender's pay form is already open (LenderChips.tsx:229, :250).
# Home Scout 1faa1ddb rate-widget-points.ts:6-9, :27.
# Prompt 647: step order, PathfinderPro src/lib/setup-guide/step-ids.ts:45-59 @ f4d7072e (the film keeps the order of the steps above).
title: Get started with Rates
type: getting-started
topic: rates
plans: [rates]
routes: [/dashboard/setup, /dashboard/scenarios]
audience: everyone
lastChecked: "2027-01-01"
checkedAt: "f4d7072e"
quickAnswer: >-
  Rates puts your live rates on your website and in your email signature. After you buy, you land on **Get started**.
  It lists eight steps, and each one checks off by itself once it's done. Save your
  sample borrower before you turn on a lender.
path: [Your name, Get Started, Get set up]
shots:
  - id: pfp.get-started.rates
  - id: pfp.setup.identity
  - id: pfp.setup.identity-nmls
  - id: pfp.setup.identity-logo
  - id: pfp.my-rates.sample-borrower
  - id: pfp.my-rates.assumptions-open
  - id: pfp.my-rates.add-lender
  - id: pfp.my-rates.lenders
  - id: pfp.settings.compliance
  - id: pfp.rate-widget.list
  - id: pfp.email-signature.page
video:
  src: get-started-with-rates.mp4
  captions: get-started-with-rates.vtt
  poster: get-started-with-rates.webp
  phone:
    src: get-started-with-rates-phone.mp4
    poster: get-started-with-rates-phone.webp
    madeFrom: "f04c300f"
  chapters:
    - id: open-get-started
      title: "Open Get started"
      startSeconds: 0
    - id: add-your-licensing-info-and-logo
      title: "Add your licensing info and logo"
      startSeconds: 18
    - id: set-your-sample-borrower
      title: "Set your sample borrower"
      startSeconds: 32
    - id: set-a-borrower-for-each-kind-of-loan
      title: "Set a borrower for each kind of loan"
      startSeconds: 48
    - id: turn-on-your-lenders
      title: "Turn on your lenders"
      startSeconds: 85
    - id: set-how-youre-paid
      title: "Set how you're paid"
      startSeconds: 94
    - id: confirm-your-licensed-states
      title: "Confirm your licensed states"
      startSeconds: 110
    - id: put-your-rates-on-your-website
      title: "Put your rates on your website"
      startSeconds: 123
    - id: add-rates-to-your-email-signature
      title: "Add rates to your email signature"
      startSeconds: 138
related:
  - set-the-sample-borrower-behind-your-rates
  - turn-on-your-lenders-and-set-how-youre-paid
  - put-your-rates-on-your-website
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - how-the-rates-your-clients-see-are-made
shortLink: start-rates
---

:::callout{kind="before-you-start"}
- Have your personal NMLS number and your company's NMLS number.
- Have your logo as a picture file.
- Know which lenders you send loans to.
- Have the web address where borrowers apply. Your website button will send them there.
:::

## Steps

:::step{title="Open Get started" shot="pfp.get-started.rates"}
<!-- No goTo: PathfinderPro marks no data-guide on the Get started page itself; nav:setup exists only while the account menu is open (UserMenu.tsx:287 @ 3648dc36), so on arrival there is nothing to outline. -->
Click your name, photo or initials in the top right corner. In the menu, choose **Get Started**. The card **Get set up** lists your eight steps. If the page says your steps are in the guide, click **Show the list here** to see the card. Click a step's name to go to that spot.
:::

:::step{title="Add your licensing info and logo" shot="pfp.setup.identity-nmls" goTo="/dashboard/setup/identity" guide="section:identity"}
Open **Add your Licensing Info and Logo**. Type your personal NMLS number and your company NMLS number. Add your logo, then save.

::figure{image="pfp.setup.identity-logo"}

::figure{image="pfp.setup.identity"}
:::

:::step{title="Set your sample borrower" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
Open **Help clients see your best rates**. On **My Rates**, fill in **Loan amount**, **Down payment (%)** and **Credit score**. Then click **Save borrower**. See [[set-the-sample-borrower-behind-your-rates]].
:::

:::step{title="Set a borrower for each kind of loan" shot="pfp.my-rates.assumptions-open" goTo="/dashboard/rates" guide="section:rate-assumptions"}
Your **Get set up** card lists your lenders and your pay before this step. So do the next two steps first, then come back here. Open **Set assumptions for any rate**. Under **Custom Assumptions**, open a loan type, fill in its boxes and click **Save**. Or click **Set Default**, then **Match all to Default**. Read the warning, then click **Proceed**. Your sample borrower is copied to every loan type it fits, over any values you saved there. A loan type it doesn't fit, like jumbo, needs its own borrower before this step checks off.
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

:::step{title="Put your rates on your website" shot="pfp.rate-widget.list" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Open **Rate Widget** from the menu. Make a widget, then click **Copy code** and paste it into your website. See [[put-your-rates-on-your-website]].
:::

:::step{title="Add rates to your email signature" shot="pfp.email-signature.page" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Email Signature** from the menu and click **New signature**. Work through each tab. On **Add to Email**, click **Copy signature** and paste it into your mail app. See [[add-your-signature-to-gmail-outlook-or-apple-mail]].
:::

## More about this

:::callout{kind="good-to-know"}
- A step checks off by itself when it's done. You never check it off yourself.
- The website step checks off when you save a widget with at least one loan. You still need to paste the code into your website.
- The Setup Guide on the side of your screen walks the same steps. Click **Show me where** to see where each one is.
- Your widget and your signature use the same lenders, pay and sample borrower. If you pick other points for a loan in the widget, its rate is different there. Both update on their own through the day.
:::

:::callout{kind="tip"}
- Want borrowers to price their own loan on your own web page? You can add {{term:Check Your Rate}}. The first time you add it, it starts with a free trial. The trial is usually 14 days, and the screen shows the day it ends. It adds three more steps to your list: your closing costs, your page, and a test quote.
:::

:::callout{kind="troubleshooting"}
### A step says it couldn't check.
We couldn't read that step this time. It doesn't mean the step failed. Open the page again in a minute.

### The Rate Widget preview can't show my rates.
No lender is turned on yet. Finish the lender steps first. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::
