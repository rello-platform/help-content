---
# FACTS-PFP-HELP-261209 ★3 (§1.3, §1.4, §2C). Labels checked at PathfinderPro origin/main 3648dc36.
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# Checked again at c83804f2 (prompt 328): nine steps since Enter your closing costs joined (setup-progress.ts:213-221, step-ids.ts:45-59); it is not required (:67-74). No "›" on the list (get-started.test.tsx:374).
# HA-1077 (audit 32): AddressBox.tsx:176, ApplyLinkField.tsx:161 and PageAddressField.tsx:113 keep a draft until Save.
# HA-1080: Match all to Default only opens the warning; Proceed copies (RateTypeCoverageSection.tsx:242-275, :448-475).
# Second read (328 amended), PathfinderPro 2c7e09bb: Set up Check Your Rate waits for Page on and the test quote for a quote
# (setup-progress.ts:673-679).
# An empty box saves a blank row that isn't used (AssumptionsForm.tsx:94-95, :190-209; rate-assumption-coverage.ts:73-81).
# A saved page opens the list first (editor-pages.ts:36-49).
# Second read (328 amended), PathfinderPro 2c7e09bb: a loan type the default doesn't fit keeps the step open
# (rate-assumption-coverage.ts:73-120); a new lender's pay form is already open (LenderChips.tsx:229, :250).
# Prompt 647: step order, PathfinderPro src/lib/setup-guide/step-ids.ts:45-59 @ f4d7072e (the film keeps the order of the steps above);
# standard fees under the saved ones, src/lib/fees/assemble-closing-costs.ts:741-760 @ f4d7072e.
# Prompt 650: each cost counted once, src/lib/fees/assemble-closing-costs.ts:762-848 @ f4d7072e.
title: Get started with Check Your Rate
type: getting-started
topic: check-your-rate
plans: [check-your-rate]
routes: [/dashboard/setup, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2027-01-01"
checkedAt: "f4d7072e"
quickAnswer: >-
  Check Your Rate is your own web page. Borrowers answer a few questions, see a real rate from your lenders, and become
  your lead. After you buy, you land on **Get started**. It lists nine steps. Your page can't go live until your
  personal NMLS is saved.
path: [Your name, Get Started, Get set up]
shots:
  - id: pfp.get-started.cyr
  - id: pfp.setup.identity
  - id: pfp.setup.identity-nmls
  - id: pfp.setup.identity-logo
  - id: pfp.my-rates.sample-borrower
  - id: pfp.my-rates.assumptions-open
  - id: pfp.my-rates.add-lender
  - id: pfp.my-rates.lenders
  - id: pfp.settings.compliance
  - id: pfp.cyr.page-on
  - id: pfp.pipeline.quotes
video:
  src: get-started-with-check-your-rate.mp4
  captions: get-started-with-check-your-rate.vtt
  poster: get-started-with-check-your-rate.webp
  phone:
    src: get-started-with-check-your-rate-phone.mp4
    poster: get-started-with-check-your-rate-phone.webp
    madeFrom: "ae0976fd"
  chapters:
    - id: open-get-started
      title: "Open Get started"
      startSeconds: 0
    - id: add-your-licensing-info-and-logo
      title: "Add your licensing info and logo"
      startSeconds: 23
    - id: set-your-sample-borrower
      title: "Set your sample borrower"
      startSeconds: 44
    - id: set-a-borrower-for-each-kind-of-loan
      title: "Set a borrower for each kind of loan"
      startSeconds: 61
    - id: turn-on-your-lenders
      title: "Turn on your lenders"
      startSeconds: 98
    - id: set-how-youre-paid
      title: "Set how you're paid"
      startSeconds: 107
    - id: confirm-your-licensed-states
      title: "Confirm your licensed states"
      startSeconds: 122
    - id: set-up-your-page-and-turn-it-on
      title: "Set up your page and turn it on"
      startSeconds: 135
    - id: send-yourself-a-test-quote
      title: "Send yourself a test quote"
      startSeconds: 157
related:
  - put-your-check-your-rate-page-live-and-share-it
  - find-the-borrowers-who-priced-a-loan-on-your-page
  - set-the-sample-borrower-behind-your-rates
  - turn-on-your-lenders-and-set-how-youre-paid
  - how-the-rates-your-clients-see-are-made
shortLink: start-cyr
---

:::callout{kind="before-you-start"}
- Have your personal NMLS number and your company's NMLS number.
- Have your logo as a picture file.
- Know which lenders you send loans to.
:::

## Steps

:::step{title="Open Get started" shot="pfp.get-started.cyr"}
<!-- No goTo: PathfinderPro marks no data-guide on the Get started page itself; nav:setup exists only while the account menu is open (UserMenu.tsx:287 @ 3648dc36), so on arrival there is nothing to outline. -->
Click your name, photo or initials in the top right corner. In the menu, choose **Get Started**. The card **Get set up** lists your nine steps. If the page says your steps are in the guide, click **Show the list here** to see the card. Click a step's name to go to that spot. On {{term:Full PathfinderPro}}, choose **Setup guide** from that menu instead, which has its own list of steps.
:::

:::step{title="Add your licensing info and logo" shot="pfp.setup.identity-nmls" goTo="/dashboard/setup/identity" guide="section:identity"}
Open **Add your Licensing Info and Logo**. Type your personal NMLS number. If you own the account, add your company NMLS number and your logo too. If you don't, ask the owner to add or correct them. Then save. Your page needs your personal NMLS to go live.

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

:::step{title="Set up your page and turn it on" shot="pfp.cyr.page-on" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Open **Check Your Rate** from the menu. If you see your list of pages, click **Edit** on your main page. Work through **Titles & Paragraph**, **Style**, **Loans** and **Go Live**. Then switch **Page on**. See [[put-your-check-your-rate-page-live-and-share-it]].
:::

:::step{title="Send yourself a test quote" shot="pfp.pipeline.quotes" goTo="/dashboard/pipeline?tab=quotes" guide="tab:quotes"}
Open your page and price a loan the way a borrower would. Ask for the details. Then open **Pipeline (Quotes)**, or **Pipeline** on {{plan:signature}}, {{plan:rates}} and {{term:Full PathfinderPro}}, from the menu and look under **Quotes**. See [[find-the-borrowers-who-priced-a-loan-on-your-page]].
:::

## More about this

:::callout{kind="good-to-know"}
- A step checks off by itself when it's done. You never check it off yourself. **Set up Check Your Rate** checks off once your page is on.
- The **Ready to quote** list on **Go Live** shows what is still missing. Only your personal NMLS stops your page from going live.
- **Enter your closing costs** is on your list too. It isn't required, so your page can go live without it. Open it, fill in the fees you know and save. Your page uses them. Standard fees fill the gaps where we have them, and each cost is counted once. See [[add-your-closing-costs]].
- On this plan, **Email Signature** and **Rate Widget** show a lock. They come with the {{plan:rates}} plan.
- Most changes in the page editor save as you go. Your web address, your apply-now link and an extra page's address each have their own **Save** button. Click it after you type.
- A loan officer on a Check Your Rate Team doesn't see **Add a lender** or **Your lenders**. They see **Your company's lenders** instead. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::

:::callout{kind="tip"}
- Want real estate agents to text you for a rate? Turn on **Rate Check by Text**, the last tab of the page editor. It is optional. It has a one-time texting setup fee.
:::

:::callout{kind="troubleshooting"}
### My page won't turn on.
Your personal NMLS isn't saved yet. Click **Go to Identity →**, save your NMLS, then come back and switch **Page on** again.

### A step says it couldn't check.
We couldn't read that step this time. It doesn't mean the step failed. Open the page again in a minute.
:::
