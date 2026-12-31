---
# Prompt 356. Read at Home Scout ba00ef20 and PathfinderPro 6d75a9ae. Section D 4 of a1-328's FRESHNESS-LIST.
# Who gets one: PathfinderPro lib/gateway/hosted-rates-plan.ts:36-60 (Rates and Full serve; Signature and Check Your Rate alone don't).
# "+ Rates Page": components/admin/widgets/WidgetsManagerClient.tsx:840-856. The editor: hosted-rates/HostedRatesMainEditor.tsx (the
# address, the look, the widgets, Save). First save shows every widget: lib/hosted-rates/editor.ts:179-180; a later widget joins hidden.
# One widget's page: rate-designer/AddToWebsiteStep.tsx:477-548, hosted-rates/ShareableRatesPage.tsx. Preview, Copy URL, Text it to me:
# HostedRatesShareActions.tsx. Address rules and "This page has moved.": lib/hosted-rates/rules.ts, resolve.ts, save.ts:1-24.
# AUDIT 40 HA-1254: the name's shape (Home Scout lib/hosted-rates/rules.ts:80-89); which plans keep the pages (PathfinderPro gateway/hosted-rates-plan.ts:38-51).
title: Make and share a page of your live rates
type: how-to
topic: rates
plans: [rates]
routes: [/dashboard/rate-widget]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  Open **Rate Widget** and click **+ Rates Page**. Choose your page's address, its look and the rates it shows, then
  click **Save**. Click **Copy URL** to share it. You don't need a website.
path: [Your name, Rate Widget, + Rates Page]
shots:
  - id: pfp.rate-widget.list
  - id: pfp.rate-widget.rates-page
  - id: pfp.rate-widget.rates-page-rates
  - id: pfp.rate-widget.shareable-page
  - id: pfp.rate-widget.shareable-page-share
video:
  src: make-and-share-a-rates-page.mp4
  captions: make-and-share-a-rates-page.vtt
  poster: make-and-share-a-rates-page.webp
  phone:
    src: make-and-share-a-rates-page-phone.mp4
    poster: make-and-share-a-rates-page-phone.webp
    madeFrom: "806bbfef"
  chapters:
    - { id: open-rate-widget, title: "Open Rate Widget", startSeconds: 0 }
    - { id: choose-your-address, title: "Choose your address", startSeconds: 11 }
    - { id: set-the-look, title: "Set the look", startSeconds: 35 }
    - { id: choose-the-rates-it-shows, title: "Choose the rates it shows", startSeconds: 48 }
    - { id: save-it, title: "Save it", startSeconds: 65 }
    - { id: share-it, title: "Share it", startSeconds: 72 }
    - { id: open-the-widgets-last-step, title: "Open the widget's last step", startSeconds: 87 }
    - { id: give-it-an-address, title: "Give it an address", startSeconds: 99 }
    - { id: share-the-widgets-page, title: "Share the widget's page", startSeconds: 110 }
related:
  - put-your-rates-on-your-website
  - copy-todays-rates-into-an-email
  - turn-on-your-lenders-and-set-how-youre-paid
shortLink: rates-page
---

:::callout{kind="before-you-start"}
- You need the {{plan:rates}} plan.
- Make at least one rate widget first. The page shows your widgets. See [[put-your-rates-on-your-website]].
:::

## Steps

:::step{title="Open Rate Widget" shot="pfp.rate-widget.list" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Click your name, photo or initials in the top right corner and choose **Rate Widget**. Click **+ Rates Page**. **Your main rates page** opens.
:::

:::step{title="Choose your address" shot="pfp.rate-widget.rates-page" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Under **Your rates page address**, keep the name in the box or type your own. Use 3 to 63 lowercase letters, numbers or hyphens. Start and end with a letter or a number. Wait for **✓ That name is free.** If you already use the name, it says **✓ That name is yours.** Your address ends in .currentrates.app.
:::

:::step{title="Set the look" shot="pfp.rate-widget.rates-page" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Pick a **Font** and your **Colors**. Fill in **Title**, **Subtitle** and **Paragraph** if you want them. **Live preview** shows your changes before you save.
:::

:::step{title="Choose the rates it shows" shot="pfp.rate-widget.rates-page-rates" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Under **Rates on this page, in order**, check the box for each widget to show. Use the arrows to change the order. If your Check Your Rate page is on, you also see **Show my Check Your Rate card**. Check its box, or leave it checked, to show the card.
:::

:::step{title="Save it" shot="pfp.rate-widget.rates-page-rates" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Click **Save** and wait for **Saved.** This page doesn't save by itself.
:::

:::step{title="Share it" shot="pfp.rate-widget.rates-page-rates" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Click **Preview** to see the page as borrowers do. Then click **Copy URL** and paste the link anywhere. **Text it to me** starts a text with the link in it, on a device that can send texts.
:::

## Make a page for one widget

Your main page can show all your rates. One widget can also have its own page, such as a page for VA loans.

:::step{title="Open the widget's last step" shot="pfp.rate-widget.shareable-page" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Save your main page's address first. Then click **Edit** on the widget and go to **Add to Website**. Click **Shareable rates page** to open it.
:::

:::step{title="Give it an address" shot="pfp.rate-widget.shareable-page" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Type a word under **Page address**, such as va, and click outside the box. The page turns on by itself. Changes to its look save by themselves too.
:::

:::step{title="Share the widget's page" shot="pfp.rate-widget.shareable-page-share" goTo="/dashboard/rate-widget" guide="section:rate-widget"}
Click **Copy URL**, or **Preview** to look first.
:::

## More about this

:::callout{kind="good-to-know"}
- The rates on your page come from the same widgets as your website, so they update by themselves.
- A widget you make later starts hidden on your main page. Open **+ Rates Page**, check its box and click **Save**.
- **Changing an address:** someone who opens your old link sees "This page has moved." and a link to your main page. For your main address, that lasts 12 months. Send people the new link.
- **To turn off one widget's page,** open **Shareable rates page** and click the switch beside **Page is on**.
- Your pages stop showing if your plan ends, or if you switch to {{plan:signature}}, {{plan:check-your-rate}} or {{plan:check-your-rate-team}}.
:::

:::callout{kind="troubleshooting"}
### I don't see + Rates Page.
It comes with the {{plan:rates}} plan. If you have that plan, reload the page. If it still isn't there, message us.

### It says "That name is taken. Try another."
Someone else uses that name. Add your city or your company to it.

### Preview and Copy URL are gray.
Nothing is saved yet, or the widget's page is off. On the main page, click **Save**. On a widget's page, save the main page's address first, then add a **Page address**. If it says **Page is off**, click the switch beside it.
:::
