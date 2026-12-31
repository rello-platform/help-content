---
# Approved mockup M2 (R-2), words from FACTS-PFP-HELP-261209.md H-8 and the M2 page.
# Labels: PathfinderPro menu @ f2fc9ff5cb; the designer's labels are Home Scout's (M2 notes, @ b702cd5).
# Wave 2a (H-8): PathfinderPro's own words re-checked at 3648dc36 (the page, its explainer card, "Turn on lenders").
# The designer's control names are Home Scout's and not in PathfinderPro's code, so they are kept as M2 wrote them.
# goTo: section:rate-widget is the Rate Widget page's own wrapper (HsEmbedPage.tsx:47-49, rate-widget/page.tsx:11).
# HA-500 (R-47/R-56): a Check Your Rate Team loan officer has no Add a lender (MyRatesSimple.tsx:59, :125-133
# showOwnerCards; TeamLendersCard.tsx:302 "Your company's lenders") and asks the owner. "Turn on lenders":
# rate-widget-explainer-copy.ts:20-22, RateWidgetExplainer.tsx:48.
# Second read (328 amended), PathfinderPro 2c7e09bb: Rate Widget is locked on every Check Your Rate plan (route-map.ts:237);
# Home Scout 1faa1ddb: a preset asks before it replaces (RateWidgetDesigner.tsx:768-785, :1546); Rates plans see
# Shareable rates page where Copy link was (AddToWebsiteStep.tsx:477-565), Copy link stays on the list (RateWidgetListRow.tsx:155).
title: Put your rates on your website
type: how-to
topic: rates
plans: [rates]
routes: [/dashboard/rate-widget]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Open your account menu (your name, photo or initials at the top right) and choose **Rate Widget**. Click **+ New rate widget**, pick your
  loans, look, colors and buttons. On **Add to Website**, click **Copy code** and paste it into your website. Your
  rates update by themselves every day.
path: [Your name, Rate Widget, + New rate widget, Add to Website, Copy code]
# Every picture is a stand-in until the screenshot runner shoots it from the demo branch (R-7). M2's step 1 was a
# read-only capture from a production test account, so it can't be published as the real shot.
shots:
  - id: pfp.account-menu.open
  - id: pfp.rate-widget.list
  - id: pfp.rate-widget.loans
  - id: pfp.rate-widget.look
  - id: pfp.rate-widget.look-first
  - id: pfp.rate-widget.buttons
  - id: pfp.rate-widget.add-to-website
video:
  src: put-your-rates-on-your-website.mp4
  captions: put-your-rates-on-your-website.vtt
  poster: put-your-rates-on-your-website.webp
  phone:
    src: put-your-rates-on-your-website-phone.mp4
    poster: put-your-rates-on-your-website-phone.webp
    madeFrom: "3413d895"
  chapters:
    - { id: open-the-rate-widget-page, title: "Open the Rate Widget page", startSeconds: 0 }
    - { id: start-a-new-widget, title: "Start a new widget", startSeconds: 8 }
    - { id: pick-the-loans-to-show, title: "Pick the loans to show", startSeconds: 19 }
    - { id: pick-a-look, title: "Pick a look", startSeconds: 35 }
    - { id: add-your-button, title: "Add your button", startSeconds: 52 }
    - { id: copy-the-code, title: "Copy the code", startSeconds: 72 }
    - { id: paste-it-into-your-website, title: "Paste it into your website", startSeconds: 81 }
# M2's Related list.
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - set-the-sample-borrower-behind-your-rates
  - copy-todays-rates-into-an-email
  - create-and-design-your-email-signature
shortLink: rate-widget
---

:::callout{kind="before-you-start"}
- Turn on at least one lender on **My Rates**. Until a lender is on, the preview can't show your rates.
- Have a way to change your website. That might be your website builder (such as WordPress, Wix or Squarespace), or the person who runs your site.
- Have the web address where borrowers apply. Your button will send them there.
:::

