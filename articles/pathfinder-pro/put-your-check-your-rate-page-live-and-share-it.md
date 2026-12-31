---
# FACTS-PFP-HELP-261209 ★8 (§2C Go Live, the NMLS rule, Share it). Labels checked at PathfinderPro origin/main
# 3648dc36. plans: the two Check Your Rate plans; Signature and Rates get it only with the add-on, said in the text
# (so the "Part of …" line still shows for a Signature or Rates reader without it, R-20 item 2).
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# Checked again at c83804f2 (prompt 328): the personal NMLS is a Ready to quote row (readiness.ts:213); own Save buttons: AddressBox.tsx:180, ApplyLinkField.tsx:162, PageAddressField.tsx:127. Trial length: R-118.
title: Put your Check Your Rate page live and share it
type: how-to
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate, /dashboard/setup/identity]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  On **Go Live**, pick your web address and click **Save**. Then switch **Page on**. Only your personal NMLS is
  required. Share your page with **Copy link**, the QR code, or the code for your website.
path: [Your name, Check Your Rate, Go Live, Page on]
shots:
  - id: pfp.cyr.pages-list
  - id: pfp.cyr.go-live-step
  - id: pfp.cyr.go-live-address
  - id: pfp.cyr.page-on
  - id: pfp.cyr.share-it
video:
  src: put-your-check-your-rate-page-live-and-share-it.mp4
  captions: put-your-check-your-rate-page-live-and-share-it.vtt
  poster: put-your-check-your-rate-page-live-and-share-it.webp
  phone:
    src: put-your-check-your-rate-page-live-and-share-it-phone.mp4
    poster: put-your-check-your-rate-page-live-and-share-it-phone.webp
    madeFrom: "bc834a3e"
  chapters:
    - id: open-your-page
      title: "Open your page"
      startSeconds: 0
    - id: go-to-go-live
      title: "Go to Go Live"
      startSeconds: 10
    - id: pick-your-web-address
      title: "Pick your web address"
      startSeconds: 15
    - id: switch-your-page-on
      title: "Switch your page on"
      startSeconds: 28
    - id: share-it
      title: "Share it"
      startSeconds: 35
related:
  - get-started-with-check-your-rate
  - find-the-borrowers-who-priced-a-loan-on-your-page
  - how-the-rates-your-clients-see-are-made
  - start-a-check-your-rate-free-trial-on-signature-or-rates
shortLink: cyr-live
---

:::callout{kind="before-you-start"}
- Save your personal NMLS number. Your page can't go live without it.
- Turn on at least one lender, so your page has rates to show. See [[turn-on-your-lenders-and-set-how-youre-paid]].
- On the {{plan:signature}} or {{plan:rates}} plan, add Check Your Rate first. You get a free trial the first time you add it. The trial is usually 14 days, and the screen shows the day it ends.
:::

## Steps

:::step{title="Open your page" shot="pfp.cyr.pages-list" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click your name, photo or initials in the top right corner and choose **Check Your Rate**. If you see your list of pages, click **Edit** on your main page.
:::

:::step{title="Go to Go Live" shot="pfp.cyr.go-live-step" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click the **Go Live** step.
:::

:::step{title="Pick your web address" shot="pfp.cyr.go-live-address" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Under **Your web address**, type a name for your page. Use 3 to 50 characters. When it says the name is available, click **Save**.
:::

:::step{title="Switch your page on" shot="pfp.cyr.page-on" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
At the top, switch **Page on**. The badge changes from **Off** to **Live**.
:::

:::step{title="Share it" shot="pfp.cyr.share-it" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Under **Share it**, pick one. Click **Copy link** to text or email your page. Click **Download PNG** under **QR code** for a flyer. Or click **Copy code** under **Copy the code for your website** and paste it once on your site.
:::

## More about this

:::callout{kind="good-to-know"}
- Pick your web address with care. If you change it later, links you already shared stop working.
- Your address looks like yourname.pathfinder-pro.app/check-your-rate/.
- Changes reach your live page in about a minute.
- The **Ready to quote** list on **Go Live** shows what is still missing. Your personal NMLS is the only thing on it that can stop your page from going live. Quotes work in every state.
- Most changes save as you go. Your web address, your apply-now link and an extra page's address each have their own **Save** button. Click it after you type.
:::

:::callout{kind="tip"}
- Click **Open page** under **Your page** to see what borrowers see.
- Then price a loan yourself and ask for the details. Your test quote shows in **Pipeline** under **Quotes**. See [[find-the-borrowers-who-priced-a-loan-on-your-page]].
:::

:::callout{kind="troubleshooting"}
### Page on flips back off.
Your personal NMLS isn't saved yet. Click **Go to Identity →**, save your NMLS, and come back. Then switch **Page on** again.

### It says the name is taken.
Someone already uses that web address. Try another name.

### My change doesn't show on my live page.
Wait about a minute, then reload your page.
:::