## Steps

:::step{title="Open the Rate Widget page" shot="pfp.account-menu.open" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Click your name, photo or initials in the top right corner. In the menu that opens, choose **Rate Widget**.
:::

:::step{title="Start a new widget" shot="pfp.rate-widget.list" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Click **+ New rate widget**. Already have one? Click **Edit** on it instead. Every widget saves by itself while you work.
:::

:::step{title="Pick the loans to show" shot="pfp.rate-widget.loans" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Click a preset, such as **Most Popular** or **First-Time Buyers**. If your widget already has other loans, click **Replace** to swap them. Or pick your own with **+ Add a loan**. Then click **Next: Look ›**.
:::

:::step{title="Pick a look" shot="pfp.rate-widget.look-first" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Choose how your rates sit on the page: **Table**, **Tiles**, **Rounded**, **Stack**, **Strip** or **Ticker**. The preview changes as you click. Then click **Next: Colors ›**, pick your colors, and click **Next: Buttons ›**.

::figure{image="pfp.rate-widget.look"}
:::

:::step{title="Add your button" shot="pfp.rate-widget.buttons" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Under **Button under your rates**, type the button words (for example, Apply now) and the web address where borrowers apply. The button stays off until you fill it in. Click **Next: Points ›**. Points is optional, so you can click **Next: Add to Website ›**.
:::

:::step{title="Copy the code" shot="pfp.rate-widget.add-to-website" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
On **Add it to your website**, click **Copy code**. The button changes to **Copy again**, so you know it worked.
:::

:::step{title="Paste it into your website"}
Open your website builder. Add a block named HTML, Code or Embed where you want your rates. Paste the code, then publish the page. You only do this once.
:::

## More about this

:::callout{kind="good-to-know"}
- Your rates refresh on their own a few times each day. You never paste the code again.
- The rates come from the lenders you turned on in **My Rates**. For each loan, the widget shows the {{term:par}} rate, unless you pick a buy-down or a lender credit under **Points**.
- Each loan is priced for your {{term:Default Assumptions|sample borrower}} where that fits. A loan type with its own borrower uses that one. If yours doesn't fit a loan, it uses the {{term:Standard assumptions|standard details}}. A home equity line has its own standard details.
- Every widget saves by itself while you work. Come back to **Rate Widget** any time to copy its code or link again.
- You can make more than one widget. For example, one for your home page and one for a VA page.
- On the {{plan:signature}} and Check Your Rate plans, **Rate Widget** shows a lock. It comes with the {{plan:rates}} plan.
:::

:::callout{kind="tip"}
- No website? Click **‹ All rate widgets**, then **Copy link** on your widget, to share a page of your live rates by text. To give that page its own address and look, see [[make-and-share-a-rates-page]]. To paste a picture of today's rates into an email, click **Copy for email** on **Add to Website**.
- In the preview, click **Phone** to see how your widget looks on a phone before you copy the code.
- **Strip** fits across the top of a page. **Stack** fits a narrow sidebar.
- To pick one widget as your main one, click **⋯** on it, then **Make this the default**.
:::

:::callout{kind="troubleshooting"}
### The preview says it can't show my rates.
No lender is turned on yet. Click **Turn on lenders** on the Rate Widget page, or go to **My Rates** and add one.

### A loan says "Contact for pricing."
We have no rate we can show for that loan right now. Your lenders may not price it, or we may not be able to figure out its APR. Pick a different loan, or see [[a-rate-says-contact-for-pricing]].

### It says "Rates are temporarily unavailable."
The widget couldn't read a current rate right now. Check again in a few minutes. If it lasts all day, message us.

### I pasted the code, but nothing shows on my site.
Make sure you used an HTML, Code or Embed block, not a text block. Then publish the page, not only save it. Some builders only show the widget on the live site, not in the editor.

### Copy code didn't copy.
If your browser blocks copying, a box appears with the code in it. Select all of it and copy it yourself.
:::
